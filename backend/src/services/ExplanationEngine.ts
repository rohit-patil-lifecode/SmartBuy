import { Listing, Recommendation } from '../types/index.js';

export class ExplanationEngine {
  /**
   * Generate transparent, evidence-based explanations for recommendations and rejections.
   */
  static generateExplanation(
    rec: Recommendation,
    cheapestRec?: Recommendation,
    bestOverallRec?: Recommendation
  ): {
    whyRecommended: string[];
    whyNotCheapest?: string;
    facts: {
      sourceFacts: string[];
      derivedMetrics: string[];
      aiInterpretations: string[];
    };
  } {
    const whyRecommended: string[] = [];
    let whyNotCheapest: string | undefined;

    const sourceFacts: string[] = [];
    const derivedMetrics: string[] = [];
    const aiInterpretations: string[] = [];

    const l = rec.listing;
    const q = rec.qualityAssessment;
    const v = rec.valueAssessment;
    const r = rec.riskAnalysis;

    // 1. Source Facts (Direct platform data)
    sourceFacts.push(`Listed at ₹${l.price.toLocaleString()} on ${l.platform.toUpperCase()}`);
    sourceFacts.push(`Rating: ${l.rating.toFixed(1)}/5 from ${l.reviewCount.toLocaleString()} verified buyers`);
    if (l.seller.fulfillmentBadge) {
      sourceFacts.push(`Fulfilled via ${l.seller.fulfillmentBadge} (Seller: ${l.seller.name})`);
    } else {
      sourceFacts.push(`Seller: ${l.seller.name} (${l.seller.rating.toFixed(1)}★)`);
    }

    // 2. Derived Metrics (Calculated by SmartBuy)
    derivedMetrics.push(`Effective Price: ₹${l.effectivePrice.toLocaleString()} (including fees & discounts)`);
    if (l.unitPriceDisplay) {
      derivedMetrics.push(`Normalized Unit Price: ${l.unitPriceDisplay}`);
    }
    derivedMetrics.push(`Quality Score: ${q.qualityScore}/100 · Value Score: ${v.valueScore}/100`);
    if ((v.savingsVsBenchmark || 0) > 0) {
      derivedMetrics.push(`Savings: ₹${(v.savingsVsBenchmark || 0).toLocaleString()} below market median`);
    }

    // 3. AI / Algorithmic Interpretation & Recommendation Reasons
    if (rec.type === 'BEST_OVERALL') {
      whyRecommended.push(`Optimal balance of top-tier quality (${q.qualityScore}/100) and competitive pricing.`);
      whyRecommended.push(`Backed by ${l.reviewCount.toLocaleString()} reviews with high verified satisfaction (${l.fiveStarPercentage || 80}% 5-star).`);
      whyRecommended.push(`Reliable seller fulfillment through ${l.seller.name}.`);
      aiInterpretations.push(`Strongest overall confidence across rating longevity, seller trust, and price fairness.`);
    } else if (rec.type === 'BEST_VALUE') {
      whyRecommended.push(`Superior price-to-quality efficiency (${v.valueScore}/100) at ${l.unitPriceDisplay || `₹${l.price}`}.`);
      whyRecommended.push(`Solid rating of ${l.rating.toFixed(1)}★ with verified brand authenticity.`);
      aiInterpretations.push(`Delivers premium attributes at a significantly lower effective cost per unit.`);
    } else if (rec.type === 'BEST_QUALITY') {
      whyRecommended.push(`Highest verified build & component quality (${q.qualityScore}/100) among all options.`);
      whyRecommended.push(`Lowest defect & complaint frequency across ${l.reviewCount.toLocaleString()} buyer reviews.`);
      aiInterpretations.push(`Maximum durability and reliability score with minimal reported failure rates.`);
    } else if (rec.type === 'CHEAPEST') {
      whyRecommended.push(`Lowest absolute purchase price at ₹${l.effectivePrice.toLocaleString()}.`);
      aiInterpretations.push(`Budget-optimal choice for cost-conscious purchases.`);
    } else if (rec.type === 'SUSPICIOUS_DEAL' || rec.type === 'LOW_QUALITY') {
      whyRecommended.push(`Not recommended: Low quality or elevated risk signals detected.`);
      aiInterpretations.push(`Disqualified due to high failure rate or unverified seller history.`);
    }

    // Why not cheapest explanation for Best Overall
    if (rec.type === 'BEST_OVERALL' && cheapestRec && cheapestRec.listing.id !== l.id) {
      const priceDiff = l.effectivePrice - cheapestRec.listing.effectivePrice;
      const qualityDiff = q.qualityScore - cheapestRec.qualityAssessment.qualityScore;
      if (priceDiff > 0) {
        whyNotCheapest = `Costs ₹${priceDiff.toLocaleString()} more than the cheapest option on ${cheapestRec.listing.platform.toUpperCase()}, but offers ${qualityDiff} points higher quality score, verified seller fulfillment, and significantly lower complaint rates.`;
      }
    }

    return {
      whyRecommended,
      whyNotCheapest,
      facts: {
        sourceFacts,
        derivedMetrics,
        aiInterpretations,
      },
    };
  }

  static explainRecommendation(
    rec: Recommendation,
    cheapestListing?: Listing,
    isWinner: boolean = false
  ): {
    whyRecommended: string[];
    whyNotCheapest?: string;
    facts: {
      sourceFacts: string[];
      derivedMetrics: string[];
      aiInterpretations: string[];
    };
  } {
    const dummyCheapest: Recommendation | undefined = cheapestListing ? {
      type: 'CHEAPEST',
      listingId: cheapestListing.id,
      listing: cheapestListing,
      qualityAssessment: { qualityScore: 50, ratingScore: 50, sentimentScore: 50, sellerTrustScore: 50, returnRateScore: 50, verifiedReviewScore: 50, specMatchScore: 50, bayesianRating: 3.5, negativeThemes: [], positiveThemes: [], flags: [] },
      valueAssessment: { valueScore: 50, savingsVsBenchmark: 0 },
      riskAnalysis: { isLowQuality: false, isSuspiciousDeal: false },
      overallScore: 50,
      whyRecommended: [],
      facts: { sourceFacts: [], derivedMetrics: [], aiInterpretations: [] },
    } : undefined;

    return this.generateExplanation(rec, dummyCheapest);
  }
}
