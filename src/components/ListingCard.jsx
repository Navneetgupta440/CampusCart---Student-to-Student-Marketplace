import React from 'react';
import { Bookmark, MapPin, Scale } from 'lucide-react';
import {
  formatINR,
  calculateDiscountPercent,
  getLatestPriceDrop,
} from '../utils/marketplaceUtils.js';
import { resolveListingImage } from '../utils/assetMap.js';

export const ListingCard = ({
  listing,
  isWishlisted,
  isCompared = false,
  onToggleWishlist,
  onToggleCompare,
  onSelect,
}) => {
  const isAvailable = listing.status === 'Active';
  const isSold = listing.status === 'Sold';

  const formattedPrice = formatINR(listing.price);
  const formattedOriginalPrice = listing.originalPrice ? formatINR(listing.originalPrice) : null;
  const discountPercent = calculateDiscountPercent(listing.price, listing.originalPrice);
  const priceDrop = getLatestPriceDrop(listing);
  const imageSrc = resolveListingImage(listing.images?.[0]);

  const dateFormatted = new Date(listing.createdAt).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });

  const shortCollege = listing.sellerCollege ? listing.sellerCollege.split(',')[0] : listing.college;

  return (
    <article className="group relative bg-white rounded-xl border border-slate-200/90 overflow-hidden flex flex-col transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300">
      {/* Product Image Slot */}
      <div className="relative aspect-[4/3] bg-[#EFF2F6] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(listing)}
          aria-label={`View details for ${listing.title}`}
          className="block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3068E0]"
        >
          <img
            src={imageSrc}
            alt={listing.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.src = '/images/items/default_item.svg';
            }}
          />
        </button>

        {/* Status overlay if sold or unavailable */}
        {!isAvailable && (
          <div className="pointer-events-none absolute inset-0 bg-slate-950/65 backdrop-blur-[1px] flex items-center justify-center p-4">
            <span className="text-white text-xs font-semibold tracking-wide px-3 py-1 bg-slate-900/90 rounded-md border border-slate-700">
              {isSold ? 'Sold to Peer' : listing.status}
            </span>
          </div>
        )}

        {/* Top-right action icons: Compare + Wishlist */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {onToggleCompare && isAvailable && (
            <button
              type="button"
              onClick={() => onToggleCompare(listing)}
              className={`p-2 rounded-lg backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] ${
                isCompared
                  ? 'bg-[#3068E0] text-white shadow-sm'
                  : 'bg-white/90 text-slate-700 hover:bg-white hover:text-[#12213A]'
              }`}
              aria-label={isCompared ? `Remove ${listing.title} from compare` : `Compare ${listing.title}`}
              aria-pressed={isCompared}
              title={isCompared ? 'Remove from comparison' : 'Compare item'}
            >
              <Scale className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleWishlist(listing.id)}
            className={`p-2 rounded-lg backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] ${
              isWishlisted
                ? 'bg-rose-50 text-rose-600 shadow-sm'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-slate-900'
            }`}
            aria-label={
              isWishlisted
                ? `Remove ${listing.title} from saved wishlist`
                : `Save ${listing.title} to wishlist`
            }
            aria-pressed={isWishlisted}
          >
            <Bookmark className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600' : ''}`} />
          </button>
        </div>

        {/* Single subtle status tag strictly for active price drops */}
        {priceDrop && isAvailable && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 text-[11px] font-semibold bg-[#12213A]/90 text-white backdrop-blur-sm px-2.5 py-1 rounded-md tabular-nums">
            Dropped {formatINR(priceDrop.dropAmount)}
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          {/* Clean unboxed metadata line */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
            <span className="truncate font-medium text-slate-600">{shortCollege}</span>
            <span aria-hidden="true">&middot;</span>
            <span className="shrink-0">{listing.condition}</span>
            <span aria-hidden="true">&middot;</span>
            <span className="shrink-0">{dateFormatted}</span>
          </div>

          {/* Product Title */}
          <h3 className="text-[15px] font-semibold text-[#12213A] leading-snug">
            <button
              type="button"
              onClick={() => onSelect(listing)}
              className="text-left line-clamp-2 hover:text-[#3068E0] transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {listing.title}
            </button>
          </h3>
        </div>

        {/* Price & Pickup Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-base font-bold text-[#12213A] tabular-nums">
                {listing.listingType === 'Donation' && listing.price === 0 ? 'Free' : formattedPrice}
              </span>
              {formattedOriginalPrice && listing.originalPrice > listing.price && (
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  {formattedOriginalPrice}
                </span>
              )}
              {discountPercent >= 15 && (
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {discountPercent}% off
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-500 mt-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{listing.pickupLocationDescription}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelect(listing)}
            className="text-xs font-semibold text-[#3068E0] shrink-0 hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] rounded px-1 py-0.5"
          >
            View &rarr;
          </button>
        </div>
      </div>
    </article>
  );
};
