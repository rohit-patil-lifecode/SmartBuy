import test from 'node:test';
import assert from 'node:assert';
import { ProductMatcher } from '../src/services/ProductMatcher.js';
import { RawListing } from '../src/types/index.js';

test('ProductMatcher: groups identical products, calculates lowest price, and sets isLowest flag', () => {
  const listings: RawListing[] = [
    {
      id: 'list-1',
      productId: 'prod-iphone',
      platform: 'amazon',
      platformProductId: 'B0DBL77F58',
      title: 'Apple iPhone 16 (128 GB) - Black',
      brand: 'Apple',
      category: 'Smartphones',
      price: 69999,
      effectivePrice: 69999,
      deliveryFee: 0,
      platformFee: 0,
      applicableDiscounts: 0,
      quantity: 1,
      unit: 'piece',
      rating: 4.7,
      reviewCount: 4500,
      availability: true,
      estimatedDeliveryTimeMinutes: 720,
      deliveryEstimateDisplay: 'Today by 9 PM',
      seller: { id: 's1', name: 'Appario Retail', rating: 4.9, reviewCount: 300000, isVerified: true },
      url: 'https://www.amazon.in/dp/B0DBL77F58',
      imageUrl: 'https://m.media-amazon.com/images/I/71zFRCcMS2L._SX679_.jpg',
      lastCheckedAt: new Date().toISOString(),
    },
    {
      id: 'list-2',
      productId: 'prod-iphone',
      platform: 'flipkart',
      platformProductId: 'FLIP_IPH16_128',
      title: 'Apple iPhone 16 (128 GB, Black)',
      brand: 'Apple',
      category: 'Smartphones',
      price: 68499,
      effectivePrice: 68499,
      deliveryFee: 0,
      platformFee: 0,
      applicableDiscounts: 0,
      quantity: 1,
      unit: 'piece',
      rating: 4.7,
      reviewCount: 6200,
      availability: true,
      estimatedDeliveryTimeMinutes: 1440,
      deliveryEstimateDisplay: 'Tomorrow',
      seller: { id: 's2', name: 'IndiFlash Electronics', rating: 4.9, reviewCount: 88000, isVerified: true },
      url: 'https://www.flipkart.com/apple-iphone-16-128-gb/p/itm8912408916',
      imageUrl: 'https://m.media-amazon.com/images/I/71zFRCcMS2L._SX679_.jpg',
      lastCheckedAt: new Date().toISOString(),
    },
    {
      id: 'list-3',
      productId: 'prod-iphone',
      platform: 'zepto',
      platformProductId: 'ZEP_IPH16_128',
      title: 'iPhone 16 128GB Black',
      brand: 'Apple',
      category: 'Smartphones',
      price: 69299,
      effectivePrice: 69299,
      deliveryFee: 0,
      platformFee: 0,
      applicableDiscounts: 0,
      quantity: 1,
      unit: 'piece',
      rating: 4.6,
      reviewCount: 1200,
      availability: true,
      estimatedDeliveryTimeMinutes: 10,
      deliveryEstimateDisplay: '10 mins',
      seller: { id: 's3', name: 'Zepto Electronics Hub', rating: 4.8, reviewCount: 25000, isVerified: true },
      url: 'https://www.zeptonow.com/pn/iphone-16-128gb-black/pvid/892104',
      imageUrl: 'https://m.media-amazon.com/images/I/71zFRCcMS2L._SX679_.jpg',
      lastCheckedAt: new Date().toISOString(),
    }
  ];

  const products = ProductMatcher.groupAndCompare(listings);

  assert.strictEqual(products.length, 1, 'Should group into 1 canonical product');
  const iphone = products[0];
  assert.strictEqual(iphone.lowestPrice, 68499, 'Lowest price should be 68499');
  assert.strictEqual(iphone.lowestPlatform, 'flipkart', 'Lowest platform should be Flipkart');
  assert.strictEqual(iphone.formattedLowestPrice, '₹68,499', 'Formatted price should be ₹68,499');

  const flipkartListing = iphone.listings.find(l => l.platform === 'flipkart');
  assert.strictEqual(flipkartListing?.isLowest, true, 'Flipkart listing should be flagged isLowest: true');

  const amazonListing = iphone.listings.find(l => l.platform === 'amazon');
  assert.strictEqual(amazonListing?.isLowest, false, 'Amazon listing should be isLowest: false');
});

test('ProductMatcher: sorts canonical products by lowest price ascending', () => {
  const listings: RawListing[] = [
    {
      id: 'list-expensive',
      productId: 'prod-iphone',
      platform: 'amazon',
      platformProductId: 'ASIN_1',
      title: 'Apple iPhone 16 128GB Black',
      brand: 'Apple',
      category: 'Smartphones',
      price: 69999,
      effectivePrice: 69999,
      deliveryFee: 0,
      platformFee: 0,
      applicableDiscounts: 0,
      quantity: 1,
      unit: 'piece',
      rating: 4.7,
      reviewCount: 100,
      availability: true,
      estimatedDeliveryTimeMinutes: 720,
      deliveryEstimateDisplay: 'Today',
      seller: { id: 's1', name: 'Seller', rating: 4.8, reviewCount: 100, isVerified: true },
      url: 'https://www.amazon.in/dp/B0DBL77F58',
      imageUrl: 'https://m.media-amazon.com/images/I/71zFRCcMS2L._SX679_.jpg',
      lastCheckedAt: new Date().toISOString(),
    },
    {
      id: 'list-cheap',
      productId: 'prod-bournvita',
      platform: 'amazon',
      platformProductId: 'ASIN_2',
      title: 'Cadbury Bournvita Chocolate Drink 500g',
      brand: 'Cadbury Bournvita',
      category: 'Groceries',
      price: 242,
      effectivePrice: 242,
      deliveryFee: 0,
      platformFee: 0,
      applicableDiscounts: 0,
      quantity: 500,
      unit: 'g',
      rating: 4.5,
      reviewCount: 100,
      availability: true,
      estimatedDeliveryTimeMinutes: 720,
      deliveryEstimateDisplay: 'Today',
      seller: { id: 's2', name: 'Seller', rating: 4.8, reviewCount: 100, isVerified: true },
      url: 'https://www.amazon.in/dp/B0B28W37XP',
      imageUrl: 'https://m.media-amazon.com/images/I/61N+Vq7i1uL._SX679_.jpg',
      lastCheckedAt: new Date().toISOString(),
    }
  ];

  const products = ProductMatcher.groupAndCompare(listings);

  assert.strictEqual(products.length, 2);
  assert.strictEqual(products[0].lowestPrice, 242, 'Cheapest product (Bournvita ₹242) should be first');
  assert.strictEqual(products[1].lowestPrice, 69999, 'iPhone (₹69,999) should be second');
});
