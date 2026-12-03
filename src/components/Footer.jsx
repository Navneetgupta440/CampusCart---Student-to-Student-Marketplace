import React from 'react';
import { ShoppingBag } from 'lucide-react';

export const Footer = ({ onNavigate }) => {
  return (
    <footer className="bg-[#12213A] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand Col */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#3068E0] flex items-center justify-center text-white">
                <ShoppingBag className="w-4 h-4 stroke-[2.2]" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">CampusCart</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Peer-to-peer student marketplace built for buying, exchanging, and reusing academic textbooks, calculators, electronics, and hostel essentials.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3 text-xs">
            <h3 className="text-white font-semibold text-xs">Browse Categories</h3>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="hover:text-white transition-colors"
                >
                  All Campus Listings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', { category: 'cat-books' })}
                  className="hover:text-white transition-colors"
                >
                  Books &amp; Textbooks
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', { category: 'cat-calculators' })}
                  className="hover:text-white transition-colors"
                >
                  Scientific Calculators
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', { category: 'cat-electronics' })}
                  className="hover:text-white transition-colors"
                >
                  Electronics &amp; Accessories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', { category: 'cat-furniture' })}
                  className="hover:text-white transition-colors"
                >
                  Hostel &amp; Study Gear
                </button>
              </li>
            </ul>
          </div>

          {/* Safety & Community */}
          <div className="space-y-3 text-xs">
            <h3 className="text-white font-semibold text-xs">Student Safety</h3>
            <ul className="space-y-2 text-slate-400">
              <li>Verified college email profiles</li>
              <li>Daytime public campus handovers</li>
              <li>Protected inbox — no public phone numbers</li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white text-slate-300 transition-colors underline underline-offset-2"
                >
                  Read safety guidelines
                </button>
              </li>
            </ul>
          </div>

          {/* Platform Guides */}
          <div className="space-y-3 text-xs">
            <h3 className="text-white font-semibold text-xs">Marketplace Guides</h3>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="hover:text-white transition-colors"
                >
                  How Handover Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace', { priceDropped: true })}
                  className="hover:text-white transition-colors"
                >
                  Recent Price Drops
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors"
                >
                  Prohibited Items Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors"
                >
                  Campus Moderation Desk
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            &copy; {new Date().getFullYear()} CampusCart. Built for college communities.
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>Zero listing fees</span>
            <span aria-hidden="true">&middot;</span>
            <span>In-person campus pickup</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
