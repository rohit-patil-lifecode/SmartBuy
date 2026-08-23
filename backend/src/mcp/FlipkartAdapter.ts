import { BaseCommerceMCPAdapter } from './BaseAdapter.js';
import { Listing, ParsedQuery, PlatformId, ReviewSnippet } from '../types/index.js';
import { searchListingsInPlatform, getSeedListingsForPlatform } from './catalogUtils.js';

export class FlipkartMCPAdapter extends BaseCommerceMCPAdapter {
  readonly platformId: PlatformId = 'flipkart';
  readonly platformName = 'Flipkart';
  readonly platformType = 'E-Commerce';
  readonly logoUrl = 'https://upload.wikimedia.org/wikipedia/en/thumb/7/7a/Flipkart_logo.svg/330px-Flipkart_logo.svg.png';

  getCapabilities(): string[] {
    return [
      'search_products',
      'get_product',
      'get_price',
      'get_reviews',
      'get_seller',
      'get_availability',
      'get_product_url',
    ];
  }

  async searchProducts(query: string, options?: { limit?: number; category?: string; parsedQuery?: ParsedQuery }): Promise<Listing[]> {
    await new Promise(r => setTimeout(r, 70 + Math.random() * 50));
    const results = searchListingsInPlatform('flipkart', query, options?.category, options?.parsedQuery);
    return options?.limit ? results.slice(0, options.limit) : results;
  }

  async getProduct(platformProductId: string): Promise<Listing | null> {
    const all = getSeedListingsForPlatform('flipkart');
    return all.find(l => l.platformProductId === platformProductId) || null;
  }

  async getReviews(platformProductId: string): Promise<ReviewSnippet[]> {
    const product = await this.getProduct(platformProductId);
    return product?.reviews || [];
  }

  async getAvailability(platformProductId: string, _pincode?: string): Promise<{ available: boolean; estimatedMinutes?: number }> {
    const product = await this.getProduct(platformProductId);
    return {
      available: product?.availability ?? false,
      estimatedMinutes: product?.estimatedDeliveryTimeMinutes ?? 1440,
    };
  }

  async getPrice(platformProductId: string): Promise<{ price: number; mrp: number; deliveryFee: number; platformFee: number } | null> {
    const product = await this.getProduct(platformProductId);
    if (!product) return null;
    return {
      price: product.price,
      mrp: product.mrp || product.price,
      deliveryFee: product.deliveryFee,
      platformFee: product.platformFee,
    };
  }
}
