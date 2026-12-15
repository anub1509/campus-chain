"use client";
import { useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle,
  Loader2,
  MapPin,
  Scale,
  Send,
  Sparkles,
  Truck,
  Wand2,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import type {
  BarterTask,
  DeliveryRequest,
  StudentProfile,
} from "../types/marketplace";

interface Props {
  profile: StudentProfile;
}

interface ScopeResult {
  fairnessRating: "Fair" | "Underpriced" | "Generous" | "Needs Clarity";
  feedback: string;
  suggestedOffer: string;
  milestones: string[];
  refinedDetails: string;
}

export default function CampusOperations({ profile }: Props) {
  const [deliveries, setDeliveries] = useState<DeliveryRequest[]>([]);
  const [tasks, setTasks] = useState<BarterTask[]>([]);

  // P2P Delivery Form State
  const [itemTitle, setItemTitle] = useState("");
  const [pickup, setPickup] = useState("");
  const [drop, setDrop] = useState("");
  const [reward, setReward] = useState("₹60 / 2 ALGO");
  const [postingDelivery, setPostingDelivery] = useState(false);

  // AI Assignment / Skill Barter Form State
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDetails, setTaskDetails] = useState("");
  const [offerType, setOfferType] = useState<"Skill Barter" | "Paid Bounty">("Skill Barter");
  const [offerDetail, setOfferDetail] = useState("");
  const [deadline, setDeadline] = useState("Tomorrow, 6 PM");
  const [postingTask, setPostingTask] = useState(false);
  const [matchStatus, setMatchStatus] = useState("");

  // AI Scope & Fairness Check State
  const [scoping, setScoping] = useState(false);
  const [scopeError, setScopeError] = useState("");
  const [scopeResult, setScopeResult] = useState<ScopeResult | null>(null);

  useEffect(() => {
    const fetchAll = async () => {
      const [{ data: delData }, { data: taskData }] = await Promise.all([
        supabase
          .from("delivery_requests")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("barter_tasks")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (delData) setDeliveries(delData as DeliveryRequest[]);
      if (taskData) setTasks(taskData as BarterTask[]);
    };

    fetchAll();

    const channel = supabase
      .channel("campus-ops-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "delivery_requests" },
        () => fetchAll()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "barter_tasks" },
        () => fetchAll()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleCreateDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemTitle.trim() || !pickup.trim() || !drop.trim()) return;

    setPostingDelivery(true);
    try {
      const { data: created, error } = await supabase
        .from("delivery_requests")
        .insert({
          requester_id: profile.id,
          requester_name: profile.full_name,
          item_title: itemTitle.trim(),
          pickup_location: pickup.trim(),
          drop_location: drop.trim(),
          reward: reward.trim(),
        })
        .select()
        .single();

      if (error) throw error;

      const { data: runners } = await supabase
        .from("profiles")
        .select("id")
        .eq("is_runner", true)
        .neq("id", profile.id);

      if (runners && runners.length > 0 && created) {
        await supabase.from("notifications").insert(
          runners.map((r) => ({
            user_id: r.id,
            type: "delivery_ping",
            title: `P2P Delivery Ping: ${itemTitle.trim()}`,
            message: `${profile.full_name} needs pickup from ${pickup.trim()} → ${drop.trim()} (${reward.trim()}).`,
            reference_id: created.id,
          }))
        );
      }

      setItemTitle("");
      setPickup("");
      setDrop("");
    } finally {
      setPostingDelivery(false);
    }
  };

  const handleAcceptDelivery = async (delivery: DeliveryRequest) => {
    await supabase
      .from("delivery_requests")
      .update({
        runner_id: profile.id,
        runner_name: profile.full_name,
        status: "accepted",
      })
      .eq("id", delivery.id);

    await supabase.from("notifications").insert({
      user_id: delivery.requester_id,
      type: "task_accepted",
      title: "Campus Runner Accepted!",
      message: `${profile.full_name} accepted your delivery for "${delivery.item_title}".`,
      reference_id: delivery.id,
    });
  };

  const handleScopeCheck = async () => {
    setScopeError("");
    setScopeResult(null);

    if (taskTitle.trim().length < 3 || taskDetails.trim().length < 5) {
      setScopeError("Add a task title and brief description first.");
      return;
    }

    setScoping(true);
    try {
      const res = await fetch("/api/ai-barter-scope", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: taskTitle,
          details: taskDetails,
          offerType,
          offerDetail,
          deadline,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scope check failed.");
      setScopeResult(data as ScopeResult);
    } catch (err) {
      setScopeError(err instanceof Error ? err.message : "Could not check scope.");
    } finally {
      setScoping(false);
    }
  };

  const applyAiScope = () => {
    if (!scopeResult) return;
    setTaskDetails(scopeResult.refinedDetails);
    setOfferDetail(scopeResult.suggestedOffer);
    setScopeResult(null);
  };

  const handleCreateBarterTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskDetails.trim() || !offerDetail.trim()) return;

    setPostingTask(true);
    setMatchStatus("");
    try {
      const { data: createdTask, error } = await supabase
        .from("barter_tasks")
        .insert({
          poster_id: profile.id,
          poster_name: profile.full_name,
          title: taskTitle.trim(),
          details: taskDetails.trim(),
          offer_type: offerType,
          offer_detail: offerDetail.trim(),
          deadline: deadline.trim(),
        })
        .select()
        .single();

      if (error) throw error;

      const {
        data: { session },
      } = await supabase.auth.getSession();

      const matchRes = await fetch("/api/ai-barter-match", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          taskId: createdTask.id,
          posterId: profile.id,
          posterName: profile.full_name,
          title: taskTitle.trim(),
          details: taskDetails.trim(),
          offerType,
          offerDetail: offerDetail.trim(),
        }),
      });

      const matchData = await matchRes.json();
      setMatchStatus(
        `Posted live! AI scanned registered students and pinged ${matchData.matchedCount ?? 0} matching peer(s).`
      );

      setTaskTitle("");
      setTaskDetails("");
      setOfferDetail("");
      setScopeResult(null);
    } finally {
      setPostingTask(false);
    }
  };

  const handleAcceptBarterTask = async (task: BarterTask) => {
    await supabase
      .from("barter_tasks")
      .update({
        accepted_by_id: profile.id,
        accepted_by_name: profile.full_name,
        status: "matched",
      })
      .eq("id", task.id);

    await supabase.from("notifications").insert({
      user_id: task.poster_id,
      type: "task_accepted",
      title: "Student Accepted Your Assignment Barter!",
      message: `${profile.full_name} (${profile.branch}) accepted "${task.title}".`,
      reference_id: task.id,
    });
  };

  const ratingColor = (rating: ScopeResult["fairnessRating"]) => {
    if (rating === "Fair" || rating === "Generous") {
      return "bg-green-500/20 text-green-400 border-green-500/40";
    }
    return "bg-amber-500/20 text-amber-300 border-amber-500/40";
  };

  return (
    <div className="max-w-7xl mx-auto px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-10">
      {/* LEFT COLUMN: LIVE P2P CAMPUS DELIVERY */}
      <div className="bg-[#0b0b0b] border border-slate-800 rounded-2xl p-6 flex flex-col gap-6">
        <div>
          <p className="font-mono text-xs text-green-400 uppercase tracking-widest mb-1">
            ◈ Live Runner Dispatch
          </p>
          <h3 className="text-2xl font-black text-white uppercase tracking-tight">
            P2P Campus Delivery
          </h3>
          <p className="text-slate-400 text-xs mt-1">
            Pings real registered students who opted in as campus runners.
          </p>
        </div>

        <form onSubmit={handleCreateDelivery} className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800/80">
          <input
            type="text"
            required
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
            placeholder="Item to deliver (e.g. Lab File / Drafter / Calculator)"
            className="w-full bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              placeholder="Pickup (e.g. Mech Block)"
              className="w-full bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
            />
            <input
              type="text"
              required
              value={drop}
              onChange={(e) => setDrop(e.target.value)}
              placeholder="Drop (e.g. Ramanujan Hostel)"
              className="w-full bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={reward}
              onChange={(e) => setReward(e.target.value)}
              placeholder="Runner Fee (e.g. ₹60 / 2 ALGO)"
              className="flex-1 bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-green-400 font-bold focus:outline-none focus:border-green-500"
            />
            <button
              type="submit"
              disabled={postingDelivery}
              className="px-4 py-2 bg-green-500 hover:bg-green-400 text-black font-black text-xs uppercase tracking-wider rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              {postingDelivery ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Ping Runners
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {deliveries.length === 0 ? (
            <p className="text-center font-mono text-xs text-slate-600 py-8 border border-dashed border-slate-800 rounded-xl">
              No active delivery runs right now.
            </p>
          ) : (
            deliveries.map((del) => (
              <div
                key={del.id}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-green-400" />
                    <span className="font-bold text-white text-sm">
                      {del.item_title}
                    </span>
                    <span className="text-xs font-mono text-green-400">
                      {del.reward}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    {del.pickup_location} → {del.drop_location} · by {del.requester_name}
                  </p>
                </div>

                {del.status === "open" && del.requester_id !== profile.id ? (
                  <button
                    onClick={() => handleAcceptDelivery(del)}
                    className="px-3.5 py-2 bg-green-500/20 hover:bg-green-500 text-green-400 hover:text-black border border-green-500/40 font-mono text-xs uppercase font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Accept Run
                  </button>
                ) : (
                  <span className="font-mono text-[11px] uppercase px-2.5 py-1 rounded bg-slate-900 text-slate-400">
                    {del.status === "delivered"
                      ? "Delivered"
                      : del.status === "accepted"
                      ? `Runner: ${del.runner_name}`
                      : "Waiting for Runner"}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: AI-MATCHED ASSIGNMENT & SKILL BARTER */}
      <div className="bg-[#0b0b0b] border border-slate-800 rounded-2xl p-6 flex flex-col gap-6">
        <div>
          <p className="font-mono text-xs text-green-400 uppercase tracking-widest mb-1">
            ◈ Gemini Skill Matcher + Fairness Scoper
          </p>
          <h3 className="text-2xl font-black text-white uppercase tracking-tight">
            Assignment Help & Skill Barter
          </h3>
          <p className="text-slate-400 text-xs mt-1">
            Check task fairness with AI, then ping matching DTU peers automatically.
          </p>
        </div>

        <form onSubmit={handleCreateBarterTask} className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800/80">
          <input
            type="text"
            required
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Assignment / Task (e.g. SolidWorks 3D Gear Assembly)"
            className="w-full bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
          />
          <textarea
            rows={2}
            required
            value={taskDetails}
            onChange={(e) => setTaskDetails(e.target.value)}
            placeholder="Describe what help you need, software/tools required..."
            className="w-full bg-black border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={offerType}
              onChange={(e) =>
                setOfferType(e.target.value as "Skill Barter" | "Paid Bounty")
              }
              className="bg-black border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-green-500"
            >
              <option value="Skill Barter">Skill Barter</option>
              <option value="Paid Bounty">Paid Bounty</option>
            </select>

            <input
              type="text"
              required
              value={offerDetail}
              onChange={(e) => setOfferDetail(e.target.value)}
              placeholder={
                offerType === "Skill Barter"
                  ? "Offer in return (e.g. Python / DSA tutoring)"
                  : "Bounty (e.g. ₹300 / 10 ALGO)"
              }
              className="sm:col-span-2 bg-black border border-slate-800 rounded-lg px-3 py-2 text-xs text-green-400 focus:outline-none focus:border-green-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              placeholder="Deadline"
              className="w-36 bg-black border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-green-500"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleScopeCheck}
                disabled={scoping}
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs uppercase rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                {scoping ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-green-400" />
                ) : (
                  <Scale className="w-3.5 h-3.5 text-green-400" />
                )}
                AI Scope Check
              </button>

              <button
                type="submit"
                disabled={postingTask}
                className="px-4 py-2 bg-green-500 hover:bg-green-400 text-black font-black text-xs uppercase tracking-wider rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                {postingTask ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Post & Ping
              </button>
            </div>
          </div>

          {scopeError && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              {scopeError}
            </p>
          )}

          {scopeResult && (
            <div className="p-3.5 rounded-xl bg-black border border-green-500/30 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-widest text-green-400">
                  AI Fairness & Milestone Check
                </span>
                <span
                  className={`px-2 py-0.5 rounded border font-mono text-[10px] uppercase font-bold ${ratingColor(
                    scopeResult.fairnessRating
                  )}`}
                >
                  {scopeResult.fairnessRating}
                </span>
              </div>

              <p className="text-xs text-slate-300">{scopeResult.feedback}</p>

              <p className="text-xs text-slate-400">
                Suggested Offer:{" "}
                <span className="text-green-400 font-bold">
                  {scopeResult.suggestedOffer}
                </span>
              </p>

              {scopeResult.milestones.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-400 list-disc pl-4">
                  {scopeResult.milestones.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={applyAiScope}
                className="w-full py-2 bg-green-500/15 hover:bg-green-500 hover:text-black text-green-400 border border-green-500/40 font-mono text-xs font-bold uppercase rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Apply AI Scope & Suggested Offer
              </button>
            </div>
          )}

          {matchStatus && (
            <p className="text-xs text-green-400 font-mono bg-green-500/10 border border-green-500/30 rounded-lg px-3 py-2">
              {matchStatus}
            </p>
          )}
        </form>

        <div className="space-y-3">
          {tasks.length === 0 ? (
            <p className="text-center font-mono text-xs text-slate-600 py-8 border border-dashed border-slate-800 rounded-xl">
              No assignment or barter requests posted yet.
            </p>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-green-400 shrink-0" />
                    <h4 className="font-bold text-white text-sm">{task.title}</h4>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-green-500/15 text-green-400 font-mono text-[10px] uppercase shrink-0">
                    {task.offer_type}: {task.offer_detail}
                  </span>
                </div>

                <p className="text-xs text-slate-400 whitespace-pre-line">
                  {task.details}
                </p>

                <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500">
                    By {task.poster_name} · Due: {task.deadline}
                  </span>

                  {task.status === "open" && task.poster_id !== profile.id ? (
                    <button
                      onClick={() => handleAcceptBarterTask(task)}
                      className="px-3 py-1.5 bg-green-500 hover:bg-green-400 text-black font-black font-mono text-[11px] uppercase rounded-lg cursor-pointer"
                    >
                      Accept Task
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                      {(task.status === "matched" || task.status === "completed") && (
                        <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                      )}
                      {task.status === "completed"
                        ? "Completed"
                        : task.status === "matched"
                        ? `Matched: ${task.accepted_by_name}`
                        : "Open"}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}