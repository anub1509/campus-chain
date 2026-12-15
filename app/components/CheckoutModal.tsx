"use client";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Loader2,
  QrCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { lockListingEscrow } from "../lib/escrow";
import type { MarketplaceItem } from "../types/marketplace";

interface SellerUpiDetails {
  seller_name: string;
  upi_id: string;
  upi_qr_url: string;
}

export default function CheckoutModal({
  item,
  onClose,
}: {
  item: MarketplaceItem;
  onClose: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sellerUpi, setSellerUpi] = useState<SellerUpiDetails | null>(null);
  const [loadingUpi, setLoadingUpi] = useState(true);
  const [utrRef, setUtrRef] = useState("");
  const [orderId, setOrderId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [qrView, setQrView] = useState<"uploaded" | "dynamic">("uploaded");

  useEffect(() => {
    let active = true;
    const loadSellerUpi = async () => {
      setLoadingUpi(true);
      const { data, error: rpcError } = await supabase.rpc(
        "get_listing_upi_details",
        { p_listing_id: item.id }
      );

      if (!active) return;

      if (rpcError) {
        setError(rpcError.message);
      } else if (Array.isArray(data) && data.length > 0) {
        const details = data[0] as SellerUpiDetails;
        setSellerUpi(details);
        setQrView(details.upi_qr_url ? "uploaded" : "dynamic");
      }
      setLoadingUpi(false);
    };

    loadSellerUpi();
    return () => {
      active = false;
    };
  }, [item.id]);

  const upiIntentLink =
    sellerUpi?.upi_id
      ? `upi://pay?pa=${encodeURIComponent(
          sellerUpi.upi_id
        )}&pn=${encodeURIComponent(sellerUpi.seller_name)}&am=${encodeURIComponent(
          String(item.price_inr)
        )}&cu=INR&tn=${encodeURIComponent(`CampusChain: ${item.name}`)}`
      : "";

  const hasPaymentOption = Boolean(sellerUpi?.upi_qr_url || sellerUpi?.upi_id);

  const handleCopyUpi = () => {
    if (!sellerUpi?.upi_id) return;
    navigator.clipboard.writeText(sellerUpi.upi_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUtr = utrRef.trim();
    if (cleanUtr.length < 6) {
      setError("Enter the 12-digit UPI UTR / Transaction ID from your payment app.");
      return;
    }

    setSubmitting(true);
    setError("");
    setStep(2);

    try {
      const createdOrderId = await lockListingEscrow(
        item.id,
        "upi_qr",
        cleanUtr
      );
      setOrderId(createdOrderId);
      setStep(3);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not record your UPI payment."
      );
      setStep(1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#0b0b0b] border border-green-500/30 rounded-2xl w-full max-w-lg overflow-hidden shadow-[0_0_40px_rgba(74,222,128,0.1)] max-h-[92vh] overflow-y-auto">
        <div className="flex justify-between items-center p-5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-green-400" />
            <h3 className="text-lg font-black text-white uppercase tracking-wide">
              Pay Seller via UPI
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-white font-bold text-xl cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="p-6">
          {/* ── STEP 1: Scan Seller QR & Submit UTR ──────────────────────── */}
          {step === 1 && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center bg-slate-900 p-4 rounded-xl border border-slate-800">
                <div className="min-w-0 pr-3">
                  <p className="text-white font-bold text-sm truncate">
                    {item.name}
                  </p>
                  {sellerUpi?.seller_name && (
                    <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                      Seller: {sellerUpi.seller_name}
                    </p>
                  )}
                </div>
                <span className="text-green-400 font-black text-lg shrink-0">
                  ₹{item.price_inr}
                </span>
              </div>

              {loadingUpi ? (
                <div className="py-12 flex flex-col items-center gap-2 text-slate-400 font-mono text-xs">
                  <Loader2 className="w-6 h-6 animate-spin text-green-400" />
                  Loading seller&apos;s UPI QR code...
                </div>
              ) : !hasPaymentOption ? (
                <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs leading-relaxed">
                  This seller has not added their UPI ID or QR code in{" "}
                  <strong>My Dashboard</strong> yet. Ask them to add their UPI
                  QR to complete payment.
                </div>
              ) : (
                <form onSubmit={handleConfirmPayment} className="space-y-4">
                  {/* Toggle if seller provided both Uploaded QR and UPI ID */}
                  {sellerUpi?.upi_qr_url && sellerUpi?.upi_id && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setQrView("uploaded")}
                        className={`py-1.5 rounded-lg font-mono text-[11px] uppercase border cursor-pointer ${
                          qrView === "uploaded"
                            ? "bg-green-500/15 border-green-500/50 text-green-400"
                            : "bg-slate-900 border-slate-800 text-slate-400"
                        }`}
                      >
                        Seller QR Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrView("dynamic")}
                        className={`py-1.5 rounded-lg font-mono text-[11px] uppercase border cursor-pointer ${
                          qrView === "dynamic"
                            ? "bg-green-500/15 border-green-500/50 text-green-400"
                            : "bg-slate-900 border-slate-800 text-slate-400"
                        }`}
                      >
                        Auto-Amount QR
                      </button>
                    </div>
                  )}

                  {/* Scannable QR Box */}
                  <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-5 flex flex-col items-center gap-3">
                    <div className="bg-white p-3 rounded-xl shadow-lg">
                      {qrView === "uploaded" && sellerUpi?.upi_qr_url ? (
                        <img
                          src={sellerUpi.upi_qr_url}
                          alt="Seller UPI QR Code"
                          className="w-52 h-52 object-contain"
                        />
                      ) : (
                        <QRCodeSVG value={upiIntentLink} size={200} />
                      )}
                    </div>

                    <p className="font-mono text-[11px] text-slate-300 text-center">
                      Scan with GPay, PhonePe, Paytm, or BHIM to pay{" "}
                      <span className="text-green-400 font-bold">
                        ₹{item.price_inr}
                      </span>
                    </p>

                    {sellerUpi?.upi_id && (
                      <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="px-3 py-1.5 rounded-lg bg-black border border-slate-700 hover:border-green-500/50 font-mono text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>{sellerUpi.upi_id}</span>
                          {copied ? (
                            <Check className="w-3.5 h-3.5 text-green-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                          )}
                        </button>

                        <a
                          href={upiIntentLink}
                          className="px-3 py-1.5 rounded-lg bg-green-500/15 border border-green-500/40 text-green-400 font-mono text-xs flex items-center gap-1.5 hover:bg-green-500/25"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          Open UPI App
                        </a>
                      </div>
                    )}
                  </div>

                  {/* UTR Confirmation Input */}
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[11px] text-slate-400 uppercase tracking-wider">
                      Enter UPI UTR / Transaction Reference ID (After Paying)
                    </label>
                    <input
                      type="text"
                      required
                      value={utrRef}
                      onChange={(e) => setUtrRef(e.target.value)}
                      placeholder="e.g. 435198201944"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 font-mono text-xs text-white focus:outline-none focus:border-green-500"
                    />
                  </div>

                  {error && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 font-mono text-xs">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-black text-xs uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer"
                  >
                    {submitting
                      ? "Submitting Payment..."
                      : "I Have Paid — Reserve Item"}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ── STEP 2: Syncing ──────────────────────────────────────────── */}
          {step === 2 && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <Loader2 className="w-10 h-10 text-green-500 animate-spin" />
              <p className="text-slate-400 font-mono text-xs uppercase tracking-wider">
                Reserving item &amp; notifying seller...
              </p>
            </div>
          )}

          {/* ── STEP 3: Payment Submitted Receipt ────────────────────────── */}
          {step === 3 && (
            <div className="flex flex-col items-center text-center py-4 gap-4">
              <div className="w-14 h-14 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center border border-green-500/50">
                <ShieldCheck className="w-7 h-7" />
              </div>

              <div>
                <h4 className="text-xl font-black text-white uppercase">
                  UPI Payment Submitted
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  The item is now reserved for you. The seller has been notified
                  to verify your UTR and confirm handover.
                </p>
              </div>

              <div className="w-full bg-slate-900 border border-slate-800 rounded-xl divide-y divide-slate-800 text-left">
                <div className="px-4 py-3">
                  <span className="block font-mono text-[10px] text-slate-500 uppercase">
                    Order ID
                  </span>
                  <span className="font-mono text-xs text-white break-all">
                    {orderId}
                  </span>
                </div>
                <div className="px-4 py-3">
                  <span className="block font-mono text-[10px] text-slate-500 uppercase">
                    UPI UTR / Reference
                  </span>
                  <span className="font-mono text-xs text-green-400">
                    {utrRef}
                  </span>
                </div>
                <div className="px-4 py-3">
                  <span className="block font-mono text-[10px] text-slate-500 uppercase">
                    Amount Paid
                  </span>
                  <span className="font-mono text-xs text-white">
                    ₹{item.price_inr}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full bg-green-500 hover:bg-green-400 text-black font-black text-xs uppercase tracking-wider py-3 rounded-xl transition-all cursor-pointer"
              >
                Done — Track in My Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}