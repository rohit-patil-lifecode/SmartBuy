import React, { useState } from 'react';
import { CanonicalProduct } from '../types';
import { Copy, Check, X, Share2, Sparkles } from 'lucide-react';

interface ShareComparisonModalProps {
  product: CanonicalProduct;
  onClose: () => void;
}

export const ShareComparisonModal: React.FC<ShareComparisonModalProps> = ({ product, onClose }) => {
  const [copied, setCopied] = useState(false);

  const formattedShareText = `🛍️ *${product.title}*
💰 *Best Price*: ${product.formattedLowestPrice} on ${product.lowestPlatform.toUpperCase()}

📊 *Platform Comparison*:
${product.listings
  .filter((l) => l.price)
  .map((l) => `• ${l.platformName}: ${l.formattedPrice} ${l.isLowest ? '👑 BEST PRICE' : ''} (${l.productUrl})`)
  .join('\n')}

_Compared on SmartBuy: Search once. Compare everywhere._`;

  const handleCopy = () => {
    navigator.clipboard.writeText(formattedShareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Share2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">Share Price Comparison</h3>
            <p className="text-xs text-slate-400">Copy formatted comparison text with direct platform links</p>
          </div>
        </div>

        {/* Preview Box */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 mb-5 whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed">
          {formattedShareText}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/25 transition-all"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Summary & Links</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
