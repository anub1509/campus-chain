"use client";
import { motion } from "framer-motion";
import { ArrowRight, Cpu, ShieldCheck, Truck } from "lucide-react";

interface Props {
  onGetStarted: () => void;
}

export default function WelcomeScreen({ onGetStarted }: Props) {
  return (
    <section className="relative min-h-screen flex flex-col justify-between px-6 py-12 overflow-hidden bg-[#0b0b0b]">
      {/* Subtle grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(#4ade80 1px, transparent 1px), linear-gradient(90deg, #4ade80 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 max-w-6xl mx-auto w-full flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-green-400 animate-pulse" />
          <span className="font-black text-xl tracking-tight text-white">
            Campus<span className="text-green-400">Chain</span>
          </span>
        </div>

        <button
          onClick={onGetStarted}
          className="px-4 py-2 border border-slate-700 hover:border-green-500 text-slate-200 hover:text-green-400 font-mono text-xs uppercase tracking-widest rounded-lg transition-colors cursor-pointer"
        >
          Student Login
        </button>
      </header>

      {/* Center Welcome Hero */}
      <div className="relative z-10 max-w-4xl mx-auto text-center my-auto py-16">
        <motion.p
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-block font-mono text-xs uppercase tracking-[0.28em] text-green-400 mb-6 border border-green-500/30 bg-green-500/5 px-4 py-1.5 rounded-full"
        >
          ◈ Peer-to-Peer Campus Network · DTU
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tighter text-white leading-[1.05]"
        >
          Trade Gear.{" "}
          <span className="bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
            Barter Skills.
          </span>{" "}
          Move Fast on Campus.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 max-w-2xl mx-auto text-slate-400 text-base md:text-lg leading-relaxed"
        >
          A live student ecosystem built for DTU. Buy and sell verified campus
          equipment, ping real student runners for hostel deliveries, and get
          AI-matched for assignment help or skill swaps.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <button
            onClick={onGetStarted}
            className="w-full sm:w-auto px-8 py-4 bg-green-500 hover:bg-green-400 text-black font-black uppercase tracking-widest text-sm rounded-xl flex items-center justify-center gap-2.5 shadow-[0_0_30px_rgba(74,222,128,0.25)] transition-all cursor-pointer"
          >
            Sign Up / Login
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>

        {/* Core Capabilities */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-5">
            <ShieldCheck className="w-5 h-5 text-green-400 mb-3" />
            <h3 className="text-white font-bold text-sm uppercase tracking-wider">
              DTU & Gmail Auth
            </h3>
            <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
              Sign in with your <span className="text-slate-300">@dtu.ac.in</span>{" "}
              ID for a verified badge or join with Gmail.
            </p>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-5">
            <Truck className="w-5 h-5 text-green-400 mb-3" />
            <h3 className="text-white font-bold text-sm uppercase tracking-wider">
              Live P2P Delivery Pings
            </h3>
            <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
              Broadcast pickup-to-hostel runs directly to active student runners
              online right now.
            </p>
          </div>

          <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-5">
            <Cpu className="w-5 h-5 text-green-400 mb-3" />
            <h3 className="text-white font-bold text-sm uppercase tracking-wider">
              AI Skill Barter & Help
            </h3>
            <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
              Post an assignment or task—AI scans student skills and pings the
              best matches automatically.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 max-w-6xl mx-auto w-full pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-slate-500">
        <span>CampusChain · Delhi Technological University</span>
        <span>Built by Team Eonyx</span>
      </footer>
    </section>
  );
}