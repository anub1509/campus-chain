"use client";
import { motion } from "framer-motion";
import { QrCode, ShieldCheck, Sparkles, Truck, Zap } from "lucide-react";

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function LandingHero() {
  return (
    <>
      {/* Hero Banner */}
      <section className="relative min-h-[92vh] flex flex-col items-center justify-center px-6 text-center overflow-hidden">
        {/* Subtle Architectural Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(#10b981 1px, transparent 1px), linear-gradient(90deg, #10b981 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        {/* Soft Ambient Glow */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-[540px] h-[540px] rounded-full bg-emerald-500/10 blur-[130px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0d121c] border border-emerald-500/25 text-emerald-300 text-xs font-medium mb-8 shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          AI-Powered Campus Marketplace · Instant UPI
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[1.06] max-w-4xl"
        >
          <span className="text-white block">Buy, sell &amp; swap</span>
          <span
            className="block bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent mt-1"
            style={{ WebkitBackgroundClip: "text" }}
          >
            across your campus.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.45 }}
          className="mt-6 max-w-xl text-slate-400 text-base sm:text-lg leading-relaxed"
        >
          Snap a photo to auto-list with Gemini AI, scan a student&apos;s UPI QR
          with zero platform fees, or trade skills and hostel deliveries in real
          time.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.6 }}
          className="mt-9 flex flex-wrap gap-3 justify-center"
        >
          <span className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <QrCode className="w-3.5 h-3.5" />
            Direct UPI QR Pay
          </span>
          <span className="px-4 py-2 rounded-xl bg-[#0d121c] border border-white/[0.08] text-slate-300 text-xs font-medium flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            Gemini Vision Listing
          </span>
          <span className="px-4 py-2 rounded-xl bg-[#0d121c] border border-white/[0.08] text-slate-300 text-xs font-medium flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Verified Campus Peers
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.9 }}
          className="absolute bottom-8 flex flex-col items-center gap-2 text-slate-500"
        >
          <span className="text-[11px] font-medium tracking-wider uppercase">
            Explore
          </span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 1.6 }}
            className="w-px h-8 bg-gradient-to-b from-emerald-400 to-transparent"
          />
        </motion.div>
      </section>

      {/* Metrics, Marquee & Feature Grid */}
      <section className="relative py-20 overflow-hidden border-t border-white/[0.08] bg-[#07090e]/60">
        {/* Bento Stats Strip */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-16">
          <Reveal className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { value: "₹0", label: "Platform Fees" },
              { value: "<10s", label: "AI Photo Listing" },
              { value: "UPI", label: "Instant QR Pay" },
              { value: "100%", label: "Student Verified" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-[#0d121c] border border-white/[0.08] rounded-2xl px-6 py-7 flex flex-col gap-1.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
              >
                <span className="text-3xl sm:text-4xl font-bold text-emerald-400 tracking-tight tabular-nums">
                  {stat.value}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  {stat.label}
                </span>
              </div>
            ))}
          </Reveal>
        </div>

        {/* Smooth Feature Marquee */}
        <div className="relative py-4 border-y border-white/[0.06] bg-[#0d121c]/50">
          <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#07090e] to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#07090e] to-transparent z-10 pointer-events-none" />

          <motion.div
            animate={{ x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, duration: 26, ease: "linear" }}
            className="flex gap-10 whitespace-nowrap w-max"
          >
            {[0, 1].map((ri) => (
              <div key={ri} className="flex gap-10 items-center">
                {[
                  "Scan & Pay UPI",
                  "•",
                  "Gemini Vision Auto-Fill",
                  "•",
                  "AI Semester Kit Finder",
                  "•",
                  "Peer Hostel Deliveries",
                  "•",
                  "Skill Barter Matching",
                  "•",
                  "Private Handover Chat",
                  "•",
                ].map((word, i) => (
                  <span
                    key={i}
                    className={`text-xs font-semibold tracking-wider uppercase ${
                      word === "•" ? "text-emerald-400" : "text-slate-400"
                    }`}
                  >
                    {word}
                  </span>
                ))}
              </div>
            ))}
          </motion.div>
        </div>

        {/* 3 Core Feature Cards */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-16 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: <Sparkles className="w-5 h-5" />,
              accent: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
              title: "AI Photo-to-Listing",
              desc: "Upload a quick photo of your textbook, calculator, or lab kit—Gemini Vision drafts the title, condition, and fair student price automatically.",
            },
            {
              icon: <Zap className="w-5 h-5" />,
              accent: "bg-teal-500/10 border-teal-500/20 text-teal-400",
              title: "Zero-Friction UPI QR",
              desc: "No crypto wallets or middlemen. Sellers share their UPI ID or QR once, and buyers scan with GPay, PhonePe, or Paytm in seconds.",
            },
            {
              icon: <Truck className="w-5 h-5" />,
              accent: "bg-sky-500/10 border-sky-500/20 text-sky-400",
              title: "Deliveries & Skill Barter",
              desc: "Request a hostel runner, swap coding or CAD help for campus favours, and unlock private handover chat only after matching.",
            },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{
                duration: 0.55,
                delay: i * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="bg-[#0d121c] border border-white/[0.08] hover:border-emerald-500/30 rounded-2xl p-7 transition-all duration-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-5 ${f.accent}`}
              >
                {f.icon}
              </div>
              <h3 className="text-white font-semibold text-lg mb-2">
                {f.title}
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </>
  );
}