import { CanonicalProduct, Listing, MatchConfidenceType, ProductGroup } from '../types/index.js';
import { APP_CONFIG } from '../config/index.js';

export class EntityMatcher {
  /**
   * Calculate similarity confidence between two product representations (0.0 to 1.0)
   */
  static calculateConfidence(listingA: Listing, listingB: Listing): {
    confidence: number;
    matchType: MatchConfidenceType;
  } {
    // 1. Same platform & product id
    if (listingA.productId === listingB.productId) {
      if (
        listingA.quantity === listingB.quantity &&
        listingA.unit === listingB.unit &&
        listingA.variant === listingB.variant
      ) {
        return { confidence: 0.99, matchType: 'EXACT' };
      }
      return { confidence: 0.88, matchType: 'VARIANT' };
    }

    let score = 0;
    let totalWeights = 0;

    // Brand matching (Weight: 30)
    totalWeights += 30;
    const brandA = (listingA.brand || '').toLowerCase().trim();
    const brandB = (listingB.brand || '').toLowerCase().trim();
    if (brandA && brandB && (brandA === brandB || brandA.includes(brandB) || brandB.includes(brandA))) {
      score += 30;
    }

    // Category matching (Weight: 20)
    totalWeights += 20;
    if (listingA.category === listingB.category) {
      score += 20;
    }

    // Model matching (Weight: 25)
    totalWeights += 25;
    const modelA = (listingA.model || '').toLowerCase().trim();
    const modelB = (listingB.model || '').toLowerCase().trim();
    if (modelA && modelB && (modelA === modelB || modelA.includes(modelB) || modelB.includes(modelA))) {
      score += 25;
    }

    // Title token overlap (Weight: 25)
    totalWeights += 25;
    const tokensA = new Set(listingA.title.toLowerCase().split(/\W+/).filter(t => t.length > 2));
    const tokensB = new Set(listingB.title.toLowerCase().split(/\W+/).filter(t => t.length > 2));
    
    let commonCount = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) commonCount++;
    }
    const unionSize = Math.max(1, tokensA.size + tokensB.size - commonCount);
    const jaccard = commonCount / unionSize;
    score += jaccard * 25;

    const rawConfidence = Math.min(1.0, score / totalWeights);

    // Quantity / Variant adjustment
    const sameQuantity = listingA.quantity === listingB.quantity && listingA.unit === listingB.unit;
    const sameVariant = (listingA.variant || '').toLowerCase() === (listingB.variant || '').toLowerCase();

    let finalConfidence = rawConfidence;
    if (!sameQuantity || !sameVariant) {
      finalConfidence = Math.min(finalConfidence, 0.85); // Cap at Variant match
    }

    let matchType: MatchConfidenceType = 'UNRELATED';
    if (finalConfidence >= APP_CONFIG.MATCH_CONFIDENCE_EXACT && sameQuantity && sameVariant) {
      matchType = 'EXACT';
    } else if (finalConfidence >= APP_CONFIG.MATCH_CONFIDENCE_VARIANT) {
      matchType = 'VARIANT';
    } else if (finalConfidence >= APP_CONFIG.MATCH_CONFIDENCE_COMPARABLE) {
      matchType = 'COMPARABLE';
    }

    return {
      confidence: Math.round(finalConfidence * 100) / 100,
      matchType,
    };
  }

  /**
   * Group flat listings into resolved canonical Product Groups
   */
  static groupListings(listings: Listing[]): ProductGroup[] {
    const groups: ProductGroup[] = [];

    for (const listing of listings) {
      let matchedGroup: ProductGroup | null = null;
      let highestConf = 0;
      let bestMatchType: MatchConfidenceType = 'UNRELATED';

      for (const group of groups) {
        // Compare with the first listing in the group
        const refListing = group.listings[0];
        const { confidence, matchType } = this.calculateConfidence(listing, refListing);

        if (confidence >= APP_CONFIG.MATCH_CONFIDENCE_COMPARABLE && confidence > highestConf) {
          matchedGroup = group;
          highestConf = confidence;
          bestMatchType = matchType;
        }
      }

      if (matchedGroup && highestConf >= APP_CONFIG.MATCH_CONFIDENCE_COMPARABLE) {
        matchedGroup.listings.push(listing);
        // Keep highest match type for the group
        if (bestMatchType === 'EXACT' || (bestMatchType === 'VARIANT' && matchedGroup.matchType !== 'EXACT')) {
          matchedGroup.matchType = bestMatchType;
          matchedGroup.matchConfidence = Math.max(matchedGroup.matchConfidence, highestConf);
        }
      } else {
        const canonical: CanonicalProduct = {
          id: listing.productId || `canon-${listing.id}`,
          canonicalName: `${listing.brand} ${listing.model || listing.title} (${listing.quantity}${listing.unit})`,
          brand: listing.brand,
          category: listing.category,
          model: listing.model,
          variant: listing.variant,
          quantity: listing.quantity,
          unit: listing.unit,
          specifications: listing.specifications,
          createdAt: listing.lastCheckedAt,
          updatedAt: listing.lastCheckedAt,
        };

        groups.push({
          canonicalProduct: canonical,
          matchConfidence: 1.0,
          matchType: 'EXACT',
          listings: [listing],
          allRecommendations: [],
        });
      }
    }

    return groups;
  }
}
