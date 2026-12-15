"use client";
import { useEffect, useState } from "react";
import { Bell, CheckCheck, Sparkles, Truck } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { UserNotification } from "../types/marketplace";

interface Props {
  userId: string;
}

export default function NotificationBell({ userId }: Props) {
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [liveToast, setLiveToast] = useState<UserNotification | null>(null);

  useEffect(() => {
    const loadNotifications = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (data) setNotifications(data as UserNotification[]);
    };

    loadNotifications();

    const channel = supabase
      .channel(`pings-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const incoming = payload.new as UserNotification;
          setNotifications((prev) => [incoming, ...prev]);
          setLiveToast(incoming);
          setTimeout(() => setLiveToast(null), 6000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <>
      {/* Live Pop-up Ping Toast */}
      {liveToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-950 border border-green-500 rounded-xl p-4 shadow-[0_0_30px_rgba(74,222,128,0.25)]">
          <div className="flex items-start gap-3">
            {liveToast.type === "delivery_ping" ? (
              <Truck className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
            ) : (
              <Sparkles className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-green-400">
                Live Campus Ping
              </p>
              <p className="text-sm font-bold text-white mt-0.5">
                {liveToast.title}
              </p>
              <p className="text-xs text-slate-400 mt-1">{liveToast.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Bell Button + Dropdown */}
      <div className="relative">
        <button
          onClick={() => setOpen((o) => !o)}
          className="relative p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-slate-200 cursor-pointer"
          aria-label="Live Pings"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-green-500 text-black font-mono text-[10px] font-black flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-white font-bold">
                Live Pings ({unreadCount} unread)
              </span>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs text-green-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-900">
              {notifications.length === 0 ? (
                <p className="p-6 text-center font-mono text-xs text-slate-500">
                  No pings yet. You will be notified here for nearby P2P deliveries and AI assignment matches.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 ${
                      n.is_read ? "bg-slate-950" : "bg-green-500/5"
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{n.title}</p>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}