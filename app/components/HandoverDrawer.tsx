"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import type {
  HandoverMessage,
  StudentProfile,
  VerifiedPeerContact,
} from "../types/marketplace";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  threadType: "delivery" | "barter";
  referenceId: string;
  taskTitle: string;
  currentUser: StudentProfile;
}

const QUICK_SPOTS = [
  "Meet at Main Gate in 10 mins",
  "I am near Library Steps",
  "Handover at Hostel Reception",
  "Sharing file / link here now",
];

export default function HandoverDrawer({
  isOpen,
  onClose,
  threadType,
  referenceId,
  taskTitle,
  currentUser,
}: Props) {
  const [peer, setPeer] = useState<VerifiedPeerContact | null>(null);
  const [messages, setMessages] = useState<HandoverMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadThread = useCallback(async () => {
    setLoading(true);
    const [{ data: peerRows }, { data: msgRows }] = await Promise.all([
      supabase.rpc("get_matched_peer_contact", {
        p_thread_type: threadType,
        p_reference_id: referenceId,
      }),
      supabase
        .from("handover_messages")
        .select("*")
        .eq("thread_type", threadType)
        .eq("reference_id", referenceId)
        .order("created_at", { ascending: true }),
    ]);

    if (Array.isArray(peerRows) && peerRows.length > 0) {
      setPeer(peerRows[0] as VerifiedPeerContact);
    }
    if (msgRows) {
      setMessages(msgRows as HandoverMessage[]);
    }
    setLoading(false);
  }, [referenceId, threadType]);

  useEffect(() => {
    if (!isOpen) return;
    loadThread();

    const channel = supabase
      .channel(`handover-${threadType}-${referenceId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "handover_messages",
          filter: `reference_id=eq.${referenceId}`,
        },
        (payload) => {
          const incoming = payload.new as HandoverMessage;
          if (incoming.thread_type !== threadType) return;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isOpen, loadThread, referenceId, threadType]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!isOpen) return null;

  const copyValue = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    setDraft("");
    try {
      const { data, error } = await supabase
        .from("handover_messages")
        .insert({
          thread_type: threadType,
          reference_id: referenceId,
          sender_id: currentUser.id,
          sender_name: currentUser.full_name,
          body: text,
        })
        .select()
        .single();

      if (!error && data) {
        const created = data as HandoverMessage;
        setMessages((prev) =>
          prev.some((m) => m.id === created.id) ? prev : [...prev, created]
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-black/50">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-green-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              Post-Match Handover Channel
            </div>
            <h3 className="text-base font-black text-white mt-0.5 truncate max-w-sm">
              {taskTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Verified Contact Reveal Card */}
        <div className="p-4 bg-green-500/5 border-b border-slate-800">
          {loading ? (
            <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-green-400" />
              Unlocking verified peer contact...
            </div>
          ) : peer ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Matched Peer: {peer.full_name}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                  <MapPin className="w-3 h-3 text-green-400" />
                  {peer.hostel_or_area || "Campus"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copyValue("email", peer.email)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-green-500/50 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 text-green-400" />
                  <span>{peer.email}</span>
                  {copiedField === "email" ? (
                    <Check className="w-3 h-3 text-green-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-500" />
                  )}
                </button>

                {peer.contact_handle && (
                  <button
                    type="button"
                    onClick={() => copyValue("handle", peer.contact_handle)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-green-500/50 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5 text-green-400" />
                    <span>{peer.contact_handle}</span>
                    {copiedField === "handle" ? (
                      <Check className="w-3 h-3 text-green-400" />
                    ) : (
                      <Copy className="w-3 h-3 text-slate-500" />
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="font-mono text-xs text-slate-400">
              Contact details unlock once a peer accepts this request.
            </p>
          )}
        </div>

        {/* Live Handover Chat Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[220px]">
          {messages.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <MessageSquare className="w-6 h-6 text-slate-600 mx-auto" />
              <p className="font-mono text-xs text-slate-500">
                Coordinate pickup spot, hostel gate, or file delivery here.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === currentUser.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isMine ? "items-end" : "items-start"
                  }`}
                >
                  <span className="font-mono text-[10px] text-slate-500 mb-0.5 px-1">
                    {isMine ? "You" : msg.sender_name}
                  </span>
                  <div
                    className={`px-3.5 py-2 rounded-2xl text-xs max-w-[82%] leading-relaxed ${
                      isMine
                        ? "bg-green-500 text-black font-medium rounded-br-sm"
                        : "bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-sm"
                    }`}
                  >
                    {msg.body}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Meetup Chips */}
        <div className="px-4 py-2 border-t border-slate-900 flex gap-1.5 overflow-x-auto">
          {QUICK_SPOTS.map((spot) => (
            <button
              key={spot}
              type="button"
              onClick={() => setDraft(spot)}
              className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 font-mono text-[10px] text-slate-300 whitespace-nowrap cursor-pointer"
            >
              {spot}
            </button>
          ))}
        </div>

        {/* Message Input */}
        <form
          onSubmit={handleSend}
          className="p-3 border-t border-slate-800 bg-black flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message your matched peer..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-green-500"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            className="px-3.5 py-2 rounded-xl bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-black text-xs flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}