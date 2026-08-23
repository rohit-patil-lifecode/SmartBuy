import { Listing, ParsedQuery, PlatformId, ReviewSnippet } from '../types/index.js';

export interface MCPCapability {
  name: string;
  supported: boolean;
  description: string;
}

export interface MCPPlatformMetadata {
  id: PlatformId;
  name: string;
  logo: string;
  type: 'E-Commerce' | 'Quick-Commerce' | 'Grocery' | 'Specialty';
  capabilities: string[];
  averageLatencyMs: number;
}

export abstract class BaseCommerceMCPAdapter {
  abstract readonly platformId: PlatformId;
  abstract readonly platformName: string;
  abstract readonly platformType: 'E-Commerce' | 'Quick-Commerce' | 'Grocery' | 'Specialty';
  abstract readonly logoUrl: string;

  abstract getCapabilities(): string[];

  abstract searchProducts(query: string, options?: { limit?: number; category?: string; parsedQuery?: ParsedQuery }): Promise<Listing[]>;

  abstract getProduct(platformProductId: string): Promise<Listing | null>;

  abstract getReviews(platformProductId: string): Promise<ReviewSnippet[]>;

  abstract getAvailability(platformProductId: string, pincode?: string): Promise<{ available: boolean; estimatedMinutes?: number }>;

  abstract getPrice(platformProductId: string): Promise<{ price: number; mrp: number; deliveryFee: number; platformFee: number } | null>;

  async checkHealth(): Promise<{ status: 'ONLINE' | 'DEGRADED' | 'OFFLINE'; latencyMs: number }> {
    const startTime = Date.now();
    try {
      await new Promise((r) => setTimeout(r, 10 + Math.random() * 30));
      return { status: 'ONLINE', latencyMs: Date.now() - startTime };
    } catch {
      return { status: 'OFFLINE', latencyMs: Date.now() - startTime };
    }
  }

  getMetadata(): MCPPlatformMetadata {
    return {
      id: this.platformId,
      name: this.platformName,
      logo: this.logoUrl,
      type: this.platformType,
      capabilities: this.getCapabilities(),
      averageLatencyMs: 45,
    };
  }
}
