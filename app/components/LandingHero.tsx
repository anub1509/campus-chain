"use client";
import { motion } from "framer-motion";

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
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function LandingHero() {
  return (
    <>
      <section className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(#4ade80 1px, transparent 1px), linear-gradient(90deg, #4ade80 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-[600px] h-[600px] rounded-full bg-green-500/5 blur-[120px]" />
        </div>

        <motion.p
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="font-mono text-xs uppercase tracking-[0.3em] text-green-500 mb-8 border border-green-500/30 px-4 py-1.5 rounded-full"
        >
          ◈ Web3 + AI Campus Marketplace · DTU
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="text-5xl md:text-8xl font-black uppercase tracking-tighter leading-none"
        >
          <span className="text-white block">Hi,</span>
          <span
            className="block bg-gradient-to-r from-green-400 via-emerald-300 to-green-500 bg-clip-text text-transparent"
            style={{ WebkitBackgroundClip: "text" }}
          >
            CampusChain
          </span>
          <span className="text-slate-500 block text-3xl md:text-5xl mt-3 font-bold tracking-tight">
            here.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55 }}
          className="mt-8 max-w-xl text-slate-400 text-base md:text-lg leading-relaxed"
        >
          Buy, sell, and trade campus gear on-chain. AI-assisted listings,
          escrow-secured transactions, and student-verified identities.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.75 }}
          className="mt-10 flex flex-wrap gap-4 justify-center"
        >
          <span className="px-5 py-2.5 bg-green-500 text-black text-sm font-black uppercase tracking-widest rounded-lg cursor-default">
            Algorand Powered
          </span>
          <span className="px-5 py-2.5 border border-slate-700 text-slate-300 text-sm font-bold uppercase tracking-widest rounded-lg cursor-default">
            AI Auto-Listing
          </span>
          <span className="px-5 py-2.5 border border-slate-700 text-slate-300 text-sm font-bold uppercase tracking-widest rounded-lg cursor-default">
            DTU Verified
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4, duration: 1 }}
          className="absolute bottom-10 flex flex-col items-center gap-2 text-slate-600"
        >
          <span className="font-mono text-xs uppercase tracking-widest">Scroll</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="w-px h-10 bg-gradient-to-b from-green-500 to-transparent"
          />
        </motion.div>
      </section>

      <section className="relative bg-black py-24 overflow-hidden border-y border-slate-800/50">
        <div className="max-w-7xl mx-auto px-8 mb-20">
          <Reveal className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-800/40 rounded-2xl overflow-hidden border border-slate-800">
            {[
              { value: "340+", label: "Active Students" },
              { value: "12K", label: "ALGO in Escrow" },
              { value: "0%", label: "Platform Fee" },
              { value: "100%", label: "On-Chain Verified" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-[#0b0b0b] px-8 py-10 flex flex-col gap-2 hover:bg-slate-900/60 transition-colors"
              >
                <span className="text-4xl md:text-5xl font-black text-green-400 tracking-tighter tabular-nums">
                  {stat.value}
                </span>
                <span className="font-mono text-xs text-slate-500 uppercase tracking-widest">
                  {stat.label}
                </span>
              </div>
            ))}
          </Reveal>
        </div>

        <div className="relative">
          <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none" />

          <motion.div
            animate={{ x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, duration: 24, ease: "linear" }}
            className="flex gap-12 whitespace-nowrap w-max"
          >
            {[0, 1].map((ri) => (
              <div key={ri} className="flex gap-12 items-center">
                {[
                  "Escrow Secured",
                  "◈",
                  "AI Auto-Pricing",
                  "◈",
                  "Pera Wallet",
                  "◈",
                  "DTU Verified",
                  "◈",
                  "Algorand L1",
                  "◈",
                  "Zero Middlemen",
                  "◈",
                ].map((word, i) => (
                  <span
                    key={i}
                    className={`font-black uppercase tracking-widest text-sm ${
                      word === "◈" ? "text-green-500" : "text-slate-600"
                    }`}
                  >
                    {word}
                  </span>
                ))}
              </div>
            ))}
          </motion.div>
        </div>

        <div className="max-w-7xl mx-auto px-8 mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: "⬡",
              title: "Escrow Protection",
              desc: "Funds are locked on-chain until delivery is confirmed. No trust required.",
            },
            {
              icon: "◈",
              title: "AI Listing Engine",
              desc: "Type one rough line and auto-fill title, category, description, and fair campus price.",
            },
            {
              icon: "⟁",
              title: "Instant Settlement",
              desc: "Algorand finalizes in 4 seconds. Your ALGO moves as fast as you do.",
            },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="bg-[#0b0b0b] border border-slate-800 rounded-xl p-8 hover:border-green-500/30 hover:shadow-[0_0_30px_rgba(74,222,128,0.06)] transition-all duration-300 group"
            >
              <span className="text-3xl text-green-500 block mb-5 group-hover:scale-110 transition-transform origin-left">
                {f.icon}
              </span>
              <h3 className="text-white font-black text-lg uppercase tracking-wide mb-2">
                {f.title}
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </>
  );
}