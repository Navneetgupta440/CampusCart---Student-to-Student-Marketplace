import React, { useState, useEffect, useCallback } from 'react';
import {
  Package,
  Bookmark,
  MessageSquare,
  Settings,
  Plus,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Send,
  Mail,
  BellRing,
  CheckCircle,
  Clock,
  TrendingDown,
  Eye,
  Edit3,
} from 'lucide-react';
import { api } from '../api.js';
import { formatINR, getLatestPriceDrop } from '../utils/marketplaceUtils.js';
import { resolveListingImage } from '../utils/assetMap.js';

export const DashboardView = ({
  currentUser,
  onOpenCreateListing,
  onSelectListing,
  onEditListing,
  onUpdateCurrentUser,
  onShowToast,
  onDataChanged,
  initialTab = 'listings',
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);

  const [myListings, setMyListings] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [sentEnquiries, setSentEnquiries] = useState([]);

  // Quick Price Drop inline editor
  const [priceDropListingId, setPriceDropListingId] = useState(null);
  const [newDropPrice, setNewDropPrice] = useState('');
  const [priceDropSaving, setPriceDropSaving] = useState(false);

  // Inline Delete Confirmation
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // Threaded message compose per enquiry
  const [draftMessages, setDraftMessages] = useState({});
  const [sendingThreadId, setSendingThreadId] = useState(null);
  const [acceptingId, setAcceptingId] = useState(null);

  // Profile Form state
  const [editName, setEditName] = useState(currentUser.displayName);
  const [editCollege, setEditCollege] = useState(currentUser.college);
  const [editDepartment, setEditDepartment] = useState(currentUser.department || '');
  const [editCourse, setEditCourse] = useState(currentUser.course || '');
  const [editYear, setEditYear] = useState(currentUser.yearOfStudy || '3rd Year');
  const [editBio, setEditBio] = useState(currentUser.bio || '');
  const [profileSaving, setProfileSaving] = useState(false);

  // Email Notification Preferences state
  const [notifyNewEnquiries, setNotifyNewEnquiries] = useState(
    currentUser.emailNotifications?.newEnquiries ?? true
  );
  const [notifyPriceDrops, setNotifyPriceDrops] = useState(
    currentUser.emailNotifications?.priceDrops ?? true
  );
  const [notifyEnquiryReplies, setNotifyEnquiryReplies] = useState(
    currentUser.emailNotifications?.enquiryReplies ?? true
  );
  const [notifyListingStatus, setNotifyListingStatus] = useState(
    currentUser.emailNotifications?.listingStatusUpdates ?? true
  );
  const [notifyCampusAlerts, setNotifyCampusAlerts] = useState(
    currentUser.emailNotifications?.campusAlerts ?? false
  );
  const [sendingTestAlert, setSendingTestAlert] = useState(false);

  // Sync tab when navigating via Navbar dropdown
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab === 'enquiries' ? 'received' : initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    setEditName(currentUser.displayName);
    setEditCollege(currentUser.college);
    setEditDepartment(currentUser.department || '');
    setEditCourse(currentUser.course || '');
    setEditYear(currentUser.yearOfStudy || '3rd Year');
    setEditBio(currentUser.bio || '');
    setNotifyNewEnquiries(currentUser.emailNotifications?.newEnquiries ?? true);
    setNotifyPriceDrops(currentUser.emailNotifications?.priceDrops ?? true);
    setNotifyEnquiryReplies(currentUser.emailNotifications?.enquiryReplies ?? true);
    setNotifyListingStatus(currentUser.emailNotifications?.listingStatusUpdates ?? true);
    setNotifyCampusAlerts(currentUser.emailNotifications?.campusAlerts ?? false);
  }, [currentUser]);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, wishRes, enqRes] = await Promise.all([
        api.getListings({ sellerId: currentUser.id, limit: 50 }),
        api.getWishlist(),
        api.getEnquiries(),
      ]);
      setMyListings(listRes.listings || []);
      setWishlist(wishRes.wishlist || []);
      setReceivedEnquiries(enqRes.received || []);
      setSentEnquiries(enqRes.sent || []);
    } catch (err) {
      console.error('Error fetching dashboard records:', err);
    } finally {
      setLoading(false);
    }
  }, [currentUser.id]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleUpdateListingStatus = async (id, newStatus) => {
    try {
      await api.updateListingStatus(id, newStatus);
      onShowToast(`Listing marked as ${newStatus}.`, 'success');
      fetchDashboardData();
      onDataChanged?.();
    } catch (err) {
      onShowToast(err.message || 'Failed to update listing status.', 'error');
    }
  };

  const handleQuickPriceDrop = async (listing) => {
    const parsed = Number(newDropPrice);
    if (isNaN(parsed) || parsed < 0 || parsed >= listing.price) {
      onShowToast(`Enter a new price lower than ${formatINR(listing.price)}.`, 'error');
      return;
    }
    setPriceDropSaving(true);
    try {
      const res = await api.updateListing(listing.id, { price: parsed });
      onShowToast(res.message || `Price updated to ${formatINR(parsed)}.`, 'success');
      setPriceDropListingId(null);
      setNewDropPrice('');
      fetchDashboardData();
      onDataChanged?.();
    } catch (err) {
      onShowToast(err.message || 'Could not update price.', 'error');
    } finally {
      setPriceDropSaving(false);
    }
  };

  const handleDeleteListing = async (id) => {
    try {
      await api.deleteListing(id);
      onShowToast('Listing deleted successfully.', 'success');
      setDeleteConfirmId(null);
      fetchDashboardData();
      onDataChanged?.();
    } catch (err) {
      onShowToast(err.message || 'Could not delete listing.', 'error');
    }
  };

  const handleRemoveWishlist = async (listingId) => {
    try {
      await api.removeFromWishlist(listingId);
      onShowToast('Removed from wishlist.', 'info');
      fetchDashboardData();
      onDataChanged?.();
    } catch (err) {
      onShowToast(err.message || 'Could not remove wishlist item.', 'error');
    }
  };

  const handleSendThreadMessage = async (enquiryId) => {
    const text = (draftMessages[enquiryId] || '').trim();
    if (text.length < 2) return;
    setSendingThreadId(enquiryId);
    try {
      const res = await api.appendEnquiryMessage(enquiryId, { text });
      onShowToast(res.message || 'Message sent.', 'success');
      setDraftMessages((prev) => ({ ...prev, [enquiryId]: '' }));
      fetchDashboardData();
      onDataChanged?.();
    } catch (err) {
      onShowToast(err.message || 'Failed to send message.', 'error');
    } finally {
      setSendingThreadId(null);
    }
  };

  const handleAcceptOffer = async (enquiry) => {
    setAcceptingId(enquiry.id);
    try {
      const res = await api.updateEnquiryStatus(enquiry.id, { acceptOffer: true });
      onShowToast(res.message || 'Offer accepted and listing marked Sold!', 'success');
      fetchDashboardData();
      onDataChanged?.();
    } catch (err) {
      onShowToast(err.message || 'Could not accept offer.', 'error');
    } finally {
      setAcceptingId(null);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await api.updateProfile({
        displayName: editName,
        college: editCollege,
        department: editDepartment,
        course: editCourse,
        yearOfStudy: editYear,
        bio: editBio,
        emailNotifications: {
          newEnquiries: notifyNewEnquiries,
          priceDrops: notifyPriceDrops,
          enquiryReplies: notifyEnquiryReplies,
          listingStatusUpdates: notifyListingStatus,
          campusAlerts: notifyCampusAlerts,
        },
      });
      onUpdateCurrentUser(res.user);
      onShowToast('Profile & email notification preferences saved.', 'success');
    } catch (err) {
      onShowToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSendTestNotification = async () => {
    setSendingTestAlert(true);
    try {
      const res = await api.sendTestNotification();
      onShowToast(res.message, 'success');
    } catch (err) {
      onShowToast(err.message || 'Failed to dispatch test notification.', 'error');
    } finally {
      setSendingTestAlert(false);
    }
  };

  const activeCount = myListings.filter((l) => l.status === 'Active').length;
  const soldCount = myListings.filter((l) => l.status === 'Sold').length;
  const totalViews = myListings.reduce((sum, l) => sum + (l.views || 0), 0);

  const renderThreadCard = (enq, perspective) => {
    const messages =
      Array.isArray(enq.messages) && enq.messages.length > 0
        ? enq.messages
        : [
            {
              id: `${enq.id}-initial`,
              senderId: enq.buyerId,
              senderName: enq.buyerName,
              senderRole: 'buyer',
              text: enq.message,
              createdAt: enq.createdAt,
            },
          ];

    const draft = draftMessages[enq.id] || '';
    const isSeller = perspective === 'received';

    return (
      <div
        key={enq.id}
        className="p-5 bg-white rounded-xl border border-slate-200 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="space-y-0.5 min-w-0">
            <div className="text-sm font-bold text-[#12213A] truncate">{enq.listingTitle}</div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                {isSeller ? `Buyer: ${enq.buyerName}` : `Seller: ${enq.sellerName}`}
              </span>
              {enq.offeredPrice !== undefined && (
                <>
                  <span aria-hidden="true">&middot;</span>
                  <span className="font-semibold text-[#3068E0] tabular-nums">
                    Offer: {formatINR(enq.offeredPrice)}
                  </span>
                </>
              )}
              {enq.meetupSlot && (
                <>
                  <span aria-hidden="true">&middot;</span>
                  <span>Meetup: {enq.meetupSlot}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs">
            <span
              className={`font-semibold ${
                enq.status === 'Accepted'
                  ? 'text-emerald-700'
                  : enq.status === 'Replied'
                  ? 'text-[#3068E0]'
                  : 'text-amber-700'
              }`}
            >
              {enq.status}
            </span>
            <span aria-hidden="true" className="text-slate-300">&middot;</span>
            <span className="text-slate-400">
              {new Date(enq.updatedAt || enq.createdAt).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
        </div>

        {/* Threaded Messages */}
        <div className="space-y-2.5">
          {messages.map((m) => {
            const isSelf = m.senderId === currentUser.id;
            return (
              <div
                key={m.id}
                className={`p-3 rounded-lg text-xs leading-relaxed ${
                  isSelf
                    ? 'bg-blue-50/70 border border-blue-100 text-[#12213A] ml-6'
                    : 'bg-[#F7F9FC] border border-slate-200/70 text-slate-800 mr-6'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                  <span className="font-semibold text-slate-700">
                    {isSelf ? 'You' : m.senderName}
                  </span>
                  <span>
                    {new Date(m.createdAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p>{m.text}</p>
              </div>
            );
          })}
        </div>

        {/* Reply composer & Seller accept offer action */}
        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor={`reply-${enq.id}`} className="sr-only">
              Write a message in this enquiry thread
            </label>
            <input
              id={`reply-${enq.id}`}
              type="text"
              value={draft}
              onChange={(e) =>
                setDraftMessages((prev) => ({ ...prev, [enq.id]: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendThreadMessage(enq.id);
                }
              }}
              placeholder={
                isSeller
                  ? 'Reply with pickup timing or counter-offer...'
                  : 'Send a follow-up message to the seller...'
              }
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSendThreadMessage(enq.id)}
                disabled={sendingThreadId === enq.id || draft.trim().length < 2}
                className="px-3.5 py-2 bg-[#12213A] hover:bg-[#1a3156] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingThreadId === enq.id ? 'Sending...' : 'Send'}
              </button>

              {isSeller && enq.status !== 'Accepted' && (
                <button
                  type="button"
                  onClick={() => handleAcceptOffer(enq)}
                  disabled={acceptingId === enq.id}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40 whitespace-nowrap"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  {acceptingId === enq.id ? 'Accepting...' : 'Accept & Mark Sold'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-[#12213A] text-white flex items-center justify-center font-bold text-xl uppercase shrink-0">
            {currentUser.displayName.charAt(0)}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#12213A]">
                {currentUser.displayName}
              </h1>
              {currentUser.emailVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                  Verified Student
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {currentUser.college} &middot; {currentUser.department} &middot; {currentUser.yearOfStudy}
            </p>
            <p className="text-xs text-slate-400 font-mono">{currentUser.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCreateListing}
          className="px-5 py-2.5 bg-[#3068E0] hover:bg-[#2355c4] text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Campus Listing</span>
        </button>
      </div>

      {/* Metric Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-xl border border-slate-200/90">
          <span className="text-xs text-slate-500">Active Listings</span>
          <div className="text-2xl font-bold text-[#12213A] mt-1 tabular-nums">{activeCount}</div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200/90">
          <span className="text-xs text-slate-500">Items Sold</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{soldCount}</div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200/90">
          <span className="text-xs text-slate-500">Total Listing Views</span>
          <div className="text-2xl font-bold text-[#12213A] mt-1 tabular-nums">{totalViews}</div>
        </div>
        <div className="p-4 bg-white rounded-xl border border-slate-200/90">
          <span className="text-xs text-slate-500">Buyer Enquiries</span>
          <div className="text-2xl font-bold text-[#3068E0] mt-1 tabular-nums">
            {receivedEnquiries.length}
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div role="tablist" aria-label="Dashboard sections" className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-px">
        {[
          { id: 'listings', label: `My Listings (${myListings.length})`, icon: Package },
          { id: 'wishlist', label: `Saved Wishlist (${wishlist.length})`, icon: Bookmark },
          { id: 'received', label: `Received Enquiries (${receivedEnquiries.length})`, icon: MessageSquare },
          { id: 'sent', label: `Sent Enquiries (${sentEnquiries.length})`, icon: Send },
          { id: 'settings', label: 'Profile & Alerts', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#3068E0] text-[#3068E0]'
                  : 'border-transparent text-slate-500 hover:text-[#12213A]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading && myListings.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-xl border border-slate-200 text-xs text-slate-500">
          Loading dashboard...
        </div>
      ) : null}

      {/* TAB 1: MY LISTINGS */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          {myListings.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-3">
              <Package className="w-10 h-10 text-slate-300 mx-auto" />
              <h2 className="text-base font-bold text-[#12213A]">No items listed yet</h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Declutter your hostel room or pass your textbooks on to juniors at your college.
              </p>
              <button
                type="button"
                onClick={onOpenCreateListing}
                className="px-4 py-2 bg-[#3068E0] text-white rounded-lg text-xs font-semibold hover:bg-[#2355c4] transition-colors"
              >
                Create First Listing
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myListings.map((l) => {
                const isDropping = priceDropListingId === l.id;
                const tenOff = Math.max(0, Math.round((l.price * 0.9) / 10) * 10);
                const fiftyOff = Math.max(0, l.price - 50);

                return (
                  <div
                    key={l.id}
                    className="p-4 bg-white rounded-xl border border-slate-200 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={resolveListingImage(l.images?.[0])}
                          alt={l.title}
                          className="w-18 h-14 rounded-lg object-cover bg-[#EFF2F6] shrink-0"
                        />
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span
                              className={`font-semibold ${
                                l.status === 'Active'
                                  ? 'text-emerald-700'
                                  : l.status === 'Sold'
                                  ? 'text-slate-600'
                                  : 'text-amber-700'
                              }`}
                            >
                              {l.status}
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Eye className="w-3 h-3" />
                              {l.views ?? 0} views
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <span className="tabular-nums">{l.wishlistCount ?? 0} saved</span>
                          </div>
                          <h3 className="text-sm font-semibold text-[#12213A]">
                            <button
                              type="button"
                              onClick={() => onSelectListing(l)}
                              className="text-left hover:text-[#3068E0] line-clamp-1"
                            >
                              {l.title}
                            </button>
                          </h3>
                          <div className="text-xs font-bold text-[#12213A] tabular-nums">
                            {formatINR(l.price)}{' '}
                            {l.originalPrice && (
                              <span className="text-slate-400 font-normal line-through ml-1">
                                {formatINR(l.originalPrice)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-100 shrink-0">
                        {l.status === 'Active' ? (
                          <>
                            {l.price > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isDropping) {
                                    setPriceDropListingId(null);
                                  } else {
                                    setPriceDropListingId(l.id);
                                    setNewDropPrice(String(tenOff < l.price ? tenOff : Math.max(0, l.price - 20)));
                                  }
                                }}
                                className="px-2.5 py-1.5 bg-blue-50 text-[#3068E0] hover:bg-blue-100 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                              >
                                <TrendingDown className="w-3.5 h-3.5" />
                                Drop Price
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onEditListing?.(l)}
                              className="px-2.5 py-1.5 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateListingStatus(l.id, 'Sold')}
                              className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-semibold border border-emerald-200 transition-colors"
                            >
                              Mark Sold
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUpdateListingStatus(l.id, 'Active')}
                            className="px-2.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold border border-blue-200 transition-colors"
                          >
                            Reactivate
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(l.id)}
                          className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                          aria-label={`Delete ${l.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Quick Price Drop Panel */}
                    {isDropping && (
                      <div className="p-3.5 rounded-lg bg-[#F7F9FC] border border-blue-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <label htmlFor={`drop-input-${l.id}`} className="font-semibold text-[#12213A]">
                            New lower price (₹):
                          </label>
                          <input
                            id={`drop-input-${l.id}`}
                            type="number"
                            min={0}
                            max={l.price - 1}
                            value={newDropPrice}
                            onChange={(e) => setNewDropPrice(e.target.value)}
                            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono tabular-nums"
                          />
                          {tenOff < l.price && (
                            <button
                              type="button"
                              onClick={() => setNewDropPrice(String(tenOff))}
                              className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-700 hover:border-[#3068E0] tabular-nums"
                            >
                              -10% ({formatINR(tenOff)})
                            </button>
                          )}
                          {fiftyOff < l.price && fiftyOff !== tenOff && (
                            <button
                              type="button"
                              onClick={() => setNewDropPrice(String(fiftyOff))}
                              className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-700 hover:border-[#3068E0] tabular-nums"
                            >
                              -₹50 ({formatINR(fiftyOff)})
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPriceDropListingId(null)}
                            className="px-2.5 py-1.5 text-slate-600 hover:text-slate-900"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickPriceDrop(l)}
                            disabled={priceDropSaving}
                            className="px-3.5 py-1.5 bg-[#3068E0] hover:bg-[#2355c4] text-white rounded-lg font-semibold disabled:opacity-50"
                          >
                            {priceDropSaving ? 'Updating...' : 'Apply Price Drop'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WISHLIST */}
      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#12213A] text-white flex items-center justify-center shrink-0">
                <TrendingDown className="w-4 h-4 text-[#34C4CF]" />
              </div>
              <div>
                <h2 className="text-xs font-bold text-[#12213A]">
                  Wishlist Price Drop Alerts &middot;{' '}
                  <span className={notifyPriceDrops ? 'text-emerald-700' : 'text-slate-500'}>
                    {notifyPriceDrops ? 'Active' : 'Paused'}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatic alerts when sellers lower prices on your saved campus items.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="text-xs font-semibold text-[#3068E0] hover:underline shrink-0"
            >
              Manage Alert Settings &rarr;
            </button>
          </div>

          {wishlist.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-3">
              <Bookmark className="w-10 h-10 text-slate-300 mx-auto" />
              <h2 className="text-base font-bold text-[#12213A]">Your wishlist is empty</h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Bookmark textbooks or calculators while browsing to track price drops here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {wishlist.map((w) => {
                const drop = getLatestPriceDrop(w.listing);
                return (
                  <div
                    key={w.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectListing(w.listing)}
                        className="block w-full text-left space-y-2"
                      >
                        <div className="relative rounded-lg overflow-hidden bg-[#EFF2F6]">
                          <img
                            src={resolveListingImage(w.listing.images?.[0])}
                            alt={w.listing.title}
                            className="w-full h-36 object-cover"
                          />
                          {drop && (
                            <span className="absolute bottom-2 left-2 bg-[#12213A]/90 text-white text-[11px] font-semibold px-2 py-0.5 rounded tabular-nums">
                              Dropped {formatINR(drop.dropAmount)}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {w.listing.sellerCollege.split(',')[0]} &middot; {w.listing.condition}
                        </div>
                        <h3 className="text-sm font-semibold text-[#12213A] line-clamp-1 hover:text-[#3068E0]">
                          {w.listing.title}
                        </h3>
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-bold text-[#12213A] tabular-nums">
                            {formatINR(w.listing.price)}
                          </span>
                          {drop && (
                            <span className="text-xs text-slate-400 line-through tabular-nums">
                              {formatINR(drop.previousPrice)}
                            </span>
                          )}
                        </div>
                      </button>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => onSelectListing(w.listing)}
                        className="text-xs font-semibold text-[#3068E0] hover:underline flex items-center gap-1"
                      >
                        <span>View Listing</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveWishlist(w.listingId)}
                        className="text-xs text-slate-500 hover:text-rose-600 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: RECEIVED ENQUIRIES */}
      {activeTab === 'received' && (
        <div className="space-y-4">
          {receivedEnquiries.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
              <h2 className="text-base font-bold text-[#12213A]">No enquiries received yet</h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                When classmates send offers or questions about your listings, their threads appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {receivedEnquiries.map((enq) => renderThreadCard(enq, 'received'))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SENT ENQUIRIES */}
      {activeTab === 'sent' && (
        <div className="space-y-4">
          {sentEnquiries.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-2">
              <Send className="w-10 h-10 text-slate-300 mx-auto" />
              <h2 className="text-base font-bold text-[#12213A]">No sent enquiries</h2>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Contact sellers on marketplace items to negotiate student offers and schedule pickup here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sentEnquiries.map((enq) => renderThreadCard(enq, 'sent'))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PROFILE & EMAIL ALERTS */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-8">
          <div>
            <h2 className="text-lg font-bold text-[#12213A]">Profile &amp; Email Notifications</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update your academic profile and choose which campus marketplace alerts you receive.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-8">
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-500 border-b border-slate-100 pb-2">
                Student Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Name *
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
                  />
                </div>

                <div>
                  <label htmlFor="profile-college" className="block text-xs font-semibold text-slate-700 mb-1">
                    College or University *
                  </label>
                  <input
                    id="profile-college"
                    type="text"
                    required
                    value={editCollege}
                    onChange={(e) => setEditCollege(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
                  />
                </div>

                <div>
                  <label htmlFor="profile-dept" className="block text-xs font-semibold text-slate-700 mb-1">
                    Department / Branch
                  </label>
                  <input
                    id="profile-dept"
                    type="text"
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
                  />
                </div>

                <div>
                  <label htmlFor="profile-year" className="block text-xs font-semibold text-slate-700 mb-1">
                    Year of Study
                  </label>
                  <select
                    id="profile-year"
                    value={editYear}
                    onChange={(e) => setEditYear(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0] bg-white"
                  >
                    <option value="1st Year">1st Year (Fresher)</option>
                    <option value="2nd Year">2nd Year (Sophomore)</option>
                    <option value="3rd Year">3rd Year (Junior)</option>
                    <option value="4th Year">4th Year (Senior / Final)</option>
                    <option value="Postgraduate">Postgraduate / Research</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="profile-bio" className="block text-xs font-semibold text-slate-700 mb-1">
                  Student Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3068E0]"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#3068E0]" />
                    <h3 className="text-sm font-bold text-[#12213A]">Email Alerts</h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    Sent to <span className="font-mono text-slate-700">{currentUser.email}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSendTestNotification}
                  disabled={sendingTestAlert}
                  className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                >
                  <BellRing className="w-3.5 h-3.5 text-[#3068E0]" />
                  <span>{sendingTestAlert ? 'Sending...' : 'Send Test Alert'}</span>
                </button>
              </div>

              <div className="space-y-3">
                {[
                  {
                    label: 'New Buyer Enquiries',
                    desc: 'Instant alert whenever a peer sends an offer or question on your listing.',
                    value: notifyNewEnquiries,
                    toggle: () => setNotifyNewEnquiries((v) => !v),
                  },
                  {
                    label: 'Wishlist Price Drop Alerts',
                    desc: 'Get notified the moment a seller drops the price on one of your saved items.',
                    value: notifyPriceDrops,
                    toggle: () => setNotifyPriceDrops((v) => !v),
                  },
                  {
                    label: 'Seller Responses & Follow-ups',
                    desc: 'Alert when a seller replies to your enquiry or accepts your offer.',
                    value: notifyEnquiryReplies,
                    toggle: () => setNotifyEnquiryReplies((v) => !v),
                  },
                  {
                    label: 'Listing Status & Moderation Alerts',
                    desc: 'Confirmations when listings are marked sold, restored, or reviewed.',
                    value: notifyListingStatus,
                    toggle: () => setNotifyListingStatus((v) => !v),
                  },
                  {
                    label: 'Campus Marketplace Bulletins',
                    desc: 'End-of-semester textbook donation drives and handover safety reminders.',
                    value: notifyCampusAlerts,
                    toggle: () => setNotifyCampusAlerts((v) => !v),
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-[#F7F9FC] flex items-start justify-between gap-4"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#12213A]">{item.label}</div>
                      <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.value}
                      aria-label={item.label}
                      onClick={item.toggle}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#3068E0] focus:ring-offset-2 ${
                        item.value ? 'bg-[#3068E0]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                          item.value ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="submit"
                disabled={profileSaving}
                className="px-5 py-2.5 bg-[#12213A] hover:bg-[#1a3156] text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {profileSaving ? 'Saving Changes...' : 'Save Profile & Alerts'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm listing deletion"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h2 className="text-base font-bold text-[#12213A]">Delete this listing?</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently remove the item from the marketplace and clear any saved wishlist entries for it.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteListing(deleteConfirmId)}
                className="px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
