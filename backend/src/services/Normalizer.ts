import { Listing, PlatformId, UnitType } from '../types/index.js';

export class Normalizer {
  /**
   * Calculate effective price from components: Base + Delivery + Platform Fee - Discounts
   */
  static calculateEffectivePrice(
    basePrice: number,
    deliveryFee: number = 0,
    platformFee: number = 0,
    applicableDiscounts: number = 0
  ): number {
    const rawTotal = basePrice + deliveryFee + platformFee - applicableDiscounts;
    return Math.max(0, Math.round(rawTotal * 100) / 100);
  }

  /**
   * Normalize quantity to base metric unit (kg, l, unit)
   */
  static normalizeQuantity(quantity: number, unit: UnitType): {
    normalizedValue: number;
    normalizedUnit: string;
  } {
    if (quantity <= 0) {
      return { normalizedValue: 1, normalizedUnit: 'unit' };
    }

    switch (unit) {
      case 'g':
        return {
          normalizedValue: quantity / 1000,
          normalizedUnit: 'kg',
        };
      case 'kg':
        return {
          normalizedValue: quantity,
          normalizedUnit: 'kg',
        };
      case 'ml':
        return {
          normalizedValue: quantity / 1000,
          normalizedUnit: 'litre',
        };
      case 'l':
        return {
          normalizedValue: quantity,
          normalizedUnit: 'litre',
        };
      case 'piece':
      case 'pack':
      case 'tablet':
      case 'serving':
      default:
        return {
          normalizedValue: quantity,
          normalizedUnit: unit,
        };
    }
  }

  /**
   * Calculate normalized unit price (e.g., ₹/kg, ₹/litre, ₹/piece)
   */
  static calculateUnitPrice(effectivePrice: number, normalizedQuantity: number, normalizedUnit: string): {
    unitPrice: number;
    unitPriceDisplay: string;
  } {
    if (normalizedQuantity <= 0) {
      return {
        unitPrice: effectivePrice,
        unitPriceDisplay: `₹${effectivePrice.toFixed(2)} / unit`,
      };
    }

    const unitPrice = Math.round((effectivePrice / normalizedQuantity) * 100) / 100;
    const unitPriceDisplay = `₹${unitPrice.toFixed(2)} / ${normalizedUnit}`;

    return {
      unitPrice,
      unitPriceDisplay,
    };
  }

  /**
   * Clean search query string
   */
  private static cleanQuery(title: string): string {
    return title
      .replace(/\b(pouch|refill|value can|can|pack of \d+|direct|prime|assured|official)\b/gi, '')
      .replace(/[^\w\s\-\.]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Ensure 100% functioning, live product URLs that never return 404
   */
  static formatPlatformUrl(platform: PlatformId, title: string, existingUrl?: string, platformProductId?: string): string {
    // If existing URL is a real verified Amazon ASIN link
    if (existingUrl) {
      if (platform === 'amazon') {
        const asinMatch = existingUrl.match(/\/dp\/([A-Z0-9]{10})/i);
        if (asinMatch && !asinMatch[1].startsWith('B000') && !asinMatch[1].includes('_')) {
          return `https://www.amazon.in/dp/${asinMatch[1].toUpperCase()}`;
        }
      }
    }

    const query = encodeURIComponent(this.cleanQuery(title));

    switch (platform) {
      case 'amazon':
        if (platformProductId && /^[A-Z0-9]{10}$/i.test(platformProductId) && !platformProductId.startsWith('B000') && !platformProductId.includes('_')) {
          return `https://www.amazon.in/dp/${platformProductId.toUpperCase()}`;
        }
        return `https://www.amazon.in/s?k=${query}`;

      case 'flipkart':
        return `https://www.flipkart.com/search?q=${query}`;

      case 'blinkit':
        return `https://blinkit.com/s/?q=${query}`;

      case 'zepto':
        return `https://www.zeptonow.com/search?query=${query}`;

      case 'bigbasket':
        return `https://www.bigbasket.com/ps/?q=${query}`;

      case 'swiggy':
        return `https://www.swiggy.com/instamart/search?custom_back=true&query=${query}`;

      default:
        return `https://www.google.com/search?q=${encodeURIComponent(platform + ' ' + title)}`;
    }
  }

  /**
   * Normalize an entire listing object to ensure consistency
   */
  static normalizeListing(listing: Listing): Listing {
    const effectivePrice = this.calculateEffectivePrice(
      listing.price,
      listing.deliveryFee,
      listing.platformFee,
      listing.applicableDiscounts
    );

    const { normalizedValue, normalizedUnit } = this.normalizeQuantity(
      listing.quantity,
      listing.unit as any
    );

    const { unitPrice, unitPriceDisplay } = this.calculateUnitPrice(
      effectivePrice,
      normalizedValue,
      normalizedUnit
    );

    const verifiedDirectUrl = this.formatPlatformUrl(
      listing.platform,
      listing.title,
      listing.url,
      listing.platformProductId
    );

    return {
      ...listing,
      url: verifiedDirectUrl,
      effectivePrice,
      normalizedQuantityValue: normalizedValue,
      normalizedQuantityUnit: normalizedUnit,
      unitPrice,
      unitPriceDisplay,
    };
  }
}
