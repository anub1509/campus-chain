"use client";
import { useState } from "react";
import { Loader2, UserCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { StudentProfile } from "../types/marketplace";

interface Props {
  userId: string;
  email: string;
  onComplete: (profile: StudentProfile) => void;
}

export default function ProfileOnboarding({ userId, email, onComplete }: Props) {
  const isDtu = email.toLowerCase().endsWith("@dtu.ac.in");

  const [fullName, setFullName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [branch, setBranch] = useState("B.Tech Mechanical");
  const [hostelOrArea, setHostelOrArea] = useState("Aryabhatta Hostel");
  const [skillsInput, setSkillsInput] = useState("Python, SolidWorks, CAD, Web Dev");
  const [isRunner, setIsRunner] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const profilePayload: StudentProfile = {
        id: userId,
        email,
        full_name: fullName.trim(),
        roll_number: rollNumber.trim().toUpperCase(),
        branch: branch.trim(),
        hostel_or_area: hostelOrArea.trim(),
        skills: parsedSkills,
        is_dtu_verified: isDtu,
        is_runner: isRunner,
      };

      const { error: upsertError } = await supabase
        .from("profiles")
        .upsert(profilePayload);

      if (upsertError) throw upsertError;
      onComplete(profilePayload);
   } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Could not save profile.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-slate-950 border border-green-500/30 rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-xs text-green-400 uppercase tracking-widest">
            ◈ Student Identity Setup
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] uppercase ${
              isDtu
                ? "bg-green-500/20 text-green-400 border border-green-500/40"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            {isDtu ? "DTU Verified" : "Gmail Account"}
          </span>
        </div>

        <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-1">
          Complete Your Campus Profile
        </h2>
        <p className="text-slate-400 text-xs mb-6">
          Your skills and hostel info power real P2P delivery pings and AI assignment matching.
        </p>

        {error && (
          <p className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
            {error}
          </p>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Anubhav Rajput"
                className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                Roll Number
              </label>
              <input
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="2K24/ME/045"
                className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                Branch / Year
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="B.Tech Mechanical (2nd Yr)"
                className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                Hostel / Campus Zone
              </label>
              <input
                type="text"
                value={hostelOrArea}
                onChange={(e) => setHostelOrArea(e.target.value)}
                placeholder="Aryabhatta / Day Scholar"
                className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
              Your Skills (Comma-separated for AI Assignment Matching)
            </label>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder="Python, SolidWorks, AutoCAD, React, Video Editing, LaTeX"
              className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
            />
          </div>

          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-black border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isRunner}
              onChange={(e) => setIsRunner(e.target.checked)}
              className="accent-green-500 w-4 h-4"
            />
            <div>
              <span className="text-sm font-bold text-white block">
                Receive Live P2P Campus Delivery Pings
              </span>
              <span className="text-xs text-slate-500">
                Get pinged when nearby students need gear picked up or delivered on campus.
              </span>
            </div>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-black font-black uppercase tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserCheck className="w-4 h-4" />
            )}
            Enter Live Campus Ecosystem
          </button>
        </form>
      </div>
    </div>
  );
}