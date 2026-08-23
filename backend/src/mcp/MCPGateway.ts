import { BaseCommerceMCPAdapter, MCPPlatformMetadata } from './BaseAdapter.js';
import { AmazonMCPAdapter } from './AmazonAdapter.js';
import { FlipkartMCPAdapter } from './FlipkartAdapter.js';
import { BlinkitMCPAdapter } from './BlinkitAdapter.js';
import { ZeptoMCPAdapter } from './ZeptoAdapter.js';
import { BigBasketMCPAdapter } from './BigBasketAdapter.js';
import { SwiggyInstamartMCPAdapter } from './SwiggyAdapter.js';
import { Listing, ParsedQuery, PlatformId, PlatformStatus } from '../types/index.js';
import { APP_CONFIG } from '../config/index.js';

interface CacheEntry<T> {
  data: T;
  cachedAt: number;
  ttlSeconds: number;
}

export class MCPGateway {
  private adapters: Map<PlatformId, BaseCommerceMCPAdapter> = new Map();
  private cache: Map<string, CacheEntry<any>> = new Map();

  constructor() {
    this.registerAdapter(new AmazonMCPAdapter());
    this.registerAdapter(new FlipkartMCPAdapter());
    this.registerAdapter(new BlinkitMCPAdapter());
    this.registerAdapter(new ZeptoMCPAdapter());
    this.registerAdapter(new BigBasketMCPAdapter());
    this.registerAdapter(new SwiggyInstamartMCPAdapter());
  }

  registerAdapter(adapter: BaseCommerceMCPAdapter) {
    this.adapters.set(adapter.platformId, adapter);
  }

  getAdapter(platformId: PlatformId): BaseCommerceMCPAdapter | undefined {
    return this.adapters.get(platformId);
  }

  getAllPlatforms(): MCPPlatformMetadata[] {
    return Array.from(this.adapters.values()).map(adapter => adapter.getMetadata());
  }

  async getPlatformsStatus(): Promise<PlatformStatus[]> {
    const statuses: PlatformStatus[] = [];
    for (const [id, adapter] of this.adapters.entries()) {
      const health = await adapter.checkHealth();
      statuses.push({
        id,
        name: adapter.platformName,
        logo: adapter.logoUrl,
        type: adapter.platformType,
        status: health.status === 'ONLINE' ? 'success' : 'failed',
        latencyMs: health.latencyMs,
        capabilities: adapter.getCapabilities(),
        lastChecked: new Date().toISOString(),
      });
    }
    return statuses;
  }

  /**
   * Concurrently search across specified platforms with individual timeouts and error isolation.
   */
  async searchMultiPlatform(
    query: string,
    targetPlatforms?: PlatformId[],
    options?: { category?: string; limit?: number; parsedQuery?: ParsedQuery }
  ): Promise<{
    listings: Listing[];
    successfulPlatforms: PlatformId[];
    failedPlatforms: { platform: PlatformId; reason: string }[];
  }> {
    const platformsToSearch = targetPlatforms && targetPlatforms.length > 0
      ? targetPlatforms
      : Array.from(this.adapters.keys());

    const cacheKey = `search:${query.toLowerCase().trim()}:${(targetPlatforms || []).sort().join(',')}:${options?.category || ''}:${options?.parsedQuery?.targetQuantity || ''}`;
    const cached = this.getFromCache<Listing[]>(cacheKey);
    if (cached) {
      return {
        listings: cached,
        successfulPlatforms: platformsToSearch,
        failedPlatforms: [],
      };
    }

    const successfulPlatforms: PlatformId[] = [];
    const failedPlatforms: { platform: PlatformId; reason: string }[] = [];
    const allListings: Listing[] = [];

    // Run parallel searches with Promise.allSettled and timeouts
    const searchPromises = platformsToSearch.map(async (platformId) => {
      const adapter = this.adapters.get(platformId);
      if (!adapter) {
        throw new Error(`MCP Adapter for ${platformId} not found`);
      }

      return Promise.race([
        adapter.searchProducts(query, options),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Search on ${platformId} timed out after ${APP_CONFIG.MCP_TIMEOUT_MS}ms`)), APP_CONFIG.MCP_TIMEOUT_MS)
        )
      ]);
    });

    const results = await Promise.allSettled(searchPromises);

    results.forEach((result, index) => {
      const platformId = platformsToSearch[index];
      if (result.status === 'fulfilled') {
        successfulPlatforms.push(platformId);
        allListings.push(...result.value);
      } else {
        failedPlatforms.push({
          platform: platformId,
          reason: result.reason?.message || 'Unknown provider error',
        });
      }
    });

    if (allListings.length > 0) {
      this.setCache(cacheKey, allListings, APP_CONFIG.CACHE_TTL_PRICES_SEC);
    }

    return {
      listings: allListings,
      successfulPlatforms,
      failedPlatforms,
    };
  }

  private getFromCache<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (now - entry.cachedAt > entry.ttlSeconds * 1000) {
      this.cache.delete(key);
      return null;
    }
    return entry.data as T;
  }

  private setCache<T>(key: string, data: T, ttlSeconds: number) {
    this.cache.set(key, {
      data,
      cachedAt: Date.now(),
      ttlSeconds,
    });
  }
}
