import { Listing, Recommendation, RecommendationType, UserPreferences, ValueAssessment } from '../types/index.js';
import { QualityEngine } from './QualityEngine.js';
import { RiskDetector } from './RiskDetector.js';
import { DEFAULT_RECOMMENDATION_WEIGHTS } from '../config/index.js';
import { ExplanationEngine } from './ExplanationEngine.js';

export class RecommendationEngine {
  /**
   * Evaluate all candidate listings and generate ranked recommendations
   */
  static evaluateListings(
    listings: Listing[],
    preferences?: UserPreferences
  ): {
    recommendations: Recommendation[];
    bestOverall?: Recommendation;
    bestValue?: Recommendation;
    cheapest?: Recommendation;
    bestQuality?: Recommendation;
    riskyListings: Recommendation[];
  } {
    if (listings.length === 0) {
      return { recommendations: [], riskyListings: [] };
    }

    // 1. Calculate market median price benchmark (by unit price where applicable)
    const unitPrices = listings.map(l => l.unitPrice || l.effectivePrice).sort((a, b) => a - b);
    const medianUnitPrice = unitPrices[Math.floor(unitPrices.length / 2)] || 1;
    const medianEffectivePrice = listings.map(l => l.effectivePrice).sort((a, b) => a - b)[Math.floor(listings.length / 2)] || 1;

    // 2. Compute Quality, Risk, and Value for each listing
    const evaluated: Recommendation[] = listings.map(listing => {
      const qualityAssessment = QualityEngine.assessQuality(listing);
      const riskAnalysis = RiskDetector.analyzeRisk(listing, qualityAssessment, medianEffectivePrice);

      // Value calculation: quality per unit price relative to median unit price
      const unitPriceRatio = Math.max(0.2, (listing.unitPrice || listing.effectivePrice) / medianUnitPrice);
      const valueScore = Math.min(100, Math.round((qualityAssessment.qualityScore / Math.sqrt(unitPriceRatio))));
      const priceEfficiency = Math.round((qualityAssessment.qualityScore / (listing.unitPrice || listing.effectivePrice)) * 100) / 100;
      const savingsVsBenchmark = Math.round(medianEffectivePrice - listing.effectivePrice);

      const valueAssessment: ValueAssessment = {
        listingId: listing.id,
        valueScore,
        priceEfficiency,
        savingsVsBenchmark,
        effectivePrice: listing.effectivePrice,
        unitPrice: listing.unitPrice || listing.effectivePrice,
        unitPriceDisplay: listing.unitPriceDisplay || `₹${listing.effectivePrice}`,
        discountVsMrpPercentage: listing.discountPercentage || 0,
      };

      // 3. Overall Recommendation Score
      const weights = DEFAULT_RECOMMENDATION_WEIGHTS;
      let userPrefBoost = 50;
      if (preferences) {
        if (preferences.maxPrice && listing.effectivePrice <= preferences.maxPrice) userPrefBoost += 25;
        if (preferences.minRating && listing.rating >= preferences.minRating) userPrefBoost += 25;
        if (preferences.preferredBrands && preferences.preferredBrands.some(b => (listing.brand || '').toLowerCase().includes(b.toLowerCase()))) userPrefBoost += 20;
        if (preferences.trustedPlatforms && preferences.trustedPlatforms.includes(listing.platform)) userPrefBoost += 10;
      }
      userPrefBoost = Math.min(100, userPrefBoost);

      // Parameter Match Bonus: Boost exact specification / pack size matches requested by user
      let intentMatchBonus = 0;
      if (listing.matchIntentStatus === 'EXACT_SPEC_MATCH') {
        intentMatchBonus = 15;
      } else if (listing.matchIntentStatus === 'SIZE_VARIANT') {
        intentMatchBonus = 5;
      }

      let overallScore = Math.round(
        qualityAssessment.qualityScore * weights.quality +
        valueScore * weights.priceValue +
        (qualityAssessment.reviewScore || 50) * weights.reviews +
        (qualityAssessment.sellerScore || 50) * weights.sellerReliability +
        (qualityAssessment.brandScore || 50) * weights.brandReliability +
        (listing.availability ? 100 : 0) * weights.availability +
        userPrefBoost * weights.userPreferences +
        intentMatchBonus
      );

      overallScore = Math.min(100, overallScore);

      // Apply heavy penalty if high risk or severe low quality
      if (riskAnalysis.riskSeverity === 'HIGH') {
        overallScore = Math.min(35, overallScore);
      } else if (riskAnalysis.riskSeverity === 'MEDIUM') {
        overallScore = Math.min(55, overallScore);
      }

      // Initial type
      let type: RecommendationType = 'BEST_VALUE';
      if (riskAnalysis.isSuspiciousDeal) {
        type = 'SUSPICIOUS_DEAL';
      } else if (riskAnalysis.isLowQuality) {
        type = 'LOW_QUALITY';
      }

      return {
        type,
        listingId: listing.id,
        listing,
        qualityAssessment,
        valueAssessment,
        riskAnalysis,
        overallScore,
        whyRecommended: [],
        facts: {
          sourceFacts: [],
          derivedMetrics: [],
          aiInterpretations: [],
        },
      };
    });

    // 4. Calculate unit savings comparisons between exact and variant pack sizes
    const exactMatches = evaluated.filter(r => r.listing.matchIntentStatus === 'EXACT_SPEC_MATCH');
    const sizeVariants = evaluated.filter(r => r.listing.matchIntentStatus === 'SIZE_VARIANT');
    
    if (exactMatches.length > 0 && sizeVariants.length > 0) {
      const bestExact = exactMatches[0];
      const sampleVariant = sizeVariants[0];
      if ((bestExact.listing.unitPrice || 0) < (sampleVariant.listing.unitPrice || 0)) {
        const delta = Math.round(((sampleVariant.listing.unitPrice || 0) - (bestExact.listing.unitPrice || 0)) * 100) / 100;
        const pct = Math.round((delta / (sampleVariant.listing.unitPrice || 1)) * 100);
        bestExact.listing.unitSavingsComparison = `Buying ${bestExact.listing.quantity}${bestExact.listing.unit} saves ₹${delta}/${bestExact.listing.unit} (${pct}% better value) compared to the ${sampleVariant.listing.quantity}${sampleVariant.listing.unit} pack.`;
      }
    }

    // 5. Identify specific recommendation winners
    const validListings = evaluated.filter(r => r.riskAnalysis.riskSeverity !== 'HIGH');
    const validOrLow = evaluated.filter(r => (r.riskAnalysis.riskSeverity as string) === 'NONE' || r.riskAnalysis.riskSeverity === 'LOW');

    // Prefer exact requested specification candidates if available
    const exactValid = validOrLow.filter(r => r.listing.matchIntentStatus === 'EXACT_SPEC_MATCH');
    const pool = exactValid.length > 0 ? exactValid : (validOrLow.length > 0 ? validOrLow : validListings);

    // Cheapest listing (by effective price among matching candidates)
    const sortedByPrice = [...pool].sort((a, b) => a.listing.effectivePrice - b.listing.effectivePrice);
    const cheapestCandidate = sortedByPrice[0] || evaluated[0];

    // Best Quality listing
    const sortedByQuality = [...pool].sort((a, b) => b.qualityAssessment.qualityScore - a.qualityAssessment.qualityScore);
    const bestQualityCandidate = sortedByQuality[0] || evaluated[0];

    // Best Overall (highest overall score)
    const sortedByOverall = [...pool].sort((a, b) => b.overallScore - a.overallScore);
    const bestOverallCandidate = sortedByOverall[0] || evaluated[0];

    // Best Value (highest value score)
    const sortedByValue = [...pool].sort((a, b) => (b.valueAssessment.valueScore || 0) - (a.valueAssessment.valueScore || 0));
    const bestValueCandidate = sortedByValue[0] || evaluated[0];

    // Assign specialized types
    if (bestOverallCandidate) bestOverallCandidate.type = 'BEST_OVERALL';
    if (bestValueCandidate && bestValueCandidate.listingId !== bestOverallCandidate?.listingId) {
      bestValueCandidate.type = 'BEST_VALUE';
    }
    if (bestQualityCandidate && bestQualityCandidate.listingId !== bestOverallCandidate?.listingId) {
      bestQualityCandidate.type = 'BEST_QUALITY';
    }
    if (cheapestCandidate && cheapestCandidate.listingId !== bestOverallCandidate?.listingId) {
      cheapestCandidate.type = 'CHEAPEST';
    }

    // 6. Generate human-readable explanations using ExplanationEngine
    evaluated.forEach(rec => {
      const isWinner = rec.listingId === bestOverallCandidate?.listingId;
      const { whyRecommended, facts, whyNotCheapest } = ExplanationEngine.explainRecommendation(
        rec,
        cheapestCandidate?.listing,
        isWinner
      );
      rec.whyRecommended = whyRecommended;
      rec.facts = facts;
      rec.whyNotCheapest = whyNotCheapest;
    });

    const riskyListings = evaluated.filter(r => r.riskAnalysis.hasRisk);

    return {
      recommendations: evaluated,
      bestOverall: bestOverallCandidate,
      bestValue: bestValueCandidate,
      cheapest: cheapestCandidate,
      bestQuality: bestQualityCandidate,
      riskyListings,
    };
  }
}
