"use client";
import { useEffect, useMemo, useState } from "react";
import { Loader2, LogOut, Plus, Search, ShieldCheck, Sparkles, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";

import { supabase } from "./lib/supabase";
import WelcomeScreen from "./components/WelcomeScreen";
import AuthGateway from "./components/AuthGateway";
import ProfileOnboarding from "./components/ProfileOnboarding";
import NotificationBell from "./components/NotificationBell";
import CampusOperations from "./components/CampusOperations";
import CreateListingModal from "./components/CreateListingModal";
import PeraWalletConnect from "./components/PeraWalletConnect";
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

  const [activeTab, setActiveTab] = useState<"market" | "operations" | "dashboard">("market");
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"All" | ItemCategory>("All");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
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
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      await loadProfileForUser(session.user);
      return;
    }

    const code = params.get("code");
    if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      window.history.replaceState({}, document.title, window.location.pathname);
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
      <div className="min-h-screen bg-[#0b0b0b] flex items-center justify-center font-mono text-xs uppercase tracking-widest text-green-400">
        Initializing CampusChain...
      </div>
    );
  }

  // STAGE 1 & 2: Not logged in yet -> Welcome Page, then DTU / Gmail Login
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

  return (
    <main className="bg-[#0b0b0b] min-h-screen text-slate-200 font-sans">
      {/* Top Authenticated Bar */}
      <header className="sticky top-0 z-40 bg-black/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-black text-xl tracking-tight text-white">
              Campus<span className="text-green-400">Chain</span>
            </span>
            {profile.is_dtu_verified && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 font-mono text-[10px] uppercase">
                <ShieldCheck className="w-3 h-3" />
                DTU Verified
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell userId={profile.id} />

            <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-slate-800">
              <div className="h-8 w-8 rounded-full bg-green-500/20 border border-green-500/50 flex items-center justify-center text-green-400 font-black text-xs">
                {initials}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-white leading-none">
                  {profile.full_name}
                </p>
                <p className="font-mono text-[10px] text-slate-400 mt-0.5">
                  {profile.branch || profile.email}
                </p>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-slate-400 hover:text-red-400 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-8 pt-8 border-b border-slate-800 flex flex-wrap gap-6">
        <button
          onClick={() => setActiveTab("market")}
          className={`pb-4 font-bold uppercase tracking-wider text-sm transition-colors border-b-2 cursor-pointer ${
            activeTab === "market"
              ? "text-green-400 border-green-400"
              : "text-slate-500 border-transparent hover:text-white"
          }`}
        >
          Marketplace ({items.length})
        </button>

        <button
          onClick={() => setActiveTab("operations")}
          className={`pb-4 font-bold uppercase tracking-wider text-sm transition-colors border-b-2 cursor-pointer ${
            activeTab === "operations"
              ? "text-green-400 border-green-400"
              : "text-slate-500 border-transparent hover:text-white"
          }`}
        >
          P2P Delivery & AI Skill Barter
        </button>

        <button
          onClick={() => setActiveTab("dashboard")}
          className={`pb-4 font-bold uppercase tracking-wider text-sm transition-colors border-b-2 cursor-pointer ${
            activeTab === "dashboard"
              ? "text-green-400 border-green-400"
              : "text-slate-500 border-transparent hover:text-white"
          }`}
        >
          My Dashboard
        </button>
      </div>

      {/* Active View */}
      {activeTab === "market" && (
        <div className="max-w-7xl mx-auto px-8 py-12">
          <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6 mb-10">
            <div>
              <p className="font-mono text-xs text-green-500 uppercase tracking-[0.25em] mb-2">
                ◈ Live Student Listings
              </p>
              <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white">
                Campus Exchange
              </h1>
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
          {/* AI Semester Kit Recommender */}
       <div className="mb-8 bg-slate-950 border border-green-500/30 rounded-2xl p-4 sm:p-5">
         <form
           onSubmit={handleBuildKit}
           className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
         >
           <div className="flex items-center gap-2 text-green-400 font-mono text-xs uppercase tracking-wider shrink-0">
             <Sparkles className="w-4 h-4" />
             AI Kit Finder
           </div>
           <input
             type="text"
             value={kitQuery}
             onChange={(e) => setKitQuery(e.target.value)}
             placeholder='e.g. "2nd sem Mechanical lab gear" or "exam essentials under ₹1000"'
             className="flex-1 bg-black border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-green-500"
           />
           <button
             type="submit"
             disabled={kitLoading}
             className="px-4 py-2 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-black font-black text-xs uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
           >
             {kitLoading ? (
               <Loader2 className="w-4 h-4 animate-spin" />
             ) : (
               <Sparkles className="w-3.5 h-3.5" />
             )}
             {kitLoading ? "Building..." : "Build Kit"}
           </button>
         </form>

         {kitResult && (
           <div className="mt-4 pt-3.5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
             <div className="space-y-1">
               <p className="text-xs text-slate-200 font-medium">
                 {kitResult.summary}
                 {filteredItems.length > 0 && (
                   <span className="ml-2 font-mono text-green-400">
                     (Bundle Total: ₹
                     {filteredItems.reduce((sum, i) => sum + i.price_inr, 0)})
                   </span>
                 )}
               </p>
               {kitResult.missingSuggestions.length > 0 && (
                 <p className="font-mono text-[11px] text-slate-400">
                   Not listed yet—watch out for:{" "}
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
               className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-mono text-xs uppercase rounded-lg flex items-center gap-1 shrink-0 cursor-pointer"
             >
               <X className="w-3.5 h-3.5" />
               Clear Kit
             </button>
           </div>
         )}
       </div>
          {/* Search & Category Filter */}
          <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center mb-10">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items, sellers, notes..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-green-500"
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
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="border border-dashed border-slate-800 rounded-2xl py-20 text-center">
              <p className="font-mono text-sm text-slate-400">
                No listings live yet. Click <span className="text-green-400">Post Item (AI)</span> to publish the first real campus listing.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             {filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="group bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between hover:border-green-500/50 transition-all cursor-pointer"
                >
                  {item.image_url && (
                    <div className="aspect-[4/3] w-full bg-black overflow-hidden border-b border-slate-800">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-mono text-[10px] uppercase tracking-widest text-green-400">
                          {item.category}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 bg-slate-900 rounded border border-slate-800 text-slate-300 uppercase">
                          {item.condition}
                        </span>
                      </div>

                      <h3 className="font-bold text-lg text-white leading-snug">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-900 flex items-end justify-between">
                      <div>
                        <span className="text-green-400 font-black block">
                          {item.price}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          ₹{item.price_inr} · {item.seller_name}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "operations" && <CampusOperations profile={profile} />}

     {activeTab === "dashboard" && (
     <UserDashboard
       profile={profile}
       onProfileUpdated={(updated) => setProfile(updated)}
     />
   )}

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

      {selectedItem && (
        <CheckoutModal
          item={selectedItem}
          onClose={() => {
            setSelectedItem(null);
            setActiveTab("dashboard");
          }}
        />
      )}
    </main>
  );
}