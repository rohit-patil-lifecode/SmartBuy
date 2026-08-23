import React, { useState, useEffect, useMemo } from 'react';
import { SearchHeader } from './components/SearchHeader';
import { PlatformLoadingState } from './components/PlatformLoadingState';
import { DesktopComparisonGrid } from './components/DesktopComparisonGrid';
import { MobileComparisonCard } from './components/MobileComparisonCard';
import { PlatformFilterBar } from './components/PlatformFilterBar';
import { ShareComparisonModal } from './components/ShareComparisonModal';
import { EmptyState } from './components/EmptyState';
import { searchProducts } from './api/client';
import { CanonicalProduct, PlatformId, SearchResponse } from './types';
import { AlertCircle, RefreshCw, Layers } from 'lucide-react';

const ALL_PLATFORMS: PlatformId[] = ['amazon', 'flipkart', 'blinkit', 'zepto', 'bigbasket', 'swiggy'];

export const App: React.FC = () => {
  const [query, setQuery] = useState<string>('iPhone 16 128GB');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Platform selection & sorting filters
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>(ALL_PLATFORMS);
  const [sortBy, setSortBy] = useState<'lowest_price' | 'discount' | 'delivery'>('lowest_price');
  const [sharingProduct, setSharingProduct] = useState<CanonicalProduct | null>(null);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setQuery(searchQuery);
    setIsLoading(true);
    setError(null);

    try {
      const data = await searchProducts(searchQuery, selectedPlatforms);
      setResponse(data);
    } catch (err: any) {
      console.error('Search failed:', err);
      setError(err.message || 'Failed to search platforms. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleSearch(query);
  }, []);

  const handleTogglePlatform = (id: PlatformId) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(id)) {
        // Prevent deselecting all platforms
        if (prev.length === 1) return prev;
        return prev.filter((p) => p !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleSelectAllPlatforms = () => {
    setSelectedPlatforms(ALL_PLATFORMS);
  };

  const handleSelectQuickCommerceOnly = () => {
    setSelectedPlatforms(['blinkit', 'zepto', 'swiggy']);
  };

  // Filter & Sort Products
  const processedProducts = useMemo(() => {
    if (!response?.products) return [];

    // Filter products that have at least one listing from selected platforms
    let list = response.products.map((product) => {
      const activeListings = product.listings.filter((l) => selectedPlatforms.includes(l.platform));
      if (activeListings.length === 0) return null;

      const lowestPrice = Math.min(...activeListings.map((l) => l.price || 999999));
      const lowestListing = activeListings.find((l) => l.price === lowestPrice) || activeListings[0];

      return {
        ...product,
        lowestPrice,
        formattedLowestPrice: `₹${lowestPrice.toLocaleString('en-IN')}`,
        lowestPlatform: lowestListing.platform,
        listings: activeListings,
      };
    }).filter(Boolean) as CanonicalProduct[];

    // Sort products based on criteria
    if (sortBy === 'lowest_price') {
      list.sort((a, b) => a.lowestPrice - b.lowestPrice);
    } else if (sortBy === 'discount') {
      list.sort((a, b) => {
        const maxDiscA = Math.max(...a.listings.map((l) => l.discountPercentage || 0));
        const maxDiscB = Math.max(...b.listings.map((l) => l.discountPercentage || 0));
        return maxDiscB - maxDiscA;
      });
    } else if (sortBy === 'delivery') {
      list.sort((a, b) => {
        const hasQuickA = a.listings.some((l) => ['zepto', 'blinkit', 'swiggy'].includes(l.platform));
        const hasQuickB = b.listings.some((l) => ['zepto', 'blinkit', 'swiggy'].includes(l.platform));
        return (hasQuickB ? 1 : 0) - (hasQuickA ? 1 : 0);
      });
    }

    return list;
  }, [response?.products, selectedPlatforms, sortBy]);

  const successfulPlatformsCount = response?.platforms.filter((p) => p.status === 'success').length || 0;
  const totalPlatformsCount = response?.platforms.length || 6;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Sticky Search Header (Section 18 & 20) */}
      <header className="sticky top-0 z-30">
        <SearchHeader onSearch={handleSearch} isLoading={isLoading} initialQuery={query} />
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Platform Filter Bar */}
        <PlatformFilterBar
          selectedPlatforms={selectedPlatforms}
          onTogglePlatform={handleTogglePlatform}
          onSelectAll={handleSelectAllPlatforms}
          onSelectQuickCommerceOnly={handleSelectQuickCommerceOnly}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />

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
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>
                    Active platforms:{' '}
                    <strong className="text-white">
                      {selectedPlatforms.length} of {totalPlatformsCount}
                    </strong>
                  </span>
                </div>
                <span className="text-xs text-slate-400">
                  ({response.searchLatencyMs}ms response)
                </span>
              </div>
            </div>

            {/* Empty State (Section 23) */}
            {processedProducts.length === 0 ? (
              <EmptyState query={query} onSelectSuggestion={handleSearch} />
            ) : (
              <div>
                {/* Desktop Comparison Table (Section 15 & 18) - Hidden on Mobile */}
                <div className="hidden lg:block">
                  <DesktopComparisonGrid
                    products={processedProducts}
                    selectedPlatforms={selectedPlatforms}
                    onShareProduct={(p) => setSharingProduct(p)}
                  />
                </div>

                {/* Mobile Comparison Cards (Section 16, 17, 19) - Hidden on Desktop */}
                <div className="lg:hidden space-y-4">
                  {processedProducts.map((product) => (
                    <MobileComparisonCard
                      key={product.id}
                      product={product}
                      selectedPlatforms={selectedPlatforms}
                      onShareProduct={(p) => setSharingProduct(p)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Share Modal */}
      {sharingProduct && (
        <ShareComparisonModal
          product={sharingProduct}
          onClose={() => setSharingProduct(null)}
        />
      )}

      {/* Clean Production Footer */}
      <footer className="w-full border-t border-slate-900 bg-slate-950 py-6 px-4 text-center text-xs text-slate-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SmartBuy · Production Multi-Platform Price Comparison</span>
          <span className="text-slate-400">Search once. Compare everywhere. Know where each product is cheapest.</span>
        </div>
      </footer>
    </div>
  );
};
