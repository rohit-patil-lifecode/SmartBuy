import { PlatformId, SearchResponse } from '../types';

function getBaseUrl(): string {
  if (typeof window === 'undefined') return 'http://127.0.0.1:4000/api/v1';
  
  if (window.location.port === '4000') {
    return '/api/v1';
  }
  
  const hostname = window.location.hostname || '127.0.0.1';
  return `http://${hostname}:4000/api/v1`;
}

export async function searchProducts(
  query: string,
  platforms?: PlatformId[]
): Promise<SearchResponse> {
  const primaryUrl = `${getBaseUrl()}/search`;
  const fallbackUrl = `http://127.0.0.1:4000/api/v1/search`;

  let res: Response | null = null;
  let errorMsg = '';

  try {
    res = await fetch(primaryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, platforms }),
    });
  } catch (e: any) {
    errorMsg = e.message;
  }

  // If primary fetch failed or returned >= 500, attempt direct fallback
  if (!res || !res.ok) {
    if (primaryUrl !== fallbackUrl) {
      try {
        res = await fetch(fallbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, platforms }),
        });
      } catch (e: any) {
        errorMsg = e.message;
      }
    }
  }

  if (!res || !res.ok) {
    const errData = res ? await res.json().catch(() => ({})) : {};
    throw new Error(errData.error || errorMsg || `Search failed with status ${res?.status || 500}`);
  }

  return res.json();
}
