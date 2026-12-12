import { Ban, CalendarPlus, PauseCircle, Search, Users } from "lucide-react";
import { fmtDate } from "@/lib/data";
import {
  SUB_STATUS_BADGE,
  type AdminSubAction,
  type PartnerRow,
  type SubStatus,
} from "@/types/admin";

interface AdminPartnersTabProps {
  partners: PartnerRow[];
  filteredPartners: PartnerRow[];
  q: string;
  statusFilter: "all" | SubStatus;
  onQueryChange: (val: string) => void;
  onStatusFilterChange: (val: "all" | SubStatus) => void;
  onRunSubAction: (propertyId: string, action: AdminSubAction) => void;
}

export default function AdminPartnersTab({
  partners,
  filteredPartners,
  q,
  statusFilter,
  onQueryChange,
  onStatusFilterChange,
  onRunSubAction,
}: AdminPartnersTabProps) {
  return (
    <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "active", "trialing", "paused", "suspended"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onStatusFilterChange(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                statusFilter === st
                  ? "border-[#5C432C] bg-[#5C432C] text-white"
                  : "border-[#E6E2D8] bg-white text-stone-600 hover:bg-[#FAF8F5]"
              }`}
            >
              {st === "all" ? `Semua (${partners.length})` : st.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-xs">
          <Search className="size-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Cari nama kos, pemilik, email..."
            className="h-9 w-full rounded-lg border border-[#E6E2D8] pl-9 pr-3 text-xs outline-none focus:border-[#5C432C]"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filteredPartners.map((p) => {
          const occPct = p.roomCount
            ? Math.round((p.occupiedCount / p.roomCount) * 100)
            : 0;
          return (
            <div
              key={p.propertyId}
              className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5]/60 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-[#2B211A]">
                    {p.propertyName}
                  </h3>
                  <span className="rounded-md bg-[#EAE3D7] px-2 py-0.5 text-[10px] font-semibold text-[#5C432C]">
                    Kos {p.kosType}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SUB_STATUS_BADGE[p.status]}`}
                  >
                    {p.planCode} · {p.status}
                  </span>
                </div>
                <p className="text-xs text-stone-600 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3.5 text-stone-400" /> {p.ownerName} (
                    <span className="font-mono text-[11px]">{p.ownerEmail}</span>)
                  </span>
                  <span>· {p.area}</span>
                  <span>
                    · Okupansi <b>{p.occupiedCount}/{p.roomCount}</b> ({occPct}%)
                  </span>
                  <span>· Berlaku s.d. {fmtDate(p.currentPeriodEnd)}</span>
                </p>
                {p.businessDescription && (
                  <p className="text-[11px] text-stone-500 italic">
                    Catatan usaha: &ldquo;{p.businessDescription}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onRunSubAction(p.propertyId, "extend_trial")}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <CalendarPlus className="size-3.5" /> +7d Trial
                </button>
                <button
                  type="button"
                  onClick={() => onRunSubAction(p.propertyId, "activate_monthly")}
                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  Aktifkan Bulanan
                </button>
                <button
                  type="button"
                  onClick={() => onRunSubAction(p.propertyId, "activate_yearly")}
                  className="rounded-lg bg-[#5C432C] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#483422]"
                >
                  Aktifkan Tahunan
                </button>
                {p.status !== "paused" && (
                  <button
                    type="button"
                    onClick={() => onRunSubAction(p.propertyId, "pause")}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    <PauseCircle className="size-3.5" /> Pause
                  </button>
                )}
                {p.status === "suspended" ? (
                  <button
                    type="button"
                    onClick={() => onRunSubAction(p.propertyId, "unsuspend")}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    Pulihkan
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRunSubAction(p.propertyId, "suspend")}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Ban className="size-3.5" /> Suspend
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
