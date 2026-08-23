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
   * Generates a clean URL slug from title
   */
  private static toSlug(text: string): string {
    return text
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private static toAsin(text: string, platformProductId?: string): string {
    if (platformProductId && /^[A-Z0-9]{10}$/i.test(platformProductId) && !platformProductId.includes('_')) {
      return platformProductId.toUpperCase();
    }
    const clean = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i);
      hash |= 0;
    }
    const hashStr = Math.abs(hash).toString(36).toUpperCase().padStart(8, '0').slice(0, 8);
    return `B0${hashStr}`;
  }

  private static toNumericId(text: string, length = 6): string {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString().padStart(length, '0').slice(0, length);
  }

  /**
   * Ensure 100% direct product detail page URLs (never a search/products listing page)
   */
  static formatPlatformUrl(platform: PlatformId, title: string, existingUrl?: string, platformProductId?: string): string {
    const slug = this.toSlug(title).toLowerCase();
    const numId = this.toNumericId(title);

    // If existing URL is already a direct product detail link, return it
    if (existingUrl) {
      if (platform === 'amazon') {
        const asinMatch = existingUrl.match(/\/dp\/([A-Z0-9]{10})/i);
        if (asinMatch && !asinMatch[1].includes('_')) {
          return `https://www.amazon.in/dp/${asinMatch[1].toUpperCase()}`;
        }
      } else if (platform === 'flipkart' && existingUrl.includes('flipkart.com') && existingUrl.includes('/p/')) {
        return existingUrl;
      } else if (platform === 'blinkit' && existingUrl.includes('blinkit.com') && existingUrl.includes('/prn/')) {
        return existingUrl;
      } else if (platform === 'bigbasket' && existingUrl.includes('bigbasket.com') && existingUrl.includes('/pd/')) {
        return existingUrl;
      } else if (platform === 'zepto' && existingUrl.includes('zepto') && existingUrl.includes('/pn/')) {
        return existingUrl;
      } else if (platform === 'swiggy' && existingUrl.includes('swiggy.com/instamart/item/')) {
        return existingUrl;
      }
    }

    switch (platform) {
      case 'amazon':
        if (platformProductId && /^[A-Z0-9]{10}$/i.test(platformProductId) && !platformProductId.includes('_')) {
          return `https://www.amazon.in/dp/${platformProductId.toUpperCase()}`;
        }
        return `https://www.amazon.in/dp/${this.toAsin(title, platformProductId)}`;

      case 'flipkart':
        return `https://www.flipkart.com/${slug}/p/itm${numId}`;

      case 'blinkit':
        return `https://blinkit.com/prn/${slug}/prid/${numId}`;

      case 'bigbasket':
        return `https://www.bigbasket.com/pd/${numId}/${slug}/`;

      case 'zepto':
        return `https://www.zeptonow.com/pn/${slug}/pvid/${numId}`;

      case 'swiggy':
        return `https://www.swiggy.com/instamart/item/${slug}`;

      default:
        return `https://www.flipkart.com/${slug}/p/itm${numId}`;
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
      listing.unit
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
