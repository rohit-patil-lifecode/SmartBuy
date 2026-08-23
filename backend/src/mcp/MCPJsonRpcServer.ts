import { MCPGateway } from './MCPGateway.js';

export interface JSONRPCRequest {
  jsonrpc: '2.0';
  id?: string | number;
  method: string;
  params?: any;
}

export interface JSONRPCResponse {
  jsonrpc: '2.0';
  id?: string | number | null;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export class MCPJsonRpcServer {
  constructor(private gateway: MCPGateway) {}

  async handleRequest(request: JSONRPCRequest): Promise<JSONRPCResponse> {
    const { id = null, method, params = {} } = request;

    try {
      switch (method) {
        case 'tools/list':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              tools: [
                {
                  name: 'search_products',
                  description: 'Search for commerce products across Amazon, Flipkart, Blinkit, Zepto, BigBasket, and Swiggy Instamart.',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      query: { type: 'string', description: 'Product search query (e.g. "1kg basmati rice")' },
                      platforms: { type: 'array', items: { type: 'string' }, description: 'Target platform IDs' },
                      category: { type: 'string', description: 'Optional category filter' },
                    },
                    required: ['query'],
                  },
                },
                {
                  name: 'get_product_price',
                  description: 'Get real-time price and availability for a product on a specific platform.',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      platform: { type: 'string' },
                      productId: { type: 'string' },
                    },
                    required: ['platform', 'productId'],
                  },
                },
                {
                  name: 'get_product_reviews',
                  description: 'Get recent reviews and sentiment themes for a product.',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      platform: { type: 'string' },
                      productId: { type: 'string' },
                    },
                    required: ['platform', 'productId'],
                  },
                },
                {
                  name: 'list_platforms',
                  description: 'List all connected commerce platforms and their capabilities.',
                  inputSchema: { type: 'object', properties: {} },
                }
              ]
            }
          };

        case 'tools/call': {
          const { name, arguments: args } = params;

          if (name === 'list_platforms') {
            const platforms = this.gateway.getAllPlatforms();
            return { jsonrpc: '2.0', id, result: { platforms } };
          }

          if (name === 'search_products') {
            const { query, platforms, category } = args || {};
            const res = await this.gateway.searchMultiPlatform(query, platforms, { category });
            return {
              jsonrpc: '2.0',
              id,
              result: {
                content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
              }
            };
          }

          if (name === 'get_product_price') {
            const { platform, productId } = args || {};
            const adapter = this.gateway.getAdapter(platform);
            if (!adapter) throw new Error(`Platform ${platform} not supported`);
            const price = await adapter.getPrice(productId);
            return {
              jsonrpc: '2.0',
              id,
              result: { content: [{ type: 'text', text: JSON.stringify(price) }] }
            };
          }

          if (name === 'get_product_reviews') {
            const { platform, productId } = args || {};
            const adapter = this.gateway.getAdapter(platform);
            if (!adapter) throw new Error(`Platform ${platform} not supported`);
            const reviews = await adapter.getReviews(productId);
            return {
              jsonrpc: '2.0',
              id,
              result: { content: [{ type: 'text', text: JSON.stringify(reviews) }] }
            };
          }

          throw new Error(`Tool '${name}' not found`);
        }

        default:
          return {
            jsonrpc: '2.0',
            id,
            error: {
              code: -32601,
              message: `Method '${method}' not found`,
            }
          };
      }
    } catch (err: any) {
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          message: err.message || 'Internal MCP Server Error',
        }
      };
    }
  }
}
