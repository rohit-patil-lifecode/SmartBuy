import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Clock, ArrowRight, X } from 'lucide-react';

interface SearchHeaderProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
  initialQuery?: string;
}

const SAMPLE_QUERIES = [
  'iPhone 16 128GB',
  'Rin Matic Liquid 4L',
  'Cadbury Bournvita 500g',
  'Logitech K380 Keyboard',
  'Aashirvaad Atta 5kg',
  'Optimum Nutrition Whey 1kg',
];

export const SearchHeader: React.FC<SearchHeaderProps> = ({ onSearch, isLoading, initialQuery = '' }) => {
  const [query, setQuery] = useState(initialQuery);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('smartbuy_recent_searches');
      if (saved) {
        setRecentSearches(JSON.parse(saved).slice(0, 5));
      }
    } catch {
      // Ignore local storage error
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    const trimmed = query.trim();
    onSearch(trimmed);

    // Save to recent searches
    try {
      const updated = [trimmed, ...recentSearches.filter(s => s.toLowerCase() !== trimmed.toLowerCase())].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem('smartbuy_recent_searches', JSON.stringify(updated));
    } catch {
      // Ignore local storage error
    }
  };

  const handleChipClick = (q: string) => {
    setQuery(q);
    onSearch(q);
  };

  return (
    <div className="w-full bg-slate-900 border-b border-slate-800 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto text-center">
        {/* Brand Logo & Headline */}
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Sparkles className="w-5 h-5 text-slate-950" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Smart<span className="text-emerald-400">Buy</span>
          </h1>
        </div>
        <p className="text-sm sm:text-base text-slate-400 mb-6 max-w-xl mx-auto">
          Search once across <span className="text-slate-200 font-medium">Amazon, Flipkart, Blinkit, Zepto, BigBasket & Swiggy</span>. Instantly know where each product is cheapest.
        </p>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="relative max-w-2xl mx-auto mb-4">
          <div className="relative flex items-center shadow-2xl rounded-2xl bg-slate-800/90 border border-slate-700/80 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
            <Search className="w-5 h-5 text-slate-400 ml-4 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What are you looking for? (e.g., iPhone 16 128GB, Rin Matic 4L...)"
              className="w-full bg-transparent py-4 pl-3 pr-24 text-white placeholder-slate-400 focus:outline-none text-base sm:text-lg"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-1 text-slate-400 hover:text-slate-200 mr-2 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="absolute right-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-semibold rounded-xl transition-all flex items-center gap-1.5 shadow-md shadow-emerald-500/25"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Search</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Quick Suggestion Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs sm:text-sm">
          <span className="text-slate-400 font-medium mr-1">Popular:</span>
          {SAMPLE_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleChipClick(q)}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 hover:text-emerald-300 text-slate-300 rounded-full border border-slate-700 transition-all"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Recent Searches */}
        {recentSearches.length > 0 && !query && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-3 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Recent:</span>
            {recentSearches.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleChipClick(s)}
                className="text-slate-400 hover:text-slate-200 underline decoration-slate-600 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
