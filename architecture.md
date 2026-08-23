# SmartBuy Architecture & Search-to-Result Journey

> **Product:** SmartBuy — AI-Powered Multi-Platform Shopping & Quality Intelligence Assistant  
> **Protocol:** Model Context Protocol (MCP) JSON-RPC 2.0  
> **LLM Engine:** OpenRouter (`google/gemini-2.0-flash-001`) / Gemini / OpenAI / Groq  
> **Target Platforms:** Amazon India, Flipkart, BigBasket, Blinkit, Zepto, Swiggy Instamart  

---

## 1. System Overview & Vision

SmartBuy is an intelligent shopping assistant designed to answer the core purchase question:
> **"What should I buy, where should I buy it, and is the cheapest option actually worth buying?"**

Unlike primitive price-scraping tools, SmartBuy evaluates **effective landing prices, metric-normalized unit costs (₹/kg, ₹/litre), Bayesian-calibrated ratings, 7-factor quality signals, fake-review risks, and multi-platform availability** to deliver transparent, evidence-based recommendations.

```mermaid
flowchart TD
    User([👤 User Shopping Query]) --> SearchUI[React 18 + Tailwind CSS Frontend]
    SearchUI --> REST[REST API /api/v1/search]
    SearchUI -.-> MCPClient[MCP Client JSON-RPC 2.0 /mcp/rpc]
    
    subgraph CoreBackend [SmartBuy Centralized Intelligence Backend]
        REST --> QParser[1. NL Query Parser & LLM Semantic Engine]
        MCPClient --> MCPGateway[2. MCP Gateway & Commerce Adapters]
        
        QParser --> MCPGateway
        
        subgraph MCPAdapters [MCP Commerce Adapters Layer]
            MCPGateway --> Amazon[Amazon India Adapter]
            MCPGateway --> Flipkart[Flipkart Adapter]
            MCPGateway --> BigBasket[BigBasket Adapter]
            MCPGateway --> Blinkit[Blinkit Quick-Commerce]
            MCPGateway --> Zepto[Zepto DarkStore]
            MCPGateway --> Swiggy[Swiggy Instamart Pod]
        end
        
        MCPAdapters --> Normalizer[3. Price & Unit Normalizer]
        Normalizer --> Matcher[4. Canonical Entity Matcher & Brand Isolation]
        Matcher --> QualityEng[5. 7-Factor Quality & Bayesian Engine]
        QualityEng --> RiskDet[6. Anomaly & Risk Detector]
        RiskDet --> RecEngine[7. Multi-Objective Recommendation Engine]
        RecEngine --> Explainer[8. AI Purchase Reasoning & Evidence Explainer]
    end
    
    Explainer --> Response([📦 Structured SearchResponse JSON])
    Response --> RenderUI[Dynamic UI: Hero + Matrix + Risk Warnings + 7-Factor Breakdown]
```

---

## 2. End-to-End Search-to-Result Journey

### Step 1: Natural Language Query Understanding (LLM Semantic Parsing)
When a user submits a search query (e.g. `"rin matic liquid 4l"` or `"Find me the best 1kg basmati rice under ₹500"`), the query is routed to the **Semantic Understanding Engine** ([`QueryParser.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/QueryParser.ts) & [`LLMService.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/LLMService.ts)).

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as React UI
    participant Backend as Express Backend
    participant LLM as OpenRouter (Gemini 2.0 Flash)
    
    User->>Frontend: Enters "rin matic liquid 4l"
    Frontend->>Backend: POST /api/v1/search { query: "rin matic liquid 4l" }
    Backend->>LLM: Semantic Intent Prompt (JSON Schema)
    LLM-->>Backend: Parsed Intent: { brand: "Rin", product: "Matic Liquid", qty: 4, unit: "l", category: "Home & Kitchen" }
```

**Extracted Attributes:**
- **`brand`**: `Rin` (with strict boundary detection avoiding partial match collisions)
- **`category`**: `Home & Kitchen`
- **`productName`**: `Rin Matic Liquid Detergent`
- **`targetQuantity`**: `4`
- **`targetUnit`**: `l` (Litres)
- **`subVariant`**: `Matic / Front Load`
- **`packForm`**: `Value Can / Pouch`
- **`maxBudget`**: Extracted if provided (e.g. `under 500` → `₹500`)
- **`qualityRequirement`**: `best_value` (or `budget`, `good_quality`, `premium`)

---

### Step 2: MCP Gateway Orchestration & Brand Isolation
The **MCP Gateway** ([`MCPGateway.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/mcp/MCPGateway.ts)) concurrently dispatches queries to registered platform adapters with individual timeout protection (`3500ms`) and circuit breakers.

**Brand Isolation Guarantee:**
- If the user requested brand **`Rin`**, seed or competitor listings from **`Surf Excel`** or **`Ariel`** are **strictly excluded** from exact matches to prevent brand cross-contamination.

```mermaid
flowchart LR
    Gateway[MCP Gateway] -->|Parallel Search| A[Amazon Adapter]
    Gateway -->|Parallel Search| F[Flipkart Adapter]
    Gateway -->|Parallel Search| BB[BigBasket Adapter]
    Gateway -->|Parallel Search| BL[Blinkit Quick-Commerce]
    Gateway -->|Parallel Search| Z[Zepto DarkStore]
    Gateway -->|Parallel Search| S[Swiggy Instamart]
    
    A -.-> Res[Aggregated Raw Listings]
    F -.-> Res
    BB -.-> Res
    BL -.-> Res
    Z -.-> Res
    S -.-> Res
```

---

### Step 3: Effective Price Calculation & Metric Unit Normalization
Raw prices from different platforms have varying delivery fees, platform fees, discounts, and pack sizes. The **Normalizer** ([`Normalizer.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/Normalizer.ts)) standardizes all listings:

#### 1. Effective Price Formula:
$$\text{EffectivePrice} = \max(0, \text{BasePrice} + \text{DeliveryFee} + \text{PlatformFee} - \text{ApplicableDiscounts})$$

#### 2. Metric Normalization:
- **Grams (`g`)** $\rightarrow$ normalized to $\text{kg}$ ($\text{quantity} / 1000$)
- **Millilitres (`ml`)** $\rightarrow$ normalized to $\text{litres}$ ($\text{quantity} / 1000$)
- **Packs / Pieces** $\rightarrow$ normalized to $\text{unit}$

#### 3. Standardized Unit Price:
$$\text{UnitPrice} = \frac{\text{EffectivePrice}}{\text{NormalizedQuantityValue}} \quad (\text{e.g. } ₹125.00/\text{litre}, ₹480.00/\text{kg})$$

#### 4. Live URL Sanitization:
- For known verified ASINs: Generates direct `https://www.amazon.in/dp/{ASIN}` (e.g. `B0CV7K5PFT` for Surf Excel 4L, `B0B28W37XP` for Bournvita 500g).
- For arbitrary/dynamic queries: Generates direct store landing query paths (`https://www.amazon.in/s?k=...`, `https://www.flipkart.com/search?q=...`, `https://blinkit.com/s/?q=...`) to prevent 404 errors.

---

### Step 4: Canonical Entity Matching & Match Intent Status
The **Entity Matcher** ([`EntityMatcher.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/EntityMatcher.ts)) tags each listing with its exact match relationship:

| Match Status | Meaning | Example for `"Rin Matic Liquid 4L"` |
| :--- | :--- | :--- |
| `EXACT_SPEC_MATCH` | Matches exact brand, requested quantity (4L), and sub-variant | Rin Matic Liquid 4L Can |
| `SIZE_VARIANT` | Same brand & product, but different pack size | Rin Matic Liquid 1L Pouch |
| `TYPE_VARIANT` | Same brand, but different machine variant | Rin Matic Top Load Powder |
| `COMPARABLE` | Alternative product in same category | Henko / Tide Liquid Detergent |

---

### Step 5: 7-Factor Deterministic Quality Assessment & Bayesian Rating
Rather than relying on raw star ratings (which are vulnerable to fake reviews and small sample sizes), the **Quality Engine** ([`QualityEngine.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/QualityEngine.ts)) computes a composite score ($0 - 100$):

```mermaid
pie title 7-Factor Quality Assessment Weights
    "Rating Distribution & 1★ Penalty" : 25
    "Review Volume & Confidence" : 15
    "Review Sentiment & Keyword Themes" : 20
    "Seller Trust & Fulfillment Badge" : 15
    "Return & Complaint Rate" : 10
    "Verified Buyer Ratio" : 10
    "Specification Match" : 5
```

#### Bayesian Calibrated Rating Formula:
$$R_{\text{bayesian}} = \frac{C \cdot m + \sum_{i=1}^n r_i}{C + n}$$
*Where $C = 50$ (confidence threshold), $m = 4.0$ (category prior mean), and $n = \text{total reviews}$.*

---

### Step 6: Risk & Anomaly Detection
The **Risk Detector** ([`RiskDetector.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/RiskDetector.ts)) protects users by flagging hazardous or deceptive listings:

- **Low Quality Listing**:
  - $\text{Quality Score} < 60$
  - Raw Rating $< 3.5★$
  - 1-Star Review Ratio $> 20\%$
  - Complaint Rate $> 10\%$
- **Suspicious Deal**:
  - Price is $> 50\%$ below market median
  - Sold by an unverified or new third-party seller ($< 6$ months on platform)
  - Negative keyword matches in reviews (`counterfeit`, `fake`, `broken`, `insects`, `leaking`)

---

### Step 7: Multi-Objective Recommendation Engine
The **Recommendation Engine** ([`RecommendationEngine.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/RecommendationEngine.ts)) identifies optimal choices across different consumer intents:

$$\text{ValueScore} = 0.5 \cdot \text{QualityScore} + 0.5 \cdot \text{PriceEfficiency}$$

1. 🏆 **Best Overall**: Highest combined balance of verified quality, exact parameter match, high review volume, and competitive price.
2. 💎 **Best Value**: Highest price-to-quality efficiency per unit ($\text{₹}/\text{kg}$ or $\text{₹}/\text{litre}$).
3. 👑 **Best Quality**: Highest benchmark quality score without price compromise.
4. 🏷️ **Cheapest Valid Option**: Lowest effective entry price that passes safety/quality thresholds.
5. ⚠️ **Low-Quality Risk Callouts**: Warns users against buying seemingly cheap items that have high defect/complaint rates.

#### Bulk Unit-Savings Calculation:
When both bulk packs (e.g. 4L / 5kg) and small packs (1L / 500g) are available:
$$\text{Savings\%} = \frac{\text{UnitPrice}_{\text{small}} - \text{UnitPrice}_{\text{bulk}}}{\text{UnitPrice}_{\text{small}}} \times 100$$
*(e.g., "Buying 4L saves ₹55.00/L (26% better value) vs 1L pouch")*

---

### Step 8: AI Explanation & Evidence Breakdown
SmartBuy decomposes its reasoning into **Three Transparent Fact Layers** ([`ExplanationEngine.ts`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/backend/src/services/ExplanationEngine.ts)):

```
┌────────────────────────────────────────────────────────────────────────┐
│                        EVIDENCE-BASED EXPLANATION                      │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Verified Source Facts (Direct Merchant Data):                       │
│    • Listed at ₹485 on FLIPKART                                        │
│    • Rating: 4.5/5 from 14,500 verified buyers                         │
│    • Fulfilled via Flipkart Assured (Seller: SuperComNet Retail)       │
├────────────────────────────────────────────────────────────────────────┤
│ 2. Derived Metrics (Mathematical Computations):                        │
│    • Effective Landing Price: ₹485 (including fees & delivery)         │
│    • Normalized Unit Price: ₹121.25 / litre                            │
│    • Quality Score: 88/100 · Value Score: 92/100                       │
│    • Savings vs 1L: Saves ₹38.75/L (24% bulk efficiency)               │
├────────────────────────────────────────────────────────────────────────┤
│ 3. AI Interpretations & Trade-off Logic:                               │
│    • "Optimal balance of top-tier quality (88/100) and lowest ₹/L."    │
│    • "Why Not Cheapest: Zepto listing at ₹479 has 34% 1-star reviews   │
│      and unverified seller risk. Choosing Flipkart saves hassle."      │
└────────────────────────────────────────────────────────────────────────┘
```

---

### Step 9: Frontend Interactive Presentation
The React 18 UI ([`frontend/src/App.tsx`](file:///Users/rohitpatil-bsf/Desktop/ShopMCP/frontend/src/App.tsx)) renders the complete purchase intelligence suite:

1. **Recommendation Hero**: High-impact card showcasing 🏆 Best Overall, exact match badges, unit price callouts, and direct Buy button.
2. **Quick Highlights**: At-a-glance comparison cards for Best Value, Best Quality, and Cheapest.
3. **Cross-Platform Comparison Matrix**: Full table with row-level match status, effective price, normalized unit price, ratings, seller verification badges, and direct purchase links.
4. **Low-Quality Warnings Section**: Highlights defective/risky listings with reasons for rejection.
5. **7-Factor Quality Breakdown Modal**: Deep-dive radar/progress view of all 7 quality factors.
6. **OpenRouter AI Settings Drawer**: In-app switcher for OpenRouter API keys and models (`google/gemini-2.0-flash-001`, `meta-llama/llama-3.3-70b-instruct`, `deepseek/deepseek-chat`, `gpt-4o-mini`).

---

## 3. Data Contracts & API Reference

### Core Search Endpoint
```http
POST /api/v1/search
Content-Type: application/json

{
  "query": "rin matic liquid 4l",
  "platforms": ["amazon", "flipkart", "blinkit", "zepto", "bigbasket", "swiggy"],
  "preferences": {
    "priority": "best_value",
    "maxPrice": 600
  }
}
```

### Response Schema (`SearchResponse`)
```json
{
  "query": "rin matic liquid 4l",
  "parsedQuery": {
    "rawQuery": "rin matic liquid 4l",
    "category": "Home & Kitchen",
    "brand": "Rin",
    "productName": "Rin Matic Liquid Detergent",
    "subVariant": "Matic",
    "targetQuantity": 4,
    "targetUnit": "l",
    "qualityRequirement": "best_value"
  },
  "bestOverall": {
    "type": "BEST_OVERALL",
    "listing": {
      "id": "list-dyn-amazon-1787474920",
      "platform": "amazon",
      "title": "Rin Matic Liquid Detergent, 4L Value Can",
      "brand": "Rin",
      "effectivePrice": 500,
      "unitPrice": 125.00,
      "unitPriceDisplay": "₹125.00 / litre",
      "rating": 4.6,
      "reviewCount": 28000,
      "url": "https://www.amazon.in/s?k=Rin%20Matic%20Liquid%20Detergent%204L%20Value%20Can"
    },
    "qualityAssessment": { "qualityScore": 89 },
    "valueAssessment": { "valueScore": 91 },
    "explanation": {
      "whyRecommended": ["Optimal balance of top-tier quality and competitive pricing."],
      "whyNotCheapest": "The cheapest option on Zepto has a 3.3★ rating and unverified seller risk.",
      "facts": {
        "sourceFacts": ["Listed at ₹500 on AMAZON", "Rating: 4.6/5 from 28,000 verified buyers"],
        "derivedMetrics": ["Effective Price: ₹500", "Normalized Unit Price: ₹125.00 / litre", "Quality Score: 89/100"],
        "aiInterpretations": ["Strongest overall confidence across rating longevity, seller trust, and price fairness."]
      }
    }
  },
  "allListings": [...],
  "riskyListings": [...]
}
```

### MCP JSON-RPC 2.0 Endpoint
```http
POST /mcp/rpc
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "search_products",
    "arguments": {
      "query": "bournvita 500g",
      "platforms": ["amazon", "flipkart", "bigbasket"]
    }
  }
}
```

---

## 4. Directory & Module Mapping

```
ShopMCP/
├── architecture.md                     # Comprehensive architecture & search journey doc
├── backend/
│   ├── src/
│   │   ├── index.ts                    # Express app, REST routes & MCP RPC handler
│   │   ├── config/index.ts             # App configuration, platform weights & constants
│   │   ├── types/index.ts              # Domain types (Listing, QualityAssessment, Recommendation)
│   │   ├── data/catalogSeed.ts         # Verified seed catalog with real Amazon ASINs
│   │   ├── services/
│   │   │   ├── LLMService.ts           # OpenRouter/Gemini/OpenAI LLM caller & parser
│   │   │   ├── QueryParser.ts          # Natural language query semantic parser
│   │   │   ├── Normalizer.ts           # Price & metric unit normalizer + live URL builder
│   │   │   ├── EntityMatcher.ts        # Canonical clustering & match intent status
│   │   │   ├── QualityEngine.ts        # 7-factor deterministic & Bayesian quality scoring
│   │   │   ├── RiskDetector.ts         # Anomaly & fake/low-quality deal detection
│   │   │   ├── RecommendationEngine.ts # Best Overall, Value, Quality & bulk savings
│   │   │   └── ExplanationEngine.ts    # 3-layer fact breakdown & rationale generator
│   │   └── mcp/
│   │       ├── BaseAdapter.ts          # Abstract base adapter for commerce providers
│   │       ├── MCPGateway.ts           # Multi-platform concurrent search orchestrator
│   │       ├── MCPJsonRpcServer.ts     # JSON-RPC 2.0 MCP standard server
│   │       ├── catalogUtils.ts         # Brand extraction & multi-platform synthesizer
│   │       ├── AmazonAdapter.ts        # Amazon India MCP adapter
│   │       ├── FlipkartAdapter.ts      # Flipkart MCP adapter
│   │       ├── BigBasketAdapter.ts     # BigBasket MCP adapter
│   │       ├── BlinkitAdapter.ts       # Blinkit quick-commerce adapter
│   │       ├── ZeptoAdapter.ts         # Zepto darkstore adapter
│   │       └── SwiggyAdapter.ts        # Swiggy Instamart adapter
│   └── tests/                          # Automated test suites for parsing, math & quality
└── frontend/
    └── src/
        ├── api/client.ts               # Type-safe API client communicating with backend
        ├── components/
        │   ├── Navbar.tsx              # Top navigation with MCP health & OpenRouter status
        │   ├── SearchSection.tsx       # Search bar with query suggestions & intent chips
        │   ├── PreferencesBar.tsx      # Platform selector & user priority filters
        │   ├── RecommendationHero.tsx  # 🏆 Best Overall hero banner & Buy CTA
        │   ├── QuickHighlights.tsx     # Best Value, Best Quality, Cheapest cards
        │   ├── ComparisonMatrix.tsx    # Cross-platform comparison table with match badges
        │   ├── LowQualityWarnings.tsx  # Warning cards for low-quality / suspicious listings
        │   ├── QualityBreakdownModal.tsx # Deep-dive 7-factor radar/progress view
        │   ├── PlatformHealthModal.tsx # Real-time latency & status of MCP adapters
        │   └── LLMSettingsModal.tsx    # In-app OpenRouter model & API key configuration
        └── App.tsx                     # Main dashboard orchestrator
```
