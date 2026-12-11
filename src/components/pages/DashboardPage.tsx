import { Database, ShieldCheck, TrendingUp, UserPlus, Vault, Wrench, MessageSquareText } from "lucide-react"
import { useStore } from "@/store/store"
import { fmtDate, rupiah, TODAY, toDate } from "@/lib/data"
import StatCards from "../StatCards"
import RoomGrid from "../RoomGrid"
import RightFeeds from "../RightFeeds"

export default function DashboardPage() {
  const s = useStore()
  const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(
    toDate(TODAY),
  )
  const dayLabel = weekday.charAt(0).toUpperCase() + weekday.slice(1)

  const onAction = (r: (typeof s.rooms)[number]) => {
    if (r.status === "overdue") s.sendReminder([r.no])
    if (r.status === "verify")
      document
        .getElementById("verifikasi")
        ?.scrollIntoView({ behavior: "smooth", block: "start" })
    if (r.status === "vacant") s.openModal({ type: "checkIn", roomNo: r.no })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[20px] font-bold tracking-tight text-slate-900">
            Master Cockpit
          </h1>
          <p className="text-[12px] sm:text-[12.5px] text-slate-500">
            {dayLabel}, {fmtDate(TODAY)} · Ringkasan operasional, keuangan &amp; penghuni
            secara real-time
          </p>
        </div>
        <p className="text-[11px] sm:text-[11.5px] text-slate-500 flex items-center gap-1.5">
          <span
            className={`size-2 rounded-full ${
              s.isLiveDb ? "bg-[#10B981]" : "bg-amber-500"
            }`}
          />
          {s.property.name} ·{" "}
          {s.isLiveDb
            ? `Live Cloud Sync${s.lastSyncedAt ? ` (${s.lastSyncedAt} WIB)` : ""}`
            : "Sandbox Lokal (Data Contoh)"}
        </p>
      </div>

      {/* Onboarding card for brand-new properties with 0 occupied rooms */}
      {s.stats.occupied === 0 && (
        <section className="rounded-xl border border-[#E2D3C1] bg-gradient-to-r from-[#F6EFE6] to-white p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#5C432C]">
                Properti Baru Siap Beroperasi
              </p>
              <h2 className="font-display text-[16px] font-bold text-[#2B211A]">
                3 Langkah Mulai Operasional {s.property.name}
              </h2>
            </div>
            <span className="self-start rounded-full bg-white border border-[#E2D3C1] px-2.5 py-1 text-[11px] font-semibold text-[#5C432C]">
              {s.rooms.length} Kamar Terdaftar
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => s.navigate("rooms")}
              className="flex items-start gap-3 rounded-lg border border-[#E6E2D8] bg-white p-3 text-left hover:border-[#5C432C] transition-colors"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F6EFE6] text-[#5C432C]">
                <Wrench className="size-4" />
              </span>
              <div>
                <p className="text-[12.5px] font-bold text-[#2B211A]">
                  1. Cek &amp; Atur Tarif Kamar
                </p>
                <p className="text-[11px] text-slate-500">
                  Sesuaikan tarif reguler atau VIP di Denah Kamar.
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => s.openModal({ type: "checkIn" })}
              className="flex items-start gap-3 rounded-lg border border-[#E6E2D8] bg-white p-3 text-left hover:border-[#5C432C] transition-colors"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <UserPlus className="size-4" />
              </span>
              <div>
                <p className="text-[12.5px] font-bold text-[#2B211A]">
                  2. Check-In Penghuni Pertama
                </p>
                <p className="text-[11px] text-slate-500">
                  Input kontak darurat, deposit escrow, dan sewa bulan ke-1.
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => s.navigate("whatsapp")}
              className="flex items-start gap-3 rounded-lg border border-[#E6E2D8] bg-white p-3 text-left hover:border-[#5C432C] transition-colors"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <MessageSquareText className="size-4" />
              </span>
              <div>
                <p className="text-[12.5px] font-bold text-[#2B211A]">
                  3. Atur Template Pengingat WA
                </p>
                <p className="text-[11px] text-slate-500">
                  Sesuaikan pesan H-3, Hari-H, dan kuitansi otomatis.
                </p>
              </div>
            </button>
          </div>
        </section>
      )}

      <StatCards />

      {/* Executive Financial & BaaS Cloud Snapshot Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => s.navigate("finance", "laba")}
          className="flex items-center justify-between rounded-xl border border-[#E6E2D8] bg-white px-4 py-3 text-left hover:border-[#C5A572] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <TrendingUp className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-stone-500">
                Laba Bersih Bulan Ini
              </p>
              <p className="font-display text-[16px] font-bold text-[#2B211A] tabular-nums truncate">
                {rupiah(s.stats.net)}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#5C432C] shrink-0">
            Laba Rugi →
          </span>
        </button>

        <button
          type="button"
          onClick={() => s.navigate("deposits")}
          className="flex items-center justify-between rounded-xl border border-[#E6E2D8] bg-white px-4 py-3 text-left hover:border-[#C5A572] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F6EFE6] text-[#5C432C]">
              <Vault className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-stone-500">
                Deposit Escrow Terkunci
              </p>
              <p className="font-display text-[16px] font-bold text-[#2B211A] tabular-nums truncate">
                {rupiah(s.stats.depositHeld)}{" "}
                <span className="text-[11px] font-normal text-stone-500">
                  ({s.stats.depositCount} unit)
                </span>
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#5C432C] shrink-0">
            Escrow →
          </span>
        </button>

        <button
          type="button"
          onClick={() => s.openModal({ type: "guide" })}
          className="flex items-center justify-between rounded-xl border border-[#E6E2D8] bg-white px-4 py-3 text-left hover:border-[#C5A572] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                s.isLiveDb
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {s.isLiveDb ? (
                <ShieldCheck className="size-4" />
              ) : (
                <Database className="size-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-stone-500">
                Status Cloud &amp; Akses RLS
              </p>
              <p className="font-display text-[14px] font-bold text-[#2B211A] truncate">
                {s.isLiveDb
                  ? `Supabase Live · ${s.isStaff ? "Staf" : "Owner"}`
                  : "Mode Sandbox Lokal"}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#5C432C] shrink-0">
            Detail →
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] items-start gap-4">
        <RoomGrid
          rooms={s.rooms}
          onAction={onAction}
          onOpen={(r) => s.openDrawer(r.no)}
        />
        <div id="verifikasi" className="scroll-mt-24">
          <RightFeeds
            rooms={s.rooms}
            onApprove={s.approvePayment}
            onReject={s.rejectPayment}
          />
        </div>
      </div>
    </div>
  )
}
