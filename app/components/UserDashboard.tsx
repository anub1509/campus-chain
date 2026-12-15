"use client";
import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  LayoutGrid,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Truck,
  UserCheck,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import EscrowOrdersPanel from "./EscrowOrdersPanel";
import HandoverDrawer from "./HandoverDrawer";
import UpiSettingsCard from "./UpiSettingsCard";
import type {
  BarterTask,
  DeliveryRequest,
  MarketplaceItem,
  StudentProfile,
} from "../types/marketplace";

interface Props {
  profile: StudentProfile;
  onProfileUpdated: (updated: StudentProfile) => void;
}

type DashboardSection =
  | "all"
  | "listings"
  | "payments"
  | "activity"
  | "profile";

export default function UserDashboard({ profile, onProfileUpdated }: Props) {
  const [myListings, setMyListings] = useState<MarketplaceItem[]>([]);
  const [myDeliveries, setMyDeliveries] = useState<DeliveryRequest[]>([]);
  const [myTasks, setMyTasks] = useState<BarterTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>("all");

  // Live Profile / Runner Preferences State
  const [hostelOrArea, setHostelOrArea] = useState(profile.hostel_or_area);
  const [contactHandle, setContactHandle] = useState(
    profile.contact_handle ?? ""
  );
  const [skillsInput, setSkillsInput] = useState(profile.skills.join(", "));
  const [isRunner, setIsRunner] = useState(profile.is_runner);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");

  // Active Handover Drawer State
  const [activeThread, setActiveThread] = useState<{
    type: "delivery" | "barter";
    id: string;
    title: string;
  } | null>(null);

  const fetchDashboardData = useCallback(async () => {
    const [{ data: listingsData }, { data: deliveriesData }, { data: tasksData }] =
      await Promise.all([
        supabase
          .from("listings")
          .select("*")
          .eq("seller_id", profile.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("delivery_requests")
          .select("*")
          .or(`requester_id.eq.${profile.id},runner_id.eq.${profile.id}`)
          .order("created_at", { ascending: false }),
        supabase
          .from("barter_tasks")
          .select("*")
          .or(`poster_id.eq.${profile.id},accepted_by_id.eq.${profile.id}`)
          .order("created_at", { ascending: false }),
      ]);

    if (listingsData) setMyListings(listingsData as MarketplaceItem[]);
    if (deliveriesData) setMyDeliveries(deliveriesData as DeliveryRequest[]);
    if (tasksData) setMyTasks(tasksData as BarterTask[]);
    setLoading(false);
  }, [profile.id]);

  useEffect(() => {
    fetchDashboardData();

    const channel = supabase
      .channel(`dashboard-${profile.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listings" },
        () => fetchDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "delivery_requests" },
        () => fetchDashboardData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "barter_tasks" },
        () => fetchDashboardData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchDashboardData, profile.id]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileNotice("");

    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          hostel_or_area: hostelOrArea.trim(),
          contact_handle: contactHandle.trim(),
          skills: parsedSkills,
          is_runner: isRunner,
        })
        .eq("id", profile.id);

      if (error) throw error;

      onProfileUpdated({
        ...profile,
        hostel_or_area: hostelOrArea.trim(),
        contact_handle: contactHandle.trim(),
        skills: parsedSkills,
        is_runner: isRunner,
      });
      setProfileNotice("Profile & post-match contact updated.");
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Could not update preferences.";
      setProfileNotice(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleListingStatus = async (item: MarketplaceItem) => {
    if (item.status === "escrow_locked") return;
    setBusyId(item.id);
    const nextStatus = item.status === "available" ? "sold" : "available";
    try {
      await supabase
        .from("listings")
        .update({ status: nextStatus })
        .eq("id", item.id);
      await fetchDashboardData();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteListing = async (itemId: string) => {
    setBusyId(itemId);
    try {
      await supabase.from("listings").delete().eq("id", itemId);
      setMyListings((prev) => prev.filter((l) => l.id !== itemId));
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkDelivered = async (del: DeliveryRequest) => {
    setBusyId(del.id);
    try {
      await supabase
        .from("delivery_requests")
        .update({ status: "delivered" })
        .eq("id", del.id);

      const peerId =
        del.requester_id === profile.id ? del.runner_id : del.requester_id;
      if (peerId) {
        await supabase.from("notifications").insert({
          user_id: peerId,
          type: "task_accepted",
          title: `Delivery Completed: ${del.item_title}`,
          message: `${profile.full_name} marked the delivery (${del.pickup_location} → ${del.drop_location}) as delivered.`,
          reference_id: del.id,
        });
      }
      await fetchDashboardData();
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkTaskCompleted = async (task: BarterTask) => {
    setBusyId(task.id);
    try {
      await supabase
        .from("barter_tasks")
        .update({ status: "completed" })
        .eq("id", task.id);

      const peerId =
        task.poster_id === profile.id ? task.accepted_by_id : task.poster_id;
      if (peerId) {
        await supabase.from("notifications").insert({
          user_id: peerId,
          type: "task_accepted",
          title: `Barter Completed: ${task.title}`,
          message: `${profile.full_name} marked "${task.title}" as completed.`,
          reference_id: task.id,
        });
      }
      await fetchDashboardData();
    } finally {
      setBusyId(null);
    }
  };

  const activeListingCount = myListings.filter(
    (l) => l.status === "available"
  ).length;
  const soldListingCount = myListings.filter((l) => l.status === "sold").length;
  const completedDeliveries = myDeliveries.filter(
    (d) => d.status === "delivered"
  ).length;
  const completedTasks = myTasks.filter((t) => t.status === "completed").length;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        <p className="text-xs font-medium tracking-wide">
          Syncing your campus workspace...
        </p>
      </div>
    );
  }

  const navTabs: { id: DashboardSection; label: string; count?: number }[] = [
    { id: "all", label: "Overview" },
    { id: "listings", label: "My Listings", count: myListings.length },
    { id: "payments", label: "UPI & Orders" },
    {
      id: "activity",
      label: "Deliveries & Barter",
      count: myDeliveries.length + myTasks.length,
    },
    { id: "profile", label: "Profile & QR" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Workspace Header & Segmented Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-medium mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Verified Campus Account
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Welcome back, {profile.full_name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your listings, UPI QR payouts, peer deliveries, and skill swaps in one place.
          </p>
        </div>

        {/* Segmented Control Bar */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0d121c] border border-white/[0.08] overflow-x-auto">
          {navTabs.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-semibold shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                      active
                        ? "bg-black/20 text-slate-950"
                        : "bg-white/[0.06] text-slate-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bento KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Active Listings
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white mt-3 tracking-tight">
            {activeListingCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Live on campus feed
          </p>
        </div>

        <div className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Items Sold
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-emerald-400 mt-3 tracking-tight">
            {soldListingCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Completed handovers
          </p>
        </div>

        <div className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Peer Deliveries
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white mt-3 tracking-tight">
            {completedDeliveries}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Campus runs finished
          </p>
        </div>

        <div className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Skill Barters
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-indigo-300 mt-3 tracking-tight">
            {completedTasks}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            AI-matched tasks done
          </p>
        </div>
      </div>

      {/* SECTION: Profile & Seller UPI Setup */}
      {(activeSection === "all" || activeSection === "profile") && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Student Profile Card */}
          <section className="xl:col-span-5 bg-[#0d121c] border border-white/[0.08] rounded-2xl p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  Campus Identity &amp; Contact
                </h2>
                <p className="text-xs text-slate-400">
                  Shared only after a peer matches your request
                </p>
              </div>
            </div>

            <form onSubmit={handleSavePreferences} className="space-y-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  Hostel / Campus Zone
                </label>
                <input
                  type="text"
                  value={hostelOrArea}
                  onChange={(e) => setHostelOrArea(e.target.value)}
                  className="w-full bg-[#07090e] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 transition-colors"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  WhatsApp / Phone (Post-Match Only)
                </label>
                <input
                  type="text"
                  value={contactHandle}
                  onChange={(e) => setContactHandle(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full bg-[#07090e] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Skills (Used by AI Barter Matcher)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="Python, SolidWorks, CAD, React"
                  className="w-full bg-[#07090e] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 transition-colors"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isRunner}
                    onChange={(e) => setIsRunner(e.target.checked)}
                    className="accent-emerald-500 w-4 h-4 rounded"
                  />
                  <span>Available as Campus Runner</span>
                </label>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60 text-slate-950 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                >
                  {savingProfile ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Save Profile
                </button>
              </div>

              {profileNotice && (
                <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                  {profileNotice}
                </p>
              )}
            </form>
          </section>

          {/* Seller UPI ID & QR Code Card */}
          <div className="xl:col-span-7">
            <UpiSettingsCard
              profile={profile}
              onProfileUpdated={onProfileUpdated}
            />
          </div>
        </div>
      )}

      {/* SECTION: Live UPI Orders */}
      {(activeSection === "all" || activeSection === "payments") && (
        <EscrowOrdersPanel profile={profile} />
      )}

      {/* SECTION: My Marketplace Listings */}
      {(activeSection === "all" || activeSection === "listings") && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  My Listings ({myListings.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Manage availability, relist items, or remove old posts
                </p>
              </div>
            </div>
          </div>

          {myListings.length === 0 ? (
            <div className="bg-[#0d121c] border border-dashed border-white/[0.1] rounded-2xl p-10 text-center">
              <p className="text-sm text-slate-400">
                You have not posted any campus listings yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myListings.map((item) => {
                const isLocked = item.status === "escrow_locked";
                return (
                  <div
                    key={item.id}
                    className="bg-[#0d121c] hover:bg-[#111827] border border-white/[0.08] rounded-2xl p-4 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-16 h-16 rounded-xl object-cover border border-white/[0.08] shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-slate-500 shrink-0">
                          <Package className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-white text-sm truncate">
                            {item.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium capitalize shrink-0 ${
                              item.status === "available"
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                                : isLocked
                                ? "bg-amber-500/15 text-amber-300 border border-amber-500/20"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {isLocked ? "UPI Pending" : item.status}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-emerald-400 font-semibold mt-1">
                          ₹{item.price_inr}{" "}
                          <span className="font-sans font-normal text-slate-400">
                            · {item.condition}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isLocked ? (
                        <span className="text-[11px] font-medium text-amber-400 px-2.5 py-1 rounded-lg bg-amber-500/10">
                          Verify UTR above
                        </span>
                      ) : (
                        <button
                          onClick={() => handleToggleListingStatus(item)}
                          disabled={busyId === item.id}
                          className="px-3 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {item.status === "available" ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              Mark Sold
                            </>
                          ) : (
                            <>
                              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                              Relist
                            </>
                          )}
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteListing(item.id)}
                        disabled={busyId === item.id}
                        title="Delete Listing"
                        className="p-2 bg-white/[0.03] hover:bg-red-500/15 border border-white/[0.08] hover:border-red-500/30 text-slate-400 hover:text-red-400 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION: Deliveries & Skill Barter */}
      {(activeSection === "all" || activeSection === "activity") && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* My Deliveries */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  P2P Deliveries ({myDeliveries.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Campus runner requests and live handover chats
                </p>
              </div>
            </div>

            {myDeliveries.length === 0 ? (
              <div className="bg-[#0d121c] border border-dashed border-white/[0.1] rounded-2xl p-8 text-center text-xs text-slate-400">
                No delivery runs requested or accepted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {myDeliveries.map((del) => {
                  const isRequester = del.requester_id === profile.id;
                  const isMatched =
                    del.status === "accepted" || del.status === "delivered";
                  return (
                    <div
                      key={del.id}
                      className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/20">
                            {isRequester ? "Requester" : "Runner"}
                          </span>
                          <span className="font-semibold text-white text-sm">
                            {del.item_title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1.5">
                          {del.pickup_location} → {del.drop_location} ·{" "}
                          <span className="text-emerald-400 font-medium">
                            {del.reward}
                          </span>
                        </p>
                        {del.runner_name && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Runner: {del.runner_name} · Requester:{" "}
                            {del.requester_name}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isMatched && (
                          <button
                            onClick={() =>
                              setActiveThread({
                                type: "delivery",
                                id: del.id,
                                title: del.item_title,
                              })
                            }
                            className="px-3 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-emerald-400 text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Chat &amp; Contact
                          </button>
                        )}

                        {del.status === "accepted" ? (
                          <button
                            onClick={() => handleMarkDelivered(del)}
                            disabled={busyId === del.id}
                            className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-semibold text-xs rounded-xl cursor-pointer"
                          >
                            Mark Delivered
                          </button>
                        ) : (
                          <span
                            className={`text-[11px] font-medium capitalize px-2.5 py-1 rounded-full ${
                              del.status === "delivered"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-white/[0.05] text-slate-400"
                            }`}
                          >
                            {del.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* My Assignment & Skill Barter Tasks */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Skill Barters ({myTasks.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Peer tutoring, lab help, and project swaps
                </p>
              </div>
            </div>

            {myTasks.length === 0 ? (
              <div className="bg-[#0d121c] border border-dashed border-white/[0.1] rounded-2xl p-8 text-center text-xs text-slate-400">
                No assignment or skill barter tasks posted or accepted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {myTasks.map((task) => {
                  const isPoster = task.poster_id === profile.id;
                  const isMatched =
                    task.status === "matched" || task.status === "completed";
                  return (
                    <div
                      key={task.id}
                      className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                            {isPoster ? "Poster" : "Helper"}
                          </span>
                          <span className="font-semibold text-white text-sm">
                            {task.title}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-400 mt-1.5">
                          {task.offer_type}: {task.offer_detail}
                        </p>
                        {task.accepted_by_name && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Matched with:{" "}
                            {isPoster
                              ? task.accepted_by_name
                              : task.poster_name}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isMatched && (
                          <button
                            onClick={() =>
                              setActiveThread({
                                type: "barter",
                                id: task.id,
                                title: task.title,
                              })
                            }
                            className="px-3 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-emerald-400 text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Chat &amp; Contact
                          </button>
                        )}

                        {task.status === "matched" ? (
                          <button
                            onClick={() => handleMarkTaskCompleted(task)}
                            disabled={busyId === task.id}
                            className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-semibold text-xs rounded-xl cursor-pointer"
                          >
                            Mark Completed
                          </button>
                        ) : (
                          <span
                            className={`text-[11px] font-medium capitalize px-2.5 py-1 rounded-full ${
                              task.status === "completed"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-white/[0.05] text-slate-400"
                            }`}
                          >
                            {task.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Post-Match Handover Chat & Verified Contact Modal */}
      {activeThread && (
        <HandoverDrawer
          isOpen={true}
          onClose={() => setActiveThread(null)}
          threadType={activeThread.type}
          referenceId={activeThread.id}
          taskTitle={activeThread.title}
          currentUser={profile}
        />
      )}
    </div>
  );
}