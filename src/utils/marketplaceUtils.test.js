import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  calculateDiscountPercent,
  getLatestPriceDrop,
  estimateStudentResaleRange,
  evaluateListingQuality,
  analyzeComparison,
  sanitizeDisplayUrl,
} from './marketplaceUtils.js';

test('formatINR formats Indian rupee amounts cleanly', () => {
  assert.equal(formatINR(450), '₹450');
  assert.equal(formatINR(1295), '₹1,295');
  assert.equal(formatINR(0), '₹0');
  assert.equal(formatINR(-50), '₹0');
});

test('calculateDiscountPercent computes savings accurately and guards invalid MRPs', () => {
  assert.equal(calculateDiscountPercent(250, 750), 67);
  assert.equal(calculateDiscountPercent(450, 1295), 65);
  assert.equal(calculateDiscountPercent(500, 500), 0);
  assert.equal(calculateDiscountPercent(600, 500), 0);
  assert.equal(calculateDiscountPercent(250, undefined), 0);
});

test('getLatestPriceDrop detects drops and ignores increases', () => {
  const dropped = getLatestPriceDrop({
    priceHistory: [
      { price: 450, previousPrice: 550, changedAt: '2026-10-05T10:00:00Z' },
    ],
  });
  assert.equal(dropped.dropAmount, 100);
  assert.equal(dropped.dropPercent, 18);

  const increased = getLatestPriceDrop({
    priceHistory: [
      { price: 600, previousPrice: 550, changedAt: '2026-10-05T10:00:00Z' },
    ],
  });
  assert.equal(increased, null);
  assert.equal(getLatestPriceDrop({}), null);
});

test('estimateStudentResaleRange produces ordered INR ranges based on condition and category', () => {
  const calc = estimateStudentResaleRange(1295, 'Like New', 'cat-calculators');
  assert.ok(calc);
  assert.ok(calc.min <= calc.recommended && calc.recommended <= calc.max);
  assert.ok(calc.max < 1295);
  assert.ok(calc.savingsPercent > 0);

  const fairBook = estimateStudentResaleRange(800, 'Fair', 'cat-books');
  const likeNewBook = estimateStudentResaleRange(800, 'Like New', 'cat-books');
  assert.ok(fairBook.recommended < likeNewBook.recommended);
  assert.equal(estimateStudentResaleRange(0, 'Good'), null);
});

test('evaluateListingQuality flags missing details and rewards complete listings', () => {
  const weak = evaluateListingQuality({
    title: 'Book',
    description: 'Good book',
    price: '',
    condition: 'Good',
    pickupLocation: 'Gate',
  });
  assert.equal(weak.isReady, false);
  assert.ok(weak.suggestions.length >= 3);

  const strong = evaluateListingQuality({
    title: 'Higher Engineering Mathematics B.S. Grewal 44th Ed',
    description: 'Clean pages, intact binding, used for Sem 1 and Sem 2 calculus coursework with no torn sheets.',
    price: 300,
    condition: 'Like New',
    pickupLocation: 'Central Library main reception desk',
  });
  assert.equal(strong.score, 100);
  assert.equal(strong.isReady, true);
});

test('analyzeComparison identifies lowest price and best discount winner', () => {
  const result = analyzeComparison([
    { id: 'a', price: 300, originalPrice: 600 }, // 50% off
    { id: 'b', price: 250, originalPrice: 750 }, // 67% off
    { id: 'c', price: 450, originalPrice: 1295 }, // 65% off
  ]);
  assert.equal(result.lowestPriceId, 'b');
  assert.equal(result.bestSavingsId, 'b');
  assert.equal(result.highestDiscountPercent, 67);
});

test('sanitizeDisplayUrl blocks javascript and unsafe data URIs', () => {
  assert.equal(sanitizeDisplayUrl('/images/items/backpack.svg'), '/images/items/backpack.svg');
  assert.equal(sanitizeDisplayUrl('https://example.com/photo.jpg'), 'https://example.com/photo.jpg');
  assert.equal(sanitizeDisplayUrl('javascript:alert(1)'), '/images/items/default_item.svg');
  assert.equal(sanitizeDisplayUrl('data:text/html;base64,PHNjcmlwdD4='), '/images/items/default_item.svg');
  assert.equal(
    sanitizeDisplayUrl('data:image/png;base64,iVBORw0KGgo='),
    'data:image/png;base64,iVBORw0KGgo='
  );
});

import { validateSellItemForm } from './marketplaceUtils.js';

test('validateSellItemForm rejects missing required item fields with field-level errors', () => {
  const res = validateSellItemForm({
    title: 'ab',
    categoryId: '',
    price: '',
    description: 'short',
    condition: 'Good',
    listingType: 'Sale',
    college: '',
    pickupLocation: '',
  });
  assert.equal(res.isValid, false);
  assert.ok(res.errors.title);
  assert.ok(res.errors.categoryId);
  assert.ok(res.errors.price);
  assert.ok(res.errors.description);
  assert.ok(res.errors.college);
  assert.ok(res.errors.pickupLocation);
});

test('validateSellItemForm accepts valid sale and free donation listings and blocks out-of-range prices', () => {
  const validSale = validateSellItemForm({
    title: 'TI-84 Plus CE Calculator',
    categoryId: 'cat-calculators',
    price: '4500',
    originalPrice: '9500',
    description: 'Mint condition graphing calculator with USB cable and cover.',
    condition: 'Like New',
    listingType: 'Sale',
    college: 'NIT Trichy',
    pickupLocation: 'Central Library reception',
  });
  assert.equal(validSale.isValid, true);
  assert.deepEqual(validSale.errors, {});

  const validDonation = validateSellItemForm({
    title: 'Engineering Drawing Sheets Pack',
    categoryId: 'cat-lab-equip',
    price: '',
    description: 'Unused A2 drawing sheets left over from first year engineering graphics.',
    condition: 'New',
    listingType: 'Donation',
    college: 'IIT Delhi',
    pickupLocation: 'Hostel Block C lounge',
  });
  assert.equal(validDonation.isValid, true);

  const negativePrice = validateSellItemForm({
    title: 'Casio FX-991EX',
    categoryId: 'cat-calculators',
    price: '-100',
    description: 'Working solar scientific calculator with slide case included.',
    condition: 'Good',
    listingType: 'Sale',
    college: 'BITS Pilani',
    pickupLocation: 'NAB Entrance',
  });
  assert.equal(negativePrice.isValid, false);
  assert.ok(negativePrice.errors.price);
});

import {
  formatAccountTypeLabel,
  buildWhatsAppListingShare,
  buildWhatsAppReferralShare,
  sortListingsWithPromotedFirst,
} from './marketplaceUtils.js';

test('formatAccountTypeLabel maps all four campus personas cleanly', () => {
  assert.equal(formatAccountTypeLabel('student'), 'Student');
  assert.equal(formatAccountTypeLabel('hostel_resident'), 'Hostel Resident');
  assert.equal(formatAccountTypeLabel('club_society'), 'College Club');
  assert.equal(formatAccountTypeLabel('campus_shop'), 'Campus Store');
  assert.equal(formatAccountTypeLabel('unknown'), 'Student');
});

test('buildWhatsAppListingShare and buildWhatsAppReferralShare generate safe wa.me URLs', () => {
  const share = buildWhatsAppListingShare({
    title: 'Operating System Concepts (Silberschatz)',
    price: 340,
    originalPrice: 945,
    condition: 'Like New',
    campusZone: 'Central Library',
    pickupLocationDescription: 'Central Library reading hall',
    listingType: 'Sale',
  });
  assert.ok(share.url.startsWith('https://wa.me/?text='));
  assert.ok(share.message.includes('Accurate Group of Institutions'));
  assert.ok(share.message.includes('₹340'));
  assert.ok(share.message.includes('64% off MRP'));

  const referral = buildWhatsAppReferralShare({
    displayName: 'Navneet Gupta',
    referralCode: 'ACC-NAVNEET26',
  });
  assert.ok(referral.url.startsWith('https://wa.me/?text='));
  assert.ok(referral.message.includes('ACC-NAVNEET26'));
});

test('sortListingsWithPromotedFirst prioritizes active promoted listings on default sort only', () => {
  const items = [
    { id: 'std-new', status: 'Active', isPromoted: false, price: 200, createdAt: '2026-10-15T10:00:00Z' },
    { id: 'promo-old', status: 'Active', isPromoted: true, price: 500, createdAt: '2026-10-01T10:00:00Z' },
    { id: 'sold-promo', status: 'Sold', isPromoted: true, price: 100, createdAt: '2026-10-20T10:00:00Z' },
  ];

  const defaultSorted = sortListingsWithPromotedFirst(items, 'newest');
  assert.equal(defaultSorted[0].id, 'promo-old');
  assert.equal(defaultSorted[1].id, 'sold-promo');

  const priceSorted = sortListingsWithPromotedFirst(items, 'price-low');
  assert.equal(priceSorted[0].id, 'sold-promo');
  assert.equal(priceSorted[1].id, 'std-new');
});


