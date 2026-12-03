import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  Grid,
  List,
  RotateCcw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  MapPin,
  Bookmark,
  TrendingDown,
  Scale,
  Plus,
} from 'lucide-react';
import { api } from '../api.js';
import { ListingCard } from '../components/ListingCard.jsx';
import { formatINR, calculateDiscountPercent } from '../utils/marketplaceUtils.js';
import { resolveListingImage } from '../utils/assetMap.js';

export const MarketplaceView = ({
  categories,
  colleges = [],
  initialSearch = '',
  initialCategory = 'all',
  initialPriceDropped = false,
  wishlistIds,
  compareIds = new Set(),
  onToggleWishlist,
  onToggleCompare,
  onSelectListing,
  onOpenCreateListing,
  refreshSignal = 0,
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [selectedCollege, setSelectedCollege] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [priceDroppedOnly, setPriceDroppedOnly] = useState(Boolean(initialPriceDropped));
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [appliedMinPrice, setAppliedMinPrice] = useState('');
  const [appliedMaxPrice, setAppliedMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const collegesList =
    colleges.length > 0
      ? colleges
      : [
          'Accurate Group of Institutions (AKTU, Lucknow)',
          'National Institute of Technology, Trichy',
          'Indian Institute of Technology, Delhi',
          'BITS Pilani',
        ];

  // Sync incoming navigation params cleanly
  useEffect(() => {
    setSearch(initialSearch || '');
    setDebouncedSearch(initialSearch || '');
    setSelectedCategory(initialCategory || 'all');
    setPriceDroppedOnly(Boolean(initialPriceDropped));
    setPage(1);
  }, [initialSearch, initialCategory, initialPriceDropped]);

  // Debounce search typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchMarketplaceListings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = {
        page,
        limit: 12,
        sort: sortBy,
      };

      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (selectedCondition !== 'all') params.condition = selectedCondition;
      if (selectedCollege !== 'all') params.college = selectedCollege;
      if (selectedType !== 'all') params.listingType = selectedType;
      if (priceDroppedOnly) params.priceDropped = 'true';
      if (appliedMinPrice) params.minPrice = appliedMinPrice;
      if (appliedMaxPrice) params.maxPrice = appliedMaxPrice;

      const res = await api.getListings(params);
      setListings(res.listings || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load marketplace listings.');
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sortBy,
    debouncedSearch,
    selectedCategory,
    selectedCondition,
    selectedCollege,
    selectedType,
    priceDroppedOnly,
    appliedMinPrice,
    appliedMaxPrice,
  ]);

  useEffect(() => {
    fetchMarketplaceListings();
  }, [fetchMarketplaceListings, refreshSignal]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDebouncedSearch(search.trim());
    setPage(1);
  };

  const resetAllFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setSelectedCategory('all');
    setSelectedCondition('all');
    setSelectedCollege('all');
    setSelectedType('all');
    setPriceDroppedOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setAppliedMinPrice('');
    setAppliedMaxPrice('');
    setSortBy('newest');
    setPage(1);
  };

  const hasActiveFilters =
    debouncedSearch !== '' ||
    selectedCategory !== 'all' ||
    selectedCondition !== 'all' ||
    selectedCollege !== 'all' ||
    selectedType !== 'all' ||
    priceDroppedOnly ||
    appliedMinPrice !== '' ||
    appliedMaxPrice !== '';

  const activeCategoryName = categories.find((c) => c.id === selectedCategory)?.name;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#12213A] tracking-tight">Campus Marketplace</h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Showing {total} {total === 1 ? 'listing' : 'listings'}
            {activeCategoryName ? ` in ${activeCategoryName}` : ''}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative sm:w-80 lg:w-96 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <label htmlFor="marketplace-search" className="sr-only">
              Search marketplace listings
            </label>
            <input
              id="marketplace-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search books, calculators, pickup spot, campus..."
              className="w-full pl-9 pr-9 py-2.5 text-sm bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setDebouncedSearch('');
                  setPage(1);
                }}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                aria-label="Clear search query"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          {onOpenCreateListing && (
            <button
              type="button"
              onClick={onOpenCreateListing}
              className="px-4 py-2.5 bg-[#3068E0] hover:bg-[#2355c4] text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Sell Item</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block space-y-5 bg-white p-5 rounded-xl border border-slate-200/90">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="text-xs font-bold text-[#12213A] flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-[#3068E0]" />
              Filter Catalog
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#3068E0] hover:underline flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          {/* Price Drops Toggle */}
          <div>
            <button
              type="button"
              onClick={() => {
                setPriceDroppedOnly((prev) => !prev);
                setPage(1);
              }}
              aria-pressed={priceDroppedOnly}
              className={`w-full px-3 py-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                priceDroppedOnly
                  ? 'bg-[#12213A] text-white border-[#12213A]'
                  : 'bg-[#F7F9FC] text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="flex items-center gap-2">
                <TrendingDown className="w-3.5 h-3.5" />
                Price Drops Only
              </span>
              <span className="text-[11px] opacity-80">{priceDroppedOnly ? 'On' : 'Off'}</span>
            </button>
          </div>

          {/* Category Filter */}
          <div className="space-y-1.5">
            <label htmlFor="filter-category" className="text-xs font-semibold text-slate-700 block">
              Category
            </label>
            <select
              id="filter-category"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            >
              <option value="all">All Academic Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Condition Filter */}
          <div className="space-y-1.5">
            <label htmlFor="filter-condition" className="text-xs font-semibold text-slate-700 block">
              Condition
            </label>
            <select
              id="filter-condition"
              value={selectedCondition}
              onChange={(e) => {
                setSelectedCondition(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            >
              <option value="all">Any Condition</option>
              <option value="New">Brand New</option>
              <option value="Like New">Like New (Mint)</option>
              <option value="Good">Good Condition</option>
              <option value="Fair">Fair / Highlighted</option>
            </select>
          </div>

          {/* Transaction Type Filter */}
          <div className="space-y-1.5">
            <label htmlFor="filter-type" className="text-xs font-semibold text-slate-700 block">
              Transaction Type
            </label>
            <select
              id="filter-type"
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            >
              <option value="all">All Types</option>
              <option value="Sale">Direct Sale (₹)</option>
              <option value="Exchange">Book Exchange</option>
              <option value="Donation">Student Donation (Free)</option>
            </select>
          </div>

          {/* Campus Filter */}
          <div className="space-y-1.5">
            <label htmlFor="filter-college" className="text-xs font-semibold text-slate-700 block">
              Campus / College
            </label>
            <select
              id="filter-college"
              value={selectedCollege}
              onChange={(e) => {
                setSelectedCollege(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            >
              <option value="all">All Participating Colleges</option>
              {collegesList.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range Filter */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">Price Range (₹)</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                aria-label="Minimum price in rupees"
                placeholder="Min"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-1/2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0] font-mono tabular-nums"
              />
              <span className="text-slate-400 text-xs">-</span>
              <input
                type="number"
                aria-label="Maximum price in rupees"
                placeholder="Max"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-1/2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0] font-mono tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setAppliedMinPrice(minPrice);
                setAppliedMaxPrice(maxPrice);
                setPage(1);
              }}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition-colors"
            >
              Apply Price Range
            </button>
          </div>
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-3 space-y-5">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white rounded-xl border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(true)}
              className="lg:hidden px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 flex items-center gap-1.5 font-medium"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters{hasActiveFilters ? ' (Active)' : ''}</span>
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-listings" className="text-slate-500 hidden sm:inline">
                Sort by:
              </label>
              <select
                id="sort-listings"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent font-semibold text-[#12213A] focus:outline-none cursor-pointer"
              >
                <option value="newest">Newest Listed</option>
                <option value="discount">Biggest Savings (% off)</option>
                <option value="popular">Most Viewed</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={() => {
                  setPriceDroppedOnly((prev) => !prev);
                  setPage(1);
                }}
                className={`lg:hidden px-2.5 py-1.5 rounded-lg border font-semibold transition-colors whitespace-nowrap ${
                  priceDroppedOnly
                    ? 'bg-[#12213A] text-white border-[#12213A]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                Price Drops
              </button>

              <div className="hidden sm:flex items-center gap-1 border-l border-slate-200 pl-3">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-slate-100 text-[#3068E0]'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'list'
                      ? 'bg-slate-100 text-[#3068E0]'
                      : 'text-slate-400 hover:text-slate-700'
                  }`}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filters Summary Row */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Active filters:</span>
              {debouncedSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setDebouncedSearch('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-slate-300"
                >
                  <span>&ldquo;{debouncedSearch}&rdquo;</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {activeCategoryName && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-slate-300"
                >
                  <span>{activeCategoryName}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {priceDroppedOnly && (
                <button
                  type="button"
                  onClick={() => setPriceDroppedOnly(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#12213A] text-white"
                >
                  <span>Price Drops Only</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedCondition !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCondition('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-slate-300"
                >
                  <span>{selectedCondition}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedCollege !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCollege('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-slate-300"
                >
                  <span>{selectedCollege.split(',')[0]}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[#3068E0] font-semibold hover:underline ml-1"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Listings Display */}
          {loading ? (
            <div className="py-20 text-center space-y-3 bg-white rounded-xl border border-slate-200">
              <div className="w-8 h-8 border-2 border-[#3068E0] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500">Loading campus listings...</p>
            </div>
          ) : errorMsg ? (
            <div className="py-16 text-center space-y-3 bg-white rounded-xl border border-rose-200 p-6">
              <p className="text-sm font-semibold text-rose-700">{errorMsg}</p>
              <button
                type="button"
                onClick={fetchMarketplaceListings}
                className="px-4 py-2 bg-[#12213A] text-white rounded-lg text-xs font-semibold"
              >
                Try Again
              </button>
            </div>
          ) : listings.length === 0 ? (
            <div className="py-20 text-center space-y-3 bg-white rounded-xl border border-slate-200 p-6">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[#12213A]">No student listings matched</h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try broadening your keywords, disabling the price-drop filter, or clearing category filters.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2 bg-[#3068E0] text-white rounded-lg text-xs font-semibold hover:bg-[#2555b8] transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {listings.map((item) => (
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
          ) : (
            <div className="space-y-3">
              {listings.map((item) => {
                const discount = calculateDiscountPercent(item.price, item.originalPrice);
                const isCompared = compareIds.has(item.id);
                return (
                  <article
                    key={item.id}
                    className="p-4 bg-white rounded-xl border border-slate-200 hover:border-slate-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectListing(item)}
                        aria-label={`Inspect ${item.title}`}
                        className="shrink-0 rounded-lg overflow-hidden bg-[#EFF2F6]"
                      >
                        <img
                          src={resolveListingImage(item.images?.[0])}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-24 h-18 object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/images/items/default_item.svg';
                          }}
                        />
                      </button>
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-1">
                          <span>{item.condition}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="truncate">{item.sellerCollege.split(',')[0]}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#12213A]">
                          <button
                            type="button"
                            onClick={() => onSelectListing(item)}
                            className="text-left hover:text-[#3068E0] line-clamp-1"
                          >
                            {item.title}
                          </button>
                        </h3>
                        <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{item.pickupLocationDescription}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 shrink-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-base font-bold text-[#12213A] tabular-nums">
                          {formatINR(item.price)}
                        </span>
                        {discount >= 15 && (
                          <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                            {discount}% off
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {onToggleCompare && item.status === 'Active' && (
                          <button
                            type="button"
                            onClick={() => onToggleCompare(item)}
                            className={`p-1.5 rounded-lg border text-xs transition-colors ${
                              isCompared
                                ? 'bg-[#3068E0] text-white border-[#3068E0]'
                                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                            }`}
                            aria-label={`Compare ${item.title}`}
                          >
                            <Scale className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(item.id)}
                          className={`p-1.5 rounded-lg border text-xs ${
                            wishlistIds.has(item.id)
                              ? 'bg-rose-50 text-rose-600 border-rose-200'
                              : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                          }`}
                          aria-label={`Save ${item.title} to wishlist`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${
                              wishlistIds.has(item.id) ? 'fill-rose-600' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectListing(item)}
                          className="text-xs text-[#3068E0] font-semibold hover:underline"
                        >
                          View &rarr;
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-slate-200">
              <div className="text-xs text-slate-500 tabular-nums">
                Page {page} of {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {filterDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter catalog"
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm lg:hidden"
        >
          <div className="w-full max-w-xs bg-white h-full p-6 space-y-5 overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="font-bold text-[#12213A] text-base">Filter Catalog</h2>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                aria-label="Close filter drawer"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label htmlFor="mobile-category" className="text-xs font-semibold text-slate-700 block mb-1">
                Category
              </label>
              <select
                id="mobile-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Academic Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="mobile-condition" className="text-xs font-semibold text-slate-700 block mb-1">
                Condition
              </label>
              <select
                id="mobile-condition"
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">Any Condition</option>
                <option value="New">Brand New</option>
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>

            <div>
              <label htmlFor="mobile-college" className="text-xs font-semibold text-slate-700 block mb-1">
                College
              </label>
              <select
                id="mobile-college"
                value={selectedCollege}
                onChange={(e) => setSelectedCollege(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Colleges</option>
                {collegesList.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4 border-t space-y-2">
              <button
                type="button"
                onClick={() => {
                  setFilterDrawerOpen(false);
                  setPage(1);
                }}
                className="w-full py-2.5 bg-[#3068E0] text-white rounded-lg text-xs font-semibold"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllFilters();
                  setFilterDrawerOpen(false);
                }}
                className="w-full py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
