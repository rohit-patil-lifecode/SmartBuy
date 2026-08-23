import React from 'react';
import { PackageSearch } from 'lucide-react';

interface EmptyStateProps {
  query: string;
  onSelectSuggestion?: (query: string) => void;
}

const SUGGESTIONS = [
  'iPhone 16 128GB',
  'Rin Matic Liquid 4L',
  'Cadbury Bournvita 500g',
  'Logitech K380',
  'Aashirvaad Atta 5kg',
];

export const EmptyState: React.FC<EmptyStateProps> = ({ query, onSelectSuggestion }) => {
  return (
    <div className="w-full max-w-lg mx-auto my-12 p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center shadow-xl">
      <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-400">
        <PackageSearch className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-white mb-2">No matching products found</h3>
      <p className="text-sm text-slate-400 mb-6">
        We couldn't find exact listings for <span className="text-slate-200 font-semibold">"{query}"</span> across our commerce partners.
      </p>

      <div className="bg-slate-950/60 p-4 rounded-xl text-left border border-slate-800/80 mb-6 text-xs sm:text-sm text-slate-400 space-y-1.5">
        <div className="font-semibold text-slate-300 mb-1">Try:</div>
        <div>• Using a broader product or brand name</div>
        <div>• Removing specific pack size or color variant</div>
        <div>• Checking for common spelling mistakes</div>
      </div>

      {onSelectSuggestion && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-slate-400">Try searching:</span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSelectSuggestion(s)}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-full text-xs font-medium border border-slate-700 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
