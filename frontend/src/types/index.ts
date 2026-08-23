export type PlatformId = 'amazon' | 'flipkart' | 'blinkit' | 'zepto' | 'bigbasket' | 'swiggy';

export interface PlatformStatus {
  id: PlatformId;
  name: string;
  status: 'success' | 'failed' | 'searching';
  latencyMs?: number;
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
  title: string;
  brand?: string;
  variant?: string;
  imageUrl: string;
  lowestPrice: number;
  formattedLowestPrice: string;
  lowestPlatform: PlatformId;
  checkedAt: string;
  listings: PlatformListing[];
}

export interface SearchResponse {
  query: string;
  searchLatencyMs: number;
  totalPlatforms: number;
  platforms: PlatformStatus[];
  products: CanonicalProduct[];
  checkedAt: string;
}
