import React, { useState, useEffect } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

interface PlatformLoadingStateProps {
  query: string;
}

const PLATFORMS = [
  { id: 'amazon', name: 'Amazon' },
  { id: 'flipkart', name: 'Flipkart' },
  { id: 'zepto', name: 'Zepto' },
  { id: 'blinkit', name: 'Blinkit' },
  { id: 'bigbasket', name: 'BigBasket' },
  { id: 'swiggy', name: 'Swiggy Instamart' },
];

export const PlatformLoadingState: React.FC<PlatformLoadingStateProps> = ({ query }) => {
  const [completedCount, setCompletedCount] = useState(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setCompletedCount((prev) => (prev < PLATFORMS.length ? prev + 1 : prev));
    }, 250);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full max-w-xl mx-auto my-12 p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl text-center">
      <div className="flex items-center justify-center gap-3 mb-4">
        <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
        <h3 className="text-lg font-semibold text-white">
          Searching commerce platforms for <span className="text-emerald-400">"{query}"</span>...
        </h3>
      </div>
      <p className="text-xs sm:text-sm text-slate-400 mb-6">
        Querying real-time MCP adapters, fetching direct item pages, and comparing best prices...
      </p>

      {/* Platform Checklist Progress */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {PLATFORMS.map((platform, idx) => {
          const isDone = idx < completedCount;
          return (
            <div
              key={platform.id}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all ${
                isDone
                  ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-300'
                  : 'bg-slate-800/40 border-slate-700/40 text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <span className="w-4 h-4 border-2 border-slate-600 border-t-emerald-400 rounded-full animate-spin shrink-0" />
              )}
              <span className="truncate">{platform.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
