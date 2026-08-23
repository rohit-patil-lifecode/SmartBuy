import { ProductCategory } from '../types/index.js';

export interface QualityWeights {
  ratingQuality: number;       // e.g. 0.25
  reviewReliability: number;   // e.g. 0.20
  reviewSentiment: number;     // e.g. 0.15
  sellerQuality: number;       // e.g. 0.15
  brandReliability: number;    // e.g. 0.10
  specificationCompleteness: number; // e.g. 0.10
  returnComplaintSignals: number;    // e.g. 0.05
}

export interface RecommendationWeights {
  quality: number;             // e.g. 0.30
  priceValue: number;          // e.g. 0.25
  reviews: number;             // e.g. 0.15
  sellerReliability: number;   // e.g. 0.10
  brandReliability: number;    // e.g. 0.10
  availability: number;        // e.g. 0.05
  userPreferences: number;     // e.g. 0.05
}

export const DEFAULT_QUALITY_WEIGHTS: Record<ProductCategory, QualityWeights> = {
  'Groceries & Staples': {
    ratingQuality: 0.25,
    reviewReliability: 0.20,
    reviewSentiment: 0.20,
    sellerQuality: 0.10,
    brandReliability: 0.15,
    specificationCompleteness: 0.05,
    returnComplaintSignals: 0.05,
  },
  'Electronics & Peripherals': {
    ratingQuality: 0.20,
    reviewReliability: 0.20,
    reviewSentiment: 0.20,
    sellerQuality: 0.15,
    brandReliability: 0.10,
    specificationCompleteness: 0.10,
    returnComplaintSignals: 0.05,
  },
  'Personal Care & Supplements': {
    ratingQuality: 0.25,
    reviewReliability: 0.25,
    reviewSentiment: 0.15,
    sellerQuality: 0.15,
    brandReliability: 0.10,
    specificationCompleteness: 0.05,
    returnComplaintSignals: 0.05,
  },
  'Smartphones & Gadgets': {
    ratingQuality: 0.20,
    reviewReliability: 0.20,
    reviewSentiment: 0.15,
    sellerQuality: 0.20,
    brandReliability: 0.10,
    specificationCompleteness: 0.10,
    returnComplaintSignals: 0.05,
  },
  'Home & Kitchen': {
    ratingQuality: 0.25,
    reviewReliability: 0.20,
    reviewSentiment: 0.20,
    sellerQuality: 0.15,
    brandReliability: 0.10,
    specificationCompleteness: 0.05,
    returnComplaintSignals: 0.05,
  },
  'General': {
    ratingQuality: 0.25,
    reviewReliability: 0.20,
    reviewSentiment: 0.15,
    sellerQuality: 0.15,
    brandReliability: 0.10,
    specificationCompleteness: 0.10,
    returnComplaintSignals: 0.05,
  }
};

export const DEFAULT_RECOMMENDATION_WEIGHTS: RecommendationWeights = {
  quality: 0.30,
  priceValue: 0.25,
  reviews: 0.15,
  sellerReliability: 0.10,
  brandReliability: 0.10,
  availability: 0.05,
  userPreferences: 0.05,
};

export const APP_CONFIG = {
  PORT: process.env.PORT ? parseInt(process.env.PORT) : 4000,
  MCP_TIMEOUT_MS: 3500,
  CACHE_TTL_METADATA_SEC: 3600,
  CACHE_TTL_REVIEWS_SEC: 900,
  CACHE_TTL_PRICES_SEC: 300,
  CACHE_TTL_AVAILABILITY_SEC: 120,
  
  // Entity Match Thresholds
  MATCH_CONFIDENCE_EXACT: 0.95,
  MATCH_CONFIDENCE_VARIANT: 0.80,
  MATCH_CONFIDENCE_COMPARABLE: 0.60,
  
  // Risk Detection Thresholds
  SUSPICIOUS_PRICE_DISCOUNT_BENCHMARK: 0.45, // 45%+ below median without high reputation
  LOW_QUALITY_RATING_THRESHOLD: 3.5,
  HIGH_ONE_STAR_PERCENTAGE_THRESHOLD: 25,     // 25%+ 1-star reviews
  MIN_REVIEWS_FOR_HIGH_CONFIDENCE: 200,
};
