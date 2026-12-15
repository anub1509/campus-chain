"use client";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, Loader2, QrCode, RotateCcw } from "lucide-react";
import { supabase } from "../lib/supabase";
import { cancelListingEscrow, releaseListingEscrow } from "../lib/escrow";
import type { EscrowOrder, StudentProfile } from "../types/marketplace";

interface Props {
  profile: StudentProfile;
}

export default function EscrowOrdersPanel({ profile }: Props) {
  const [orders, setOrders] = useState<EscrowOrder[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const fetchOrders = useCallback(async () => {
    const { data } = await supabase
      .from("escrow_orders")
      .select("*")
      .or(`buyer_id.eq.${profile.id},seller_id.eq.${profile.id}`)
      .order("created_at", { ascending: false });

    if (data) setOrders(data as EscrowOrder[]);
  }, [profile.id]);

  useEffect(() => {
    fetchOrders();

    const channel = supabase
      .channel(`upi-orders-${profile.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "escrow_orders" },
        () => fetchOrders()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchOrders, profile.id]);

  const handleConfirmPayment = async (orderId: string) => {
    setBusyId(orderId);
    setNotice("");
    try {
      await releaseListingEscrow(orderId);
      setNotice("UPI payment verified and item marked as sold.");
      await fetchOrders();
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Could not confirm payment."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setBusyId(orderId);
    setNotice("");
    try {
      await cancelListingEscrow(orderId);
      setNotice("Order cancelled and listing returned to marketplace.");
      await fetchOrders();
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Could not cancel order."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <QrCode className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              UPI Payment Orders ({orders.length})
            </h2>
            <p className="text-xs text-slate-400">
              Track buyer UTR submissions and confirm incoming transfers
            </p>
          </div>
        </div>
        {notice && (
          <span className="text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
            {notice}
          </span>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="bg-[#0d121c] border border-dashed border-white/[0.1] rounded-2xl p-8 text-center text-xs text-slate-400">
          No UPI orders yet. Items bought or sold via UPI QR scan appear here.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => {
            const isSeller = order.seller_id === profile.id;
            return (
              <div
                key={order.id}
                className="bg-[#0d121c] border border-white/[0.08] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                      {isSeller ? "Seller" : "Buyer"}
                    </span>
                    <h3 className="font-semibold text-white text-sm truncate">
                      {order.listing_name}
                    </h3>
                  </div>
                  <p className="font-mono text-xs text-emerald-400 font-semibold mt-1.5">
                    ₹{order.amount_inr}{" "}
                    <span className="text-slate-400 font-normal">
                      · UTR: {order.tx_reference || "N/A"}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Buyer: {order.buyer_name}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {order.status === "locked" ? (
                    <>
                      {isSeller ? (
                        <button
                          onClick={() => handleConfirmPayment(order.id)}
                          disabled={busyId === order.id}
                          className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                        >
                          {busyId === order.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Confirm Paid
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/20 text-[11px] font-medium inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Awaiting Seller Check
                        </span>
                      )}

                      <button
                        onClick={() => handleCancelOrder(order.id)}
                        disabled={busyId === order.id}
                        className="px-3 py-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 text-xs font-medium rounded-xl flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                        Cancel
                      </button>
                    </>
                  ) : (
                    <span
                      className={`text-[11px] font-medium capitalize px-2.5 py-1 rounded-full ${
                        order.status === "released"
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                          : "bg-white/[0.05] text-slate-400"
                      }`}
                    >
                      {order.status === "released" ? "Paid & Sold" : "Cancelled"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}