import { Listing, QualityAssessment } from '../types/index.js';
import { DEFAULT_QUALITY_WEIGHTS, APP_CONFIG } from '../config/index.js';

export class QualityEngine {
  /**
   * Calculate 7-factor Quality Assessment for a product listing.
   */
  static assessQuality(listing: Listing): QualityAssessment {
    const weights = (DEFAULT_QUALITY_WEIGHTS as any)[listing.category] || DEFAULT_QUALITY_WEIGHTS.General;

    const positiveHighlights: string[] = [];
    const concernSignals: string[] = [];
    const reasons: string[] = [];

    // 1. Rating Quality (0-100, Base 25%)
    // Bayesian adjustment: pull low-count ratings towards global mean (3.8)
    const priorRating = 3.8;
    const priorWeight = 50;
    const bayesianRating = (listing.rating * listing.reviewCount + priorRating * priorWeight) / (listing.reviewCount + priorWeight);
    const ratingScore = Math.min(100, Math.max(0, (bayesianRating / 5.0) * 100));

    if (listing.rating >= 4.4) {
      positiveHighlights.push(`High average rating of ${listing.rating.toFixed(1)}/5`);
    } else if (listing.rating < APP_CONFIG.LOW_QUALITY_RATING_THRESHOLD) {
      concernSignals.push(`Low average rating (${listing.rating.toFixed(1)}/5) below quality benchmark`);
    }

    if ((listing.oneStarPercentage || 0) >= APP_CONFIG.HIGH_ONE_STAR_PERCENTAGE_THRESHOLD) {
      concernSignals.push(`High 1-star review ratio (${listing.oneStarPercentage}%)`);
    }

    // 2. Review Reliability (0-100, Base 20%)
    // Confidence increases with log volume of reviews
    let reviewScore = Math.min(100, (Math.log10(Math.max(1, listing.reviewCount)) / 4.0) * 100);
    if (listing.reviewCount >= 1000) {
      positiveHighlights.push(`Substantial review base (${listing.reviewCount.toLocaleString()} reviews)`);
    } else if (listing.reviewCount < 50) {
      concernSignals.push(`Limited review volume (${listing.reviewCount} reviews)`);
    }

    // 3. Review Sentiment & Themes (0-100, Base 15%)
    let sentimentScore = 80; // Baseline
    const negativeThemesFound = new Set<string>();
    const positiveThemesFound = new Set<string>();

    for (const rev of listing.reviews || []) {
      if (rev.sentiment === 'negative') {
        rev.themes.forEach(t => negativeThemesFound.add(t));
      } else if (rev.sentiment === 'positive') {
        rev.themes.forEach(t => positiveThemesFound.add(t));
      }
    }

    if (negativeThemesFound.has('stopped_working') || negativeThemesFound.has('durability')) {
      sentimentScore -= 30;
      concernSignals.push('Frequent durability & longevity complaints in reviews');
    }
    if (negativeThemesFound.has('fake') || negativeThemesFound.has('counterfeit_concern')) {
      sentimentScore -= 40;
      concernSignals.push('Customer warnings regarding counterfeit or authenticity concerns');
    }
    if (negativeThemesFound.has('damaged') || negativeThemesFound.has('broken_grains') || negativeThemesFound.has('insects')) {
      sentimentScore -= 25;
      concernSignals.push('Reports of physical defects, broken items, or damaged packaging');
    }
    if (negativeThemesFound.has('not_as_described') || negativeThemesFound.has('different_product_received')) {
      sentimentScore -= 25;
      concernSignals.push('Reports of receiving items different from product listing');
    }
    if (positiveThemesFound.has('authenticity')) {
      sentimentScore += 10;
      positiveHighlights.push('Verified authenticity codes and brand security packaging');
    }
    if (positiveThemesFound.has('freshness') || positiveThemesFound.has('grain_length')) {
      positiveHighlights.push('Positive customer reports on freshness and aroma');
    }

    sentimentScore = Math.min(100, Math.max(0, sentimentScore));

    // 4. Seller Quality & Reliability (0-100, Base 15%)
    let sellerScore = (listing.seller.rating / 5.0) * 70;
    if (listing.seller.isVerified) sellerScore += 15;
    if (listing.seller.fulfillmentBadge) {
      sellerScore += 15;
      positiveHighlights.push(`Fulfilled via ${listing.seller.fulfillmentBadge}`);
    } else if (!listing.seller.isVerified) {
      sellerScore -= 20;
      concernSignals.push(`Unverified third-party seller (${listing.seller.name})`);
    }

    if ((listing.seller.complaintRatePercentage || 0) > 5.0) {
      sellerScore -= Math.min(30, (listing.seller.complaintRatePercentage || 0) * 2);
      concernSignals.push(`Elevated seller complaint rate (${(listing.seller.complaintRatePercentage || 0).toFixed(1)}%)`);
    }

    sellerScore = Math.min(100, Math.max(0, sellerScore));

    // 5. Brand Reliability (0-100, Base 10%)
    const establishedBrands = [
      'logitech', 'apple', 'daawat', 'india gate', 'aashirvaad', 
      'optimum nutrition', 'muscleblaze', 'surf excel', 'ariel', 'samsung', 'sony', 'rin'
    ];
    const isEstablished = establishedBrands.some(b => (listing.brand || '').toLowerCase().includes(b));
    let brandScore = isEstablished ? 95 : 60;
    if (isEstablished) {
      positiveHighlights.push(`Established and reputable brand (${listing.brand})`);
    } else {
      concernSignals.push(`Lesser-known generic brand (${listing.brand})`);
    }

    // 6. Specification Completeness (0-100, Base 10%)
    const specCount = Object.keys(listing.specifications || {}).length;
    let specificationScore = Math.min(100, Math.max(30, specCount * 25));

    // 7. Risk / Return Signal Score (0-100 Penalty)
    let riskScore = 100;
    if ((listing.oneStarPercentage || 0) > 30) riskScore -= 30;
    if (!listing.seller.isVerified) riskScore -= 20;
    if (listing.rating < 3.5) riskScore -= 25;
    if (negativeThemesFound.size > 0) riskScore -= negativeThemesFound.size * 10;
    riskScore = Math.min(100, Math.max(0, riskScore));

    // Calculate Overall Weighted Quality Score
    const qualityScore = Math.round(
      ratingScore * weights.ratingQuality +
      reviewScore * weights.reviewReliability +
      sentimentScore * weights.reviewSentiment +
      sellerScore * weights.sellerQuality +
      brandScore * weights.brandReliability +
      specificationScore * weights.specificationCompleteness +
      riskScore * weights.returnComplaintSignals
    );

    // Summary reasons
    if (qualityScore >= 85) {
      reasons.push('High customer satisfaction, verified seller fulfillment, and strong brand reliability.');
    } else if (qualityScore >= 70) {
      reasons.push('Decent quality profile with acceptable seller and rating signals.');
    } else {
      reasons.push('Sub-optimal quality profile driven by negative reviews, low ratings, or unverified seller history.');
    }

    const confidence = Math.min(1.0, Math.max(0.3, listing.reviewCount / APP_CONFIG.MIN_REVIEWS_FOR_HIGH_CONFIDENCE));

    return {
      listingId: listing.id,
      qualityScore,
      ratingScore: Math.round(ratingScore),
      reviewScore: Math.round(reviewScore),
      reviewSentimentScore: Math.round(sentimentScore),
      sellerScore: Math.round(sellerScore),
      brandScore: Math.round(brandScore),
      specificationScore: Math.round(specificationScore),
      riskScore: Math.round(riskScore),
      confidence: Math.round(confidence * 100) / 100,
      positiveHighlights,
      concernSignals,
      reasons,
    };
  }
}
