"use client";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Loader2, QrCode, Save, Trash2, Upload } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { StudentProfile } from "../types/marketplace";

interface Props {
  profile: StudentProfile;
  onProfileUpdated: (updated: StudentProfile) => void;
}

function compressQrImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function UpiSettingsCard({ profile, onProfileUpdated }: Props) {
  const [upiId, setUpiId] = useState(profile.upi_id ?? "");
  const [upiQrUrl, setUpiQrUrl] = useState(profile.upi_qr_url ?? "");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const handleQrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice("");
    try {
      const compressed = await compressQrImage(file);
      setUpiQrUrl(compressed);
      setNotice("QR image ready — click Save UPI Details to publish.");
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Could not process QR image."
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice("");

    try {
      const cleanUpi = upiId.trim();
      const { error } = await supabase
        .from("profiles")
        .update({
          upi_id: cleanUpi,
          upi_qr_url: upiQrUrl,
        })
        .eq("id", profile.id);

      if (error) throw error;

      onProfileUpdated({
        ...profile,
        upi_id: cleanUpi,
        upi_qr_url: upiQrUrl,
      });
      setNotice("Seller UPI details saved. Buyers can scan and pay you directly.");
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Could not save UPI details."
      );
    } finally {
      setSaving(false);
    }
  };

  const previewUpiUri = upiId.trim()
    ? `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
        profile.full_name
      )}&cu=INR`
    : "";

  return (
    <section className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
      <div className="flex items-center gap-2.5 mb-5">
        <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
          <QrCode className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-white">
            Seller UPI &amp; QR Payouts
          </h2>
          <p className="text-xs text-slate-400">
            Receive instant zero-fee UPI payments from campus buyers
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
      >
        <div className="md:col-span-7 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Your UPI ID (GPay / PhonePe / Paytm / BHIM)
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@okaxis or 98XXXXXXXX@ybl"
              className="w-full bg-[#07090e] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60 transition-colors"
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              Auto-generates an exact-amount QR code for every item you list.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center gap-2 transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              Upload QR Screenshot
              <input
                type="file"
                accept="image/*"
                onChange={handleQrFile}
                className="hidden"
              />
            </label>

            {upiQrUrl && (
              <button
                type="button"
                onClick={() => setUpiQrUrl("")}
                className="px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-red-500/15 border border-white/[0.08] text-xs font-medium text-red-400 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60 text-slate-950 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save UPI Details
            </button>
          </div>

          {notice && (
            <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
              {notice}
            </p>
          )}
        </div>

        {/* Clean Framed QR Card */}
        <div className="md:col-span-5 bg-[#07090e] border border-white/[0.08] rounded-2xl p-4 flex flex-col items-center justify-center min-h-44">
          {upiQrUrl ? (
            <>
              <div className="bg-white p-2 rounded-xl shadow-md">
                <img
                  src={upiQrUrl}
                  alt="Seller UPI QR"
                  className="w-32 h-32 object-contain"
                />
              </div>
              <span className="text-[11px] font-medium text-slate-400 mt-2.5">
                Uploaded QR Active
              </span>
            </>
          ) : previewUpiUri ? (
            <>
              <div className="bg-white p-2.5 rounded-xl shadow-md">
                <QRCodeSVG value={previewUpiUri} size={120} />
              </div>
              <span className="text-[11px] font-medium text-emerald-400 mt-2.5">
                Auto-Generated UPI QR
              </span>
            </>
          ) : (
            <p className="text-xs text-slate-500 text-center max-w-[180px] leading-relaxed">
              Add your UPI ID or QR screenshot to preview your payment badge.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}