"use client";
import { useRef, useState } from "react";
import { Camera, Loader2, Sparkles, Trash2, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import type {
  ItemCategory,
  ItemCondition,
  MarketplaceItem,
  StudentProfile,
} from "../types/marketplace";

interface Props {
  profile: StudentProfile;
  onClose: () => void;
  onCreated: (item: MarketplaceItem) => void;
}

const CATEGORIES: ItemCategory[] = [
  "Textbooks",
  "Electronics",
  "Engineering Gear",
  "Notes",
  "Hostel",
];

const CONDITIONS: ItemCondition[] = ["Mint", "Good", "Fair"];

// Resize & compress phone photos in browser before AI analysis & Storage upload
async function compressImageToJpeg(file: File): Promise<{
  blob: Blob;
  base64: string;
  previewUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        const base64 = dataUrl.split(",")[1] ?? "";

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Failed to compress image"));
              return;
            }
            resolve({ blob, base64, previewUrl: dataUrl });
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

export default function CreateListingModal({ profile, onClose, onCreated }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageBase64, setImageBase64] = useState("");
  const [imagePreview, setImagePreview] = useState("");

  const [rawNote, setRawNote] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ItemCategory>("Engineering Gear");
  const [condition, setCondition] = useState<ItemCondition>("Good");
  const [priceInr, setPriceInr] = useState("450");
  const [priceAlgo, setPriceAlgo] = useState("15 ALGO");
  const [description, setDescription] = useState("");

  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    try {
      const compressed = await compressImageToJpeg(file);
      setImageBlob(compressed.blob);
      setImageBase64(compressed.base64);
      setImagePreview(compressed.previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process photo.");
    }
  };

  const clearPhoto = () => {
    setImageBlob(null);
    setImageBase64("");
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAiFill = async () => {
    setError("");
    if (!imageBase64 && rawNote.trim().length < 4) {
      setError("Upload a photo or enter a short description first.");
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch("/api/ai-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          note: rawNote,
          imageBase64,
          mimeType: "image/jpeg",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI auto-fill failed.");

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please add an item title or click AI Fill.");
      return;
    }

    const numericInr = Math.max(50, Number(priceInr) || 300);
    const finalAlgo =
      priceAlgo.trim() || `${Math.max(2, Math.round(numericInr / 30))} ALGO`;

    setSaving(true);
    try {
      let uploadedUrl = "";

      if (imageBlob) {
        const filePath = `${profile.id}/${Date.now()}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from("listing-images")
          .upload(filePath, imageBlob, {
            contentType: "image/jpeg",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("listing-images")
          .getPublicUrl(filePath);
        uploadedUrl = urlData.publicUrl;
      }

      const { data, error: insertError } = await supabase
        .from("listings")
        .insert({
          seller_id: profile.id,
          seller_name: profile.full_name,
          is_dtu_verified: profile.is_dtu_verified,
          name: name.trim(),
          category,
          condition,
          price_inr: numericInr,
          price: finalAlgo,
          description:
            description.trim() || "Available for verified campus pickup.",
          image_url: uploadedUrl,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      if (data) onCreated(data as MarketplaceItem);
      onClose();
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to publish listing.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0b0b0b] border border-green-500/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative my-8">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="font-mono text-xs text-green-500 uppercase tracking-widest mb-1">
          ◈ Gemini Vision Listing Engine
        </p>
        <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-4">
          Post Campus Gear
        </h3>

        {/* Photo Upload + AI Auto-Fill Box */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 mb-5 space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {imagePreview ? (
            <div className="relative rounded-lg overflow-hidden border border-slate-700 bg-black">
              <img
                src={imagePreview}
                alt="Item preview"
                className="w-full h-40 object-cover"
              />
              <button
                type="button"
                onClick={clearPhoto}
                className="absolute top-2 right-2 p-1.5 bg-black/80 hover:bg-red-500 text-white rounded-lg transition-colors cursor-pointer"
                title="Remove photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-4 border border-dashed border-slate-700 hover:border-green-500 rounded-lg flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-green-400 transition-colors cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span className="font-mono text-xs uppercase tracking-wider">
                Upload Item Photo (AI detects model & condition)
              </span>
            </button>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={rawNote}
              onChange={(e) => setRawNote(e.target.value)}
              placeholder="Optional note (e.g. 1 sem used, includes cover)"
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
              {aiLoading ? "Scanning..." : "AI Fill"}
            </button>
          </div>
        </div>

        {error && (
          <p className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block font-mono text-xs text-slate-400 uppercase mb-1">
              Title
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-black font-black uppercase tracking-widest text-sm rounded-lg transition-colors cursor-pointer"
          >
            {saving ? "Uploading & Publishing..." : "Publish Live Listing"}
          </button>
        </form>
      </div>
    </div>
  );
}