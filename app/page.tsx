"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  X,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "./lib/supabase";
import WelcomeScreen from "./components/WelcomeScreen";
import AuthGateway from "./components/AuthGateway";
import ProfileOnboarding from "./components/ProfileOnboarding";
import NotificationBell from "./components/NotificationBell";
import CampusOperations from "./components/CampusOperations";
import CreateListingModal from "./components/CreateListingModal";
import CheckoutModal from "./components/CheckoutModal";
import UserDashboard from "./components/UserDashboard";
import type {
  ItemCategory,
  MarketplaceItem,
  StudentProfile,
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
  const [stage, setStage] = useState<"welcome" | "auth">("welcome");
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [activeTab, setActiveTab] = useState<
    "market" | "operations" | "dashboard"
  >("market");
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | ItemCategory
  >("All");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(
    null
  );

  // AI Semester Kit Recommender state
  const [kitQuery, setKitQuery] = useState("");
  const [kitLoading, setKitLoading] = useState(false);
  const [kitResult, setKitResult] = useState<{
    summary: string;
    recommendedIds: string[];
    missingSuggestions: string[];
  } | null>(null);

  const handleBuildKit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kitQuery.trim().length < 3) return;
    setKitLoading(true);
    try {
      const compactListings = items.map((i) => ({
        id: i.id,
        name: i.name,
        category: i.category,
        condition: i.condition,
        price_inr: i.price_inr,
        price: i.price,
        description: i.description,
      }));

      const res = await fetch("/api/ai-kit-recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: kitQuery, listings: compactListings }),
      });
      const data = await res.json();
      if (res.ok) setKitResult(data);
    } finally {
      setKitLoading(false);
    }
  };

  // 1. Track real Supabase Auth session (including OAuth ?code= callback)
  useEffect(() => {
    let isMounted = true;

    const loadProfileForUser = async (user: User) => {
      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (!isMounted) return;
      setAuthUser(user);
      setProfile(prof && prof.full_name ? (prof as StudentProfile) : null);
      setCheckingSession(false);
    };

    const initSession = async () => {
      const params = new URLSearchParams(window.location.search);
      const oauthError = params.get("error_description");
      if (oauthError) {
        console.error("OAuth callback error:", oauthError);
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        if (params.has("code")) {
          window.history.replaceState(
            {},
            document.title,
            window.location.pathname
          );
        }
        await loadProfileForUser(session.user);
        return;
      }

      const code = params.get("code");
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(
          code
        );
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );
        if (!error && data.session?.user) {
          await loadProfileForUser(data.session.user);
          return;
        }
      }

      if (isMounted) {
        setCheckingSession(false);
      }
    };

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        await loadProfileForUser(session.user);
      } else {
        setAuthUser(null);
        setProfile(null);
        setCheckingSession(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // 2. Load real listings from Supabase once authenticated
  useEffect(() => {
    if (!profile) return;

    const loadListings = async () => {
      const { data } = await supabase
        .from("listings")
        .select("*")
        .eq("status", "available")
        .order("created_at", { ascending: false });

      if (data) setItems(data as MarketplaceItem[]);
    };

    loadListings();

    const channel = supabase
      .channel("live-listings")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listings" },
        () => loadListings()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (kitResult) {
        return kitResult.recommendedIds.includes(item.id);
      }
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.seller_name.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [items, searchQuery, selectedCategory, kitResult]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setStage("welcome");
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#07090e] flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        <p className="text-xs font-medium tracking-wide">
          Loading CampusChain...
        </p>
      </div>
    );
  }

  // STAGE 1 & 2: Not logged in yet -> Welcome Page, then Login
  if (!authUser) {
    return stage === "welcome" ? (
      <WelcomeScreen onGetStarted={() => setStage("auth")} />
    ) : (
      <AuthGateway onBack={() => setStage("welcome")} />
    );
  }

  // STAGE 3: Logged in, first-time student profile setup
  if (!profile) {
    return (
      <ProfileOnboarding
        userId={authUser.id}
        email={authUser.email ?? ""}
        onComplete={(saved) => setProfile(saved)}
      />
    );
  }

  // STAGE 4: Full Authenticated Live Ecosystem
  const initials = profile.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navItems: Array<{
    id: "market" | "operations" | "dashboard";
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: "market",
      label: "Marketplace",
      icon: <Store className="w-4 h-4" />,
      badge: items.length,
    },
    {
      id: "operations",
      label: "Delivery & Barter",
      icon: <Truck className="w-4 h-4" />,
    },
    {
      id: "dashboard",
      label: "My Dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
  ];

  return (
    <main className="min-h-screen text-slate-100 font-sans pb-16">
      {/* Sticky Glass Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#07090e]/80 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("market")}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-slate-950 font-black text-sm shadow-md shadow-emerald-500/20">
                C
              </div>
              <span className="font-bold text-lg tracking-tight text-white">
                Campus<span className="text-emerald-400">Chain</span>
              </span>
            </button>

            {profile.is_dtu_verified && (
              <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-medium">
                <ShieldCheck className="w-3 h-3" />
                Verified Student
              </span>
            )}
          </div>

          {/* Center Pill Navigation (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#0d121c] border border-white/[0.08]">
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-semibold shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.badge === "number" && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                        active
                          ? "bg-black/20 text-slate-950"
                          : "bg-white/[0.07] text-slate-300"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right User Controls */}
          <div className="flex items-center gap-2.5">
            <NotificationBell userId={profile.id} />

            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className="hidden sm:flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-xl bg-[#0d121c] hover:bg-[#131a28] border border-white/[0.08] transition-colors cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-emerald-500/25 to-teal-500/25 border border-emerald-500/30 flex items-center justify-center text-emerald-300 font-bold text-xs">
                {initials}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-white leading-none">
                  {profile.full_name.split(" ")[0]}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5 max-w-[110px] truncate">
                  {profile.branch || profile.hostel_or_area || "Student"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              className="p-2 bg-[#0d121c] hover:bg-red-500/15 border border-white/[0.08] hover:border-red-500/30 rounded-xl text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="md:hidden border-t border-white/[0.06] px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-semibold"
                    : "text-slate-400 bg-[#0d121c] border border-white/[0.06]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* MARKETPLACE TAB */}
      {activeTab === "market" && (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
          {/* Marketplace Hero Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-medium mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Campus Exchange · Zero-Fee UPI
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Discover Campus Gear
              </h1>
              <p className="text-sm text-slate-400 mt-1.5 max-w-xl">
                Buy textbooks, lab kits, and electronics directly from verified students. Snap a photo to list in seconds with Gemini AI.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-500/15 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Post Item with AI
            </button>
          </div>

          {/* AI Semester Kit Recommender Bar */}
          <div className="bg-gradient-to-r from-emerald-500/[0.07] via-[#0d121c] to-teal-500/[0.07] border border-emerald-500/20 rounded-2xl p-4 sm:p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <form
              onSubmit={handleBuildKit}
              className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
            >
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium shrink-0 w-fit">
                <Sparkles className="w-3.5 h-3.5" />
                AI Kit Finder
              </div>

              <input
                type="text"
                value={kitQuery}
                onChange={(e) => setKitQuery(e.target.value)}
                placeholder='Ask AI: "2nd sem Mechanical lab gear" or "exam essentials under ₹1000"'
                className="flex-1 bg-[#07090e]/90 border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 transition-colors"
              />

              <button
                type="submit"
                disabled={kitLoading}
                className="px-4 py-2.5 bg-white text-slate-950 hover:bg-slate-200 disabled:opacity-60 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                {kitLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {kitLoading ? "Building Kit..." : "Build Kit"}
              </button>
            </form>

            {kitResult && (
              <div className="mt-4 pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm text-slate-200 font-medium">
                    {kitResult.summary}
                    {filteredItems.length > 0 && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-mono text-xs">
                        Bundle Total: ₹
                        {filteredItems.reduce((sum, i) => sum + i.price_inr, 0)}
                      </span>
                    )}
                  </p>
                  {kitResult.missingSuggestions.length > 0 && (
                    <p className="text-xs text-slate-400">
                      Not listed yet — watch out for:{" "}
                      <span className="text-slate-300">
                        {kitResult.missingSuggestions.join(", ")}
                      </span>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setKitResult(null);
                    setKitQuery("");
                  }}
                  className="px-3 py-1.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-slate-300 text-xs font-medium rounded-lg flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Reset Filter
                </button>
              </div>
            )}
          </div>

          {/* Search & Category Filter Row */}
          <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search textbooks, calculators, sellers..."
                className="w-full bg-[#0d121c] border border-white/[0.08] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60 transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {FILTER_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
                        : "bg-[#0d121c] border-white/[0.08] text-slate-400 hover:text-white hover:border-white/[0.16]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Marketplace Product Grid */}
          {filteredItems.length === 0 ? (
            <div className="bg-[#0d121c] border border-dashed border-white/[0.1] rounded-2xl py-20 px-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-slate-400 mx-auto">
                <Package className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-slate-300">
                No matching listings found right now.
              </p>
              <p className="text-xs text-slate-500">
                Try clearing your filters or click{" "}
                <span className="text-emerald-400 font-medium">
                  Post Item with AI
                </span>{" "}
                to publish a listing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="group bg-[#0d121c] border border-white/[0.08] hover:border-emerald-500/40 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/40 cursor-pointer"
                >
                  {/* Card Media */}
                  <div className="relative aspect-[4/3] w-full bg-[#07090e] overflow-hidden border-b border-white/[0.06]">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-700">
                        <Package className="w-10 h-10" />
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-medium text-emerald-300">
                        {item.category}
                      </span>
                      <span className="px-2 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-medium text-slate-200">
                        {item.condition}
                      </span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-base text-white leading-snug group-hover:text-emerald-300 transition-colors line-clamp-1">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-lg font-bold text-white tracking-tight block leading-none">
                          ₹{item.price_inr}
                        </span>
                        <span className="text-[11px] text-slate-500 mt-1 block truncate">
                          by {item.seller_name}
                        </span>
                      </div>

                      <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 group-hover:bg-emerald-500 border border-emerald-500/25 text-emerald-300 group-hover:text-slate-950 text-xs font-semibold flex items-center gap-1 transition-all shrink-0">
                        <QrCode className="w-3.5 h-3.5" />
                        Pay UPI
                        <ArrowUpRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* P2P DELIVERY & AI SKILL BARTER TAB */}
      {activeTab === "operations" && <CampusOperations profile={profile} />}

      {/* USER DASHBOARD TAB */}
      {activeTab === "dashboard" && (
        <UserDashboard
          profile={profile}
          onProfileUpdated={(updated) => setProfile(updated)}
        />
      )}

      {/* Create Listing Modal */}
      {showCreateModal && (
        <CreateListingModal
          profile={profile}
          onClose={() => setShowCreateModal(false)}
          onCreated={(newItem) =>
            setItems((prev) =>
              prev.some((i) => i.id === newItem.id) ? prev : [newItem, ...prev]
            )
          }
        />
      )}

      {/* UPI QR Checkout Modal */}
      {selectedItem && (
        <CheckoutModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </main>
  );
}