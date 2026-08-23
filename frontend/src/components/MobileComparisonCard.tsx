import React from 'react';
import { CanonicalProduct, PlatformId } from '../types';
import { ExternalLink, Sparkles, Clock, Share2, Tag } from 'lucide-react';

interface MobileComparisonCardProps {
  product: CanonicalProduct;
  selectedPlatforms?: PlatformId[];
  onShareProduct?: (product: CanonicalProduct) => void;
}

export const MobileComparisonCard: React.FC<MobileComparisonCardProps> = ({
  product,
  selectedPlatforms = ['amazon', 'flipkart', 'blinkit', 'zepto', 'bigbasket', 'swiggy'],
  onShareProduct,
}) => {
  const visibleListings = product.listings.filter((l) => selectedPlatforms.includes(l.platform));
  const maxMrp = Math.max(...product.listings.map((l) => l.mrp || l.price || 0));
  const savingsVsMrp = maxMrp > product.lowestPrice ? maxMrp - product.lowestPrice : 0;

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col gap-4">
      {/* Product Image & Title Header */}
      <div className="flex items-start gap-3.5">
        <img
          src={product.imageUrl}
          alt={product.title}
          className="w-20 h-20 object-contain rounded-xl bg-slate-950 p-2 border border-slate-800 shrink-0"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://m.media-amazon.com/images/I/61tJ0W9w4SL._SX679_.jpg';
          }}
        />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-100 text-sm leading-snug line-clamp-2 mb-1.5">
            {product.title}
          </h3>
          <div className="flex items-center justify-between">
            {product.brand && (
              <span className="inline-block text-[11px] font-medium text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
                {product.brand}
              </span>
            )}
            {onShareProduct && (
              <button
                type="button"
                onClick={() => onShareProduct(product)}
                className="text-slate-400 hover:text-emerald-400 p-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 transition-colors flex items-center gap-1 text-xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Lowest Price Banner */}
      <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-xl p-3 flex items-center justify-between">
        <div>
          <span className="text-xs text-emerald-400 font-medium block">Lowest price</span>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-white tracking-tight">
              {product.formattedLowestPrice}
            </span>
            {savingsVsMrp > 0 && (
              <span className="text-xs text-emerald-400 font-medium flex items-center gap-0.5">
                <Tag className="w-3 h-3" />
                Save ₹{savingsVsMrp.toLocaleString('en-IN')}
              </span>
            )}
          </div>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 uppercase">
          on {product.lowestPlatform}
        </span>
      </div>

      {/* Platform Comparison List */}
      <div className="space-y-2 pt-1">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
          Compare across platforms
        </span>
        {visibleListings.map((listing) => {
          return (
            <div
              key={listing.platform}
              className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                listing.isLowest
                  ? 'bg-slate-800/90 border-emerald-500/40 shadow-sm'
                  : 'bg-slate-950/40 border-slate-800/80'
              }`}
            >
              {/* Platform Info & Badge */}
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-200 text-sm capitalize">
                    {listing.platformName}
                  </span>
                  {listing.isLowest && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                      <Sparkles className="w-2.5 h-2.5" />
                      BEST PRICE
                    </span>
                  )}
                </div>
                {listing.deliveryEstimate && (
                  <span className="text-[11px] text-slate-400">
                    {listing.deliveryEstimate}
                  </span>
                )}
              </div>

              {/* Price, MRP & View Button */}
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-end">
                  <span className={`font-bold text-sm sm:text-base ${
                    listing.isLowest ? 'text-emerald-400' : 'text-slate-200'
                  }`}>
                    {listing.formattedPrice}
                  </span>
                  {listing.mrp && listing.mrp > (listing.price || 0) && (
                    <span className="text-[10px] text-slate-400 line-through">
                      ₹{listing.mrp.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
                <a
                  href={listing.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    listing.isLowest
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  }`}
                >
                  <span>View</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Freshness Timestamp */}
      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
        <Clock className="w-3.5 h-3.5" />
        <span>Price verified directly from platform catalog</span>
      </div>
    </div>
  );
};
