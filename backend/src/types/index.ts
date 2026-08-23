export type PlatformId = 'amazon' | 'flipkart' | 'blinkit' | 'zepto' | 'bigbasket' | 'swiggy';

export type ProductCategory = 
  | 'Groceries & Staples'
  | 'Electronics & Peripherals'
  | 'Personal Care & Supplements'
  | 'Home & Kitchen'
  | 'Smartphones & Gadgets'
  | 'General';

export type UnitType = 'g' | 'kg' | 'ml' | 'l' | 'piece' | 'pack' | 'tablet' | 'serving' | string;

export type MatchConfidenceType = 'EXACT' | 'HIGH' | 'MEDIUM' | 'LOW' | 'VARIANT' | 'COMPARABLE' | 'UNRELATED';
export type MatchIntentStatus = 'EXACT_SPEC_MATCH' | 'SIZE_VARIANT' | 'TYPE_VARIANT' | 'COMPARABLE';

export type RecommendationType = 'BEST_OVERALL' | 'BEST_VALUE' | 'BEST_QUALITY' | 'CHEAPEST' | 'SUSPICIOUS_DEAL' | 'LOW_QUALITY';

export interface PlatformStatus {
  id: PlatformId;
  name: string;
  logo?: string;
  type?: string;
  status: 'success' | 'failed' | 'searching';
  latencyMs?: number;
  capabilities?: string[];
  lastChecked?: string;
  error?: string;
}

export interface PlatformListing {
  platform: PlatformId;
  platformName: string;
  platformProductId: string;
  title: string;
  brand?: string;
  variant?: string;
  imageUrl?: string;
  productUrl: string;
  price?: number;
  formattedPrice: string;
  mrp?: number;
  discountPercentage?: number;
  isLowest: boolean;
  deliveryEstimate?: string;
  availability: boolean;
  sellerName?: string;
  checkedAt: string;
}

export interface CanonicalProduct {
  id: string;
  title?: string;
  canonicalName?: string;
  brand?: string;
  category?: string;
  model?: string;
  variant?: string;
  quantity?: number;
  unit?: string;
  specifications?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  imageUrl?: string;
  lowestPrice?: number;
  formattedLowestPrice?: string;
  lowestPlatform?: PlatformId;
  checkedAt?: string;
  listings?: PlatformListing[] | any[];
}

export interface SearchResponse {
  query: string;
  searchLatencyMs: number;
  totalPlatforms: number;
  platforms: PlatformStatus[];
  products: CanonicalProduct[];
  checkedAt: string;
}

export interface ReviewSnippet {
  id: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  sentiment: 'positive' | 'neutral' | 'negative';
  themes: string[];
  date: string;
}

export interface RawListing {
  id: string;
  productId: string;
  platform: PlatformId;
  platformProductId: string;
  title: string;
  brand: string;
  category: string;
  model?: string;
  variant?: string;
  price: number;
  mrp?: number;
  discountPercentage?: number;
  deliveryFee: number;
  platformFee: number;
  applicableDiscounts: number;
  effectivePrice: number;
  quantity: number;
  unit: string;
  normalizedQuantityValue?: number;
  normalizedQuantityUnit?: string;
  unitPrice?: number;
  unitPriceDisplay?: string;
  matchIntentStatus?: MatchIntentStatus;
  unitSavingsComparison?: string;
  rating: number;
  reviewCount: number;
  oneStarPercentage?: number;
  fiveStarPercentage?: number;
  availability: boolean;
  estimatedDeliveryTimeMinutes: number;
  deliveryEstimateDisplay: string;
  seller: {
    id: string;
    name: string;
    rating: number;
    reviewCount: number;
    isVerified: boolean;
    fulfillmentBadge?: string;
    complaintRatePercentage?: number;
    yearsOnPlatform?: number;
  };
  url: string;
  imageUrl: string;
  specifications?: Record<string, any>;
  reviews?: ReviewSnippet[];
  lastCheckedAt: string;
  cacheAgeSeconds?: number;
}

export type Listing = RawListing;

export interface QualityAssessment {
  listingId?: string;
  qualityScore: number;
  ratingScore: number;
  reviewVolumeScore?: number;
  reviewScore?: number;
  sellerScore?: number;
  brandScore?: number;
  specificationScore?: number;
  sentimentScore?: number;
  reviewSentimentScore?: number;
  sellerTrustScore?: number;
  returnRateScore?: number;
  verifiedReviewScore?: number;
  specMatchScore?: number;
  bayesianRating?: number;
  negativeThemes?: string[];
  positiveThemes?: string[];
  flags?: string[];
  riskScore?: number;
  confidence?: number;
  positiveHighlights?: string[];
  concernSignals?: string[];
  reasons?: string[];
}

export interface ValueAssessment {
  listingId?: string;
  valueScore: number;
  effectivePrice?: number;
  unitPrice?: number;
  unitPriceDisplay?: string;
  discountVsMrpPercentage?: number;
  savingsVsBenchmark?: number;
  priceEfficiency?: number;
}

export interface RiskAnalysis {
  hasRisk?: boolean;
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  riskSeverity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'NONE';
  isLowQuality: boolean;
  isSuspiciousDeal: boolean;
  warnings?: string[];
  priceAnomalyPercentage?: number;
  flags?: any;
  warningTitle?: string;
  warningExplanation?: string;
}

export interface Recommendation {
  type: RecommendationType;
  listingId: string;
  listing: Listing;
  qualityAssessment: QualityAssessment;
  valueAssessment: ValueAssessment;
  riskAnalysis: RiskAnalysis;
  overallScore: number;
  whyRecommended: string[];
  whyNotCheapest?: string;
  facts: {
    sourceFacts: string[];
    derivedMetrics: string[];
    aiInterpretations: string[];
  };
}

export interface ProductGroup {
  canonicalProduct: CanonicalProduct;
  matchConfidence: number;
  matchType: MatchConfidenceType;
  listings: Listing[];
  recommendation?: Recommendation;
  allRecommendations: Recommendation[];
}

export interface UserPreferences {
  maxPrice?: number;
  minRating?: number;
  priority?: 'lowest_price' | 'best_value' | 'best_quality';
  preferredBrands?: string[];
  trustedPlatforms?: PlatformId[];
  avoidUnknownSellers?: boolean;
  requireFastDelivery?: boolean;
}

export interface ParsedQuery {
  rawQuery: string;
  category?: ProductCategory | string;
  brand?: string;
  productName: string;
  variant?: string;
  subVariant?: string;
  packForm?: string;
  targetQuantity?: number;
  targetUnit?: UnitType | string;
  maxBudget?: number;
  qualityRequirement?: 'budget' | 'good_quality' | 'premium' | 'best_value';
  extractedPreferences?: UserPreferences;
}
