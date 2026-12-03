import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api, setStoredToken, getStoredToken } from './api.js';
import { Navbar } from './components/Navbar.jsx';
import { Footer } from './components/Footer.jsx';
import { ToastContainer } from './components/Toast.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { SellItemModal } from './components/SellItemModal.jsx';
import { ProductDetailsModal } from './components/ProductDetailsModal.jsx';
import { EnquiryModal } from './components/EnquiryModal.jsx';
import { ReportModal } from './components/ReportModal.jsx';
import { CompareDrawer } from './components/CompareDrawer.jsx';

import { LandingPage } from './views/LandingPage.jsx';
import { MarketplaceView } from './views/MarketplaceView.jsx';
import { DashboardView } from './views/DashboardView.jsx';
import { AdminView } from './views/AdminView.jsx';
import { HowItWorksView } from './views/HowItWorksView.jsx';
import { AboutView } from './views/AboutView.jsx';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [recentListings, setRecentListings] = useState([]);
  const [marketplaceStats, setMarketplaceStats] = useState(null);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [unreadEnquiriesCount, setUnreadEnquiriesCount] = useState(0);
  const [compareItems, setCompareItems] = useState([]);
  const [refreshSignal, setRefreshSignal] = useState(0);

  // Views & Routing
  const [activeView, setActiveView] = useState('landing');
  const [viewParams, setViewParams] = useState({});

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [createListingModalOpen, setCreateListingModalOpen] = useState(false);
  const [listingToEdit, setListingToEdit] = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);
  const [enquiryModalListing, setEnquiryModalListing] = useState(null);
  const [reportModalListing, setReportModalListing] = useState(null);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((text, type = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const refreshPublicCatalog = useCallback(async () => {
    try {
      const [listRes, statsRes] = await Promise.all([
        api.getListings({ limit: 24, sort: 'newest' }),
        api.getMarketplaceStats(),
      ]);
      setRecentListings(listRes.listings || []);
      setMarketplaceStats(statsRes);
      setRefreshSignal((s) => s + 1);
    } catch (err) {
      console.error('Failed to refresh catalog:', err);
    }
  }, []);

  const refreshUserState = useCallback(async () => {
    try {
      const [wishRes, enqRes] = await Promise.all([api.getWishlist(), api.getEnquiries()]);
      setWishlistIds(new Set((wishRes.wishlist || []).map((w) => w.listingId)));
      setUnreadEnquiriesCount(enqRes.unreadReceivedCount || 0);
    } catch (err) {
      console.error('User state refresh failed:', err);
    }
  }, []);

  useEffect(() => {
    const initialize = async () => {
      try {
        const catRes = await api.getCategories();
        setCategories(catRes.categories || []);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }

      await refreshPublicCatalog();

      const token = getStoredToken();
      if (token) {
        try {
          const userRes = await api.getMe();
          setCurrentUser(userRes.user);
          await refreshUserState();
        } catch {
          setStoredToken(null);
        }
      }
    };

    initialize();
  }, [refreshPublicCatalog, refreshUserState]);

  const compareIds = useMemo(() => new Set(compareItems.map((i) => i.id)), [compareItems]);

  const handleToggleCompare = (listing) => {
    setCompareItems((prev) => {
      const exists = prev.some((item) => item.id === listing.id);
      if (exists) {
        return prev.filter((item) => item.id !== listing.id);
      }
      if (prev.length >= 3) {
        showToast('You can compare up to 3 listings at a time. Remove one to add another.', 'info');
        return prev;
      }
      return [...prev, listing];
    });
  };

  const handleToggleWishlist = async (listingId) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      showToast('Please sign in to save items to your wishlist.', 'info');
      return;
    }

    try {
      if (wishlistIds.has(listingId)) {
        await api.removeFromWishlist(listingId);
        setWishlistIds((prev) => {
          const updated = new Set(prev);
          updated.delete(listingId);
          return updated;
        });
        showToast('Removed from saved wishlist.', 'info');
      } else {
        await api.addToWishlist(listingId);
        setWishlistIds((prev) => new Set([...prev, listingId]));
        showToast('Saved to wishlist — price-drop alerts enabled.', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Could not update wishlist.', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on sign out
    }
    setStoredToken(null);
    setCurrentUser(null);
    setWishlistIds(new Set());
    setUnreadEnquiriesCount(0);
    if (activeView === 'dashboard' || activeView === 'admin') {
      setActiveView('landing');
    }
    showToast('Signed out of CampusCart.', 'info');
  };

  const handleNavigate = (view, extra = {}) => {
    setActiveView(view);
    setViewParams(extra);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectListing = (listing) => {
    setSelectedListing(listing);
  };

  const handleEditListing = (listing) => {
    setSelectedListing(null);
    setListingToEdit(listing);
    setCreateListingModalOpen(true);
  };

  const handleMarkAsSold = async (listing) => {
    try {
      await api.updateListingStatus(listing.id, 'Sold');
      showToast(`"${listing.title}" marked as Sold!`, 'success');
      setSelectedListing(null);
      await refreshPublicCatalog();
    } catch (err) {
      showToast(err.message || 'Status update failed.', 'error');
    }
  };

  const handleDeleteListing = async (listingId) => {
    try {
      await api.deleteListing(listingId);
      showToast('Listing removed from marketplace.', 'success');
      setSelectedListing(null);
      setCompareItems((prev) => prev.filter((item) => item.id !== listingId));
      await refreshPublicCatalog();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleOpenEnquiry = (listing) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      showToast('Please sign in to contact the seller.', 'info');
      return;
    }
    if (listing.sellerId === currentUser.id) {
      showToast('You cannot send an enquiry about your own listing.', 'error');
      return;
    }
    setEnquiryModalListing(listing);
  };

  const handleOpenReport = (listing) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      showToast('Please sign in to submit a safety report.', 'info');
      return;
    }
    setReportModalListing(listing);
  };

  const handleOpenCreateListing = () => {
    setListingToEdit(null);
    setCreateListingModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#243044]">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Navbar
        currentUser={currentUser}
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenCreateListing={handleOpenCreateListing}
        onLogout={handleLogout}
        wishlistCount={wishlistIds.size}
        unreadEnquiriesCount={unreadEnquiriesCount}
      />

      <main className="flex-1">
        {activeView === 'landing' && (
          <LandingPage
            categories={categories}
            recentListings={recentListings}
            marketplaceStats={marketplaceStats}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
            onSelectListing={handleSelectListing}
            onNavigate={handleNavigate}
            onOpenCreateListing={handleOpenCreateListing}
          />
        )}

        {activeView === 'marketplace' && (
          <MarketplaceView
            categories={categories}
            colleges={marketplaceStats?.colleges || []}
            initialSearch={viewParams.search || ''}
            initialCategory={viewParams.category || 'all'}
            initialPriceDropped={Boolean(viewParams.priceDropped)}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            onToggleWishlist={handleToggleWishlist}
            onToggleCompare={handleToggleCompare}
            onSelectListing={handleSelectListing}
            onOpenCreateListing={handleOpenCreateListing}
            refreshSignal={refreshSignal}
          />
        )}

        {activeView === 'dashboard' && currentUser && (
          <DashboardView
            currentUser={currentUser}
            initialTab={viewParams.tab || 'listings'}
            onOpenCreateListing={() => {
              setListingToEdit(null);
              setCreateListingModalOpen(true);
            }}
            onSelectListing={handleSelectListing}
            onEditListing={handleEditListing}
            onUpdateCurrentUser={setCurrentUser}
            onShowToast={showToast}
            onDataChanged={() => {
              refreshPublicCatalog();
              refreshUserState();
            }}
          />
        )}

        {activeView === 'admin' && currentUser && (
          <AdminView
            currentUser={currentUser}
            categories={categories}
            onRefreshCategories={async () => {
              const res = await api.getCategories();
              setCategories(res.categories || []);
            }}
            onShowToast={showToast}
            onSelectListing={handleSelectListing}
          />
        )}

        {activeView === 'how-it-works' && (
          <HowItWorksView
            onNavigate={handleNavigate}
            onOpenCreateListing={handleOpenCreateListing}
          />
        )}

        {activeView === 'about' && <AboutView />}
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* Side-by-side Compare Drawer */}
      <CompareDrawer
        items={compareItems}
        onRemove={(id) => setCompareItems((prev) => prev.filter((item) => item.id !== id))}
        onClear={() => setCompareItems([])}
        onSelectListing={handleSelectListing}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          showToast(`Welcome back, ${user.displayName}!`, 'success');
          refreshUserState();
        }}
      />

      {/* Sell / Edit Listing Modal */}
      <SellItemModal
        isOpen={createListingModalOpen}
        onClose={() => {
          setCreateListingModalOpen(false);
          setListingToEdit(null);
        }}
        categories={categories}
        currentUser={currentUser}
        onRequireAuth={(msg) => {
          setAuthModalOpen(true);
          if (msg) showToast(msg, 'info');
        }}
        listingToEdit={listingToEdit}
        onListingCreated={(newOrUpdated, message) => {
          showToast(
            message ||
              (listingToEdit
                ? 'Listing details updated successfully!'
                : 'Your item is live on the CampusCart marketplace!'),
            'success'
          );
          refreshPublicCatalog();
        }}
      />

      {/* Product Details Modal */}
      {selectedListing && (
        <ProductDetailsModal
          listing={selectedListing}
          currentUser={currentUser}
          isWishlisted={wishlistIds.has(selectedListing.id)}
          isCompared={compareIds.has(selectedListing.id)}
          onToggleWishlist={handleToggleWishlist}
          onToggleCompare={handleToggleCompare}
          onOpenEnquiry={handleOpenEnquiry}
          onOpenReport={handleOpenReport}
          onEditListing={handleEditListing}
          onMarkAsSold={handleMarkAsSold}
          onDeleteListing={handleDeleteListing}
          onSelectSimilar={(sim) => setSelectedListing(sim)}
          onShowToast={showToast}
          similarListings={recentListings.filter(
            (l) => l.categoryId === selectedListing.categoryId && l.id !== selectedListing.id
          )}
          onClose={() => setSelectedListing(null)}
        />
      )}

      {/* Enquiry Modal */}
      <EnquiryModal
        isOpen={Boolean(enquiryModalListing)}
        listing={enquiryModalListing}
        onClose={() => setEnquiryModalListing(null)}
        onSuccess={(msg) => {
          showToast(msg, 'success');
          refreshUserState();
        }}
      />

      {/* Safety Report Modal */}
      <ReportModal
        isOpen={Boolean(reportModalListing)}
        listing={reportModalListing}
        onClose={() => setReportModalListing(null)}
        onSuccess={(msg) => {
          showToast(msg, 'info');
        }}
      />
    </div>
  );
}
