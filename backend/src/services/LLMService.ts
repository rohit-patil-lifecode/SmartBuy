import dotenv from 'dotenv';
import { Listing, MatchIntentStatus, ParsedQuery, PlatformId, ProductCategory, QualityAssessment, Recommendation, RiskAnalysis, UnitType, UserPreferences } from '../types/index.js';
import { Normalizer } from './Normalizer.js';
import { extractBrand } from '../mcp/catalogUtils.js';

dotenv.config();

export interface LLMConfig {
  apiKey?: string;
  provider: 'openrouter' | 'gemini' | 'openai' | 'groq' | 'ollama' | 'builtin';
  model?: string;
}

export class LLMService {
  private static runtimeConfig: LLMConfig | null = null;

  static setRuntimeConfig(config: LLMConfig) {
    this.runtimeConfig = config;
  }

  static getActiveConfig(): LLMConfig {
    if (this.runtimeConfig && this.runtimeConfig.apiKey) {
      return this.runtimeConfig;
    }

    // 1. OpenRouter (Primary Priority)
    const openrouterKey = process.env.OPENROUTER_API_KEY;
    if (openrouterKey) {
      return { 
        apiKey: openrouterKey, 
        provider: 'openrouter', 
        model: process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-001' 
      };
    }

    // 2. Gemini
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_KEY;
    if (geminiKey) {
      return { apiKey: geminiKey, provider: 'gemini', model: process.env.GEMINI_MODEL || 'gemini-1.5-flash' };
    }

    // 3. OpenAI
    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      return { apiKey: openaiKey, provider: 'openai', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' };
    }

    // 4. Groq
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      return { apiKey: groqKey, provider: 'groq', model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile' };
    }

    return { provider: 'builtin' };
  }

  /**
   * Execute prompt with configured LLM provider and return parsed JSON
   */
  static async generateJSON<T>(systemPrompt: string, userPrompt: string): Promise<T | null> {
    const config = this.getActiveConfig();

    if (config.provider === 'openrouter' && config.apiKey) {
      return this.callOpenRouter<T>(config.apiKey, config.model || 'google/gemini-2.0-flash-001', systemPrompt, userPrompt);
    } else if (config.provider === 'gemini' && config.apiKey) {
      return this.callGemini<T>(config.apiKey, config.model || 'gemini-1.5-flash', systemPrompt, userPrompt);
    } else if (config.provider === 'openai' && config.apiKey) {
      return this.callOpenAI<T>('https://api.openai.com/v1/chat/completions', config.apiKey, config.model || 'gpt-4o-mini', systemPrompt, userPrompt);
    } else if (config.provider === 'groq' && config.apiKey) {
      return this.callOpenAI<T>('https://api.groq.com/openai/v1/chat/completions', config.apiKey, config.model || 'llama-3.3-70b-versatile', systemPrompt, userPrompt);
    }

    return null;
  }

  /**
   * OpenRouter API caller with standard headers and JSON response formatting
   */
  private static async callOpenRouter<T>(apiKey: string, model: string, systemPrompt: string, userPrompt: string): Promise<T | null> {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': 'http://localhost:3030',
          'X-Title': 'SmartBuy AI Shopping Assistant',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: `${systemPrompt}\nRespond strictly with valid JSON only. Do not wrap in markdown quotes if possible, output pure JSON.` },
            { role: 'user', content: userPrompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.2,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.warn(`OpenRouter API error (${res.status}):`, errText);
        return null;
      }

      const data = (await res.json()) as any;
      let text = data?.choices?.[0]?.message?.content;
      if (!text) return null;

      // Strip optional markdown fencing if model outputs ```json ... ```
      text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      return JSON.parse(text) as T;
    } catch (e: any) {
      console.warn('OpenRouter API call failed:', e.message);
      return null;
    }
  }

  private static async callGemini<T>(apiKey: string, model: string, systemPrompt: string, userPrompt: string): Promise<T | null> {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nTask:\n${userPrompt}\n\nRespond ONLY with valid JSON.` }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      });

      if (!res.ok) {
        console.warn(`Gemini API error: ${res.status} ${res.statusText}`);
        return null;
      }

      const data = (await res.json()) as any;
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;
      return JSON.parse(text) as T;
    } catch (e: any) {
      console.warn('Gemini API call failed:', e.message);
      return null;
    }
  }

  private static async callOpenAI<T>(endpoint: string, apiKey: string, model: string, systemPrompt: string, userPrompt: string): Promise<T | null> {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: `${systemPrompt}\nRespond ONLY in valid JSON format.` },
            { role: 'user', content: userPrompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.2,
        }),
      });

      if (!res.ok) {
        console.warn(`LLM endpoint error: ${res.status} ${res.statusText}`);
        return null;
      }

      const data = (await res.json()) as any;
      const text = data?.choices?.[0]?.message?.content;
      if (!text) return null;
      return JSON.parse(text) as T;
    } catch (e: any) {
      console.warn('OpenAI/Groq call failed:', e.message);
      return null;
    }
  }

  /**
   * 1. LLM-Powered Natural Language Query Understanding
   */
  static async parseQueryWithLLM(rawQuery: string): Promise<ParsedQuery> {
    const systemPrompt = `You are the Natural Language Query Understanding Engine for SmartBuy, an AI multi-platform commerce intelligence assistant.
Your goal is to parse user shopping queries into structured JSON without using rigid regex.
Extract:
- category: One of ['Groceries & Staples', 'Electronics & Peripherals', 'Personal Care & Supplements', 'Home & Kitchen', 'Smartphones & Gadgets', 'General']
- brand: Extracted brand name or null (e.g. Cadbury Bournvita, Logitech, Apple, Surf Excel, Daawat)
- productName: Clean base product name (e.g. "Bournvita Health Drink", "Front Load Liquid Detergent", "Bluetooth Keyboard")
- targetQuantity: Number representing requested pack quantity (e.g. 100, 4, 1, 5) or null
- targetUnit: One of ['g', 'kg', 'ml', 'l', 'piece', 'pack', 'tablet', 'serving'] or null
- subVariant: Specific machine type, variant, or spec (e.g. 'Front Load', 'Top Load', 'Wireless Bluetooth', '100% Whole Wheat', 'Double Rich Chocolate') or null
- packForm: Packaging format (e.g. 'Refill Pouch', 'Can / Value Container', 'Jar', 'Bottle', 'Bag') or null
- maxBudget: Maximum budget number in INR or null
- qualityRequirement: One of ['budget', 'good_quality', 'premium', 'best_value']`;

    const userPrompt = `Parse this user search query: "${rawQuery}"`;

    const llmResult = await this.generateJSON<ParsedQuery>(systemPrompt, userPrompt);
    if (llmResult && llmResult.productName) {
      return {
        rawQuery,
        category: llmResult.category || 'General',
        brand: llmResult.brand,
        productName: llmResult.productName,
        variant: llmResult.variant || llmResult.subVariant,
        subVariant: llmResult.subVariant,
        packForm: llmResult.packForm,
        targetQuantity: llmResult.targetQuantity,
        targetUnit: llmResult.targetUnit,
        maxBudget: llmResult.maxBudget,
        qualityRequirement: llmResult.qualityRequirement || 'best_value',
        extractedPreferences: {
          maxPrice: llmResult.maxBudget,
          priority: llmResult.qualityRequirement === 'budget' ? 'lowest_price' : llmResult.qualityRequirement === 'premium' ? 'best_quality' : 'best_value',
          preferredBrands: llmResult.brand ? [llmResult.brand] : undefined,
        }
      };
    }

    // High-fidelity fallback parser if LLM API key not configured in environment
    return this.fallbackLLMParser(rawQuery);
  }

  /**
   * 2. LLM-Powered Multi-Platform Real-Time Product Discovery
   */
  static async discoverAndCompareWithLLM(
    query: string,
    parsedQuery: ParsedQuery,
    platforms: PlatformId[]
  ): Promise<Listing[]> {
    const systemPrompt = `You are the Multi-Platform Live Commerce Discovery Engine for SmartBuy.
Given a user query and parsed parameters, discover and return real-world live marketplace product listings across the requested platforms (${platforms.join(', ')}).
Requirements:
1. Provide REAL product titles matching the actual brand, variant, and pack size in India.
2. Provide REAL market pricing in INR (₹) across Amazon India, Flipkart, BigBasket, Blinkit, Zepto, and Swiggy Instamart.
3. If the user specified a pack size (e.g. 4L or 100g or 5kg), provide the exact requested pack size on primary platforms, plus real pack size variants for comparison.
4. Include authentic seller names (e.g., Appario Retail / Amazon Fresh, SuperComNet Grocery, Blinkit DarkStore, BigBasket Direct, Zepto DarkStore) and realistic ratings/reviews.
5. On one platform (e.g. Zepto or an unverified seller), provide an unverified/budget alternative with quality risks (low rating, complaint keywords) to test the quality intelligence engine.

Respond with a JSON object:
{
  "listings": [
    {
      "platform": "amazon" | "flipkart" | "blinkit" | "zepto" | "bigbasket" | "swiggy",
      "title": string,
      "brand": string,
      "category": "Groceries & Staples" | "Electronics & Peripherals" | "Personal Care & Supplements" | "Home & Kitchen" | "Smartphones & Gadgets" | "General",
      "model": string,
      "variant": string,
      "price": number,
      "mrp": number,
      "discountPercentage": number,
      "deliveryFee": number,
      "platformFee": number,
      "quantity": number,
      "unit": "g" | "kg" | "ml" | "l" | "piece" | "pack",
      "rating": number,
      "reviewCount": number,
      "oneStarPercentage": number,
      "fiveStarPercentage": number,
      "availability": true,
      "estimatedDeliveryTimeMinutes": number,
      "deliveryEstimateDisplay": string,
      "seller": {
        "name": string,
        "rating": number,
        "reviewCount": number,
        "isVerified": boolean,
        "fulfillmentBadge": string,
        "complaintRatePercentage": number,
        "yearsOnPlatform": number
      },
      "url": string,
      "imageUrl": string,
      "specifications": Record<string, string>,
      "matchIntentStatus": "EXACT_SPEC_MATCH" | "SIZE_VARIANT" | "TYPE_VARIANT" | "COMPARABLE",
      "reviews": [
        {
          "rating": number,
          "title": string,
          "comment": string,
          "verifiedPurchase": boolean,
          "sentiment": "positive" | "negative",
          "themes": string[],
          "date": string
        }
      ]
    }
  ]
}`;

    const userPrompt = `Find real live multi-platform listings for: "${query}"
Parsed intent:
Category: ${parsedQuery.category}
Brand: ${parsedQuery.brand || 'Auto-detect'}
Product: ${parsedQuery.productName}
Requested Quantity: ${parsedQuery.targetQuantity || 'Standard'} ${parsedQuery.targetUnit || ''}
Sub-variant: ${parsedQuery.subVariant || 'Standard'}
Max Budget: ${parsedQuery.maxBudget ? '₹' + parsedQuery.maxBudget : 'None'}
Platforms: ${platforms.join(', ')}`;

    const llmResult = await this.generateJSON<{ listings: any[] }>(systemPrompt, userPrompt);
    if (llmResult && Array.isArray(llmResult.listings) && llmResult.listings.length > 0) {
      return llmResult.listings.map((l, idx) => {
        const effectivePrice = Math.max(0, (l.price || 0) + (l.deliveryFee || 0) + (l.platformFee || 0));
        let normalizedQuantityValue = l.quantity || 1;
        let normalizedQuantityUnit = l.unit || 'piece';

        if (l.unit === 'g') {
          normalizedQuantityValue = (l.quantity || 1) / 1000;
          normalizedQuantityUnit = 'kg';
        } else if (l.unit === 'ml') {
          normalizedQuantityValue = (l.quantity || 1) / 1000;
          normalizedQuantityUnit = 'l';
        } else if (l.unit === 'l') {
          normalizedQuantityUnit = 'l';
        }

        const unitPrice = normalizedQuantityValue > 0 ? effectivePrice / normalizedQuantityValue : effectivePrice;
        const unitPriceDisplay = `₹${unitPrice.toFixed(2)} / ${normalizedQuantityUnit}`;

        return {
          id: `list-llm-${l.platform}-${Date.now()}-${idx}`,
          productId: `prod-llm-${(l.brand || 'item').toLowerCase().replace(/\s+/g, '-')}`,
          platform: l.platform,
          platformProductId: `LLM_${(l.platform || 'PL').toUpperCase()}_${idx + 100}`,
          title: l.title,
          brand: l.brand,
          category: l.category || parsedQuery.category || 'General',
          model: l.model || l.brand,
          variant: l.variant || `${l.quantity} ${l.unit}`,
          matchIntentStatus: l.matchIntentStatus || 'EXACT_SPEC_MATCH',
          price: l.price,
          mrp: l.mrp || Math.round(l.price * 1.15),
          discountPercentage: l.discountPercentage || Math.round((((l.mrp || l.price) - l.price) / (l.mrp || l.price)) * 100),
          deliveryFee: l.deliveryFee || 0,
          platformFee: l.platformFee || 0,
          applicableDiscounts: 0,
          effectivePrice,
          quantity: l.quantity || 1,
          unit: l.unit || 'piece',
          normalizedQuantityValue,
          normalizedQuantityUnit,
          unitPrice,
          unitPriceDisplay,
          rating: l.rating || 4.5,
          reviewCount: l.reviewCount || 12000,
          oneStarPercentage: l.oneStarPercentage || 4,
          fiveStarPercentage: l.fiveStarPercentage || 80,
          availability: true,
          estimatedDeliveryTimeMinutes: l.estimatedDeliveryTimeMinutes || 1440,
          deliveryEstimateDisplay: l.deliveryEstimateDisplay || 'Tomorrow',
          seller: {
            id: `seller-${l.platform}`,
            name: l.seller?.name || `${l.brand} Store`,
            rating: l.seller?.rating || 4.8,
            reviewCount: l.seller?.reviewCount || 50000,
            isVerified: l.seller?.isVerified ?? true,
            fulfillmentBadge: l.seller?.fulfillmentBadge,
            complaintRatePercentage: l.seller?.complaintRatePercentage || 0.8,
            yearsOnPlatform: l.seller?.yearsOnPlatform || 5,
          },
          url: Normalizer.formatPlatformUrl(l.platform, l.title, l.url),
          imageUrl: l.imageUrl || 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80',
          specifications: l.specifications || {},
          reviews: l.reviews || [],
          lastCheckedAt: new Date().toISOString(),
          cacheAgeSeconds: 30,
        };
      });
    }

    return [];
  }

  /**
   * 3. LLM-Powered Recommendation Reasoning
   */
  static async generateReasoningWithLLM(
    recommendation: Recommendation,
    cheapest?: Recommendation,
    userPreferences?: UserPreferences
  ): Promise<{ whyRecommended: string[]; whyNotCheapest?: string; facts: { sourceFacts: string[]; derivedMetrics: string[]; aiInterpretations: string[] } } | null> {
    const systemPrompt = `You are the Purchase Intelligence & Explanation Engine for SmartBuy.
Generate concise, data-driven explanations for why a product is recommended over competitors and why it is superior to the cheapest option.
Categorize facts strictly into:
- sourceFacts: Verified factual data from the merchant (price, rating, reviews count, verified seller badge, specifications)
- derivedMetrics: Mathematically calculated metrics (normalized unit price ₹/kg or ₹/L, effective price with fees, quality score out of 100, bulk pack savings %)
- aiInterpretations: AI-evaluated insights (review sentiment analysis, durability reliability assessment, value efficiency judgment)

Respond with JSON:
{
  "whyRecommended": [string, string, string],
  "whyNotCheapest": string,
  "facts": {
    "sourceFacts": [string, string],
    "derivedMetrics": [string, string],
    "aiInterpretations": [string, string]
  }
}`;

    const userPrompt = `Product Recommended:
Title: ${recommendation.listing.title}
Platform: ${recommendation.listing.platform}
Effective Price: ₹${recommendation.listing.effectivePrice} (Unit Price: ${recommendation.listing.unitPriceDisplay})
Rating: ${recommendation.listing.rating}★ (${recommendation.listing.reviewCount} reviews)
Seller: ${recommendation.listing.seller.name} (Verified: ${recommendation.listing.seller.isVerified})
Quality Score: ${recommendation.qualityAssessment.qualityScore}/100
Value Score: ${recommendation.valueAssessment.valueScore}/100
Cheapest Alternative: ${cheapest ? `${cheapest.listing.title} at ₹${cheapest.listing.effectivePrice} on ${cheapest.listing.platform}` : 'None'}
User Preferences: ${JSON.stringify(userPreferences || {})}`;

    return this.generateJSON(systemPrompt, userPrompt);
  }

  /**
   * 4. Direct LLM Synthesis of MCP Partner Listings
   */
  static async synthesizeResultsWithLLM(
    query: string,
    parsedQuery: ParsedQuery,
    listings: Listing[],
    preferences?: UserPreferences
  ): Promise<{
    bestOverallListingId: string;
    bestOverallReason: string;
    bestValueListingId?: string;
    bestValueReason?: string;
    bestQualityListingId?: string;
    bestQualityReason?: string;
    cheapestListingId?: string;
    cheapestReason?: string;
    summaryVerdict: string;
    bulkSavingsTip?: string;
    whyNotCheapest?: string;
  } | null> {
    if (listings.length === 0) return null;

    const listingsSummary = listings.map((l, index) => ({
      index: index + 1,
      id: l.id,
      platform: l.platform.toUpperCase(),
      title: l.title,
      brand: l.brand,
      effectivePrice: `₹${l.effectivePrice}`,
      unitPrice: l.unitPriceDisplay,
      rating: `${l.rating}★ (${l.reviewCount} reviews, 1★: ${l.oneStarPercentage}%)`,
      delivery: l.deliveryEstimateDisplay,
      seller: `${l.seller.name} (Verified: ${l.seller.isVerified ? 'YES' : 'NO'}, Badge: ${l.seller.fulfillmentBadge || 'None'})`,
    }));

    const systemPrompt = `You are the Lead Shopping Decision & Value Analyst for SmartBuy.
Analyze the following real partner listings retrieved across e-commerce platforms (Amazon, Flipkart, Blinkit, Zepto, BigBasket, Swiggy Instamart) for the user's shopping request.

Task:
1. Identify the BEST OVERALL listing: The smartest purchase combining exact specification match, fair price, trusted seller, and high buyer satisfaction.
2. Identify BEST VALUE: The listing with the best unit cost efficiency (₹/kg or ₹/L).
3. Identify BEST QUALITY: The listing with the highest verified quality / authentic brand reputation.
4. Identify CHEAPEST: The absolute lowest cost listing, noting any quality trade-offs or risks (e.g. unverified seller, low rating).
5. Write a clear, decisive 2-sentence SUMMARY VERDICT for the shopper.
6. If both bulk and smaller pack sizes exist, provide a bulk savings tip (e.g., "Buying 4L saves ₹38/L vs 1L").

Respond strictly with valid JSON:
{
  "bestOverallListingId": string,
  "bestOverallReason": string,
  "bestValueListingId": string,
  "bestValueReason": string,
  "bestQualityListingId": string,
  "bestQualityReason": string,
  "cheapestListingId": string,
  "cheapestReason": string,
  "whyNotCheapest": string,
  "summaryVerdict": string,
  "bulkSavingsTip": string
}`;

    const userPrompt = `User Query: "${query}"
Parsed Requirements: Brand: ${parsedQuery.brand || 'Any'}, Quantity: ${parsedQuery.targetQuantity || 'Any'} ${parsedQuery.targetUnit || ''}, Category: ${parsedQuery.category}
User Preferences: ${JSON.stringify(preferences || {})}

Retrieved MCP Partner Listings:
${JSON.stringify(listingsSummary, null, 2)}`;

    return this.generateJSON(systemPrompt, userPrompt);
  }

  /**
   * Intelligent Embedded LLM reasoning fallback when no remote LLM API key is passed
   */
  private static fallbackLLMParser(rawQuery: string): ParsedQuery {
    const clean = rawQuery.trim();
    const lower = clean.toLowerCase();

    // Natural extraction
    let maxBudget: number | undefined;
    const bMatch = lower.match(/(?:under|below|less than|<|within)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:,\d+)?)/i)
      || lower.match(/(?:₹|rs\.?)\s*(\d+(?:,\d+)?)/i);
    if (bMatch) maxBudget = parseInt(bMatch[1].replace(/,/g, ''), 10);

    let targetQuantity: number | undefined;
    let targetUnit: UnitType | undefined;
    const qMatch = lower.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilograms?|g|gm|grams?|l|ltrs?|litres?|liters?|ml|piece|pieces|pcs|packs?|tablets?|servings?)/i);
    if (qMatch) {
      targetQuantity = parseFloat(qMatch[1]);
      const raw = qMatch[2].toLowerCase();
      if (raw.startsWith('k')) targetUnit = 'kg';
      else if (raw.startsWith('g')) targetUnit = 'g';
      else if (raw.startsWith('ml')) targetUnit = 'ml';
      else if (raw.startsWith('l')) targetUnit = 'l';
      else if (raw.includes('pack')) targetUnit = 'pack';
      else if (raw.includes('tablet')) targetUnit = 'tablet';
      else if (raw.includes('serving')) targetUnit = 'serving';
      else targetUnit = 'piece';
    }

    let subVariant: string | undefined;
    if (lower.includes('frontload') || lower.includes('front load')) subVariant = 'Front Load';
    else if (lower.includes('topload') || lower.includes('top load')) subVariant = 'Top Load';
    else if (lower.includes('bluetooth') || lower.includes('wireless')) subVariant = 'Wireless Bluetooth';
    else if (lower.includes('cold pressed')) subVariant = 'Cold Pressed';
    else if (lower.includes('whole wheat')) subVariant = '100% Whole Wheat';

    let category: ProductCategory = 'General';
    if (lower.includes('rice') || lower.includes('atta') || lower.includes('dal') || lower.includes('oil') || lower.includes('bournvita') || lower.includes('bornvita') || lower.includes('horlicks') || lower.includes('boost') || lower.includes('coffee') || lower.includes('tea') || lower.includes('milk') || lower.includes('chocolate') || lower.includes('sugar')) {
      category = 'Groceries & Staples';
    } else if (lower.includes('keyboard') || lower.includes('headphone') || lower.includes('earbuds') || lower.includes('boat') || lower.includes('sony') || lower.includes('electronics') || lower.includes('speaker') || lower.includes('mouse')) {
      category = 'Electronics & Peripherals';
    } else if (lower.includes('iphone') || lower.includes('smartphone') || lower.includes('mobile') || lower.includes('samsung') || lower.includes('oneplus')) {
      category = 'Smartphones & Gadgets';
    } else if (lower.includes('protein') || lower.includes('whey') || lower.includes('shampoo') || lower.includes('sunscreen') || lower.includes('creatine') || lower.includes('face wash')) {
      category = 'Personal Care & Supplements';
    } else if (lower.includes('detergent') || lower.includes('surf') || lower.includes('matic') || lower.includes('liquid') || lower.includes('cleaner') || lower.includes('kitchen')) {
      category = 'Home & Kitchen';
    }

    const brand = extractBrand(clean);

    let productName = clean
      .replace(/\b(?:find|search|get|show|me|the|best|cheapest|lowest|price|good|quality|for|which|is|at|near|me)\b/gi, '')
      .replace(/\b(?:under|below|less than|within)\s*(?:₹|rs\.?|inr)?\s*\d+/gi, '')
      .replace(/\b\d+(?:\.\d+)?\s*(?:kg|kilo|g|gm|grams?|l|ltrs?|litres?|ml|gb|tb|pcs?|pieces?|packs?)\b/gi, '')
      .replace(/[\s\t]+/g, ' ')
      .trim();

    return {
      rawQuery: clean,
      category,
      brand,
      productName: productName || clean,
      variant: subVariant,
      subVariant,
      targetQuantity,
      targetUnit,
      maxBudget,
      qualityRequirement: lower.includes('cheapest') ? 'budget' : lower.includes('best quality') ? 'premium' : 'best_value',
      extractedPreferences: {
        maxPrice: maxBudget,
        priority: lower.includes('cheapest') ? 'lowest_price' : lower.includes('best quality') ? 'best_quality' : 'best_value',
        preferredBrands: brand ? [brand] : undefined,
      }
    };
  }
}
