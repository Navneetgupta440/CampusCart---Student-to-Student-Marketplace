import React, { useState } from 'react';
import {
  ShoppingBag,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  Bookmark,
  MessageSquare,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';

export const Navbar = ({
  currentUser,
  activeView,
  onNavigate,
  onOpenAuth,
  onOpenCreateListing,
  onLogout,
  wishlistCount,
  unreadEnquiriesCount = 0,
}) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark, single line */}
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] rounded-lg py-1 shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#12213A] flex items-center justify-center text-[#34C4CF] transition-transform duration-150 group-hover:scale-105">
            <ShoppingBag className="w-4 h-4 stroke-[2.2]" />
          </span>
          <span className="text-lg font-bold tracking-tight text-[#12213A] whitespace-nowrap">
            CampusCart
          </span>
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] rounded ${
              activeView === 'marketplace'
                ? 'text-[#12213A] font-semibold'
                : 'hover:text-[#12213A]'
            }`}
          >
            Marketplace
            {activeView === 'marketplace' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3068E0] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (currentUser) {
                onOpenCreateListing();
              } else {
                onOpenAuth();
              }
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#12213A] transition-colors py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] rounded"
          >
            Sell Item
          </button>

          <button
            type="button"
            onClick={() => onNavigate('how-it-works')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] rounded ${
              activeView === 'how-it-works'
                ? 'text-[#12213A] font-semibold'
                : 'hover:text-[#12213A]'
            }`}
          >
            How It Works
            {activeView === 'how-it-works' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3068E0] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('about')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0] rounded ${
              activeView === 'about'
                ? 'text-[#12213A] font-semibold'
                : 'hover:text-[#12213A]'
            }`}
          >
            Safety
            {activeView === 'about' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3068E0] rounded-full" />
            )}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {currentUser ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label={`Account menu for ${currentUser.displayName}`}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0]"
              >
                <span className="w-7 h-7 rounded-full bg-[#12213A] text-white flex items-center justify-center text-xs font-bold uppercase shrink-0">
                  {currentUser.displayName.charAt(0)}
                </span>
                <span className="hidden sm:block text-left text-xs font-semibold text-slate-900 truncate max-w-[128px] whitespace-nowrap">
                  {currentUser.displayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200/90 py-1.5 z-20 text-sm"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="font-semibold text-slate-900 truncate">
                        {currentUser.displayName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">{currentUser.college}</p>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('dashboard', { tab: 'listings' });
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2.5 text-slate-700 hover:text-slate-900"
                    >
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      Student Dashboard
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('dashboard', { tab: 'wishlist' });
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between text-slate-700 hover:text-slate-900"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bookmark className="w-4 h-4 text-slate-400" />
                        Saved Wishlist
                      </span>
                      {wishlistCount > 0 && (
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          {wishlistCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('dashboard', { tab: 'received' });
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between text-slate-700 hover:text-slate-900"
                    >
                      <span className="flex items-center gap-2.5">
                        <MessageSquare className="w-4 h-4 text-slate-400" />
                        Enquiry Inbox
                      </span>
                      {unreadEnquiriesCount > 0 && (
                        <span className="text-xs font-semibold text-[#3068E0] font-mono tabular-nums">
                          {unreadEnquiriesCount} new
                        </span>
                      )}
                    </button>

                    {currentUser.role === 'admin' && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false);
                          onNavigate('admin');
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-amber-50 flex items-center gap-2.5 text-amber-900 font-medium"
                      >
                        <ShieldCheck className="w-4 h-4 text-amber-600" />
                        Admin Moderation
                      </button>
                    )}

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-rose-50 flex items-center gap-2.5 text-rose-600"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#12213A] hover:bg-[#1a3156] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0]"
            >
              Sign In
            </button>
          )}

          {/* Mobile hamburger button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3068E0]"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('marketplace');
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-slate-800 font-medium hover:bg-slate-50"
          >
            Marketplace
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (currentUser) {
                onOpenCreateListing();
              } else {
                onOpenAuth();
              }
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-slate-800 font-medium hover:bg-slate-50"
          >
            Sell Item
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('how-it-works');
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-slate-800 font-medium hover:bg-slate-50"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('about');
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-slate-800 font-medium hover:bg-slate-50"
          >
            Safety
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('dashboard', { tab: 'listings' });
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-[#3068E0] font-medium hover:bg-blue-50"
            >
              Student Dashboard
            </button>
          )}
          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('admin');
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-amber-900 font-medium hover:bg-amber-50"
            >
              Admin Moderation
            </button>
          )}
        </div>
      )}
    </header>
  );
};
