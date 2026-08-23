import { CanonicalProduct, PlatformId, PlatformListing, RawListing } from '../types/index.js';

export class ProductMatcher {
  private static formatCurrency(amount: number): string {
    return '₹' + amount.toLocaleString('en-IN');
  }

  private static getPlatformName(platform: PlatformId): string {
    switch (platform) {
      case 'amazon': return 'Amazon';
      case 'flipkart': return 'Flipkart';
      case 'blinkit': return 'Blinkit';
      case 'zepto': return 'Zepto';
      case 'bigbasket': return 'BigBasket';
      case 'swiggy': return 'Swiggy Instamart';
      default: return platform;
    }
  }

  /**
   * Generates a deterministic grouping key for matching identical or highly similar products across platforms
   */
  private static generateGroupKey(listing: RawListing): string {
    const brand = (listing.brand || '').toLowerCase().trim();
    
    // Normalize spaces between digits and units (e.g. "128 gb" -> "128gb", "500 g" -> "500g", "4 l" -> "4l", "5 kg" -> "5kg")
    const title = listing.title
      .toLowerCase()
      .replace(/(\d+)\s*(kg|kilo|g|gm|l|ltr|litre|ml|gb|tb|piece|pcs|pack)/gi, '$1$2')
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Extract quantity and unit (e.g., 500g, 4l, 5kg, 128gb, 256gb)
    const qtyMatch = title.match(/(\d+(?:\.\d+)?)\s*(kg|g|gm|l|ltr|ml|gb|tb|piece|pcs|pack)/i);
    const qtyKey = qtyMatch ? `${qtyMatch[1]}${qtyMatch[2].toLowerCase()}` : `${listing.quantity || 1}${listing.unit || 'unit'}`;

    // Extract subvariant (e.g., front load, top load, black, ultramarine, grey, chocolate)
    let variantKey = '';
    if (title.includes('frontload') || title.includes('front load')) variantKey = 'frontload';
    else if (title.includes('topload') || title.includes('top load')) variantKey = 'topload';
    else if (title.includes('ultramarine')) variantKey = 'ultramarine';
    else if (title.includes('black')) variantKey = 'black';
    else if (title.includes('grey') || title.includes('gray')) variantKey = 'grey';
    else if (title.includes('blue')) variantKey = 'blue';

    // Model / key tokens (e.g., "iphone 16", "bournvita", "rin matic", "surf excel matic", "k380")
    const tokens = title
      .replace(/\b(apple|cadbury|mondelez|hul|hindustan|unilever|amazon|flipkart|blinkit|zepto|bigbasket|swiggy|pouch|refill|value|can|pack|bottle|bag|direct|prime|assured|official)\b/gi, '')
      .replace(/\b\d+(?:kg|g|gm|l|ltr|ml|gb|tb|pcs?|packs?)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .join('-');

    return `${brand}-${tokens}-${qtyKey}-${variantKey}`.toLowerCase().replace(/--+/g, '-').replace(/^-|-$/g, '');
  }

  /**
   * Group listings into CanonicalProducts, find lowest price, and sort
   */
  static groupAndCompare(rawListings: RawListing[]): CanonicalProduct[] {
    const groupsMap = new Map<string, RawListing[]>();

    for (const listing of rawListings) {
      const key = this.generateGroupKey(listing);
      if (!groupsMap.has(key)) {
        groupsMap.set(key, []);
      }
      groupsMap.get(key)!.push(listing);
    }

    const canonicalProducts: CanonicalProduct[] = [];

    for (const [groupKey, listings] of groupsMap.entries()) {
      if (listings.length === 0) continue;

      // Determine representative title & image (prefer highest review / verified listing)
      const primary = listings.reduce((best, curr) => (curr.reviewCount > best.reviewCount ? curr : best), listings[0]);

      // Calculate lowest price among available listings
      const validPrices = listings.filter(l => l.price > 0 && l.availability);
      const minPrice = validPrices.length > 0
        ? Math.min(...validPrices.map(l => l.price))
        : Math.min(...listings.map(l => l.price));

      // Find the lowest price platform
      const lowestListing = listings.find(l => l.price === minPrice) || listings[0];

      // Convert raw listings to PlatformListing
      const platformListings: PlatformListing[] = listings.map(l => ({
        platform: l.platform,
        platformName: this.getPlatformName(l.platform),
        platformProductId: l.platformProductId,
        title: l.title,
        brand: l.brand,
        variant: l.variant,
        imageUrl: l.imageUrl,
        productUrl: l.url,
        price: l.price,
        formattedPrice: this.formatCurrency(l.price),
        mrp: l.mrp,
        discountPercentage: l.discountPercentage,
        isLowest: l.price === minPrice,
        deliveryEstimate: l.deliveryEstimateDisplay,
        availability: l.availability,
        sellerName: l.seller?.name,
        checkedAt: l.lastCheckedAt || new Date().toISOString(),
      }));

      // Sort platform listings: lowest price first
      platformListings.sort((a, b) => (a.price || 999999) - (b.price || 999999));

      canonicalProducts.push({
        id: `canonical-${groupKey}`,
        title: primary.title,
        brand: primary.brand,
        variant: primary.variant,
        imageUrl: primary.imageUrl || 'https://m.media-amazon.com/images/I/61tJ0W9w4SL._SX679_.jpg',
        lowestPrice: minPrice,
        formattedLowestPrice: this.formatCurrency(minPrice),
        lowestPlatform: lowestListing.platform,
        checkedAt: new Date().toISOString(),
        listings: platformListings,
      });
    }

    // Sort products by lowest price ascending (Section 26)
    canonicalProducts.sort((a, b) => (a.lowestPrice || 0) - (b.lowestPrice || 0));

    return canonicalProducts;
  }
}
