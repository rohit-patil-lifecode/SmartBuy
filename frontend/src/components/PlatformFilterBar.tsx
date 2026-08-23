import React from 'react';
import { PlatformId } from '../types';
import { Zap, Check, SlidersHorizontal } from 'lucide-react';

interface PlatformFilterBarProps {
  selectedPlatforms: PlatformId[];
  onTogglePlatform: (id: PlatformId) => void;
  onSelectAll: () => void;
  onSelectQuickCommerceOnly: () => void;
  sortBy: 'lowest_price' | 'discount' | 'delivery';
  onSortChange: (sort: 'lowest_price' | 'discount' | 'delivery') => void;
}

const ALL_PLATFORMS: { id: PlatformId; name: string; isQuick: boolean }[] = [
  { id: 'amazon', name: 'Amazon', isQuick: false },
  { id: 'flipkart', name: 'Flipkart', isQuick: false },
  { id: 'blinkit', name: 'Blinkit', isQuick: true },
  { id: 'zepto', name: 'Zepto', isQuick: true },
  { id: 'bigbasket', name: 'BigBasket', isQuick: false },
  { id: 'swiggy', name: 'Swiggy', isQuick: true },
];

export const PlatformFilterBar: React.FC<PlatformFilterBarProps> = ({
  selectedPlatforms,
  onTogglePlatform,
  onSelectAll,
  onSelectQuickCommerceOnly,
  sortBy,
  onSortChange,
}) => {
  const isAllSelected = selectedPlatforms.length === ALL_PLATFORMS.length;
  const isQuickOnly = selectedPlatforms.length === 3 && selectedPlatforms.every(p => ['blinkit', 'zepto', 'swiggy'].includes(p));

  return (
    <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-2xl p-3 sm:p-4 mb-6 shadow-md backdrop-blur-md">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        {/* Platform Selection Pills */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Platforms:</span>
          </span>

          <button
            type="button"
            onClick={onSelectAll}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
              isAllSelected
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm shadow-emerald-500/20'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
            }`}
          >
            All (6)
          </button>

          <button
            type="button"
            onClick={onSelectQuickCommerceOnly}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
              isQuickOnly
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm shadow-amber-500/20'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-amber-300'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>10m Quick Commerce</span>
          </button>

          <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

          {ALL_PLATFORMS.map((p) => {
            const isSelected = selectedPlatforms.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onTogglePlatform(p.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                  isSelected
                    ? 'bg-slate-800 text-emerald-400 border-emerald-500/50'
                    : 'bg-slate-900/60 text-slate-500 border-slate-800 hover:text-slate-300'
                }`}
              >
                {isSelected && <Check className="w-3 h-3 text-emerald-400" />}
                <span>{p.name}</span>
                {p.isQuick && <span className="text-[10px] text-amber-400/80">⚡</span>}
              </button>
            );
          })}
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 self-end md:self-auto text-xs">
          <span className="text-slate-400 font-medium">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as any)}
            className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-emerald-500 font-medium cursor-pointer"
          >
            <option value="lowest_price">Lowest Price (Default)</option>
            <option value="discount">Highest Discount (% Off)</option>
            <option value="delivery">Fastest Delivery Time</option>
          </select>
        </div>
      </div>
    </div>
  );
};
