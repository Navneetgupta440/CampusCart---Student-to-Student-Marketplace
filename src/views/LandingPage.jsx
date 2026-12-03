import React, { useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { ListingCard } from '../components/ListingCard.jsx';
import { HERO_STUDY_IMAGE } from '../utils/assetMap.js';
import { formatINR } from '../utils/marketplaceUtils.js';

export const LandingPage = ({
  categories,
  recentListings,
  marketplaceStats,
  wishlistIds,
  compareIds = new Set(),
  onToggleWishlist,
  onToggleCompare,
  onSelectListing,
  onNavigate,
  onOpenCreateListing,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [quickCategory, setQuickCategory] = useState('all');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onNavigate('marketplace', { search: searchQuery });
  };

  const quickTabs = [
    { id: 'all', label: 'All Essentials' },
    { id: 'cat-books', label: 'Textbooks' },
    { id: 'cat-electronics', label: 'Electronics' },
    { id: 'cat-calculators', label: 'Calculators' },
    { id: 'cat-furniture', label: 'Hostel Gear' },
    { id: 'cat-lab-equip', label: 'Lab & Kits' },
  ];

  const displayedListings =
    quickCategory === 'all'
      ? recentListings.slice(0, 8)
      : recentListings.filter((item) => item.categoryId === quickCategory).slice(0, 8);

  const activeCount = marketplaceStats?.activeListings ?? recentListings.length;
  const avgDiscount = marketplaceStats?.averageDiscountPercent ?? 62;
  const totalSavings = marketplaceStats?.totalPotentialSavings ?? 7500;
  const priceDropCount = marketplaceStats?.priceDropCount ?? 3;

  return (
    <div className="space-y-20 pb-20">
      {/* Section 1: Split Editorial Storefront Hero */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy & Search Column */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#3068E0]">
                Verified Student Marketplace &middot; Zero Listing Fees
              </p>

              <h1
                className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#12213A] leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Buy smart, pass gear forward across campus.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Trade semester textbooks, scientific calculators, lab kits, and hostel study essentials directly with peers at your college—inspect in person before you pay.
              </p>

              {/* Unified Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center gap-2 p-1.5 bg-[#F7F9FC] rounded-xl border border-slate-200 focus-within:bg-white focus-within:border-[#3068E0] focus-within:ring-2 focus-within:ring-[#3068E0]/20 transition-all"
              >
                <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
                <label htmlFor="hero-search-input" className="sr-only">
                  Search campus listings
                </label>
                <input
                  id="hero-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Grewal Maths, Casio FX-991EX, laptop stand..."
                  className="flex-1 py-2.5 text-sm bg-transparent text-[#12213A] placeholder:text-slate-400 focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#12213A] hover:bg-[#1a3156] text-white rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              {/* Primary & Secondary Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="px-6 py-3 bg-[#3068E0] hover:bg-[#2355c4] text-white rounded-lg font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Browse Marketplace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateListing}
                  className="px-6 py-3 bg-white hover:bg-slate-50 text-[#12213A] border border-slate-200 rounded-lg font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  List an Item
                </button>
              </div>

              {/* Quiet Unboxed Trust Line */}
              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>College-verified profiles</span>
                <span aria-hidden="true">&middot;</span>
                <span>Private campus inbox</span>
                <span aria-hidden="true" className="hidden sm:inline">&middot;</span>
                <span>Direct campus handover</span>
              </div>
            </div>

            {/* Right Editorial Photography Anchor */}
            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-[#EFF2F6] min-h-[280px] lg:min-h-[420px]">
              <img
                src={HERO_STUDY_IMAGE}
                alt="Sunlit university library desk with engineering textbooks, scientific calculator, aluminum laptop stand, and study lamp"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#12213A]/85 via-[#12213A]/35 to-transparent p-6 text-white">
                <p className="text-xs text-slate-200">
                  Accurate Group (AKTU) &middot; NIT Trichy &middot; IIT Delhi &middot; BITS Pilani
                </p>
                <p className="text-sm font-semibold mt-0.5">
                  Every listing includes a public campus meetup point and condition notes.
                </p>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Live Marketplace KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-8 border-t border-slate-200/80">
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-[#12213A] tabular-nums">
                {activeCount}
              </div>
              <div className="text-xs text-slate-500 mt-1">Active peer listings ready for pickup</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-[#12213A] tabular-nums">
                {avgDiscount}%
              </div>
              <div className="text-xs text-slate-500 mt-1">Average discount off retail MRP</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-[#12213A] tabular-nums">
                {formatINR(totalSavings)}
              </div>
              <div className="text-xs text-slate-500 mt-1">Student savings across active catalog</div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('marketplace', { priceDropped: true })}
                className="text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] rounded"
              >
                <div className="text-2xl sm:text-3xl font-bold text-[#3068E0] tabular-nums group-hover:underline">
                  {priceDropCount}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Recent price drops &rarr;
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Student Collection with Quick Category Filter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#12213A] tracking-tight">
              Fresh on Campus
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Inspect prices, compare up to 3 items side by side, or send an offer directly to the seller.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('marketplace', { category: quickCategory })}
            className="text-sm font-semibold text-[#3068E0] hover:underline flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto"
          >
            <span>Explore full catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Category Segmented Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter featured listings by category"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {quickTabs.map((tab) => {
            const active = quickCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setQuickCategory(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#12213A] text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-[#12213A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {displayedListings.length === 0 ? (
          <div className="py-14 text-center bg-white rounded-xl border border-slate-200 space-y-2">
            <p className="text-sm font-semibold text-[#12213A]">
              No recent items in this category right now.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('marketplace', { category: quickCategory })}
              className="text-xs font-semibold text-[#3068E0] hover:underline"
            >
              Search all {categories.find((c) => c.id === quickCategory)?.name || 'listings'} &rarr;
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayedListings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isWishlisted={wishlistIds.has(item.id)}
                isCompared={compareIds.has(item.id)}
                onToggleWishlist={onToggleWishlist}
                onToggleCompare={onToggleCompare}
                onSelect={onSelectListing}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 3: How Campus Handover & Circular Reuse Work */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#12213A] rounded-2xl p-8 sm:p-12 text-white">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#34C4CF]">
                Circular Campus Economy
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug"
                style={{ textWrap: 'balance' }}
              >
                Built for safe, zero-commission student handovers.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Keep textbooks, calculators, and hostel essentials circulating across incoming batches instead of letting them collect dust after finals.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenCreateListing}
                  className="px-5 py-2.5 bg-white text-[#12213A] hover:bg-slate-100 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Post Your First Listing
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t lg:border-t-0 lg:border-l border-slate-700/80 pt-6 lg:pt-0 lg:pl-10">
              <div className="space-y-2">
                <div className="text-xs font-mono text-[#34C4CF]">01.</div>
                <h3 className="text-base font-semibold text-white">List in Under a Minute</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Enter original MRP and condition for an instant fair campus resale estimate, or draft copy with Gemini.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono text-[#34C4CF]">02.</div>
                <h3 className="text-base font-semibold text-white">Offer &amp; Agree in Inbox</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Send a student offer price and pick a meetup window privately—zero public phone numbers.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono text-[#34C4CF]">03.</div>
                <h3 className="text-base font-semibold text-white">Inspect at Campus Spot</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Meet at the central library, hostel reception, or student center to verify condition before handing over.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
