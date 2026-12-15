"use client";
import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Package,
  RotateCcw,
  Save,
  Settings2,
  Trash2,
  Truck,
} from "lucide-react";
import { supabase } from "../lib/supabase";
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

export default function UserDashboard({ profile, onProfileUpdated }: Props) {
  const [myListings, setMyListings] = useState<MarketplaceItem[]>([]);
  const [myDeliveries, setMyDeliveries] = useState<DeliveryRequest[]>([]);
  const [myTasks, setMyTasks] = useState<BarterTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Live Profile / Runner Preferences State
  const [hostelOrArea, setHostelOrArea] = useState(profile.hostel_or_area);
  const [skillsInput, setSkillsInput] = useState(profile.skills.join(", "));
  const [isRunner, setIsRunner] = useState(profile.is_runner);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");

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
          skills: parsedSkills,
          is_runner: isRunner,
        })
        .eq("id", profile.id);

      if (error) throw error;

      onProfileUpdated({
        ...profile,
        hostel_or_area: hostelOrArea.trim(),
        skills: parsedSkills,
        is_runner: isRunner,
      });
      setProfileNotice("Profile preferences saved live.");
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

  const activeListingCount = myListings.filter((l) => l.status === "available").length;
  const soldListingCount = myListings.filter((l) => l.status === "sold").length;
  const completedDeliveries = myDeliveries.filter((d) => d.status === "delivered").length;
  const completedTasks = myTasks.filter((t) => t.status === "completed").length;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-8 py-20 text-center font-mono text-xs uppercase tracking-widest text-green-400">
        Loading your campus records...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-8 py-10 space-y-10">
      {/* Live Account Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5">
          <p className="font-mono text-[11px] text-slate-500 uppercase">Active Listings</p>
          <p className="text-3xl font-black text-white mt-1">{activeListingCount}</p>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5">
          <p className="font-mono text-[11px] text-slate-500 uppercase">Items Sold</p>
          <p className="text-3xl font-black text-green-400 mt-1">{soldListingCount}</p>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5">
          <p className="font-mono text-[11px] text-slate-500 uppercase">Deliveries Completed</p>
          <p className="text-3xl font-black text-white mt-1">{completedDeliveries}</p>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5">
          <p className="font-mono text-[11px] text-slate-500 uppercase">Barter Tasks Done</p>
          <p className="text-3xl font-black text-green-400 mt-1">{completedTasks}</p>
        </div>
      </div>

      {/* Profile, Skills & Runner Toggle */}
      <section className="bg-slate-950 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Settings2 className="w-4 h-4 text-green-400" />
          <h2 className="text-lg font-black text-white uppercase tracking-tight">
            Student Profile & Live Ping Settings
          </h2>
        </div>

        <form onSubmit={handleSavePreferences} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
              Hostel / Campus Zone
            </label>
            <input
              type="text"
              value={hostelOrArea}
              onChange={(e) => setHostelOrArea(e.target.value)}
              className="w-full bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
              Skills (Used by AI Barter Matcher)
            </label>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="Python, SolidWorks, CAD, React"
              className="w-full bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isRunner}
                onChange={(e) => setIsRunner(e.target.checked)}
                className="accent-green-500 w-4 h-4"
              />
              <span>Active Campus Runner</span>
            </label>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-black font-black text-xs uppercase tracking-wider rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              {savingProfile ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save
            </button>
          </div>
        </form>

        {profileNotice && (
          <p className="mt-3 font-mono text-xs text-green-400">{profileNotice}</p>
        )}
      </section>

      {/* My Marketplace Listings */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-green-400" />
          <h2 className="text-xl font-black text-white uppercase tracking-tight">
            My Listings ({myListings.length})
          </h2>
        </div>

        {myListings.length === 0 ? (
          <p className="font-mono text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl p-8 text-center">
            You have not posted any campus listings yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myListings.map((item) => (
              <div
                key={item.id}
                className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-14 h-14 rounded-lg object-cover border border-slate-800 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-white text-sm truncate">
                        {item.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase shrink-0 ${
                          item.status === "available"
                            ? "bg-green-500/15 text-green-400"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-slate-400 mt-1">
                      ₹{item.price_inr} · {item.price} · {item.condition}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleToggleListingStatus(item)}
                    disabled={busyId === item.id}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono uppercase text-slate-200 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    {item.status === "available" ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                        Mark Sold
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                        Relist
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleDeleteListing(item.id)}
                    disabled={busyId === item.id}
                    title="Delete Listing"
                    className="p-2 bg-slate-900 hover:bg-red-500/20 border border-slate-800 hover:border-red-500/40 text-slate-400 hover:text-red-400 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Deliveries & Barter Lifecycle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* My Deliveries */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-green-400" />
            <h2 className="text-xl font-black text-white uppercase tracking-tight">
              My P2P Deliveries ({myDeliveries.length})
            </h2>
          </div>

          {myDeliveries.length === 0 ? (
            <p className="font-mono text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl p-8 text-center">
              No delivery runs requested or accepted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {myDeliveries.map((del) => {
                const isRequester = del.requester_id === profile.id;
                return (
                  <div
                    key={del.id}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                          {isRequester ? "Requester" : "Runner"}
                        </span>
                        <span className="font-bold text-white text-sm">
                          {del.item_title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {del.pickup_location} → {del.drop_location} ·{" "}
                        <span className="text-green-400">{del.reward}</span>
                      </p>
                      {del.runner_name && (
                        <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                          Runner: {del.runner_name} · Requester: {del.requester_name}
                        </p>
                      )}
                    </div>

                    {del.status === "accepted" ? (
                      <button
                        onClick={() => handleMarkDelivered(del)}
                        disabled={busyId === del.id}
                        className="px-3.5 py-2 bg-green-500 hover:bg-green-400 text-black font-black font-mono text-xs uppercase rounded-lg cursor-pointer shrink-0"
                      >
                        Mark Delivered
                      </button>
                    ) : (
                      <span
                        className={`font-mono text-[11px] uppercase px-2.5 py-1 rounded shrink-0 ${
                          del.status === "delivered"
                            ? "bg-green-500/15 text-green-400"
                            : "bg-slate-900 text-slate-400"
                        }`}
                      >
                        {del.status}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* My Assignment & Skill Barter Tasks */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-green-400" />
            <h2 className="text-xl font-black text-white uppercase tracking-tight">
              My Skill Barters ({myTasks.length})
            </h2>
          </div>

          {myTasks.length === 0 ? (
            <p className="font-mono text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl p-8 text-center">
              No assignment or skill barter tasks posted or accepted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {myTasks.map((task) => {
                const isPoster = task.poster_id === profile.id;
                return (
                  <div
                    key={task.id}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                          {isPoster ? "Poster" : "Helper"}
                        </span>
                        <span className="font-bold text-white text-sm">
                          {task.title}
                        </span>
                      </div>
                      <p className="text-xs text-green-400 mt-1">
                        {task.offer_type}: {task.offer_detail}
                      </p>
                      {task.accepted_by_name && (
                        <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                          Matched with: {isPoster ? task.accepted_by_name : task.poster_name}
                        </p>
                      )}
                    </div>

                    {task.status === "matched" ? (
                      <button
                        onClick={() => handleMarkTaskCompleted(task)}
                        disabled={busyId === task.id}
                        className="px-3.5 py-2 bg-green-500 hover:bg-green-400 text-black font-black font-mono text-xs uppercase rounded-lg cursor-pointer shrink-0"
                      >
                        Mark Completed
                      </button>
                    ) : (
                      <span
                        className={`font-mono text-[11px] uppercase px-2.5 py-1 rounded shrink-0 ${
                          task.status === "completed"
                            ? "bg-green-500/15 text-green-400"
                            : "bg-slate-900 text-slate-400"
                        }`}
                      >
                        {task.status}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}