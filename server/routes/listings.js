import { Router } from 'express';
import { db } from '../db.js';
import {
  authenticate,
  optionalAuthenticate,
} from '../auth.js';

export const listingsRouter = Router();

function isSafeImageUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/images/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeImages(images) {
  if (!Array.isArray(images)) return ['/images/items/default_item.svg'];
  const safe = images.filter(isSafeImageUrl).slice(0, 5);
  return safe.length > 0 ? safe : ['/images/items/default_item.svg'];
}

function enrichListing(listing) {
  return {
    ...listing,
    views: typeof listing.views === 'number' ? listing.views : 0,
    wishlistCount: db.getWishlistUsersForListing(listing.id).length,
  };
}

function getDiscountRatio(item) {
  if (!item.originalPrice || item.originalPrice <= item.price) return 0;
  return (item.originalPrice - item.price) / item.originalPrice;
}

// GET /api/listings/meta/stats - Dynamic marketplace stats & participating colleges
listingsRouter.get('/meta/stats', (req, res) => {
  res.json(db.getMarketplaceStats());
});

// GET /api/listings
listingsRouter.get('/', optionalAuthenticate, (req, res) => {
  const {
    search,
    category,
    condition,
    college,
    listingType,
    minPrice,
    maxPrice,
    priceDropped,
    sort = 'newest',
    status,
    sellerId,
    page = '1',
    limit = '12',
  } = req.query;

  let results = [...db.getListings()];

  if (sellerId && typeof sellerId === 'string') {
    results = results.filter((item) => item.sellerId === sellerId);
  }

  if (status && typeof status === 'string') {
    results = results.filter((item) => item.status.toLowerCase() === status.toLowerCase());
  } else if (!sellerId) {
    results = results.filter((item) => item.status !== 'Removed');
  }

  if (search && typeof search === 'string') {
    const term = search.trim().toLowerCase();
    results = results.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term) ||
        item.college.toLowerCase().includes(term) ||
        item.sellerName.toLowerCase().includes(term) ||
        item.pickupLocationDescription.toLowerCase().includes(term)
    );
  }

  if (category && typeof category === 'string' && category !== 'all') {
    results = results.filter((item) => item.categoryId === category);
  }

  if (condition && typeof condition === 'string' && condition !== 'all') {
    results = results.filter((item) => item.condition.toLowerCase() === condition.toLowerCase());
  }

  if (college && typeof college === 'string' && college !== 'all') {
    results = results.filter((item) => item.college.toLowerCase() === college.toLowerCase());
  }

  if (listingType && typeof listingType === 'string' && listingType !== 'all') {
    results = results.filter((item) => item.listingType.toLowerCase() === listingType.toLowerCase());
  }

  if (priceDropped === 'true') {
    results = results.filter((item) => {
      const latest = item.priceHistory && item.priceHistory[item.priceHistory.length - 1];
      return Boolean(latest && latest.price < latest.previousPrice);
    });
  }

  if (minPrice && typeof minPrice === 'string') {
    const min = parseFloat(minPrice);
    if (!isNaN(min)) results = results.filter((item) => item.price >= min);
  }
  if (maxPrice && typeof maxPrice === 'string') {
    const max = parseFloat(maxPrice);
    if (!isNaN(max)) results = results.filter((item) => item.price <= max);
  }

  results.sort((a, b) => {
    if (sort === 'price-low') return a.price - b.price;
    if (sort === 'price-high') return b.price - a.price;
    if (sort === 'discount') return getDiscountRatio(b) - getDiscountRatio(a);
    if (sort === 'popular') return (b.views || 0) - (a.views || 0);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 12));
  const total = results.length;
  const totalPages = Math.ceil(total / limitNum) || 1;
  const paginated = results
    .slice((pageNum - 1) * limitNum, pageNum * limitNum)
    .map(enrichListing);

  res.json({
    listings: paginated,
    total,
    page: pageNum,
    totalPages,
    limit: limitNum,
  });
});

// GET /api/listings/:id
listingsRouter.get('/:id', optionalAuthenticate, (req, res) => {
  const { id } = req.params;
  const listing = db.getListingById(id);

  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  if (listing.status === 'Removed') {
    const isOwner = req.user && req.user.id === listing.sellerId;
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      res.status(404).json({ error: 'This listing has been removed by administration.' });
      return;
    }
  }

  // Increment view count when someone other than the seller inspects the listing
  const isOwner = req.user && req.user.id === listing.sellerId;
  const updatedListing = !isOwner ? db.incrementListingViews(id) || listing : listing;

  const seller = db.getUserById(listing.sellerId);
  const sellerInfo = seller
    ? {
        id: seller.id,
        displayName: seller.displayName,
        college: seller.college,
        department: seller.department,
        course: seller.course,
        yearOfStudy: seller.yearOfStudy,
        emailVerified: seller.emailVerified,
        createdAt: seller.createdAt,
      }
    : {
        id: listing.sellerId,
        displayName: listing.sellerName,
        college: listing.sellerCollege,
        department: 'Student',
        course: '',
        yearOfStudy: '',
        emailVerified: false,
        createdAt: listing.createdAt,
      };

  const similar = db
    .getListings()
    .filter((l) => l.categoryId === listing.categoryId && l.id !== listing.id && l.status === 'Active')
    .slice(0, 4)
    .map(enrichListing);

  res.json({
    listing: enrichListing(updatedListing),
    seller: sellerInfo,
    similar,
  });
});

// POST /api/listings
listingsRouter.post('/', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const {
    title,
    description,
    categoryId,
    price,
    originalPrice,
    condition,
    images,
    college,
    pickupLocationDescription,
    listingType = 'Sale',
  } = req.body;

  if (!title || !description || !categoryId || price === undefined || !condition || !pickupLocationDescription) {
    res.status(400).json({
      error: 'Please complete all required fields: title, description, category, price, condition, and pickup location.',
    });
    return;
  }

  const numPrice = Number(price);
  if (isNaN(numPrice) || numPrice < 0 || numPrice > 500000) {
    res.status(400).json({ error: 'Price must be a valid number between ₹0 and ₹5,00,000.' });
    return;
  }

  const validConditions = ['New', 'Like New', 'Good', 'Fair'];
  if (!validConditions.includes(condition)) {
    res.status(400).json({ error: `Condition must be one of: ${validConditions.join(', ')}.` });
    return;
  }

  const validTypes = ['Sale', 'Exchange', 'Donation'];
  if (!validTypes.includes(listingType)) {
    res.status(400).json({ error: `Listing type must be one of: ${validTypes.join(', ')}.` });
    return;
  }

  const verifiedCategory = db.getCategoryById(categoryId);
  if (!verifiedCategory) {
    res.status(400).json({ error: 'Invalid category selected.' });
    return;
  }

  const cleanedImages = sanitizeImages(images);

  const newListing = {
    id: `list-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    sellerId: req.user.id,
    sellerName: req.user.displayName,
    sellerCollege: req.user.college,
    title: String(title).trim().slice(0, 140),
    description: String(description).trim().slice(0, 2000),
    categoryId,
    price: numPrice,
    originalPrice: originalPrice ? Number(originalPrice) : undefined,
    condition,
    images: cleanedImages,
    college: college ? String(college).trim().slice(0, 120) : req.user.college,
    pickupLocationDescription: String(pickupLocationDescription).trim().slice(0, 200),
    listingType,
    status: 'Active',
    views: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.createListing(newListing);
  res.status(201).json({ listing: enrichListing(newListing), message: 'Listing published successfully!' });
});

// PUT /api/listings/:id
listingsRouter.put('/:id', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const listing = db.getListingById(id);

  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  const isOwner = listing.sellerId === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    res.status(403).json({ error: 'Unauthorized. You do not own this listing.' });
    return;
  }

  const {
    title,
    description,
    categoryId,
    price,
    originalPrice,
    condition,
    images,
    college,
    pickupLocationDescription,
    listingType,
    status,
  } = req.body;

  let isPriceDrop = false;
  let priceDropSubscribersCount = 0;

  const updates = {};
  if (title) updates.title = String(title).trim().slice(0, 140);
  if (description) updates.description = String(description).trim().slice(0, 2000);
  if (categoryId) {
    const verifiedCategory = db.getCategoryById(categoryId);
    if (!verifiedCategory) {
      res.status(400).json({ error: 'Invalid category selected.' });
      return;
    }
    updates.categoryId = categoryId;
  }
  if (price !== undefined) {
    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice < 0 || numPrice > 500000) {
      res.status(400).json({ error: 'Price must be a valid non-negative number.' });
      return;
    }

    if (numPrice !== listing.price) {
      const previousPrice = listing.price;
      updates.price = numPrice;

      const history = listing.priceHistory ? [...listing.priceHistory] : [];
      history.push({
        price: numPrice,
        previousPrice,
        changedAt: new Date().toISOString(),
        note:
          numPrice < previousPrice
            ? `Price dropped from ₹${previousPrice} to ₹${numPrice} (-₹${previousPrice - numPrice})`
            : `Price adjusted from ₹${previousPrice} to ₹${numPrice}`,
      });
      updates.priceHistory = history;

      if (numPrice < previousPrice) {
        isPriceDrop = true;
        const wishlistUserIds = db.getWishlistUsersForListing(listing.id);
        wishlistUserIds.forEach((uid) => {
          const subscriber = db.getUserById(uid);
          if (subscriber && subscriber.id !== req.user?.id && subscriber.emailNotifications?.priceDrops !== false) {
            priceDropSubscribersCount++;
            console.log(
              `[CampusCart Price Drop Alert] Notification dispatched to ${subscriber.email} for "${listing.title}": Price dropped from ₹${previousPrice} to ₹${numPrice}`
            );
          }
        });
      }
    }
  }
  if (originalPrice !== undefined && originalPrice !== '') updates.originalPrice = Number(originalPrice);
  if (condition) updates.condition = condition;
  if (images && Array.isArray(images)) updates.images = sanitizeImages(images);
  if (college) updates.college = String(college).trim().slice(0, 120);
  if (pickupLocationDescription) {
    updates.pickupLocationDescription = String(pickupLocationDescription).trim().slice(0, 200);
  }
  if (listingType) updates.listingType = listingType;
  if (status) {
    const validStatuses = ['Active', 'Sold', 'Unavailable', 'Removed'];
    if (!validStatuses.includes(status) || (status === 'Removed' && !isAdmin)) {
      res.status(403).json({ error: 'Invalid status update.' });
      return;
    }
    updates.status = status;
  }

  const updated = db.updateListing(id, updates);

  let successMessage = 'Listing updated successfully.';
  if (isPriceDrop) {
    successMessage = `Price dropped to ₹${updates.price}. ${priceDropSubscribersCount} wishlist subscriber(s) alerted!`;
  }

  res.json({
    listing: enrichListing(updated),
    isPriceDrop,
    priceDropSubscribersNotified: priceDropSubscribersCount,
    message: successMessage,
  });
});

// DELETE /api/listings/:id
listingsRouter.delete('/:id', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const listing = db.getListingById(id);

  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  const isOwner = listing.sellerId === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    res.status(403).json({ error: 'Unauthorized. You do not have permission to delete this listing.' });
    return;
  }

  db.deleteListing(id);
  res.json({ message: 'Listing deleted successfully.' });
});

// PATCH /api/listings/:id/status
listingsRouter.patch('/:id/status', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const { status, reason } = req.body;

  const validStatuses = ['Active', 'Sold', 'Unavailable', 'Removed'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}.` });
    return;
  }

  const listing = db.getListingById(id);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  const isOwner = listing.sellerId === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    res.status(403).json({ error: 'Unauthorized. You cannot modify status of this listing.' });
    return;
  }

  if (status === 'Removed' && !isAdmin) {
    res.status(403).json({ error: 'Only an administrator can mark a listing as Removed.' });
    return;
  }

  const updates = { status };
  if (reason) updates.removalReason = String(reason).trim().slice(0, 300);

  const updated = db.updateListing(id, updates);
  res.json({ listing: enrichListing(updated), message: `Listing marked as ${status}.` });
});
