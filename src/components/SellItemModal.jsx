import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Sparkles,
  CheckCircle,
  AlertTriangle,
  Upload,
  Trash2,
  Check,
  Calculator,
  MapPin,
  ShieldCheck,
  Tag,
  Lock,
} from 'lucide-react';
import { api } from '../api.js';
import {
  formatINR,
  calculateDiscountPercent,
  estimateStudentResaleRange,
  evaluateListingQuality,
  validateSellItemForm,
} from '../utils/marketplaceUtils.js';
import { resolveListingImage } from '../utils/assetMap.js';

const PRESET_IMAGE_OPTIONS = [
  { label: 'CS Textbooks Stack', url: '/images/items/cs_books.svg' },
  { label: 'Textbooks Bundle', url: '/images/items/data_structures.svg' },
  { label: 'Scientific Calculator', url: '/images/items/calculator_casio.svg' },
  { label: 'Arduino IoT Kit', url: '/images/items/arduino_kit.svg' },
  { label: 'Wireless Headphones', url: '/images/items/study_headphones.svg' },
  { label: 'Kettle & Bed Table', url: '/images/items/hostel_kettle.svg' },
  { label: 'Aluminum Laptop Stand', url: '/images/items/laptop_stand.svg' },
  { label: 'LED Study Lamp', url: '/images/items/study_lamp.svg' },
  { label: 'Mini Drafter Kit', url: '/images/items/drafting_kit.svg' },
  { label: 'Badminton Racket', url: '/images/items/badminton_racket.svg' },
  { label: 'Campus Backpack', url: '/images/items/backpack.svg' },
  { label: 'Keyboard & Mouse', url: '/images/items/keyboard_mouse.svg' },
  { label: 'White Lab Coat', url: '/images/items/lab_coat.svg' },
];

const QUICK_HANDOVER_SPOTS = [
  'Central Library reception',
  'Student Activity Center',
  'Main Hostel Gate',
  'Campus Canteen entrance',
];

export const SellItemModal = ({
  isOpen,
  onClose,
  categories,
  currentUser,
  onRequireAuth,
  onListingCreated,
  listingToEdit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState('Good');
  const [listingType, setListingType] = useState('Sale');
  const [college, setCollege] = useState(currentUser?.college || '');
  const [pickupLocation, setPickupLocation] = useState('');
  const [images, setImages] = useState(['/images/items/data_structures.svg']);

  // Validation & feedback
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [justSignedInBanner, setJustSignedInBanner] = useState(false);

  // AI assistant states
  const [aiGeneratingDesc, setAiGeneratingDesc] = useState(false);
  const [aiGeneratedBanner, setAiGeneratedBanner] = useState(null);
  const [aiSuggestingCategory, setAiSuggestingCategory] = useState(false);
  const [aiPriceLoading, setAiPriceLoading] = useState(false);
  const [aiPriceAdvice, setAiPriceAdvice] = useState(null);

  const [loading, setLoading] = useState(false);
  const wasOpenRef = useRef(false);
  const prevUserIdRef = useRef(currentUser?.id || null);

  // Initialize form ONLY when opening the modal or switching which item is being edited
  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;

    if (!isOpen) return;

    if (justOpened) {
      if (listingToEdit) {
        setTitle(listingToEdit.title || '');
        setDescription(listingToEdit.description || '');
        setCategoryId(listingToEdit.categoryId || categories[0]?.id || '');
        setPrice(String(listingToEdit.price ?? ''));
        setOriginalPrice(listingToEdit.originalPrice ? String(listingToEdit.originalPrice) : '');
        setCondition(listingToEdit.condition || 'Good');
        setListingType(listingToEdit.listingType || 'Sale');
        setCollege(listingToEdit.college || currentUser?.college || '');
        setPickupLocation(listingToEdit.pickupLocationDescription || '');
        setImages(
          listingToEdit.images && listingToEdit.images.length > 0
            ? listingToEdit.images
            : ['/images/items/data_structures.svg']
        );
      } else {
        setTitle('');
        setDescription('');
        setCategoryId(categories[0]?.id || '');
        setPrice('');
        setOriginalPrice('');
        setCondition('Good');
        setListingType('Sale');
        setCollege(currentUser?.college || '');
        setPickupLocation('');
        setImages(['/images/items/data_structures.svg']);
        setAiGeneratedBanner(null);
        setAiPriceAdvice(null);
      }
      setFieldErrors({});
      setSubmitError(null);
      setJustSignedInBanner(false);
    }
  }, [isOpen, listingToEdit, categories, currentUser?.college]);

  // Keep category defaulted once categories load if still empty
  useEffect(() => {
    if (isOpen && !categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [isOpen, categoryId, categories]);

  // Preserve draft when a guest signs in while the modal is open
  useEffect(() => {
    const nextUserId = currentUser?.id || null;
    if (isOpen && !prevUserIdRef.current && nextUserId) {
      if (!college.trim() && currentUser?.college) {
        setCollege(currentUser.college);
        setFieldErrors((prev) => {
          const copy = { ...prev };
          delete copy.college;
          return copy;
        });
      }
      setJustSignedInBanner(true);
      setSubmitError(null);
    }
    prevUserIdRef.current = nextUserId;
  }, [currentUser, isOpen, college]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const resaleEstimate = useMemo(() => {
    if (listingType === 'Donation') return null;
    return estimateStudentResaleRange(originalPrice, condition, categoryId);
  }, [originalPrice, condition, categoryId, listingType]);

  const liveQuality = useMemo(
    () =>
      evaluateListingQuality({
        title,
        description,
        price: listingType === 'Donation' ? 0 : price,
        condition,
        pickupLocation,
      }),
    [title, description, price, condition, pickupLocation, listingType]
  );

  const selectedCategoryName = useMemo(
    () => categories.find((c) => c.id === categoryId)?.name || 'Campus Essential',
    [categories, categoryId]
  );

  if (!isOpen) return null;

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleFileUpload = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setSubmitError('Please choose a valid PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setSubmitError('Image file must be under 4MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result;
      if (images.length < 5) {
        setImages((prev) => [...prev, base64]);
        setSubmitError(null);
      } else {
        setSubmitError('Maximum 5 product photos allowed.');
      }
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (index) => {
    const updated = images.filter((_, idx) => idx !== index);
    setImages(updated.length > 0 ? updated : ['/images/items/default_item.svg']);
  };

  const handleGenerateAiDescription = async () => {
    if (!currentUser) {
      onRequireAuth?.('Sign in to draft descriptions with Gemini — your form details stay saved.');
      return;
    }
    if (!title || title.trim().length < 4) {
      setFieldErrors((prev) => ({
        ...prev,
        title: 'Enter a clear item name (4+ chars) before drafting with Gemini.',
      }));
      return;
    }
    setSubmitError(null);
    setAiGeneratingDesc(true);
    try {
      const res = await api.generateAiDescription({
        title,
        categoryId,
        condition,
        keyPoints: description ? `Draft context: ${description}` : undefined,
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
      });

      setDescription(res.description);
      clearFieldError('description');
      setAiGeneratedBanner('Drafted with Gemini. Review and adjust any details before publishing.');
    } catch (err) {
      setSubmitError(err.message || 'Gemini drafting request could not be completed.');
    } finally {
      setAiGeneratingDesc(false);
    }
  };

  const handleSuggestCategory = async () => {
    if (!currentUser) {
      onRequireAuth?.('Sign in to auto-detect categories with Gemini — your draft stays saved.');
      return;
    }
    if (!title || title.trim().length < 3) {
      setFieldErrors((prev) => ({
        ...prev,
        title: 'Enter an item name first to detect the category.',
      }));
      return;
    }
    setSubmitError(null);
    setAiSuggestingCategory(true);
    try {
      const res = await api.suggestAiCategory({ title, description });
      if (res.categoryId) {
        setCategoryId(res.categoryId);
        clearFieldError('categoryId');
      }
    } catch (err) {
      setSubmitError(err.message || 'Could not auto-detect category.');
    } finally {
      setAiSuggestingCategory(false);
    }
  };

  const handleAiPriceAdvice = async () => {
    if (!currentUser) {
      onRequireAuth?.('Sign in to ask Gemini Price Advisor — your draft stays saved.');
      return;
    }
    if (!title || title.trim().length < 3) {
      setFieldErrors((prev) => ({
        ...prev,
        title: 'Enter an item name first for Gemini price advice.',
      }));
      return;
    }
    setSubmitError(null);
    setAiPriceLoading(true);
    try {
      const res = await api.suggestAiPrice({
        title,
        condition,
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        categoryId,
      });
      setAiPriceAdvice(res);
    } catch (err) {
      setSubmitError(err.message || 'Could not retrieve Gemini price suggestion.');
    } finally {
      setAiPriceLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateSellItemForm({
      title,
      categoryId,
      price,
      originalPrice,
      description,
      condition,
      listingType,
      college: college || currentUser?.college || '',
      pickupLocation,
    });

    if (!validation.isValid) {
      // Allow guests to trigger sign-in if only college is missing and they haven't signed in yet
      const errorKeys = Object.keys(validation.errors);
      if (!currentUser && errorKeys.length === 1 && errorKeys[0] === 'college') {
        onRequireAuth?.('Sign in with your student account to publish this listing — your draft is preserved.');
        return;
      }
      setFieldErrors(validation.errors);
      setSubmitError('Please fix the highlighted fields before publishing your item.');
      return;
    }

    if (!currentUser) {
      onRequireAuth?.('Sign in with your student account to publish — your item details are saved.');
      return;
    }

    const effectivePrice = listingType === 'Donation' ? 0 : Number(price);

    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        categoryId,
        price: effectivePrice,
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        condition,
        listingType,
        college: (college || currentUser.college || '').trim(),
        pickupLocationDescription: pickupLocation.trim(),
        images: images.length > 0 ? images : ['/images/items/default_item.svg'],
      };

      if (listingToEdit) {
        const res = await api.updateListing(listingToEdit.id, payload);
        onListingCreated(res.listing, res.message);
      } else {
        const res = await api.createListing(payload);
        onListingCreated(res.listing, res.message);
      }
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'Failed to save listing.');
    } finally {
      setLoading(false);
    }
  };

  const previewNumericPrice = listingType === 'Donation' ? 0 : Number(price);
  const hasValidPreviewPrice =
    listingType === 'Donation' || (price !== '' && Number.isFinite(previewNumericPrice) && previewNumericPrice >= 0);
  const previewDiscount = hasValidPreviewPrice
    ? calculateDiscountPercent(previewNumericPrice, originalPrice)
    : 0;
  const previewCollege = (college || currentUser?.college || 'Your Campus').split(',')[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-item-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-5xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col my-4 max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="sell-item-modal-title" className="text-lg sm:text-xl font-bold text-[#12213A]">
              {listingToEdit ? 'Edit Campus Listing' : 'Sell an Item on CampusCart'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your item name, category, asking price, and description to post for peer pickup.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sell Item modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: Form + Live Listing Preview */}
        <form onSubmit={handleSubmit} noValidate className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Structured Item Form */}
            <div className="lg:col-span-8 p-5 sm:p-6 space-y-5 lg:border-r lg:border-slate-100">
              {!currentUser && (
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-[#12213A]">
                    <Lock className="w-4 h-4 text-[#3068E0] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">Draft freely right now.</span>{' '}
                      <span className="text-slate-600">
                        Fill out your item details below—we&apos;ll ask you to sign in when you&apos;re ready to publish.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onRequireAuth?.('Sign in to publish your listing — your draft stays intact.')
                    }
                    className="px-3 py-1.5 bg-[#12213A] hover:bg-[#1a3156] text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    Sign In Now
                  </button>
                </div>
              )}

              {justSignedInBanner && currentUser && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    Signed in as {currentUser.displayName}. Your draft is preserved—review and publish below.
                  </span>
                  <button
                    type="button"
                    onClick={() => setJustSignedInBanner(false)}
                    aria-label="Dismiss sign-in confirmation"
                    className="text-emerald-700 hover:text-emerald-950"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
                >
                  {submitError}
                </div>
              )}

              {/* Item Name */}
              <div>
                <label
                  htmlFor="sell-item-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Item Name *
                </label>
                <input
                  id="sell-item-name"
                  name="title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    clearFieldError('title');
                  }}
                  aria-invalid={Boolean(fieldErrors.title)}
                  aria-describedby={fieldErrors.title ? 'sell-item-name-error' : undefined}
                  placeholder="e.g. Casio FX-991EX Scientific Calculator or B.S. Grewal Maths 44th Ed"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#3068E0] ${
                    fieldErrors.title ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                  }`}
                />
                {fieldErrors.title && (
                  <p id="sell-item-name-error" className="text-xs text-rose-600 mt-1">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              {/* Category & Listing Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="sell-item-category" className="text-xs font-semibold text-slate-700">
                      Category *
                    </label>
                    <button
                      type="button"
                      onClick={handleSuggestCategory}
                      disabled={aiSuggestingCategory}
                      className="text-[11px] text-[#3068E0] hover:underline flex items-center gap-1 font-medium"
                    >
                      <Sparkles className="w-3 h-3" />
                      {aiSuggestingCategory ? 'Detecting...' : 'Auto-detect'}
                    </button>
                  </div>
                  <select
                    id="sell-item-category"
                    name="categoryId"
                    required
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      clearFieldError('categoryId');
                    }}
                    aria-invalid={Boolean(fieldErrors.categoryId)}
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#3068E0] bg-white ${
                      fieldErrors.categoryId ? 'border-rose-400' : 'border-slate-200'
                    }`}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.categoryId && (
                    <p className="text-xs text-rose-600 mt-1">{fieldErrors.categoryId}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-item-type"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Listing Type *
                  </label>
                  <select
                    id="sell-item-type"
                    name="listingType"
                    value={listingType}
                    onChange={(e) => {
                      const next = e.target.value;
                      setListingType(next);
                      if (next === 'Donation') {
                        setPrice('0');
                        clearFieldError('price');
                      }
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0] bg-white"
                  >
                    <option value="Sale">For Sale (Direct Purchase)</option>
                    <option value="Exchange">Open to Exchange / Barter</option>
                    <option value="Donation">Free Donation (Giveaway)</option>
                  </select>
                </div>
              </div>

              {/* Price, Original MRP & Condition */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="sell-item-price"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Price (₹ INR) *
                  </label>
                  <input
                    id="sell-item-price"
                    name="price"
                    type="number"
                    required
                    min={0}
                    max={500000}
                    disabled={listingType === 'Donation'}
                    value={listingType === 'Donation' ? '0' : price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      clearFieldError('price');
                    }}
                    aria-invalid={Boolean(fieldErrors.price)}
                    aria-describedby={fieldErrors.price ? 'sell-item-price-error' : undefined}
                    placeholder="350"
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#3068E0] font-mono tabular-nums disabled:bg-slate-50 ${
                      fieldErrors.price ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.price && (
                    <p id="sell-item-price-error" className="text-xs text-rose-600 mt-1">
                      {fieldErrors.price}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-item-mrp"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Original MRP (₹, optional)
                  </label>
                  <input
                    id="sell-item-mrp"
                    name="originalPrice"
                    type="number"
                    min={0}
                    max={500000}
                    value={originalPrice}
                    onChange={(e) => {
                      setOriginalPrice(e.target.value);
                      clearFieldError('originalPrice');
                    }}
                    placeholder="999"
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#3068E0] font-mono tabular-nums ${
                      fieldErrors.originalPrice ? 'border-rose-400' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.originalPrice && (
                    <p className="text-xs text-rose-600 mt-1">{fieldErrors.originalPrice}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-item-condition"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Condition *
                  </label>
                  <select
                    id="sell-item-condition"
                    name="condition"
                    value={condition}
                    onChange={(e) => {
                      setCondition(e.target.value);
                      clearFieldError('condition');
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0] bg-white"
                  >
                    <option value="New">Brand New / Unused</option>
                    <option value="Like New">Like New (Mint)</option>
                    <option value="Good">Good (Minor wear)</option>
                    <option value="Fair">Fair (Noticeable wear)</option>
                  </select>
                </div>
              </div>

              {/* Instant Fair Student Resale Estimator + Optional Gemini Price Advisor */}
              {listingType !== 'Donation' && (
                <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#12213A] flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5 text-[#3068E0]" />
                      Campus Fair-Price Estimator
                    </div>
                    <button
                      type="button"
                      onClick={handleAiPriceAdvice}
                      disabled={aiPriceLoading}
                      className="text-xs font-semibold text-[#3068E0] hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" />
                      {aiPriceLoading ? 'Asking Gemini...' : 'Ask Gemini Price Advisor'}
                    </button>
                  </div>

                  {resaleEstimate ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span className="tabular-nums">
                        Typical student resale for <strong>{condition}</strong>:{' '}
                        <strong className="text-[#12213A]">
                          {formatINR(resaleEstimate.min)}–{formatINR(resaleEstimate.max)}
                        </strong>{' '}
                        ({resaleEstimate.savingsPercent}% off MRP)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPrice(String(resaleEstimate.recommended));
                          clearFieldError('price');
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#12213A] hover:bg-[#1a3156] text-white text-xs font-semibold tabular-nums"
                      >
                        Use {formatINR(resaleEstimate.recommended)}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Enter the item&apos;s Original MRP above to calculate a fair campus resale range instantly.
                    </p>
                  )}

                  {aiPriceAdvice && (
                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-slate-700">
                        <span className="font-semibold text-[#12213A] tabular-nums">
                          Gemini suggests {formatINR(aiPriceAdvice.suggestedPrice)} (
                          {formatINR(aiPriceAdvice.recommendedMin)}–{formatINR(aiPriceAdvice.recommendedMax)})
                        </span>
                        <span className="block text-[11px] text-slate-500 mt-0.5">
                          {aiPriceAdvice.rationale}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPrice(String(aiPriceAdvice.suggestedPrice));
                          clearFieldError('price');
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#3068E0] text-white text-xs font-semibold tabular-nums shrink-0"
                      >
                        Apply {formatINR(aiPriceAdvice.suggestedPrice)}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Description with Gemini Assistant */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="sell-item-description" className="text-xs font-semibold text-slate-700">
                    Description *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateAiDescription}
                    disabled={aiGeneratingDesc}
                    className="text-xs text-[#3068E0] hover:underline flex items-center gap-1 font-medium"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiGeneratingDesc ? 'Drafting with Gemini...' : 'Draft with Gemini'}
                  </button>
                </div>

                {aiGeneratedBanner && (
                  <div className="mb-2 p-2 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[11px] flex items-center justify-between">
                    <span>{aiGeneratedBanner}</span>
                    <button
                      type="button"
                      onClick={() => setAiGeneratedBanner(null)}
                      aria-label="Dismiss AI note"
                      className="text-sky-600 hover:text-sky-900 ml-2"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <textarea
                  id="sell-item-description"
                  name="description"
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clearFieldError('description');
                  }}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? 'sell-item-description-error' : undefined}
                  placeholder="Share edition/model details, physical wear, accessories or cables included, and which semester or course it helps with..."
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#3068E0] ${
                    fieldErrors.description ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                  }`}
                />
                <div className="flex items-center justify-between mt-1">
                  {fieldErrors.description ? (
                    <p id="sell-item-description-error" className="text-xs text-rose-600">
                      {fieldErrors.description}
                    </p>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Clear details get faster enquiries from peers.
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400 tabular-nums shrink-0 ml-2">
                    {description.trim().length} chars
                  </span>
                </div>
              </div>

              {/* Campus & Handover Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="sell-item-college"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    College / Campus *
                  </label>
                  <input
                    id="sell-item-college"
                    name="college"
                    type="text"
                    required
                    value={college}
                    onChange={(e) => {
                      setCollege(e.target.value);
                      clearFieldError('college');
                    }}
                    aria-invalid={Boolean(fieldErrors.college)}
                    placeholder="e.g. NIT Trichy or IIT Delhi"
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#3068E0] ${
                      fieldErrors.college ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.college && (
                    <p className="text-xs text-rose-600 mt-1">{fieldErrors.college}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-item-pickup"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Campus Handover Spot *
                  </label>
                  <input
                    id="sell-item-pickup"
                    name="pickupLocation"
                    type="text"
                    required
                    value={pickupLocation}
                    onChange={(e) => {
                      setPickupLocation(e.target.value);
                      clearFieldError('pickupLocation');
                    }}
                    aria-invalid={Boolean(fieldErrors.pickupLocation)}
                    aria-describedby={fieldErrors.pickupLocation ? 'sell-item-pickup-error' : undefined}
                    placeholder="e.g. Central Library reception"
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-[#3068E0] ${
                      fieldErrors.pickupLocation ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.pickupLocation && (
                    <p id="sell-item-pickup-error" className="text-xs text-rose-600 mt-1">
                      {fieldErrors.pickupLocation}
                    </p>
                  )}
                </div>
              </div>

              {/* Quick Handover Presets */}
              <div className="flex flex-wrap items-center gap-1.5 -mt-2">
                <span className="text-[11px] text-slate-500 mr-1">Quick spots:</span>
                {QUICK_HANDOVER_SPOTS.map((spot) => (
                  <button
                    key={spot}
                    type="button"
                    onClick={() => {
                      setPickupLocation(spot);
                      clearFieldError('pickupLocation');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                      pickupLocation === spot
                        ? 'bg-[#12213A] text-white border-[#12213A]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {spot}
                  </button>
                ))}
              </div>

              {/* Product Photos */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Product Photos (Max 5)
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {images.length}/5 photos
                  </span>
                </div>

                <div className="flex flex-wrap gap-2.5 mb-2">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.slice(0, 32)}-${idx}`}
                      className="relative w-20 h-16 rounded-lg border border-slate-200 overflow-hidden bg-[#EFF2F6] group"
                    >
                      <img
                        src={resolveListingImage(img)}
                        alt={`Item preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-0.5 left-0.5 px-1 py-0.5 bg-[#12213A]/85 text-white text-[9px] font-semibold rounded">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                        aria-label={`Remove photo ${idx + 1}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {images.length < 5 && (
                    <label className="w-20 h-16 rounded-lg border border-dashed border-slate-300 hover:border-[#3068E0] flex flex-col items-center justify-center cursor-pointer text-slate-500 hover:text-[#3068E0] hover:bg-blue-50/30 transition-colors">
                      <Upload className="w-4 h-4 mb-0.5" />
                      <span className="text-[10px] font-medium">Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <div className="p-2.5 rounded-lg bg-[#F7F9FC] border border-slate-200/70">
                  <span className="text-[11px] font-medium text-slate-600 block mb-1.5">
                    Or pick a campus item visual:
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {PRESET_IMAGE_OPTIONS.map((item) => (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() => {
                          if (!images.includes(item.url) && images.length < 5) {
                            setImages((prev) => [item.url, ...prev.filter((u) => u !== item.url)].slice(0, 5));
                          }
                        }}
                        className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] hover:border-[#3068E0] text-slate-700 transition-colors"
                      >
                        + {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Live Listing Preview & Readiness */}
            <aside className="lg:col-span-4 bg-[#F7F9FC] p-5 sm:p-6 space-y-5 border-t lg:border-t-0 border-slate-100">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold text-[#12213A] uppercase tracking-wider">
                    Live Card Preview
                  </span>
                  <span className="text-[11px] text-slate-500">{selectedCategoryName}</span>
                </div>

                {/* Live Marketplace Card Preview */}
                <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-xs">
                  <div className="relative aspect-[4/3] bg-[#EFF2F6] overflow-hidden">
                    <img
                      src={resolveListingImage(images[0])}
                      alt={title || 'Item preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                      <span className="truncate font-medium text-slate-600">{previewCollege}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="shrink-0">{condition}</span>
                    </div>

                    <div className="text-[15px] font-semibold text-[#12213A] leading-snug line-clamp-2 min-h-[2.6rem]">
                      {title.trim() || 'Your item name will appear here'}
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-2 min-h-[2rem]">
                      {description.trim() || 'Add condition notes, accessories, or semester details.'}
                    </p>

                    <div className="pt-2.5 border-t border-slate-100 space-y-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-base font-bold text-[#12213A] tabular-nums">
                          {listingType === 'Donation'
                            ? 'Free'
                            : hasValidPreviewPrice
                            ? formatINR(previewNumericPrice)
                            : '₹—'}
                        </span>
                        {originalPrice && Number(originalPrice) > previewNumericPrice && (
                          <span className="text-xs text-slate-400 line-through tabular-nums">
                            {formatINR(originalPrice)}
                          </span>
                        )}
                        {previewDiscount >= 15 && (
                          <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                            {previewDiscount}% off
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-500 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {pickupLocation.trim() || 'Add campus handover spot'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Listing Readiness Score */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#12213A] flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#3068E0]" />
                    Listing Readiness
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      liveQuality.score >= 80
                        ? 'text-emerald-700'
                        : liveQuality.score >= 60
                        ? 'text-amber-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {liveQuality.score}/100
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      liveQuality.score >= 80
                        ? 'bg-emerald-600'
                        : liveQuality.score >= 60
                        ? 'bg-amber-500'
                        : 'bg-slate-400'
                    }`}
                    style={{ width: `${liveQuality.score}%` }}
                  />
                </div>
                <ul className="space-y-1.5 text-slate-600 pt-1">
                  {liveQuality.suggestions.map((sug, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs leading-snug">
                      {liveQuality.isReady ? (
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <span>{sug}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Peer Safety Reminder */}
              <div className="p-3.5 rounded-xl bg-white/80 border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#3068E0] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Zero listing fees. Buyers message you through the private CampusCart inbox—meet in daytime public campus spots to inspect and hand over.
                </p>
              </div>
            </aside>
            </div>
          </div>

          {/* Pinned Footer Actions */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-slate-500">
              {currentUser
                ? `Posting as ${currentUser.displayName}`
                : 'Sign in required only when publishing'}
            </span>
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-[#3068E0] hover:bg-[#2355c4] text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {loading
                  ? 'Saving Listing...'
                  : listingToEdit
                  ? 'Update Listing'
                  : currentUser
                  ? 'Publish Item'
                  : 'Sign In to Publish'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
