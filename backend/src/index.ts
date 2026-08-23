import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MCPGateway } from './mcp/MCPGateway.js';
import { ProductMatcher } from './services/ProductMatcher.js';
import { PlatformId, PlatformStatus, SearchResponse } from './types/index.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());

const mcpGateway = new MCPGateway();

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'HEALTHY', timestamp: new Date().toISOString() });
});

// Platform status
app.get('/api/v1/platforms', async (_req: Request, res: Response) => {
  try {
    const platforms = mcpGateway.getAllPlatforms();
    return res.json({ platforms });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Core Search Endpoint (Sections 8, 25)
app.post('/api/v1/search', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const { query, platforms }: { query: string; platforms?: PlatformId[] } = req.body;

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'Search query string is required' });
  }

  const cleanQuery = query.trim();

  try {
    // 1. Search Orchestration across all MCP Commerce Providers concurrently
    const { listings: rawListings, successfulPlatforms, failedPlatforms } = await mcpGateway.searchMultiPlatform(
      cleanQuery,
      platforms
    );

    // 2. Canonical Product Matching, Lowest-Price Extraction & Sorting (Sections 10, 13, 26)
    const products = ProductMatcher.groupAndCompare(rawListings);

    // 3. Construct Platform Status List (Section 22)
    const allKnownPlatforms: { id: PlatformId; name: string }[] = [
      { id: 'amazon', name: 'Amazon' },
      { id: 'flipkart', name: 'Flipkart' },
      { id: 'zepto', name: 'Zepto' },
      { id: 'blinkit', name: 'Blinkit' },
      { id: 'bigbasket', name: 'BigBasket' },
      { id: 'swiggy', name: 'Swiggy Instamart' },
    ];

    const platformStatuses: PlatformStatus[] = allKnownPlatforms.map(p => {
      const isSuccess = successfulPlatforms.includes(p.id);
      const failure = failedPlatforms.find(f => f.platform === p.id);
      return {
        id: p.id,
        name: p.name,
        status: isSuccess ? 'success' : 'failed',
        error: failure ? failure.reason : undefined,
      };
    });

    const searchLatencyMs = Date.now() - startTime;

    const response: SearchResponse = {
      query: cleanQuery,
      searchLatencyMs,
      totalPlatforms: allKnownPlatforms.length,
      platforms: platformStatuses,
      products,
      checkedAt: new Date().toISOString(),
    };

    return res.json(response);
  } catch (err: any) {
    console.error('Search error:', err);
    return res.status(500).json({ error: err.message || 'Internal Search Error' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`SmartBuy Comparison API running on http://localhost:${PORT}`);
});
