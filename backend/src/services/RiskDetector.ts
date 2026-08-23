import { Listing, QualityAssessment, RiskAnalysis } from '../types/index.js';
import { APP_CONFIG } from '../config/index.js';

export class RiskDetector {
  /**
   * Analyze risks, low quality patterns, and suspicious deal anomalies.
   */
  static analyzeRisk(
    listing: Listing,
    quality: QualityAssessment,
    marketBenchmarkPrice?: number
  ): RiskAnalysis {
    const flags = {
      lowRating: listing.rating < APP_CONFIG.LOW_QUALITY_RATING_THRESHOLD,
      highNegativeReviews: (listing.oneStarPercentage || 0) >= APP_CONFIG.HIGH_ONE_STAR_PERCENTAGE_THRESHOLD,
      sellerReliabilityConcern: !listing.seller.isVerified || (listing.seller.complaintRatePercentage || 0) > 8.0,
      severePriceAnomaly: false,
      specificationMismatch: (quality.specificationScore || 50) < 50,
      counterfeitKeywordAlert: false,
      misleadingDiscount: (listing.discountPercentage || 0) > 65 && listing.price < ((listing.mrp || listing.price) * 0.35),
    };

    // Check review themes for counterfeit or severe breakage
    for (const rev of listing.reviews || []) {
      if (rev.themes && (rev.themes.includes('fake') || rev.themes.includes('counterfeit_concern'))) {
        flags.counterfeitKeywordAlert = true;
      }
    }

    // Price anomaly calculation
    let priceAnomalyPercentage: number | undefined;
    if (marketBenchmarkPrice && marketBenchmarkPrice > 0) {
      const diff = (listing.effectivePrice - marketBenchmarkPrice) / marketBenchmarkPrice;
      priceAnomalyPercentage = Math.round(diff * 100);

      // If price is 45%+ below median market price and review confidence is low
      if (diff <= -APP_CONFIG.SUSPICIOUS_PRICE_DISCOUNT_BENCHMARK) {
        flags.severePriceAnomaly = true;
      }
    }

    const isLowQuality = flags.lowRating || flags.highNegativeReviews || quality.qualityScore < 60;
    const isSuspiciousDeal = flags.severePriceAnomaly && (!listing.seller.isVerified || flags.counterfeitKeywordAlert || listing.reviewCount < 100);

    let riskSeverity: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' = 'NONE';
    let warningTitle: string | undefined;
    let warningExplanation: string | undefined;

    if (isSuspiciousDeal || (isLowQuality && flags.counterfeitKeywordAlert)) {
      riskSeverity = 'HIGH';
      warningTitle = '🚨 Higher Purchase Risk / Suspicious Listing';
      warningExplanation = `This listing has an unusually low price (${priceAnomalyPercentage}% vs market) alongside unverified seller history and negative feedback signals. Caution is advised.`;
    } else if (isLowQuality) {
      riskSeverity = 'MEDIUM';
      warningTitle = '⚠️ Low Quality Indicators Detected';
      warningExplanation = `Rating is only ${listing.rating.toFixed(1)}/5 with ${listing.oneStarPercentage || 0}% 1-star reviews. Multiple reviews report recurring quality or durability issues.`;
    } else if (flags.sellerReliabilityConcern) {
      riskSeverity = 'LOW';
      warningTitle = 'ℹ️ Unverified Third-Party Seller';
      warningExplanation = `Seller '${listing.seller.name}' does not hold a platform verified badge.`;
    }

    return {
      hasRisk: riskSeverity !== 'NONE',
      riskLevel: riskSeverity === 'NONE' ? 'LOW' : riskSeverity,
      riskSeverity,
      isLowQuality,
      isSuspiciousDeal,
      warnings: warningExplanation ? [warningExplanation] : [],
      priceAnomalyPercentage,
      flags,
      warningTitle,
      warningExplanation,
    };
  }
}
