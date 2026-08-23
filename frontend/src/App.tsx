import React, { useState, useEffect } from 'react';
import { SearchHeader } from './components/SearchHeader';
import { PlatformLoadingState } from './components/PlatformLoadingState';
import { DesktopComparisonGrid } from './components/DesktopComparisonGrid';
import { MobileComparisonCard } from './components/MobileComparisonCard';
import { EmptyState } from './components/EmptyState';
import { searchProducts } from './api/client';
import { SearchResponse } from './types';
import { ArrowUpDown, AlertCircle, RefreshCw, Layers } from 'lucide-react';

export const App: React.FC = () => {
  const [query, setQuery] = useState<string>('iPhone 16 128GB');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setQuery(searchQuery);
    setIsLoading(true);
    setError(null);

    try {
      const data = await searchProducts(searchQuery);
      setResponse(data);
    } catch (err: any) {
      console.error('Search failed:', err);
      setError(err.message || 'Failed to search platforms. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Perform initial search on mount
  useEffect(() => {
    handleSearch(query);
  }, []);

  const successfulPlatformsCount = response?.platforms.filter((p) => p.status === 'success').length || 0;
  const totalPlatformsCount = response?.platforms.length || 6;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Sticky Search Header (Section 18 & 20) */}
      <header className="sticky top-0 z-30">
        <SearchHeader onSearch={handleSearch} isLoading={isLoading} initialQuery={query} />
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Loading Progress State (Section 21) */}
        {isLoading && <PlatformLoadingState query={query} />}

        {/* Error State (Section 22) */}
        {!isLoading && error && (
          <div className="max-w-xl mx-auto my-12 p-6 rounded-2xl bg-red-950/40 border border-red-800/60 text-center shadow-xl">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">Search Encountered an Error</h3>
            <p className="text-sm text-red-300 mb-6">{error}</p>
            <button
              onClick={() => handleSearch(query)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-slate-950 font-semibold transition-all shadow-md"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {/* Results Container */}
        {!isLoading && !error && response && (
          <div>
            {/* Metadata Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-300 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>
                    Compared across{' '}
                    <strong className="text-white">
                      {successfulPlatformsCount} of {totalPlatformsCount}
                    </strong>{' '}
                    platforms
                  </span>
                </div>
                <span className="text-xs text-slate-400">
                  ({response.searchLatencyMs}ms)
                </span>
              </div>

              {/* Sort Indicator */}
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
                <span>Sorted by:</span>
                <span className="font-semibold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
                  Lowest Price
                </span>
              </div>
            </div>

            {/* Empty State (Section 23) */}
            {response.products.length === 0 ? (
              <EmptyState query={query} onSelectSuggestion={handleSearch} />
            ) : (
              <div>
                {/* Desktop Comparison Table (Section 15 & 18) - Hidden on Mobile */}
                <div className="hidden lg:block">
                  <DesktopComparisonGrid products={response.products} />
                </div>

                {/* Mobile Comparison Cards (Section 16, 17, 19) - Hidden on Desktop */}
                <div className="lg:hidden space-y-4">
                  {response.products.map((product) => (
                    <MobileComparisonCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="w-full border-t border-slate-900 bg-slate-950 py-6 px-4 text-center text-xs text-slate-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SmartBuy · Multi-Platform Commerce MCP Price Comparison</span>
          <span className="text-slate-400">Search once. Compare everywhere. Know where each product is cheapest.</span>
        </div>
      </footer>
    </div>
  );
};
