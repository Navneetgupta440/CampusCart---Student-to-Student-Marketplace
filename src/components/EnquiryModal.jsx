import React, { useState, useEffect } from 'react';
import { X, Send, ShieldCheck, AlertCircle } from 'lucide-react';
import { api } from '../api.js';
import { formatINR } from '../utils/marketplaceUtils.js';
import { resolveListingImage } from '../utils/assetMap.js';

const QUICK_PROMPTS = [
  'Hi, is this still available? Can we meet at the campus library?',
  'I am interested in buying this item. What time works best for pickup?',
  'Can I inspect the condition briefly before finalizing at the student center?',
];

const MEETUP_SLOTS = [
  'Today 5–6 PM',
  'Tomorrow Lunch (1–2 PM)',
  'Tomorrow Evening (5–7 PM)',
  'This Weekend Morning',
];

export const EnquiryModal = ({
  isOpen,
  onClose,
  listing,
  onSuccess,
}) => {
  const [message, setMessage] = useState('');
  const [offeredPrice, setOfferedPrice] = useState('');
  const [meetupSlot, setMeetupSlot] = useState(MEETUP_SLOTS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && listing) {
      setOfferedPrice(listing.price > 0 ? String(listing.price) : '');
      setMeetupSlot(MEETUP_SLOTS[0]);
      setError(null);
    }
  }, [isOpen, listing]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !listing) return null;

  const tenPercentOff = Math.max(0, Math.round((listing.price * 0.9) / 10) * 10);
  const fifteenPercentOff = Math.max(0, Math.round((listing.price * 0.85) / 10) * 10);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      setError('Please write at least 5 characters in your enquiry message.');
      return;
    }

    if (offeredPrice !== '') {
      const parsed = Number(offeredPrice);
      if (isNaN(parsed) || parsed < 0) {
        setError('Proposed offer must be a valid non-negative rupee amount.');
        return;
      }
    }

    setError(null);
    setLoading(true);
    try {
      const res = await api.createEnquiry({
        listingId: listing.id,
        message: message.trim(),
        offeredPrice: offeredPrice !== '' ? Number(offeredPrice) : undefined,
        meetupSlot,
      });
      onSuccess(res.message);
      setMessage('');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to dispatch enquiry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Contact seller ${listing.sellerName}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col my-6 max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#12213A]">Contact Seller &amp; Propose Handover</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Direct campus inbox to {listing.sellerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close enquiry dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Listing preview banner */}
        <div className="px-6 py-3.5 bg-[#F7F9FC] border-b border-slate-100 flex items-center gap-3">
          <img
            src={resolveListingImage(listing.images?.[0])}
            alt={listing.title}
            referrerPolicy="no-referrer"
            className="w-14 h-11 rounded-lg object-cover bg-[#EFF2F6] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-xs font-semibold text-[#12213A] line-clamp-1">{listing.title}</h3>
            <div className="text-xs font-bold text-[#3068E0] tabular-nums mt-0.5">
              {formatINR(listing.price)} &middot; {listing.condition}
            </div>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Optional Student Offer Price */}
          {listing.listingType === 'Sale' && listing.price > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="enquiry-offer" className="text-xs font-semibold text-slate-700">
                  Proposed Offer (₹ INR)
                </label>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Asking {formatINR(listing.price)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="enquiry-offer"
                  type="number"
                  min={0}
                  value={offeredPrice}
                  onChange={(e) => setOfferedPrice(e.target.value)}
                  className="w-28 px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0] font-mono tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setOfferedPrice(String(listing.price))}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:border-[#3068E0] text-slate-700 tabular-nums"
                >
                  Full ({formatINR(listing.price)})
                </button>
                {tenPercentOff < listing.price && (
                  <button
                    type="button"
                    onClick={() => setOfferedPrice(String(tenPercentOff))}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:border-[#3068E0] text-slate-700 tabular-nums"
                  >
                    -10% ({formatINR(tenPercentOff)})
                  </button>
                )}
                {fifteenPercentOff < tenPercentOff && (
                  <button
                    type="button"
                    onClick={() => setOfferedPrice(String(fifteenPercentOff))}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:border-[#3068E0] text-slate-700 tabular-nums"
                  >
                    -15% ({formatINR(fifteenPercentOff)})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Meetup Window */}
          <div className="space-y-1.5">
            <label htmlFor="enquiry-meetup" className="block text-xs font-semibold text-slate-700">
              Preferred Campus Meetup Window
            </label>
            <select
              id="enquiry-meetup"
              value={meetupSlot}
              onChange={(e) => setMeetupSlot(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            >
              {MEETUP_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
              <option value="Flexible — let's coordinate in inbox">Flexible — let&apos;s coordinate in inbox</option>
            </select>
          </div>

          <div>
            <label htmlFor="enquiry-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Message to Seller *
            </label>
            <textarea
              id="enquiry-message"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about book edition, accessories included, or confirm handover spot..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
              <span>Minimum 5 characters</span>
              <span>{message.length}/1000</span>
            </div>
          </div>

          {/* Quick prompt suggestions */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-500">Quick templates:</span>
            <div className="flex flex-col gap-1">
              {QUICK_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMessage(prompt)}
                  className="text-left text-xs text-slate-600 hover:text-[#3068E0] hover:bg-blue-50/50 p-2 rounded-lg transition-colors border border-slate-100"
                >
                  &ldquo;{prompt}&rdquo;
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-100 text-emerald-900 text-[11px] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              Your message and offer go directly to the seller&apos;s CampusCart inbox. Continue the conversation anytime under Student Dashboard &rarr; Sent Enquiries.
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#3068E0] hover:bg-[#2253bc] rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Sending...' : 'Send Enquiry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
