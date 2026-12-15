"use client";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search } from "lucide-react";

import Navbar from "./components/Navbar";
import LandingHero from "./components/LandingHero";
import StudentVerification from "./components/StudentVerification";
import CampusServices from "./components/CampusServices";
import PeraWalletConnect from "./components/PeraWalletConnect";
import CheckoutModal from "./components/CheckoutModal";
import UserDashboard from "./components/UserDashboard";
import CreateListingModal from "./components/CreateListingModal";
import {
  INITIAL_ITEMS,
  type ItemCategory,
  type MarketplaceItem,
} from "./types/marketplace";

const FILTER_CATEGORIES: Array<"All" | ItemCategory> = [
  "All",
  "Textbooks",
  "Electronics",
  "Engineering Gear",
  "Notes",
  "Hostel",
];

export default function Home() {
  const [isVerified, setIsVerified] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
  const [activeTab, setActiveTab] = useState<"market" | "dashboard">("market");
  const [items, setItems] = useState<MarketplaceItem[]>(INITIAL_ITEMS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | ItemCategory>("All");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [items, searchQuery, selectedCategory]);

  return (
    <main className="bg-[#0b0b0b] min-h-screen text-slate-200 font-sans selection:bg-green-500/30 relative overflow-x-hidden">
      <Navbar />
      <LandingHero />

      <div className="relative z-20 bg-slate-950 border-t border-green-500/20 shadow-[0_-20px_50px_rgba(0,0,0,0.8)] min-h-screen">
        <AnimatePresence mode="wait">
          {!isVerified ? (
            <motion.div
              key="verification-gate"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="flex flex-col items-center justify-center py-32 px-4"
            >
              <div className="mb-8 text-center">
                <p className="font-mono text-xs text-green-500 uppercase tracking-[0.3em] mb-3">
                  ◈ Identity Protocol
                </p>
                <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight">
                  Verify to Enter
                </h2>
                <p className="text-slate-500 mt-3 text-sm">
                  Access restricted to verified DTU students.
                </p>
              </div>

              <div className="max-w-md w-full relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-2xl blur-xl opacity-50 pointer-events-none" />
                <div className="relative z-10">
                  <StudentVerification onVerified={() => setIsVerified(true)} />
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="marketplace-dashboard"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
            >
              <div className="max-w-7xl mx-auto px-8 pt-16 pb-8">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-green-500/20 border border-green-500/50 flex items-center justify-center text-green-400 font-black">
                    AR
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-wider">
                      Welcome, ANUBHAV RAJPUT
                    </h2>
                    <p className="text-slate-400 font-mono text-xs uppercase tracking-widest mt-1">
                      Authenticated: Team Eonyx · DTU Tech Team
                    </p>
                  </div>
                </div>
              </div>

              <div className="max-w-7xl mx-auto px-8 mb-4 border-b border-slate-800 flex gap-8">
                <button
                  onClick={() => setActiveTab("market")}
                  className={`pb-4 font-bold uppercase tracking-wider transition-colors border-b-2 cursor-pointer ${
                    activeTab === "market"
                      ? "text-green-400 border-green-400"
                      : "text-slate-500 border-transparent hover:text-white"
                  }`}
                >
                  Marketplace
                </button>
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`pb-4 font-bold uppercase tracking-wider transition-colors border-b-2 cursor-pointer ${
                    activeTab === "dashboard"
                      ? "text-green-400 border-green-400"
                      : "text-slate-500 border-transparent hover:text-white"
                  }`}
                >
                  My Dashboard
                </button>
              </div>

              {activeTab === "market" ? (
                <>
                  <CampusServices />

                  <div className="max-w-7xl mx-auto px-8 py-16">
                    <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 mb-10">
                      <div>
                        <p className="font-mono text-xs text-green-500 uppercase tracking-[0.25em] mb-2">
                          ◈ On-Chain Exchange
                        </p>
                        <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tighter text-white">
                          Latest Drops
                        </h2>
                        <p className="text-slate-400 mt-2 font-medium">
                          Decentralized gear exchange with AI auto-listing.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => setShowCreateModal(true)}
                          className="px-5 py-3 bg-green-500 hover:bg-green-400 text-black font-black text-xs uppercase tracking-widest rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          Post Item (AI)
                        </button>
                        <PeraWalletConnect />
                      </div>
                    </div>

                    {/* Search & Category Filter Bar */}
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center mb-10">
                      <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search calculators, books, notes..."
                          className="w-full bg-[#0b0b0b] border border-slate-800 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-green-500"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {FILTER_CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-3.5 py-1.5 rounded-full font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer ${
                              selectedCategory === cat
                                ? "bg-green-500/20 border-green-500 text-green-400"
                                : "bg-[#0b0b0b] border-slate-800 text-slate-400 hover:text-white"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredItems.length === 0 ? (
                      <div className="border border-dashed border-slate-800 rounded-xl py-16 text-center text-slate-500 font-mono text-sm">
                        No campus items match your search. Try another filter or post one with AI.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {filteredItems.map((item, i) => (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ duration: 0.45, delay: i * 0.06 }}
                            onClick={() => setSelectedItem(item)}
                            className="group bg-[#0b0b0b] border border-slate-800 rounded-xl p-5 flex flex-col gap-4 hover:border-green-500/50 hover:shadow-[0_0_30px_rgba(74,222,128,0.12)] transition-all duration-300 cursor-pointer"
                          >
                            <div className="aspect-square bg-slate-900 rounded-lg flex flex-col items-center justify-center text-slate-500 border border-slate-800 group-hover:scale-[1.02] transition-transform overflow-hidden relative p-4 text-center">
                              <span className="font-mono text-[10px] uppercase tracking-widest text-green-500 mb-2">
                                {item.category}
                              </span>
                              <span className="font-bold text-slate-300 text-sm line-clamp-2">
                                {item.name}
                              </span>
                              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-green-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>

                            <div className="flex-1 flex flex-col justify-between gap-3">
                              <div>
                                <h3 className="font-bold text-lg leading-tight text-white">
                                  {item.name}
                                </h3>
                                <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">
                                  {item.description}
                                </p>
                              </div>

                              <div className="flex justify-between items-center pt-2 border-t border-slate-800/80">
                                <div>
                                  <span className="text-green-400 font-black tracking-wide block">
                                    {item.price}
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-500">
                                    ₹{item.priceInr}
                                  </span>
                                </div>
                                <span className="text-xs px-2 py-1 bg-slate-900 rounded border border-slate-700 text-slate-300 font-medium uppercase">
                                  {item.condition}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <UserDashboard />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showCreateModal && (
        <CreateListingModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(newItem) => setItems((prev) => [newItem, ...prev])}
        />
      )}

      {selectedItem && (
        <CheckoutModal
          item={selectedItem}
          onClose={() => {
            setSelectedItem(null);
            setActiveTab("dashboard");
          }}
        />
      )}

      <footer className="relative bg-black border-t border-slate-800/60 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-green-500/50 to-transparent" />
        <div className="max-w-7xl mx-auto px-8 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="text-green-500 font-black text-lg tracking-tight">
              Campus<span className="text-white">Chain</span>
            </span>
            <span className="w-px h-4 bg-slate-700" />
            <span className="font-mono text-xs text-slate-500 uppercase tracking-widest">
              DTU · Algorand
            </span>
          </div>

          <p className="font-mono text-xs text-slate-500 text-center leading-relaxed">
            Built by <span className="text-green-400 font-bold">Team Eonyx</span>
            {" · "}
            <span className="text-slate-300">Anubhav Rajput</span>
            <span className="text-slate-600"> · </span>
            <span className="text-slate-300">Ahad</span>
            <span className="text-slate-600"> · </span>
            <span className="text-slate-300">Anas Malik</span>
            <span className="text-slate-600"> · </span>
            <span className="text-slate-300">Arpan Gupta</span>
          </p>

          <span className="px-3 py-1 border border-green-500/30 rounded-full text-green-500 font-mono text-xs uppercase tracking-widest">
            ◈ On-Chain
          </span>
        </div>
      </footer>
    </main>
  );
}