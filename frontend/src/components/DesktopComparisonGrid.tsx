import React from 'react';
import { CanonicalProduct, PlatformId } from '../types';
import { ExternalLink, Check, Sparkles, Share2, Tag } from 'lucide-react';

interface DesktopComparisonGridProps {
  products: CanonicalProduct[];
  selectedPlatforms?: PlatformId[];
  onShareProduct?: (product: CanonicalProduct) => void;
}

const ALL_PLATFORM_COLS: { id: PlatformId; name: string; bgBadge: string }[] = [
  { id: 'amazon', name: 'Amazon', bgBadge: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  { id: 'flipkart', name: 'Flipkart', bgBadge: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  { id: 'blinkit', name: 'Blinkit', bgBadge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  { id: 'zepto', name: 'Zepto', bgBadge: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  { id: 'bigbasket', name: 'BigBasket', bgBadge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  { id: 'swiggy', name: 'Swiggy', bgBadge: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
];

export const DesktopComparisonGrid: React.FC<DesktopComparisonGridProps> = ({
  products,
  selectedPlatforms = ['amazon', 'flipkart', 'blinkit', 'zepto', 'bigbasket', 'swiggy'],
  onShareProduct,
}) => {
  const visibleCols = ALL_PLATFORM_COLS.filter((col) => selectedPlatforms.includes(col.id));

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/90 shadow-2xl">
      <table className="w-full text-left border-collapse min-w-[900px]">
        {/* Sticky Table Header */}
        <thead className="bg-slate-950/85 sticky top-0 z-10 backdrop-blur-md border-b border-slate-800">
          <tr>
            <th className="py-4 px-6 text-xs font-semibold uppercase tracking-wider text-slate-400 w-72">
              Product
            </th>
            {visibleCols.map((col) => (
              <th key={col.id} className="py-4 px-4 text-xs font-semibold uppercase tracking-wider text-slate-300 text-center">
                <span className={`inline-block px-2.5 py-1 rounded-md border text-xs font-medium ${col.bgBadge}`}>
                  {col.name}
                </span>
              </th>
            ))}
            <th className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-emerald-400 text-right w-44">
              Lowest Price
            </th>
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-slate-800/80 text-sm">
          {products.map((product) => {
            const minListing = product.listings.find((l) => l.isLowest) || product.listings[0];
            const maxMrp = Math.max(...product.listings.map((l) => l.mrp || l.price || 0));
            const savingsVsMrp = maxMrp > product.lowestPrice ? maxMrp - product.lowestPrice : 0;

            return (
              <tr key={product.id} className="hover:bg-slate-800/40 transition-colors group">
                {/* Product Column */}
                <td className="py-5 px-6 align-top">
                  <div className="flex items-start gap-4">
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      className="w-16 h-16 object-contain rounded-xl bg-slate-950 p-1.5 border border-slate-800 shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://m.media-amazon.com/images/I/61tJ0W9w4SL._SX679_.jpg';
                      }}
                    />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-100 text-sm leading-snug line-clamp-2 mb-1 group-hover:text-emerald-300 transition-colors">
                        {product.title}
                      </h3>
                      <div className="flex items-center gap-2">
                        {product.brand && (
                          <span className="inline-block text-[11px] font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                            {product.brand}
                          </span>
                        )}
                        {onShareProduct && (
                          <button
                            type="button"
                            onClick={() => onShareProduct(product)}
                            className="text-slate-400 hover:text-emerald-400 p-1 rounded hover:bg-slate-800 transition-colors"
                            title="Share price comparison"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Platform Price Columns */}
                {visibleCols.map((col) => {
                  const listing = product.listings.find((l) => l.platform === col.id);

                  if (!listing || !listing.price) {
                    return (
                      <td key={col.id} className="py-5 px-3 text-center align-top">
                        <span className="text-xs text-slate-600 italic">Not listed</span>
                      </td>
                    );
                  }

                  return (
                    <td key={col.id} className="py-5 px-3 text-center align-top">
                      <div className="flex flex-col items-center gap-1">
                        {/* Price & MRP */}
                        <div className="flex flex-col items-center">
                          <span className={`font-bold text-sm sm:text-base ${
                            listing.isLowest ? 'text-emerald-400' : 'text-slate-200'
                          }`}>
                            {listing.formattedPrice}
                          </span>
                          {listing.mrp && listing.mrp > listing.price && (
                            <span className="text-[11px] text-slate-400 line-through">
                              ₹{listing.mrp.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        {/* Best Price Indicator */}
                        {listing.isLowest && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse">
                            <Sparkles className="w-2.5 h-2.5" />
                            BEST PRICE
                          </span>
                        )}

                        {/* Delivery Estimate */}
                        {listing.deliveryEstimate && (
                          <span className="text-[11px] text-slate-400 leading-tight">
                            {listing.deliveryEstimate}
                          </span>
                        )}

                        {/* Direct Platform View Link */}
                        <a
                          href={listing.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mt-1 inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                            listing.isLowest
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm shadow-emerald-500/30'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700'
                          }`}
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </td>
                  );
                })}

                {/* Lowest Price Column */}
                <td className="py-5 px-6 text-right align-top">
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-lg font-extrabold text-emerald-400">
                      {product.formattedLowestPrice}
                    </span>
                    <span className="text-xs text-slate-400">
                      on <span className="text-emerald-300 font-semibold uppercase">{product.lowestPlatform}</span>
                    </span>
                    {savingsVsMrp > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60 font-semibold">
                        <Tag className="w-3 h-3" />
                        Save ₹{savingsVsMrp.toLocaleString('en-IN')}
                      </span>
                    )}
                    <div className="flex items-center gap-1 text-[11px] text-emerald-400/80 mt-0.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Verified direct link</span>
                    </div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
