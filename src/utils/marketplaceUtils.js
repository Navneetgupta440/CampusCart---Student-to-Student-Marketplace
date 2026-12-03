// Pure, deterministic CampusCart marketplace pricing, comparison, and validation utilities

export function formatINR(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(numeric)));
}

export function calculateDiscountPercent(price, originalPrice) {
  const p = Number(price);
  const mrp = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(mrp) || mrp <= 0 || p >= mrp) {
    return 0;
  }
  return Math.round(((mrp - p) / mrp) * 100);
}

export function getLatestPriceDrop(listing) {
  if (!listing || !Array.isArray(listing.priceHistory) || listing.priceHistory.length === 0) {
    return null;
  }
  const latest = listing.priceHistory[listing.priceHistory.length - 1];
  if (typeof latest.price === 'number' && typeof latest.previousPrice === 'number' && latest.price < latest.previousPrice) {
    return {
      previousPrice: latest.previousPrice,
      currentPrice: latest.price,
      dropAmount: latest.previousPrice - latest.price,
      dropPercent: Math.round(((latest.previousPrice - latest.price) / latest.previousPrice) * 100),
      changedAt: latest.changedAt,
    };
  }
  return null;
}

const CONDITION_RETENTION = {
  New: { min: 0.72, max: 0.85 },
  'Like New': { min: 0.55, max: 0.7 },
  Good: { min: 0.38, max: 0.54 },
  Fair: { min: 0.22, max: 0.36 },
};

const CATEGORY_MULTIPLIER = {
  'cat-calculators': 1.05,
  'cat-electronics': 1.02,
  'cat-books': 0.95,
  'cat-lab-equip': 0.92,
  'cat-clothing': 0.85,
};

export function estimateStudentResaleRange(originalPrice, condition = 'Good', categoryId = '') {
  const mrp = Number(originalPrice);
  if (!Number.isFinite(mrp) || mrp <= 0) {
    return null;
  }
  const retention = CONDITION_RETENTION[condition] || CONDITION_RETENTION.Good;
  const catFactor = CATEGORY_MULTIPLIER[categoryId] || 1.0;

  const rawMin = mrp * retention.min * catFactor;
  const rawMax = Math.min(mrp * 0.92, mrp * retention.max * catFactor);

  // Round to nearest ₹10 for clean student pricing
  const roundToTen = (val) => Math.max(10, Math.round(val / 10) * 10);
  const min = roundToTen(rawMin);
  const max = Math.max(min, roundToTen(rawMax));
  const recommended = roundToTen((min + max) / 2);

  return {
    min,
    max,
    recommended,
    savingsPercent: calculateDiscountPercent(recommended, mrp),
  };
}

export function evaluateListingQuality({ title, description, price, condition, pickupLocation }) {
  const issues = [];
  let score = 100;

  if (!title || String(title).trim().length < 10) {
    issues.push('Add brand, model, or textbook edition to your title (10+ chars).');
    score -= 20;
  }
  if (!description || String(description).trim().length < 40) {
    issues.push('Include physical wear, accessories, or semester course match (40+ chars).');
    score -= 25;
  }
  if (!pickupLocation || String(pickupLocation).trim().length < 8) {
    issues.push('Add a specific public campus handover point (e.g., Central Library).');
    score -= 20;
  }
  if (!condition) {
    issues.push('Select an accurate item condition.');
    score -= 15;
  }
  const numPrice = Number(price);
  if (price === '' || price === undefined || Number.isNaN(numPrice) || numPrice < 0) {
    issues.push('Set a valid price in ₹ (use 0 for free donations).');
    score -= 20;
  }

  const finalScore = Math.max(20, score);
  return {
    score: finalScore,
    isReady: finalScore >= 75,
    suggestions: issues.length > 0 ? issues : ['Ready to publish — clear title, details, and campus handover point.'],
  };
}

export function analyzeComparison(listings) {
  if (!Array.isArray(listings) || listings.length === 0) {
    return {
      lowestPriceId: null,
      bestSavingsId: null,
      highestDiscountPercent: 0,
    };
  }

  let lowestPriceItem = listings[0];
  let bestSavingsItem = null;
  let highestDiscount = 0;

  for (const item of listings) {
    if (item.price < lowestPriceItem.price) {
      lowestPriceItem = item;
    }
    const discount = calculateDiscountPercent(item.price, item.originalPrice);
    if (discount > highestDiscount) {
      highestDiscount = discount;
      bestSavingsItem = item;
    }
  }

  return {
    lowestPriceId: lowestPriceItem.id,
    bestSavingsId: bestSavingsItem ? bestSavingsItem.id : null,
    highestDiscountPercent: highestDiscount,
  };
}

export function sanitizeDisplayUrl(url, fallback = '/images/items/default_item.svg') {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}
