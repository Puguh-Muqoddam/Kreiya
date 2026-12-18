"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { WorkspaceMessageDTO } from "@/lib/services/milestone";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface OrderChatPanelProps {
  orderId: string;
  invoiceNumber: string;
  creatorUserId: string;
  creatorName: string;
  buyerName: string;
  activeRole: "BUYER" | "ARTIST";
  isSupabaseRealtimeReady: boolean;
  messages: WorkspaceMessageDTO[];
  onMessageAppended: (msg: WorkspaceMessageDTO) => void;
}

export function OrderChatPanel({
  orderId,
  invoiceNumber,
  creatorUserId,
  creatorName,
  buyerName,
  activeRole,
  isSupabaseRealtimeReady,
  messages,
  onMessageAppended,
}: OrderChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<
    "connected" | "local" | "connecting"
  >(isSupabaseRealtimeReady ? "connecting" : "local");
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isSupabaseRealtimeReady) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel(`order-chat-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `order_id=eq.${orderId}`,
        },
        (payload) => {
          const row = payload.new as {
            id?: string;
            sender_id?: string;
            body?: string;
            attachment_url?: string | null;
            created_at?: string;
          };
          if (!row.id || !row.body) return;
          const senderIsArtist = row.sender_id === creatorUserId;
          const createdDate = row.created_at
            ? new Date(row.created_at)
            : new Date();
          onMessageAppended({
            id: row.id,
            senderId: row.sender_id ?? "unknown",
            senderName: senderIsArtist ? creatorName : buyerName,
            senderRole: senderIsArtist ? "ARTIST" : "BUYER",
            body: row.body,
            attachmentUrl: row.attachment_url ?? null,
            createdAtIso: createdDate.toISOString(),
            createdAtLabel: createdDate.toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          });
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setRealtimeStatus("connected");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [
    orderId,
    creatorUserId,
    creatorName,
    buyerName,
    isSupabaseRealtimeReady,
    onMessageAppended,
  ]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;

    setIsSending(true);
    setErrorText(null);

    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(invoiceNumber)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: invoiceNumber,
            body: trimmed,
            senderRoleHint: activeRole,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorText(data.error || "Gagal mengirim pesan.");
        return;
      }

      if (data.message) {
        onMessageAppended(data.message as WorkspaceMessageDTO);
      }
      setDraft("");
    } catch {
      setErrorText("Gagal terhubung ke server chat order.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SurfaceCard className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h2 className="m-0 font-serif text-base font-bold text-ink">
            Chat Order Realtime
          </h2>
          <p className="mt-0.5 mb-0 text-[11px] text-ink-muted">
            Diskusi brief, revisi, dan konfirmasi progres komisi.
          </p>
        </div>
        <span className="kreiya-glass-control rounded-glass-bar px-2.5 py-1 font-mono text-[11px] font-semibold text-tarum">
          {realtimeStatus === "connected"
            ? "Realtime Aktif"
            : realtimeStatus === "connecting"
              ? "Menghubungkan..."
              : "Mode Lokal"}
        </span>
      </div>

      <div
        ref={listRef}
        aria-live="polite"
        className="mt-3 flex max-h-72 flex-col gap-2.5 overflow-y-auto pr-1"
      >
        {messages.length === 0 ? (
          <div className="kreiya-glass-well rounded-xl p-4 text-center text-xs text-ink-muted">
            Belum ada pesan di ruang order ini. Mulai diskusi dengan mengirim
            pesan pertama.
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderRole === activeRole;
            const isSystem = msg.senderRole === "SYSTEM";
            return (
              <div
                key={msg.id}
                className={[
                  "rounded-xl border p-3 text-xs",
                  isSystem
                    ? "border-hairline bg-subtle/60 text-ink-muted"
                    : isOwn
                      ? "ml-4 border-soga/30 bg-surface text-ink"
                      : "mr-4 border-hairline bg-canvas text-ink",
                ].join(" ")}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-ink">
                    {msg.senderName}
                    <span className="ml-1.5 font-mono text-[10px] font-normal text-ink-muted">
                      ({msg.senderRole === "ARTIST" ? "Kreator" : msg.senderRole === "BUYER" ? "Pembeli" : "Sistem"})
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {msg.createdAtLabel}
                  </span>
                </div>
                <p className="mt-1.5 mb-0 leading-relaxed whitespace-pre-wrap text-ink">
                  {msg.body}
                </p>
              </div>
            );
          })
        )}
      </div>

      {errorText ? (
        <p
          role="alert"
          className="mt-3 mb-0 rounded-control border border-error bg-error-bg px-3 py-2 text-xs font-semibold text-error"
        >
          {errorText}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2">
        <label htmlFor="order-chat-input" className="sr-only">
          Tulis pesan untuk ruang order
        </label>
        <textarea
          id="order-chat-input"
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            activeRole === "ARTIST"
              ? "Kirim catatan progres sebagai kreator..."
              : "Tulis masukan atau pertanyaan sebagai pembeli..."
          }
          className="w-full resize-none rounded-control border border-strong bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-soga focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-ink-muted">
            Kirim sebagai:{" "}
            <strong className="text-ink">
              {activeRole === "ARTIST" ? "Kreator" : "Pembeli"}
            </strong>
          </span>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isSending || draft.trim().length === 0}
          >
            {isSending ? "Mengirim..." : "Kirim Pesan"}
          </Button>
        </div>
      </form>
    </SurfaceCard>
  );
}
