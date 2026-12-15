"use client";
import { useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import type {
  ItemCategory,
  ItemCondition,
  MarketplaceItem,
} from "../types/marketplace";

interface Props {
  onClose: () => void;
  onCreate: (item: MarketplaceItem) => void;
}

const CATEGORIES: ItemCategory[] = [
  "Textbooks",
  "Electronics",
  "Engineering Gear",
  "Notes",
  "Hostel",
];

const CONDITIONS: ItemCondition[] = ["Mint", "Good", "Fair"];

export default function CreateListingModal({ onClose, onCreate }: Props) {
  const [rawNote, setRawNote] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ItemCategory>("Engineering Gear");
  const [condition, setCondition] = useState<ItemCondition>("Good");
  const [priceInr, setPriceInr] = useState("450");
  const [priceAlgo, setPriceAlgo] = useState("15 ALGO");
  const [description, setDescription] = useState("");

  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAiFill = async () => {
    setError("");
    if (rawNote.trim().length < 4) {
      setError("Describe your item in a few words first.");
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch("/api/ai-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: rawNote }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "AI auto-fill failed.");
      }

      setName(data.name);
      setCategory(data.category);
      setCondition(data.condition);
      setPriceInr(String(data.priceInr));
      setPriceAlgo(data.price);
      setDescription(data.description);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach AI API.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please add an item title or use Auto-fill with AI.");
      return;
    }

    const numericInr = Math.max(50, Number(priceInr) || 300);
    onCreate({
      id: Date.now(),
      name: name.trim(),
      category,
      condition,
      priceInr: numericInr,
      price: priceAlgo.trim() || `${Math.max(2, Math.round(numericInr / 30))} ALGO`,
      description:
        description.trim() || "DTU verified listing available for campus pickup.",
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0b0b0b] border border-green-500/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="font-mono text-xs text-green-500 uppercase tracking-widest mb-1">
          ◈ AI Listing Engine
        </p>
        <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-5">
          Post Campus Gear
        </h3>

        {/* AI Auto-fill Bar */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 mb-5">
          <label className="block font-mono text-xs text-slate-400 uppercase mb-2">
            Rough item note (AI will fill everything below)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={rawNote}
              onChange={(e) => setRawNote(e.target.value)}
              placeholder="e.g. Casio fx-991EX calculator, 1 sem used, minor scratch"
              className="flex-1 bg-black border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-green-500"
            />
            <button
              type="button"
              onClick={handleAiFill}
              disabled={aiLoading}
              className="px-4 py-2 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-black font-black text-xs uppercase tracking-wider rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {aiLoading ? "Filling..." : "AI Fill"}
            </button>
          </div>
        </div>

        {error && (
          <p className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
              Title
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Casio fx-991EX Scientific Calculator"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                Price (₹ INR)
              </label>
              <input
                type="number"
                value={priceInr}
                onChange={(e) => {
                  const val = e.target.value;
                  setPriceInr(val);
                  const num = Number(val);
                  if (num > 0) {
                    setPriceAlgo(`${Math.max(2, Math.round(num / 30))} ALGO`);
                  }
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
                On-Chain Price
              </label>
              <input
                type="text"
                value={priceAlgo}
                onChange={(e) => setPriceAlgo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-green-400 font-bold focus:outline-none focus:border-green-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Condition details, semester used, pickup spot on campus..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-green-500 hover:bg-green-400 text-black font-black uppercase tracking-widest text-sm rounded-lg transition-colors cursor-pointer"
          >
            Publish Listing
          </button>
        </form>
      </div>
    </div>
  );
}