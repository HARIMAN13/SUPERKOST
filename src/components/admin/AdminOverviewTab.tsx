import { Building2, CheckCircle2, Sparkles, TrendingUp } from "lucide-react";
import { fmtDate, rupiah } from "@/lib/data";
import {
  SUB_STATUS_BADGE,
  type AdminAuditLog,
  type AdminMetrics,
  type AdminSubAction,
  type AdminSupportTicket,
  type AdminTab,
  type PartnerRow,
} from "@/types/admin";

interface AdminOverviewTabProps {
  metrics: AdminMetrics;
  partners: PartnerRow[];
  tickets: AdminSupportTicket[];
  logs: AdminAuditLog[];
  onSwitchTab: (tab: AdminTab) => void;
  onRunSubAction: (propertyId: string, action: AdminSubAction) => void;
}

export default function AdminOverviewTab({
  metrics,
  partners,
  tickets,
  logs,
  onSwitchTab,
  onRunSubAction,
}: AdminOverviewTabProps) {
  const maxGrowth = Math.max(...metrics.growthSeries.map((g) => g.val), 1);

  return (
    <div className="space-y-4">
      {/* Row 1: 4 Clean Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-stone-500">
              Monthly Recurring Revenue (MRR)
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#F6EFE6] text-[#5C432C]">
              <TrendingUp className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#2B211A] tabular-nums">
            {rupiah(metrics.mrr)}
          </p>
          <p className="mt-1 text-[11px] text-emerald-700 font-medium">
            Proyeksi ARR: <b>{rupiah(metrics.arr)}</b>/thn
          </p>
        </div>

        <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-stone-500">
              Portofolio Mitra &amp; Kamar
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#F6EFE6] text-[#5C432C]">
              <Building2 className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#2B211A] tabular-nums">
            {partners.length} Properti
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            {metrics.uniqueOwners} pemilik · {metrics.totalOcc}/{metrics.totalRooms} kamar (
            {metrics.occRate}% terisi)
          </p>
        </div>

        <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-stone-500">
              Konversi Trial → Berbayar
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
            {metrics.convPct}%
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            {metrics.activeCount} aktif · {metrics.trialCount} trial ·{" "}
            {metrics.pausedOrSuspended} jeda/nonaktif
          </p>
        </div>

        <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-stone-500">
              Radar Onboarding &amp; Tiket
            </span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Sparkles className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-amber-700 tabular-nums">
            {metrics.expiringTrials.length} Trial ≤ 3 Hari
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            {metrics.openSupport} tiket bantuan menunggu respons
          </p>
        </div>
      </div>

      {/* Row 2: MRR Growth Chart + Plan Composition */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4">
        <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#2B211A]">
                Tren Pertumbuhan MRR (6 Bulan Terakhir)
              </h2>
              <p className="text-[11px] text-stone-500">
                Pendapatan langganan berulang properti mitra · periode berjalan Desember 2026
              </p>
            </div>
            <span className="rounded-full bg-[#F6EFE6] px-2.5 py-0.5 text-[10.5px] font-bold text-[#5C432C]">
              ARPU: {rupiah(metrics.arpu)}/bln
            </span>
          </div>
          <div className="grid grid-cols-6 items-end gap-3 h-40 pt-4 border-b border-[#E6E2D8] pb-2">
            {metrics.growthSeries.map((pt, i) => {
              const pct = Math.max(16, Math.round((pt.val / maxGrowth) * 100));
              const isCur = i === metrics.growthSeries.length - 1;
              return (
                <div key={pt.m} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[10px] font-semibold text-stone-500 tabular-nums">
                    {pt.val >= 1_000_000
                      ? `${(pt.val / 1_000_000).toFixed(1)}jt`
                      : `${Math.round(pt.val / 1000)}rb`}
                  </span>
                  <div
                    className={`w-full max-w-[44px] rounded-t-md transition-all ${
                      isCur ? "bg-[#5C432C]" : "bg-[#D8C7AE]"
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                  <span className="text-[11px] font-semibold text-[#2B211A]">{pt.m}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3.5">
          <h2 className="font-display text-sm font-bold text-[#2B211A]">
            Komposisi Paket Langganan Mitra
          </h2>
          <div className="space-y-3 text-xs">
            {[
              {
                label: "Lisensi Tahunan (Rp1,49jt/thn)",
                count: metrics.activeYearly,
                color: "bg-[#5C432C]",
              },
              {
                label: "Lisensi Bulanan (Rp149rb/bln)",
                count: metrics.activeMonthly,
                color: "bg-[#C5A572]",
              },
              {
                label: "Trial Gratis 14 Hari",
                count: metrics.trialCount,
                color: "bg-amber-500",
              },
              {
                label: "Dijeda (Renovasi) / Suspended",
                count: metrics.pausedOrSuspended,
                color: "bg-stone-400",
              },
            ].map((row) => {
              const pct = partners.length ? Math.round((row.count / partners.length) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="font-medium text-stone-700">{row.label}</span>
                    <span className="font-bold text-[#2B211A] tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F3EFE8] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F0ECE4] text-[11px]">
            <div className="rounded-lg bg-[#FAF8F5] p-2.5">
              <p className="text-stone-500">Total Ledger SaaS</p>
              <p className="font-bold text-[#2B211A] text-sm">
                {rupiah(metrics.totalLedgerPaid)}
              </p>
            </div>
            <div className="rounded-lg bg-[#FAF8F5] p-2.5">
              <p className="text-stone-500">Rata-rata Okupansi</p>
              <p className="font-bold text-emerald-700 text-sm">{metrics.occRate}% Terisi</p>
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Live Partners Health Table + Combined Right Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4 items-start">
        <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-2.5">
            <h2 className="font-display text-sm font-bold text-[#2B211A]">
              Kesehatan Properti &amp; Onboarding Mitra
            </h2>
            <button
              type="button"
              onClick={() => onSwitchTab("partners")}
              className="text-xs font-semibold text-[#5C432C] hover:underline"
            >
              Kelola Semua →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6E2D8] text-[10.5px] uppercase text-stone-400">
                  <th className="py-2 pr-3">Properti &amp; Usaha</th>
                  <th className="py-2 pr-3">Okupansi</th>
                  <th className="py-2 pr-3">Paket &amp; Status</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {partners.slice(0, 6).map((p) => {
                  const occ = p.roomCount
                    ? Math.round((p.occupiedCount / p.roomCount) * 100)
                    : 0;
                  return (
                    <tr key={p.propertyId} className="hover:bg-[#FAF8F5]">
                      <td className="py-2.5 pr-3 max-w-[230px]">
                        <p className="font-bold text-[#2B211A] truncate">
                          {p.propertyName}{" "}
                          <span className="font-normal text-[10.5px] text-stone-500">
                            ({p.kosType})
                          </span>
                        </p>
                        <p className="text-[10.5px] text-stone-500 truncate">
                          {p.ownerName} · {p.area}
                        </p>
                        {p.businessDescription && (
                          <p className="text-[10px] text-stone-400 truncate">
                            {p.businessDescription}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <p className="font-semibold text-[#2B211A] tabular-nums">
                          {p.occupiedCount}/{p.roomCount} ({occ}%)
                        </p>
                        <div className="mt-1 h-1.5 w-20 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#5C432C]"
                            style={{ width: `${occ}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SUB_STATUS_BADGE[p.status]}`}
                        >
                          {p.planCode} · {p.status}
                        </span>
                        <p className="mt-0.5 text-[10px] text-stone-400">
                          s.d. {fmtDate(p.currentPeriodEnd)}
                        </p>
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onSwitchTab("partners")}
                          className="rounded-lg border border-[#E6E2D8] px-2.5 py-1 text-[11px] font-semibold text-[#5C432C] hover:bg-[#F6EFE6]"
                        >
                          Kelola
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-2.5">
            <h2 className="font-display text-sm font-bold text-[#2B211A]">
              Radar Trial, Tiket &amp; Aktivitas Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onSwitchTab("support")}
              className="text-xs font-semibold text-[#5C432C] hover:underline"
            >
              Lihat Inbox →
            </button>
          </div>

          {metrics.expiringTrials.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">
                Trial Hampir Habis (≤ 3 Hari)
              </p>
              {metrics.expiringTrials.map((p) => (
                <div
                  key={p.propertyId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#2B211A] truncate">{p.propertyName}</p>
                    <p className="text-[11px] text-stone-600">
                      Habis {fmtDate(p.trialEndsAt)} · {p.roomCount} kmr
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRunSubAction(p.propertyId, "extend_trial")}
                    className="shrink-0 rounded-lg bg-[#5C432C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#483422]"
                  >
                    +7 Hari
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-stone-400">
              Tiket Bantuan Mitra
            </p>
            {tickets.slice(0, 3).map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3 text-xs flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#2B211A] truncate">{t.subject}</p>
                  <p className="text-[11px] text-stone-500">
                    {t.propertyName} · {t.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchTab("support")}
                  className="shrink-0 rounded-full border border-[#E2D3C1] bg-white px-2 py-0.5 text-[10px] font-bold text-[#5C432C]"
                >
                  {t.status === "resolved" ? "Selesai" : "Balas"}
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#F0ECE4]">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-stone-400">
              Log Audit Terakhir
            </p>
            {logs.slice(0, 3).map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between text-[11px] text-stone-600"
              >
                <span className="truncate font-mono">{l.action}</span>
                <span className="shrink-0 text-stone-400">{l.createdAt}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
