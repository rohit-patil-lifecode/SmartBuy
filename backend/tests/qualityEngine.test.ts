import test from 'node:test';
import assert from 'node:assert';
import { QualityEngine } from '../src/services/QualityEngine.js';
import { RiskDetector } from '../src/services/RiskDetector.js';
import { Listing } from '../src/types/index.js';

const mockGoodListing: Listing = {
  id: 'list-good-1',
  productId: 'prod-1',
  platform: 'flipkart',
  platformProductId: 'FLIP_1',
  title: 'Logitech K380 Wireless Keyboard',
  brand: 'Logitech',
  category: 'Electronics & Peripherals',
  price: 2499,
  mrp: 3195,
  discountPercentage: 22,
  deliveryFee: 0,
  platformFee: 0,
  applicableDiscounts: 0,
  effectivePrice: 2499,
  quantity: 1,
  unit: 'piece',
  normalizedQuantityValue: 1,
  normalizedQuantityUnit: 'piece',
  unitPrice: 2499,
  unitPriceDisplay: '₹2499 / piece',
  rating: 4.6,
  reviewCount: 10800,
  oneStarPercentage: 3,
  fiveStarPercentage: 79,
  availability: true,
  deliveryEstimateDisplay: 'Tomorrow',
  seller: {
    id: 'seller-retailnet',
    name: 'RetailNet',
    rating: 4.8,
    reviewCount: 120000,
    isVerified: true,
    fulfillmentBadge: 'Flipkart Assured',
    complaintRatePercentage: 0.9,
    yearsOnPlatform: 8,
  },
  url: 'https://flipkart.com',
  imageUrl: '',
  specifications: { bluetooth: 'true', battery: '24m' },
  reviews: [
    {
      id: 'r1',
      rating: 5,
      title: 'Amazing quality',
      comment: 'Super quiet tactile keys',
      verifiedPurchase: true,
      sentiment: 'positive',
      themes: ['durability', 'switching'],
      date: '2026-08-01',
    }
  ],
  lastCheckedAt: new Date().toISOString(),
  cacheAgeSeconds: 100,
};

const mockLowQualityListing: Listing = {
  ...mockGoodListing,
  id: 'list-bad-1',
  title: 'Brand XYZ Cheap Keyboard',
  brand: 'Brand XYZ',
  price: 1499,
  effectivePrice: 1499,
  rating: 3.2,
  reviewCount: 218,
  oneStarPercentage: 41,
  seller: {
    id: 'seller-bad',
    name: 'Dropshipper Unverified',
    rating: 3.0,
    reviewCount: 90,
    isVerified: false,
    complaintRatePercentage: 18.0,
    yearsOnPlatform: 0.3,
  },
  reviews: [
    {
      id: 'r2',
      rating: 1,
      title: 'Stopped working',
      comment: 'Keys stopped working in 2 weeks',
      verifiedPurchase: true,
      sentiment: 'negative',
      themes: ['stopped_working', 'fake'],
      date: '2026-08-01',
    }
  ]
};

test('QualityEngine: scores high quality product > 85', () => {
  const assessment = QualityEngine.assessQuality(mockGoodListing);
  assert.ok(assessment.qualityScore >= 85, `Expected quality score >= 85, got ${assessment.qualityScore}`);
});

test('QualityEngine: penalizes low quality listing < 60', () => {
  const assessment = QualityEngine.assessQuality(mockLowQualityListing);
  assert.ok(assessment.qualityScore < 60, `Expected quality score < 60, got ${assessment.qualityScore}`);
});

test('RiskDetector: detects low quality and sets risk warning', () => {
  const assessment = QualityEngine.assessQuality(mockLowQualityListing);
  const risk = RiskDetector.analyzeRisk(mockLowQualityListing, assessment, 2500);
  assert.strictEqual(risk.isLowQuality, true);
  assert.ok(risk.riskSeverity === 'HIGH' || risk.riskSeverity === 'MEDIUM');
});
