import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  MessageCircle,
  Bookmark,
  Flag,
  ShieldCheck,
  Edit3,
  Trash2,
  CheckCircle,
  TrendingDown,
  Scale,
  Share2,
  Eye,
} from 'lucide-react';
import { api } from '../api.js';
import { formatINR, calculateDiscountPercent } from '../utils/marketplaceUtils.js';
import { resolveListingImage } from '../utils/assetMap.js';

export const ProductDetailsModal = ({
  listing,
  currentUser,
  isWishlisted,
  isCompared = false,
  onToggleWishlist,
  onToggleCompare,
  onOpenEnquiry,
  onOpenReport,
  onEditListing,
  onMarkAsSold,
  onDeleteListing,
  onSelectSimilar,
  onShowToast,
  similarListings = [],
  onClose,
}) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [liveListing, setLiveListing] = useState(listing);
  const [liveSimilar, setLiveSimilar] = useState(similarListings);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setLiveListing(listing);
    setLiveSimilar(similarListings);
    setSelectedImageIndex(0);
    setConfirmingDelete(false);

    if (!listing?.id) return;
    let active = true;
    api
      .getListingById(listing.id)
      .then((res) => {
        if (!active) return;
        if (res.listing) setLiveListing(res.listing);
        if (Array.isArray(res.similar) && res.similar.length > 0) {
          setLiveSimilar(res.similar);
        }
      })
      .catch(() => {
        // Keep initial listing snapshot if detail refresh fails
      });
    return () => {
      active = false;
    };
  }, [listing?.id]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!liveListing) return null;

  const isOwner = currentUser && currentUser.id === liveListing.sellerId;
  const isAvailable = liveListing.status === 'Active';
  const isSold = liveListing.status === 'Sold';

  const formattedPrice = formatINR(liveListing.price);
  const formattedOriginalPrice = liveListing.originalPrice
    ? formatINR(liveListing.originalPrice)
    : null;
  const discountPercent = calculateDiscountPercent(liveListing.price, liveListing.originalPrice);

  const dateFormatted = new Date(liveListing.createdAt).toLocaleDateString('en-IN', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleShare = async () => {
    const summary = `${liveListing.title} — ${formattedPrice} (${liveListing.condition}) at ${liveListing.college}. Pickup: ${liveListing.pickupLocationDescription}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summary);
      }
      onShowToast?.('Listing summary copied for sharing with classmates.', 'success');
    } catch {
      onShowToast?.('Listing ready to share: ' + liveListing.title, 'info');
    }
  };

  const images = Array.isArray(liveListing.images) && liveListing.images.length > 0
    ? liveListing.images
    : ['/images/items/default_item.svg'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={liveListing.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col my-6 max-h-[92vh]">
        {/* Modal Top Bar */}
        <div className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between bg-[#F7F9FC]">
          <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
            <span className="font-semibold text-[#12213A] truncate">{liveListing.college}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{liveListing.condition}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{liveListing.listingType}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              className="p-1.5 rounded-lg text-slate-500 hover:text-[#12213A] hover:bg-slate-200/70 transition-colors"
              aria-label="Copy listing summary"
              title="Copy listing summary"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
              aria-label="Close listing details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-8 flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            {/* Left: Product Images & Pickup Point */}
            <div className="space-y-4">
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#EFF2F6] border border-slate-200">
                <img
                  src={resolveListingImage(images[selectedImageIndex] || images[0])}
                  alt={liveListing.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '/images/items/default_item.svg';
                  }}
                />

                {!isAvailable && (
                  <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <span className="text-white text-sm font-semibold tracking-wide px-4 py-1.5 bg-slate-900 rounded-md border border-slate-700">
                      {isSold ? 'Sold to Fellow Student' : liveListing.status}
                    </span>
                  </div>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all bg-[#EFF2F6] ${
                        selectedImageIndex === idx
                          ? 'border-[#3068E0]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={resolveListingImage(img)} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Pickup & Campus Safety Box */}
              <div className="p-4 rounded-xl border border-slate-200/80 bg-[#F7F9FC] space-y-2">
                <div className="text-xs font-semibold text-[#12213A] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#3068E0]" />
                  Designated Campus Handover Point
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-5">
                  {liveListing.pickupLocationDescription}
                </p>
                <div className="text-[11px] text-slate-500 pl-5 pt-2 border-t border-slate-200/70 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Meet at well-lit public campus locations and inspect before payment.</span>
                </div>
              </div>
            </div>

            {/* Right: Contiguous Purchase/Enquiry Module */}
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>Listed {dateFormatted}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    {liveListing.views ?? 1} views
                  </span>
                  {typeof liveListing.wishlistCount === 'number' && liveListing.wishlistCount > 0 && (
                    <>
                      <span aria-hidden="true">&middot;</span>
                      <span className="tabular-nums">{liveListing.wishlistCount} saved</span>
                    </>
                  )}
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-[#12213A] leading-snug">
                  {liveListing.title}
                </h1>
              </div>

              {/* Price Summary */}
              <div className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200/90 flex items-baseline justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">Asking Price</div>
                  <div className="flex items-baseline gap-2.5 mt-0.5">
                    <span className="text-2xl font-extrabold text-[#12213A] tabular-nums">
                      {liveListing.listingType === 'Donation' && liveListing.price === 0
                        ? 'Free'
                        : formattedPrice}
                    </span>
                    {formattedOriginalPrice && liveListing.originalPrice > liveListing.price && (
                      <span className="text-sm text-slate-400 line-through tabular-nums">
                        {formattedOriginalPrice}
                      </span>
                    )}
                  </div>
                </div>

                {discountPercent > 0 && (
                  <div className="text-right">
                    <div className="text-sm font-bold text-emerald-700 tabular-nums">
                      {discountPercent}% off MRP
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      Save {formatINR(liveListing.originalPrice - liveListing.price)}
                    </div>
                  </div>
                )}
              </div>

              {/* Price History */}
              {liveListing.priceHistory && liveListing.priceHistory.length > 0 && (
                <div className="p-3.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                    <TrendingDown className="w-4 h-4 text-emerald-600" />
                    <span>Price Change History</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {liveListing.priceHistory.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-slate-700 bg-white px-2.5 py-2 rounded-lg border border-emerald-100"
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold text-[#12213A] tabular-nums">
                            {formatINR(item.previousPrice)} &rarr; {formatINR(item.price)}
                            {item.price < item.previousPrice && (
                              <span className="ml-1.5 text-emerald-700">
                                (-{formatINR(item.previousPrice - item.price)})
                              </span>
                            )}
                          </div>
                          {item.note && <div className="text-[11px] text-slate-500">{item.note}</div>}
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {new Date(item.changedAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2.5">
                {isOwner ? (
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                      You are the seller of this listing. Manage details or status below.
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onEditListing(liveListing)}
                        className="py-2.5 px-4 bg-white border border-slate-200 hover:border-slate-300 text-[#12213A] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Edit3 className="w-4 h-4 text-slate-500" />
                        Edit Listing
                      </button>
                      {isAvailable && (
                        <button
                          type="button"
                          onClick={() => onMarkAsSold(liveListing)}
                          className="py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Mark as Sold
                        </button>
                      )}
                    </div>
                    {!confirmingDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(true)}
                        className="w-full py-2 px-4 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete Listing
                      </button>
                    ) : (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs">
                        <span className="text-rose-800 font-medium">Permanently delete this listing?</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmingDelete(false)}
                            className="px-2.5 py-1 rounded bg-white text-slate-700 border border-slate-200 font-medium"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteListing(liveListing.id)}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold"
                          >
                            Confirm Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenEnquiry(liveListing)}
                      disabled={!isAvailable}
                      className="w-full py-3 px-4 bg-[#12213A] hover:bg-[#1b3155] text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <MessageCircle className="w-4 h-4 text-[#34C4CF]" />
                      {isAvailable ? 'Contact Seller / Make Offer' : 'Item No Longer Available'}
                    </button>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(liveListing.id)}
                        className={`py-2 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                          isWishlisted
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-rose-600' : ''}`} />
                        {isWishlisted ? 'Saved' : 'Save'}
                      </button>

                      {onToggleCompare && isAvailable && (
                        <button
                          type="button"
                          onClick={() => onToggleCompare(liveListing)}
                          className={`py-2 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                            isCompared
                              ? 'bg-[#3068E0] text-white border-[#3068E0]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                          {isCompared ? 'Compared' : 'Compare'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenReport(liveListing)}
                        className="py-2 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Flag className="w-3.5 h-3.5 text-slate-400" />
                        Report
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Seller Information */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#12213A] text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {liveListing.sellerName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#12213A] text-sm truncate">
                        {liveListing.sellerName}
                      </span>
                      <span className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1 shrink-0">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified Student
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">{liveListing.sellerCollege}</p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5 pt-1">
                <h2 className="text-xs font-semibold text-slate-500">Description</h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {liveListing.description}
                </p>
              </div>
            </div>
          </div>

          {/* Similar Products */}
          {liveSimilar.length > 0 && (
            <div className="pt-8 border-t border-slate-100 space-y-4">
              <h2 className="text-sm font-bold text-[#12213A]">Similar Campus Listings</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {liveSimilar.map((sim) => (
                  <button
                    key={sim.id}
                    type="button"
                    onClick={() => onSelectSimilar && onSelectSimilar(sim)}
                    className="p-3 rounded-xl border border-slate-200 hover:border-slate-300 text-left transition-all group bg-[#F7F9FC]/60"
                  >
                    <img
                      src={resolveListingImage(sim.images?.[0])}
                      alt={sim.title}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] rounded-lg object-cover mb-2 bg-[#EFF2F6]"
                    />
                    <div className="text-xs font-semibold text-[#12213A] truncate group-hover:text-[#3068E0]">
                      {sim.title}
                    </div>
                    <div className="text-xs font-bold text-slate-800 mt-1 tabular-nums">
                      {formatINR(sim.price)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
