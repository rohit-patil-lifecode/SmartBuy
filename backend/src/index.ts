import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MCPGateway } from './mcp/MCPGateway.js';
import { ProductMatcher } from './services/ProductMatcher.js';
import { PlatformId, PlatformStatus, SearchResponse } from './types/index.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import { securityHeaders } from './middleware/security.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// 1. Security & CORS
app.use(securityHeaders);
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '1mb' }));

// 2. Global Rate Limiter (180 requests per minute per IP)
app.use(rateLimiter(180, 60 * 1000));

// 3. Request Logging Middleware
app.use((req: Request, res: Response, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.path !== '/health' && req.path !== '/ready') {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
    }
  });
  next();
});

const mcpGateway = new MCPGateway();

// Liveness Probe
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'HEALTHY',
    service: 'SmartBuy Commerce Engine',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Readiness Probe
app.get('/ready', async (_req: Request, res: Response) => {
  try {
    const platformCount = mcpGateway.getAllPlatforms().length;
    res.status(200).json({
      status: 'READY',
      platformsConfigured: platformCount,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    res.status(503).json({ status: 'NOT_READY', error: err.message });
  }
});

// Platform Metadata & Capabilities
app.get('/api/v1/platforms', async (_req: Request, res: Response) => {
  try {
    const platforms = mcpGateway.getAllPlatforms();
    return res.json({ platforms });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Platform Live Health
app.get('/api/v1/platforms/health', async (_req: Request, res: Response) => {
  try {
    const statuses = await mcpGateway.getPlatformsStatus();
    return res.json({ statuses });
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
    // 1. Concurrent MCP search orchestration
    const { listings: rawListings, successfulPlatforms, failedPlatforms } = await mcpGateway.searchMultiPlatform(
      cleanQuery,
      platforms
    );

    // 2. Canonical matching, lowest price calculation & sorting
    const products = ProductMatcher.groupAndCompare(rawListings);

    // 3. Platform statuses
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

// Start Server with Graceful Shutdown
const server = app.listen(PORT, () => {
  console.log(`[SmartBuy API] Production server running on http://localhost:${PORT}`);
});

process.on('SIGTERM', () => {
  console.log('[SmartBuy API] SIGTERM received, closing HTTP server gracefully...');
  server.close(() => {
    console.log('[SmartBuy API] HTTP server closed.');
    process.exit(0);
  });
});
