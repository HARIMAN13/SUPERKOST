import {
  BadgeCheck,
  CalendarClock,
  Wallet,
  Clock,
  Zap,
  Trash2,
  Droplets,
  UserCog,
  ArrowUpRight,
  CheckCheck,
  AirVent,
  Wrench,
  Wifi,
  Activity,
} from "lucide-react"
import type { ReactNode } from "react"
import { rupiah, fmtShort, TODAY, type Room } from "@/lib/data"
import { useStore } from "@/store/store"

function Widget({
  icon,
  title,
  count,
  action,
  children,
}: {
  icon: ReactNode
  title: string
  count?: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-[#E6E2D8] bg-white">
      <div className="flex items-center gap-2 border-b border-[#E6E2D8] px-4 py-3">
        <span className="text-[#5C432C]">{icon}</span>
        <h3 className="font-display text-[13px] font-bold text-[#2B211A]">
          {title}
        </h3>
        {count}
        <div className="ml-auto">{action}</div>
      </div>
      {children}
    </section>
  )
}

function Receipt({ bank }: { bank: string }) {
  return (
    <div className="flex h-[52px] w-[38px] shrink-0 flex-col rounded-md border border-[#E6E2D8] bg-[#FAF8F5] p-1">
      <div className="flex h-2 items-center justify-center rounded-[2px] bg-[#5C432C] text-[5px] font-bold text-[#FAF8F5]">
        {bank}
      </div>
      <div className="mx-auto mt-1 flex size-3 items-center justify-center rounded-full bg-[#10B981]">
        <CheckCheck className="size-2 text-white" strokeWidth={3} />
      </div>
      <div className="mt-1 space-y-[2px]">
        <div className="h-[2px] w-full rounded bg-stone-300" />
        <div className="h-[2px] w-3/4 rounded bg-stone-300" />
        <div className="h-[2px] w-full rounded bg-stone-200" />
      </div>
    </div>
  )
}

const CAT_ICON: Record<string, typeof Zap> = {
  Listrik: Zap,
  Kebersihan: Trash2,
  Air: Droplets,
  Gaji: UserCog,
  "Servis AC": AirVent,
  Perbaikan: Wrench,
  Internet: Wifi,
  Lainnya: Wallet,
}

export default function RightFeeds({
  rooms,
  onApprove,
  onReject,
}: {
  rooms: Room[]
  onApprove: (no: number) => void
  onReject: (no: number) => void
}) {
  const { tenants, expenses, invoices, activities, isLiveDb, isStaff, navigate } = useStore()
  const queue = rooms.filter((r) => r.status === "verify")
  const today = Number(TODAY.slice(8, 10))
  const radar = rooms
    .filter((r) => r.status !== "vacant" && r.tenantId)
    .map((r) => ({ r, t: tenants.find((t) => t.id === r.tenantId)! }))
    .filter(
      ({ r, t }) =>
        t &&
        (r.status === "overdue" ||
          (t.dueDay >= today + 1 && t.dueDay <= today + 3)),
    )
    .slice(0, 3)
    .map(({ r, t }) => {
      const isOverdue = r.status === "overdue"
      const diff = t.dueDay - today
      const h = isOverdue ? `H+${r.overdueDays || 1}` : diff <= 1 ? "H-1" : `H-${diff}`
      const first = t.name.replace("Muhammad ", "").split(" ")[0]
      const due = isOverdue
        ? `${String(t.dueDay).padStart(2, "0")} Des`
        : `${String(t.dueDay).padStart(2, "0")} Jan`
      return {
        room: r.no,
        name: t.name,
        h,
        due,
        isOverdue,
        msg: isOverdue
          ? `Halo Kak ${first}, sewa Kmr ${r.no} jatuh tempo ${due} telah lewat. Mohon segera konfirmasi pembayaran.`
          : `Halo Kak ${first}, pengingat siklus berikutnya Kmr ${r.no} jatuh tempo ${due} 2027...`,
      }
    })
  const inToday = invoices
    .filter((i) => i.status === "paid" && i.paidOn === TODAY)
    .reduce((s, i) => s + i.amount, 0)
  const outToday = expenses
    .filter((e) => e.date === TODAY)
    .reduce((s, e) => s + e.amount, 0)
  const banks = ["BCA", "BRI", "MDR"]

  return (
    <div className="space-y-4">
      <Widget
        icon={<BadgeCheck className="size-4" strokeWidth={2} />}
        title="Antrean Verifikasi Pembayaran"
        count={
          queue.length > 0 && (
            <span className="rounded-full bg-[#F59E0B]/12 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
              {queue.length} Butuh Approval
            </span>
          )
        }
      >
        {queue.length === 0 ? (
          <p className="flex items-center justify-center gap-1.5 px-4 py-6 text-[12px] text-stone-500">
            <CheckCheck className="size-4 text-[#10B981]" /> Semua bukti
            transfer sudah diverifikasi.
          </p>
        ) : (
          <ul className="divide-y divide-[#E6E2D8]">
            {queue.map((r) => {
              const t = tenants.find((x) => x.id === r.tenantId)
              const inv = invoices.find((x) => x.id === r.invoiceId)
              const bankCode =
                t?.bank === "Mandiri"
                  ? "MDR"
                  : t?.bank || banks[r.no % banks.length]
              const uploadedLabel =
                inv?.proof?.uploaded ??
                (r.no % 2 === 0 ? "1 jam lalu" : "12 mnt lalu")
              return (
                <li key={r.no} className="flex gap-3 px-4 py-3">
                  <Receipt bank={bankCode} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-[#2B211A]">
                          {r.tenant}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          Kmr {r.no} · {uploadedLabel}
                        </p>
                      </div>
                      <p className="text-[12.5px] font-bold text-[#2B211A] tabular-nums">
                        {rupiah(r.price)}
                      </p>
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        onClick={() => onReject(r.no)}
                        className="h-7 flex-1 rounded-md border border-[#E6E2D8] text-[11.5px] font-semibold text-stone-600 hover:border-[#F43F5E]/40 hover:text-rose-600"
                      >
                        Tolak
                      </button>
                      <button
                        onClick={() => onApprove(r.no)}
                        className="h-7 flex-[1.6] rounded-md bg-[#10B981] text-[11.5px] font-semibold text-white hover:bg-[#059669]"
                      >
                        Setujui Lunas
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Widget>

      <Widget
        icon={<CalendarClock className="size-4" strokeWidth={2} />}
        title="Radar Jatuh Tempo WhatsApp"
        count={
          <span className="rounded-full bg-[#F6EFE6] px-1.5 py-0.5 text-[10px] font-semibold text-[#5C432C]">
            H-3 s.d. H+
          </span>
        }
      >
        <ul className="divide-y divide-[#E6E2D8]">
          {radar.length === 0 && (
            <li className="px-4 py-5 text-center text-[12px] text-stone-500">
              Tidak ada jatuh tempo atau tunggakan terdekat.
            </li>
          )}
          {radar.map((t) => (
            <li key={t.room} className="px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    t.isOverdue || t.h === "H-1"
                      ? "bg-[#F43F5E]/10 text-rose-600"
                      : "bg-[#F59E0B]/12 text-amber-700"
                  }`}
                >
                  {t.h}
                </span>
                <p className="text-[12px] font-semibold text-[#2B211A]">
                  {t.name}
                </p>
                <p className="text-[11px] text-stone-500">Kmr {t.room}</p>
                <p className="ml-auto text-[11px] text-stone-500">{t.due}</p>
              </div>
              <div className="mt-1.5 rounded-lg rounded-tl-sm bg-[#10B981]/[0.07] px-2.5 py-1.5 text-[11px] leading-snug text-stone-700">
                {t.msg}
              </div>
              <p className="mt-1 flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                <Clock className="size-3" /> Terjadwal via Cron Job · 08:00 WIB
              </p>
            </li>
          ))}
        </ul>
      </Widget>

      {!isStaff && (
        <Widget
          icon={<Wallet className="size-4" strokeWidth={2} />}
          title="Ringkasan Arus Kas Harian"
          action={
            <button
              onClick={() => navigate("finance", "kas")}
              className="flex items-center gap-0.5 text-[11.5px] font-semibold text-[#5C432C] hover:text-[#2B211A]"
            >
              Semua <ArrowUpRight className="size-3.5" />
            </button>
          }
        >
          <div className="grid grid-cols-2 gap-2 px-4 pt-3">
            <div className="rounded-lg bg-[#10B981]/[0.07] px-2.5 py-2">
              <p className="text-[10.5px] text-emerald-700">Masuk hari ini</p>
              <p className="text-[13px] font-bold text-emerald-700 tabular-nums">
                +{rupiah(inToday)}
              </p>
            </div>
            <div className="rounded-lg bg-[#F6EFE6] px-2.5 py-2">
              <p className="text-[10.5px] text-[#5C432C]">Keluar hari ini</p>
              <p className="text-[13px] font-bold text-[#2B211A] tabular-nums">
                -{rupiah(outToday)}
              </p>
            </div>
          </div>
          <ul className="px-4 py-2">
            {expenses
              .slice(0, 4)
              .map(({ id, category: cat, desc: label, date, amount: amt }) => {
                const Icon = CAT_ICON[cat] ?? Wallet
                const time = date === TODAY ? "Hari ini" : fmtShort(date)
                return (
                  <li key={id} className="flex items-center gap-2.5 py-1.5">
                    <span className="flex size-7 items-center justify-center rounded-md border border-[#E6E2D8] text-stone-500">
                      <Icon className="size-3.5" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-[#2B211A]">
                        {label}
                      </p>
                      <p className="text-[10.5px] text-stone-500">
                        {cat} · {time}
                      </p>
                    </div>
                    <p className="text-[12px] font-semibold text-[#2B211A] tabular-nums">
                      -{rupiah(amt)}
                    </p>
                  </li>
                )
              })}
          </ul>
        </Widget>
      )}

      <Widget
        icon={<Activity className="size-4" strokeWidth={2} />}
        title="Aktivitas Cloud Terbaru"
        count={
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
              isLiveDb
                ? "bg-[#10B981]/10 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {isLiveDb ? "Tersinkron" : "Sandbox"}
          </span>
        }
      >
        <ul className="divide-y divide-[#E6E2D8] px-4">
          {activities.length === 0 ? (
            <li className="py-5 text-center text-[12px] text-stone-500">
              Belum ada aktivitas tercatat pada properti ini.
            </li>
          ) : (
            activities.map((a) => (
              <li key={a.id} className="flex items-start gap-2.5 py-2.5">
                <span
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${
                    a.tone === "emerald"
                      ? "bg-[#10B981]"
                      : a.tone === "amber"
                        ? "bg-[#F59E0B]"
                        : a.tone === "rose"
                          ? "bg-[#F43F5E]"
                          : "bg-[#5C432C]"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-[#2B211A]">
                    {a.title}
                  </p>
                  <p className="truncate text-[10.5px] text-stone-500">{a.sub}</p>
                </div>
                <span className="shrink-0 text-[10.5px] text-stone-400">
                  {a.time}
                </span>
              </li>
            ))
          )}
        </ul>
      </Widget>
    </div>
  )
}
