import { History, Send } from "lucide-react";
import { fmtDate } from "@/lib/data";
import type { AdminAuditLog, AdminSupportTicket } from "@/types/admin";

interface AdminTicketsTabProps {
  filteredTickets: AdminSupportTicket[];
  logs: AdminAuditLog[];
  ticketFilter: "all" | "open" | "resolved";
  replyDrafts: Record<string, string>;
  onTicketFilterChange: (f: "all" | "open" | "resolved") => void;
  onReplyDraftChange: (ticketId: string, val: string) => void;
  onReplySupport: (ticket: AdminSupportTicket, nextStatus: "in_progress" | "resolved") => void;
}

export default function AdminTicketsTab({
  filteredTickets,
  logs,
  ticketFilter,
  replyDrafts,
  onTicketFilterChange,
  onReplyDraftChange,
  onReplySupport,
}: AdminTicketsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[#2B211A]">
            Inbox Tiket Bantuan Mitra
          </h2>
          <div className="flex gap-1">
            {(["all", "open", "resolved"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onTicketFilterChange(f)}
                className={`rounded-md px-2.5 py-1 text-[10.5px] font-semibold ${
                  ticketFilter === f
                    ? "bg-[#5C432C] text-white"
                    : "bg-[#FAF8F5] text-stone-600"
                }`}
              >
                {f === "all" ? "Semua" : f === "open" ? "Terbuka" : "Selesai"}
              </button>
            ))}
          </div>
        </div>
        {filteredTickets.length === 0 ? (
          <p className="py-8 text-center text-xs text-stone-400">
            Tidak ada tiket pada filter ini.
          </p>
        ) : (
          filteredTickets.map((t) => (
            <div
              key={t.id}
              className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3.5 space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-[#2B211A]">{t.subject}</p>
                  <p className="text-[11px] text-stone-500">
                    {t.propertyName} · {t.category} · {fmtDate(t.createdAt)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    t.status === "resolved"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {t.status}
                </span>
              </div>
              <p className="text-stone-700 leading-relaxed">{t.message}</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Jadwal 14-Day Assisted Onboarding telah dikonfirmasi tim.",
                  "Konfigurasi 4 rekening & WhatsApp siap digunakan.",
                ].map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => onReplyDraftChange(t.id, tpl)}
                    className="rounded-md border border-[#E2D3C1] bg-white px-2 py-0.5 text-[10px] text-[#5C432C] hover:bg-[#F6EFE6]"
                  >
                    + Template Balasan
                  </button>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  value={replyDrafts[t.id] ?? t.adminReply ?? ""}
                  onChange={(e) => onReplyDraftChange(t.id, e.target.value)}
                  placeholder="Tulis balasan resmi tim SUPERKOST..."
                  className="h-8 flex-1 rounded-lg border border-[#E6E2D8] bg-white px-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => onReplySupport(t, "resolved")}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#5C432C] px-3 text-[11px] font-semibold text-white hover:bg-[#483422]"
                >
                  <Send className="size-3" /> Selesaikan
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
        <h2 className="font-display text-sm font-bold text-[#2B211A] flex items-center gap-1.5">
          <History className="size-4 text-[#5C432C]" /> Audit Log Keamanan Platform
        </h2>
        <div className="space-y-2 max-h-[440px] overflow-y-auto">
          {logs.map((l) => (
            <div
              key={l.id}
              className="rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2 text-[11.5px] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-mono font-bold text-[#2B211A] truncate">{l.action}</p>
                <p className="text-stone-500 truncate">
                  {l.actorEmail} ({l.actorRole}) → {l.targetTable}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-stone-400">
                {l.createdAt}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
