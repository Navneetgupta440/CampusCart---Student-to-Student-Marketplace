import React, { useState, useEffect } from 'react';
import { Scale, X, ArrowUpRight, Trash2, MapPin } from 'lucide-react';
import {
  formatINR,
  calculateDiscountPercent,
  analyzeComparison,
} from '../utils/marketplaceUtils.js';
import { resolveListingImage } from '../utils/assetMap.js';

export const CompareDrawer = ({
  items = [],
  onRemove,
  onClear,
  onSelectListing,
}) => {
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (items.length === 0 && modalOpen) {
      setModalOpen(false);
    }
  }, [items.length, modalOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  if (items.length === 0) return null;

  const analysis = analyzeComparison(items);

  return (
    <>
      {/* Compact bottom dock */}
      <div
        role="region"
        aria-label="Listing comparison tray"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl bg-[#12213A] text-white rounded-xl shadow-2xl border border-slate-700/80 px-4 py-3 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Scale className="w-4 h-4 text-[#34C4CF] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold whitespace-nowrap">
              Compare ({items.length}/3)
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-300 truncate">
              {items.map((item, idx) => (
                <span key={item.id} className="truncate max-w-[140px]">
                  {idx > 0 && <span className="mr-2 text-slate-500">&middot;</span>}
                  {item.title}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClear}
            className="px-2.5 py-1.5 text-xs text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-1.5 bg-[#3068E0] hover:bg-[#2555b8] text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Compare Side by Side
          </button>
        </div>
      </div>

      {/* Side-by-side comparison modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-side listing comparison"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-5xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#12213A]">
                  Side-by-Side Comparison ({items.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Compare student prices, savings off MRP, condition, and campus handover spots.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close comparison dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto overflow-x-auto p-5 sm:p-6">
              <div
                className="grid gap-5 min-w-[560px]"
                style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
              >
                {items.map((item) => {
                  const discount = calculateDiscountPercent(item.price, item.originalPrice);
                  const isLowest = items.length > 1 && analysis.lowestPriceId === item.id;
                  const isBestSavings =
                    items.length > 1 &&
                    analysis.bestSavingsId === item.id &&
                    analysis.highestDiscountPercent > 0;

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between bg-[#F7F9FC]/60"
                    >
                      <div>
                        <div className="relative h-44 sm:h-48 bg-[#EFF2F6]">
                          <img
                            src={resolveListingImage(item.images?.[0])}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => onRemove(item.id)}
                            aria-label={`Remove ${item.title} from comparison`}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 text-slate-600 hover:text-rose-600 shadow-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="p-4 space-y-4">
                          <div>
                            <div className="text-[11px] font-semibold text-emerald-700 min-h-[16px]">
                              {isBestSavings
                                ? `Highest savings (${discount}% off MRP)`
                                : isLowest
                                ? 'Lowest asking price'
                                : ''}
                            </div>
                            <h3 className="text-sm font-bold text-[#12213A] line-clamp-2 mt-0.5">
                              {item.title}
                            </h3>
                          </div>

                          <dl className="space-y-2.5 text-xs border-t border-slate-200/80 pt-3">
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-slate-500">Asking Price</dt>
                              <dd className="font-bold text-[#12213A] text-sm tabular-nums">
                                {formatINR(item.price)}
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-slate-500">Original MRP</dt>
                              <dd className="text-slate-700 tabular-nums">
                                {item.originalPrice ? formatINR(item.originalPrice) : '—'}
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-slate-500">Savings</dt>
                              <dd className="font-semibold text-emerald-700 tabular-nums">
                                {discount > 0
                                  ? `${discount}% (${formatINR(item.originalPrice - item.price)})`
                                  : '—'}
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-slate-500">Condition</dt>
                              <dd className="font-medium text-[#12213A]">{item.condition}</dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-slate-500">Type</dt>
                              <dd className="text-slate-700">{item.listingType}</dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-slate-500">Campus</dt>
                              <dd className="text-slate-700 text-right truncate max-w-[160px]">
                                {item.college.split(',')[0]}
                              </dd>
                            </div>
                            <div className="pt-2 border-t border-slate-200/70">
                              <dt className="text-slate-500 mb-1 flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                Handover Spot
                              </dt>
                              <dd className="text-slate-700 leading-snug">
                                {item.pickupLocationDescription}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>

                      <div className="p-4 pt-0">
                        <button
                          type="button"
                          onClick={() => {
                            setModalOpen(false);
                            onSelectListing(item);
                          }}
                          className="w-full py-2.5 px-3 bg-[#12213A] hover:bg-[#1a3156] text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <span>Inspect &amp; Contact Seller</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
