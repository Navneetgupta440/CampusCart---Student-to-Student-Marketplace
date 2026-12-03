import React from 'react';
import { ShieldCheck, Ban, GraduationCap, Users, Handshake, Sparkles } from 'lucide-react';

export const AboutView = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="space-y-3 border-b border-slate-200 pb-8">
        <p className="text-xs font-semibold tracking-widest uppercase text-[#3068E0]">
          CampusCart &middot; Buy Smart. Sell Easy. Campus Connected.
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#12213A] tracking-tight">
          Trusted Student-to-Student Campus Marketplace
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
          Built to help college students buy, sell, exchange, and donate textbooks, calculators,
          electronics, stationery, lab supplies, and hostel essentials in a safe, affordable, and
          sustainable campus ecosystem.
        </p>

        {/* Institute & Team Attribution from Business Model Canvas */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/90">
            <div className="text-slate-400 font-medium">College / Institute</div>
            <div className="font-bold text-[#12213A] mt-0.5">
              Accurate Group of Institutions
            </div>
            <div className="text-slate-500 mt-0.5">Affiliated to AKTU, Lucknow</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/90">
            <div className="text-slate-400 font-medium">Designed By</div>
            <div className="font-bold text-[#12213A] mt-0.5">
              Navneet Gupta, Navneet Kumar, Nijwal Kumar &amp; Amit Kumar
            </div>
            <div className="text-slate-500 mt-0.5">Student Startup &middot; v1.0</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200/90">
            <div className="text-slate-400 font-medium">Project Guide</div>
            <div className="font-bold text-[#12213A] mt-0.5">Mr. Jain Singh</div>
            <div className="text-slate-500 mt-0.5">Academic Guidance &amp; Mentorship</div>
          </div>
        </div>
      </div>

      {/* Mission & Objective */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-[#12213A] flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-[#3068E0]" />
          Our Objective &amp; Target Impact
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          To build India&apos;s most trusted campus marketplace that helps students buy, sell,
          exchange, and donate academic and hostel essentials in a safe, smart, and sustainable way.
          Every semester, seniors leave behind standard engineering textbooks, scientific
          calculators, Arduino lab kits, and hostel gear that incoming batches need right away.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          CampusCart removes third-party middleman margins and shipping costs by connecting verified
          college peers, hostel residents, student societies, and campus partners for direct
          daytime handovers.
        </p>
      </div>

      {/* Business Model Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#12213A] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3068E0]" />
            Who It Serves
          </h3>
          <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <li>
              <strong className="text-[#12213A]">Primary:</strong> College &amp; university students
              (buyers &amp; sellers) and hostel/PG residents.
            </li>
            <li>
              <strong className="text-[#12213A]">Secondary:</strong> College clubs, technical
              societies, and student organizations.
            </li>
            <li>
              <strong className="text-[#12213A]">Institutional:</strong> Colleges, hostel wardens,
              and local stationery &amp; photocopy partners.
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#12213A] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#3068E0]" />
            Value &amp; Sustainability
          </h3>
          <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <li>Freemium model — free basic listings for every student.</li>
            <li>AI-assisted listing copy, fair campus price estimation, and category detection.</li>
            <li>Private in-app enquiry inbox protecting phone numbers and personal contacts.</li>
            <li>Promoted listings, featured campus stores, and bookstore sponsorships.</li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#12213A] flex items-center gap-2">
            <Handshake className="w-4 h-4 text-[#3068E0]" />
            Campus Safety &amp; Trust
          </h3>
          <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <li>Verified college profiles with department and year of study.</li>
            <li>Public daytime campus meetup spots (library, canteen, hostel reception).</li>
            <li>Wishlist price-drop tracking and threaded offer negotiations.</li>
            <li>Dedicated admin moderation queue for policy enforcement.</li>
          </ul>
        </div>
      </div>

      {/* Prohibited Items Policy */}
      <div className="bg-white rounded-2xl border border-rose-200 p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-rose-900 flex items-center gap-2">
          <Ban className="w-5 h-5 text-rose-600" />
          Prohibited Items &amp; Academic Integrity Policy
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          To maintain student safety, university compliance, and strict legal standards, the
          following items are strictly prohibited from CampusCart:
        </p>
        <ul className="text-xs text-slate-700 space-y-2 list-disc list-inside">
          <li>Stolen, lost, or unaccounted college property or university lab equipment.</li>
          <li>
            Pirated, counterfeit, or illegally photocopied textbook reproductions violating publisher
            copyrights.
          </li>
          <li>Exam question leaks, live assignment solution sheets, or unauthorized test material.</li>
          <li>
            Hazardous chemicals, weapons, alcoholic beverages, nicotine products, or illegal
            substances.
          </li>
          <li>Prescription medication or medical equipment requiring regulatory clearance.</li>
        </ul>
        <div className="p-3 bg-rose-50 rounded-lg text-[11px] text-rose-800 font-medium flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-rose-600 shrink-0" />
          CampusCart moderators regularly audit reported listings and suspend accounts violating
          campus guidelines.
        </div>
      </div>
    </div>
  );
};
