import { Router } from 'express';
import { db } from '../db.js';
import { authenticate } from '../auth.js';

export const enquiriesRouter = Router();

// GET /api/enquiries
enquiriesRouter.get('/', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  let enquiries;
  if (req.user.role === 'admin') {
    enquiries = db.getEnquiriesAll();
  } else {
    enquiries = db.getEnquiriesForUser(req.user.id);
  }

  const received = enquiries.filter((e) => e.sellerId === req.user?.id);
  const sent = enquiries.filter((e) => e.buyerId === req.user?.id);

  res.json({
    enquiries,
    received,
    sent,
    total: enquiries.length,
    unreadReceivedCount: received.filter((e) => e.status === 'New').length,
  });
});

// POST /api/enquiries
enquiriesRouter.post('/', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { listingId, message, offeredPrice, meetupSlot } = req.body;
  if (!listingId || !message || typeof message !== 'string') {
    res.status(400).json({ error: 'listingId and message are required.' });
    return;
  }

  const trimmed = message.trim();
  if (trimmed.length < 5) {
    res.status(400).json({ error: 'Enquiry message must be at least 5 characters.' });
    return;
  }
  if (trimmed.length > 1000) {
    res.status(400).json({ error: 'Enquiry message cannot exceed 1000 characters.' });
    return;
  }

  let parsedOffer = undefined;
  if (offeredPrice !== undefined && offeredPrice !== null && offeredPrice !== '') {
    const numOffer = Number(offeredPrice);
    if (isNaN(numOffer) || numOffer < 0 || numOffer > 500000) {
      res.status(400).json({ error: 'Proposed offer must be a valid non-negative amount.' });
      return;
    }
    parsedOffer = Math.round(numOffer);
  }

  const cleanSlot =
    typeof meetupSlot === 'string' && meetupSlot.trim().length > 0
      ? meetupSlot.trim().slice(0, 120)
      : undefined;

  const listing = db.getListingById(listingId);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  if (listing.sellerId === req.user.id) {
    res.status(400).json({ error: 'You cannot send an enquiry regarding your own listing.' });
    return;
  }

  const seller = db.getUserById(listing.sellerId);
  const notifySeller = seller?.emailNotifications?.newEnquiries !== false;
  const now = new Date().toISOString();

  const newEnquiry = {
    id: `enq-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    listingId: listing.id,
    listingTitle: listing.title,
    listingPrice: listing.price,
    buyerId: req.user.id,
    buyerName: req.user.displayName,
    buyerEmail: req.user.email,
    sellerId: listing.sellerId,
    sellerName: listing.sellerName,
    message: trimmed,
    offeredPrice: parsedOffer,
    meetupSlot: cleanSlot,
    status: 'New',
    messages: [
      {
        id: `msg-${Date.now()}-1`,
        senderId: req.user.id,
        senderName: req.user.displayName,
        senderRole: 'buyer',
        text: trimmed,
        offeredPrice: parsedOffer,
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  db.createEnquiry(newEnquiry);

  if (notifySeller && seller?.email) {
    console.log(`[CampusCart Dispatcher] Email notification sent to seller ${seller.email} for new enquiry on "${listing.title}"`);
  }

  res.status(201).json({
    enquiry: newEnquiry,
    emailNotificationSent: notifySeller,
    message: parsedOffer !== undefined
      ? `Your ₹${parsedOffer} offer and enquiry have been sent to ${listing.sellerName}.`
      : `Your enquiry has been dispatched to ${listing.sellerName}'s CampusCart inbox.`,
  });
});

// POST /api/enquiries/:id/messages - Append a threaded reply from buyer or seller
enquiriesRouter.post('/:id/messages', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const { text, offeredPrice } = req.body;
  if (!text || typeof text !== 'string' || text.trim().length < 2) {
    res.status(400).json({ error: 'Message must be at least 2 characters.' });
    return;
  }
  if (text.trim().length > 1000) {
    res.status(400).json({ error: 'Message cannot exceed 1000 characters.' });
    return;
  }

  const enquiry = db.getEnquiryById(id);
  if (!enquiry) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }

  const isSeller = enquiry.sellerId === req.user.id;
  const isBuyer = enquiry.buyerId === req.user.id;
  if (!isSeller && !isBuyer) {
    res.status(403).json({ error: 'Unauthorized to post in this conversation.' });
    return;
  }

  let parsedOffer = undefined;
  if (offeredPrice !== undefined && offeredPrice !== null && offeredPrice !== '') {
    const numOffer = Number(offeredPrice);
    if (!isNaN(numOffer) && numOffer >= 0 && numOffer <= 500000) {
      parsedOffer = Math.round(numOffer);
    }
  }

  const msg = {
    id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
    senderId: req.user.id,
    senderName: req.user.displayName,
    senderRole: isSeller ? 'seller' : 'buyer',
    text: text.trim(),
    offeredPrice: parsedOffer,
    createdAt: new Date().toISOString(),
  };

  const nextStatus = isSeller ? 'Replied' : enquiry.status === 'Closed' ? 'New' : enquiry.status;
  const updated = db.appendEnquiryMessage(id, msg, nextStatus);
  if (parsedOffer !== undefined) {
    db.updateEnquiry(id, { offeredPrice: parsedOffer });
  }

  res.status(201).json({
    enquiry: db.getEnquiryById(id) || updated,
    message: isSeller ? 'Reply sent to buyer.' : 'Follow-up sent to seller.',
  });
});

// PATCH /api/enquiries/:id/status
enquiriesRouter.patch('/:id/status', authenticate, (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const { status, replyMessage, acceptOffer } = req.body;

  const validStatuses = ['New', 'Replied', 'Accepted', 'Closed'];
  if (status && !validStatuses.includes(status)) {
    res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}.` });
    return;
  }

  const enquiry = db.getEnquiryById(id);
  if (!enquiry) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }

  const isSeller = enquiry.sellerId === req.user.id;
  const isBuyer = enquiry.buyerId === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isSeller && !isBuyer && !isAdmin) {
    res.status(403).json({ error: 'Unauthorized to modify this enquiry.' });
    return;
  }

  if (acceptOffer) {
    if (!isSeller && !isAdmin) {
      res.status(403).json({ error: 'Only the seller can accept an offer.' });
      return;
    }
    const agreedNote = enquiry.offeredPrice !== undefined
      ? `Accepted your ₹${enquiry.offeredPrice} offer! Listing has been marked Sold—let's finalize the campus handover.`
      : `Accepted your enquiry and reserved the item for you! Listing marked Sold.`;
    db.appendEnquiryMessage(
      id,
      {
        id: `msg-${Date.now()}-accept`,
        senderId: req.user.id,
        senderName: req.user.displayName,
        senderRole: 'seller',
        text: agreedNote,
        createdAt: new Date().toISOString(),
      },
      'Accepted'
    );
    db.updateListing(enquiry.listingId, { status: 'Sold' });
    res.json({
      enquiry: db.getEnquiryById(id),
      message: 'Offer accepted and listing marked as Sold!',
    });
    return;
  }

  if (replyMessage && typeof replyMessage === 'string' && replyMessage.trim()) {
    const updated = db.appendEnquiryMessage(
      id,
      {
        id: `msg-${Date.now()}-reply`,
        senderId: req.user.id,
        senderName: req.user.displayName,
        senderRole: isSeller ? 'seller' : 'buyer',
        text: replyMessage.trim(),
        createdAt: new Date().toISOString(),
      },
      status || 'Replied'
    );
    res.json({ enquiry: updated, message: 'Reply sent successfully.' });
    return;
  }

  const updates = {};
  if (status) updates.status = status;
  const updated = db.updateEnquiry(id, updates);
  res.json({ enquiry: updated, message: 'Enquiry updated successfully.' });
});
