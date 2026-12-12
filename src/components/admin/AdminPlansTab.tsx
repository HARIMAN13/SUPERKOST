import { Plus } from "lucide-react";
import { rupiah } from "@/lib/data";
import type { AdminPlan, AdminPromo } from "@/types/admin";

interface AdminPlansTabProps {
  plans: AdminPlan[];
  planDrafts: Record<string, number>;
  promos: AdminPromo[];
  newPromoCode: string;
  newPromoDesc: string;
  newPromoType: "percent" | "fixed";
  newPromoVal: number;
  onPlanDraftChange: (code: string, val: number) => void;
  onSavePlanPrice: (plan: AdminPlan) => void;
  onNewPromoCodeChange: (val: string) => void;
  onNewPromoDescChange: (val: string) => void;
  onNewPromoTypeChange: (val: "percent" | "fixed") => void;
  onNewPromoValChange: (val: number) => void;
  onAddPromo: () => void;
  onTogglePromoActive: (promo: AdminPromo) => void;
}

export default function AdminPlansTab({
  plans,
  planDrafts,
  promos,
  newPromoCode,
  newPromoDesc,
  newPromoType,
  newPromoVal,
  onPlanDraftChange,
  onSavePlanPrice,
  onNewPromoCodeChange,
  onNewPromoDescChange,
  onNewPromoTypeChange,
  onNewPromoValChange,
  onAddPromo,
  onTogglePromoActive,
}: AdminPlansTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
        <h2 className="font-display text-sm font-bold text-[#2B211A]">
          Katalog Harga Paket SaaS Resmi
        </h2>
        <div className="space-y-3">
          {plans.map((pl) => (
            <div
              key={pl.code}
              className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm text-[#2B211A]">{pl.name}</p>
                  <p className="text-[11px] text-stone-500">
                    Kode: <span className="font-mono">{pl.code}</span> · Siklus{" "}
                    {pl.billingCycleDays} hari
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  Aktif
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={planDrafts[pl.code] ?? pl.priceAmount}
                  onChange={(e) =>
                    onPlanDraftChange(pl.code, Number(e.target.value) || 0)
                  }
                  className="h-9 flex-1 rounded-lg border border-[#E6E2D8] bg-white px-3 font-mono text-xs font-bold text-[#2B211A]"
                />
                <button
                  type="button"
                  onClick={() => onSavePlanPrice(pl)}
                  className="h-9 rounded-lg bg-[#5C432C] px-3 text-xs font-semibold text-white hover:bg-[#483422]"
                >
                  Simpan Harga
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
        <h2 className="font-display text-sm font-bold text-[#2B211A]">
          Kelola Voucher Promo
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <input
            value={newPromoCode}
            onChange={(e) => onNewPromoCodeChange(e.target.value)}
            placeholder="Kode (LAUNCH20)"
            className="h-9 rounded-lg border border-[#E6E2D8] px-3 text-xs uppercase font-mono"
          />
          <select
            value={newPromoType}
            onChange={(e) =>
              onNewPromoTypeChange(e.target.value as "percent" | "fixed")
            }
            className="h-9 rounded-lg border border-[#E6E2D8] px-2 text-xs bg-white"
          >
            <option value="percent">Persen (%)</option>
            <option value="fixed">Potongan (Rp)</option>
          </select>
          <input
            type="number"
            value={newPromoVal}
            onChange={(e) => onNewPromoValChange(Number(e.target.value))}
            className="h-9 rounded-lg border border-[#E6E2D8] px-3 text-xs"
          />
          <button
            type="button"
            onClick={onAddPromo}
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#5C432C] text-xs font-semibold text-white hover:bg-[#483422]"
          >
            <Plus className="size-3.5" /> Tambah
          </button>
        </div>
        <input
          value={newPromoDesc}
          onChange={(e) => onNewPromoDescChange(e.target.value)}
          placeholder="Deskripsi promo (opsional)"
          className="h-9 w-full rounded-lg border border-[#E6E2D8] px-3 text-xs"
        />
        <div className="space-y-2">
          {promos.map((pc) => (
            <div
              key={pc.code}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="font-mono font-bold text-[#2B211A]">
                  {pc.code}{" "}
                  <span className="font-sans font-semibold text-emerald-700">
                    (
                    {pc.discountType === "percent"
                      ? `${pc.discountValue}%`
                      : rupiah(pc.discountValue)}
                    )
                  </span>
                </p>
                <p className="text-[11px] text-stone-500 truncate">
                  {pc.description} · Terpakai {pc.usedCount}/{pc.maxUses}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTogglePromoActive(pc)}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border ${
                  pc.isActive
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-stone-300 bg-white text-stone-500"
                }`}
              >
                {pc.isActive ? "Aktif" : "Nonaktif"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
