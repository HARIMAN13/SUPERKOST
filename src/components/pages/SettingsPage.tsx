/* eslint-disable @next/next/no-img-element */
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileDown,
  Landmark,
  LifeBuoy,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useStore } from "@/store/store"
import { fmtDate, rupiah, TODAY } from "@/lib/data"
import {
  Btn,
  Field,
  ModalShell,
  MoneyInput,
  PageHeader,
  SelectBox,
  Tabs,
  inputCls,
} from "../ui"

const VA_PREFIX: Record<string, string> = {
  "VA BCA": "39012026",
  "VA Mandiri": "89022026",
  "VA BRI": "26212026",
  "VA BNI": "88102026",
}

function SandboxQrSvg() {
  const cells = [
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1,
    1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1,
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0,
    1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0,
    0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1,
    1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0,
    1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1,
    1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1,
    1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1,
  ]
  return (
    <svg viewBox="0 0 130 130" className="size-36 rounded-lg bg-white p-2 ring-1 ring-[#E6E2D8]">
      {cells.map((on, idx) => {
        if (!on) return null
        const x = (idx % 13) * 10
        const y = Math.floor(idx / 13) * 10
        return <rect key={idx} x={x} y={y} width="9" height="9" rx="1.5" fill="#2B211A" />
      })}
    </svg>
  )
}

export default function SettingsPage() {
  const s = useStore()
  const [tab, setTab] = useState<"billing" | "property" | "team" | "support">("billing")
  const [checkoutPlan, setCheckoutPlan] = useState<null | "monthly" | "yearly">(null)
  const [payChannel, setPayChannel] = useState<"QRIS Dinamis" | "VA BCA" | "VA Mandiri" | "VA BRI" | "VA BNI">("QRIS Dinamis")
  const [promoInput, setPromoInput] = useState("")
  const [copiedVa, setCopiedVa] = useState(false)

  // Property settings form (synchronized cleanly on property switch / hydration)
  const [propName, setPropName] = useState(s.property.name)
  const [propArea, setPropArea] = useState(s.property.area)
  const [bankInfo, setBankInfo] = useState(s.property.bankInfo)

  useEffect(() => {
    setPropName(s.property.name)
    setPropArea(s.property.area)
    setBankInfo(s.property.bankInfo)
  }, [s.property.name, s.property.area, s.property.bankInfo])

  useEffect(() => {
    if (typeof window === "undefined") return
    const qTab = new URLSearchParams(window.location.search).get("tab")
    if (qTab === "billing" || qTab === "property" || qTab === "team" || qTab === "support") {
      setTab(qTab)
    }
  }, [])

  // Add new branch modal
  const [addingBranch, setAddingBranch] = useState(false)
  const [branchName, setBranchName] = useState("")
  const [branchArea, setBranchArea] = useState("Surabaya Barat")
  const [branchRooms, setBranchRooms] = useState(20)
  const [branchPrice, setBranchPrice] = useState(1_350_000)
  const [branchDeposit, setBranchDeposit] = useState(1_000_000)
  const [branchBank, setBranchBank] = useState("BCA 1234567890 a/n Pengelola Kos")
  const [branchBusy, setBranchBusy] = useState(false)

  // Staff invite form
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState<"staff" | "manager">("staff")

  // Support ticket form
  const [supSubject, setSupSubject] = useState("")
  const [supCategory, setSupCategory] = useState("Billing")
  const [supPriority, setSupPriority] = useState<"normal" | "high" | "urgent">("normal")
  const [supMsg, setSupMsg] = useState("")

  const sub = s.subscription
  const statusBadge = {
    trialing: ["Trial Gratis 14 Hari", "bg-amber-50 text-amber-800 border-amber-200"],
    active: ["Aktif · Unlimited Kamar", "bg-emerald-50 text-emerald-800 border-emerald-200"],
    paused: ["Dijeda (Renovasi)", "bg-stone-100 text-stone-700 border-stone-300"],
    past_due: ["Menunggu Perpanjangan", "bg-rose-50 text-rose-700 border-rose-200"],
    suspended: ["Disuspend Admin HQ", "bg-rose-100 text-rose-900 border-rose-300"],
  }[sub.status]

  const vaNumber = `${VA_PREFIX[payChannel] ?? "39012026"}081299`

  const baseCheckoutPrice = checkoutPlan === "yearly" ? 1_490_000 : 149_000
  const matchedPromo = promoInput.trim()
    ? s.promoCodes.find(
        (p) => p.isActive && p.code.toUpperCase() === promoInput.trim().toUpperCase(),
      )
    : undefined
  const checkoutDiscount = matchedPromo
    ? matchedPromo.discountType === "percent"
      ? Math.round((baseCheckoutPrice * matchedPromo.discountValue) / 100)
      : matchedPromo.discountValue
    : 0
  const finalCheckoutPrice = Math.max(0, baseCheckoutPrice - checkoutDiscount)

  const handleCheckoutComplete = () => {
    if (!checkoutPlan) return
    const invId = s.upgradeSubscription(
      checkoutPlan,
      `${payChannel} (Sandbox Gateway)`,
      promoInput.trim() || undefined,
    )
    setCheckoutPlan(null)
    setPromoInput("")
    s.openModal({
      type: "doc",
      doc: { kind: "saasInvoice", saasInvoiceId: invId },
    })
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumb="Pengaturan Bisnis & Langganan SaaS"
        title="Langganan Platform, Cabang Properti, Tim & Bantuan"
        actions={
          <Btn onClick={() => setAddingBranch(true)}>
            <Plus className="size-4" /> Tambah Cabang Kos Baru
          </Btn>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { k: "billing", label: "Langganan & Billing SaaS" },
            { k: "property", label: "Properti & Multi-Rekening" },
            { k: "team", label: "Tim & Undang Staf", n: s.propertyMembers.length },
            { k: "support", label: "Bantuan SUPERKOST HQ", n: s.supportTickets.length },
          ]}
        />
      </div>

      {tab === "billing" && (
        <div className="space-y-4">
          <section className="rounded-xl border border-[#E2D3C1] bg-gradient-to-r from-[#F6EFE6] to-white p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadge[1]}`}>
                    {statusBadge[0]}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5C432C] ring-1 ring-[#E2D3C1]">
                    0% Komisi Omzet · Unlimited Kamar
                  </span>
                </div>
                <h2 className="font-display text-[18px] font-bold text-[#2B211A]">
                  {sub.planCode === "yearly"
                    ? "Lisensi 1 Tahun Penuh — SUPERKOST Pro"
                    : sub.planCode === "monthly"
                      ? "Lisensi Bulanan — SUPERKOST Pro"
                      : "Masa Uji Coba Gratis 14 Hari"}
                </h2>
                <p className="text-[12px] text-stone-600">
                  Properti: <b>{s.property.name}</b> · Berlaku hingga{" "}
                  <b>{fmtDate(sub.currentPeriodEnd || TODAY)}</b>
                  {sub.paymentMethod ? ` · Metode: ${sub.paymentMethod}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {sub.planCode !== "trial" && sub.status !== "suspended" && (
                  <Btn variant="secondary" onClick={s.togglePauseSubscription}>
                    {sub.status === "paused" ? (
                      <>
                        <PlayCircle className="size-4 text-emerald-700" /> Aktifkan Kembali
                      </>
                    ) : (
                      <>
                        <PauseCircle className="size-4 text-amber-700" /> Pause Plan (Renovasi)
                      </>
                    )}
                  </Btn>
                )}
                {sub.status === "suspended" ? (
                  <Btn variant="danger" onClick={() => setTab("support")}>
                    <AlertTriangle className="size-4" /> Hubungi Pengelola HQ
                  </Btn>
                ) : (
                  <Btn onClick={() => setCheckoutPlan("yearly")}>
                    <Sparkles className="size-4 text-[#C5A572]" />{" "}
                    {sub.planCode === "trial" ? "Aktivasi Paket Berbayar" : "Perpanjang / Ganti Paket"}
                  </Btn>
                )}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E6E2D8] bg-white p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Model 1 · Fleksibel
                  </span>
                  {sub.planCode === "monthly" && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Paket Aktif
                    </span>
                  )}
                </div>
                <h3 className="mt-1 font-display text-[18px] font-bold text-[#2B211A]">
                  Lisensi Bulanan
                </h3>
                <p className="mt-2 font-display text-[26px] font-extrabold text-[#2B211A] tabular-nums">
                  Rp149.000{" "}
                  <span className="text-[12px] font-normal text-stone-500">
                    / properti / bulan
                  </span>
                </p>
                <ul className="mt-4 space-y-2 border-t border-[#E6E2D8] pt-3 text-[12px] text-stone-600">
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-[#5C432C]" /> Unlimited kamar &amp; 0% komisi omzet
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-[#5C432C]" /> Full BaaS Supabase Cloud, RLS &amp; Realtime
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-[#5C432C]" /> Opsi Pause Plan saat properti direnovasi
                  </li>
                </ul>
              </div>
              <Btn
                variant="secondary"
                className="mt-5 w-full"
                onClick={() => setCheckoutPlan("monthly")}
              >
                <CreditCard className="size-4" /> Bayar Bulanan (Sandbox Gateway)
              </Btn>
            </div>

            <div className="rounded-xl border border-[#5C432C] bg-[#423020] p-5 text-[#FAF8F5] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#C5A572]">
                    Model 2 · Hemat 2 Bulan
                  </span>
                  <span className="rounded-full bg-[#C5A572]/20 px-2 py-0.5 text-[10px] font-bold text-[#D8B884]">
                    {sub.planCode === "yearly" ? "Paket Aktif" : "Rekomendasi"}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-[18px] font-bold text-white">
                  Lisensi 1 Tahun Penuh
                </h3>
                <p className="mt-2 font-display text-[26px] font-extrabold text-[#C5A572] tabular-nums">
                  Rp1.490.000{" "}
                  <span className="text-[12px] font-normal text-stone-400">
                    / properti / tahun
                  </span>
                </p>
                <ul className="mt-4 space-y-2 border-t border-white/10 pt-3 text-[12px] text-stone-300">
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-[#C5A572]" /> Hemat langsung Rp298.000 (setara Rp124rb/bln)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-[#C5A572]" /> 14-Day Assisted Onboarding &amp; migrasi Excel
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-3.5 text-[#C5A572]" /> Re-training staf penjaga baru gratis kapan saja
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan("yearly")}
                className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#C5A572] text-[12.5px] font-bold text-[#2B211A] hover:bg-[#D4B685] transition-colors"
              >
                <Wallet className="size-4" /> Bayar Tahunan (Sandbox Gateway)
              </button>
            </div>
          </div>

          <section className="overflow-hidden rounded-xl border border-[#E6E2D8] bg-white">
            <div className="flex items-center justify-between border-b border-[#E6E2D8] px-4 py-3">
              <h3 className="font-display text-[14px] font-bold text-[#2B211A]">
                Riwayat Pembayaran Langganan SaaS
              </h3>
              <span className="text-[11px] text-stone-500">
                {s.saasInvoices.length} transaksi tercatat
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-[12.5px]">
                <thead className="bg-[#F3EFE8] border-b border-[#E6E2D8] text-left text-[10.5px] font-semibold uppercase tracking-[0.08em] text-stone-600">
                  <tr>
                    <th className="px-4 py-2.5">No. Invoice</th>
                    <th className="py-2.5 pr-3">Paket</th>
                    <th className="py-2.5 pr-3">Tanggal</th>
                    <th className="py-2.5 pr-3">Metode</th>
                    <th className="py-2.5 pr-3 text-right">Nominal</th>
                    <th className="px-4 py-2.5 text-right">Dokumen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2D8]">
                  {s.saasInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[12px] text-stone-500">
                        Belum ada invoice langganan berbayar (masih dalam Trial Gratis 14 Hari). Klik tombol Bayar di atas untuk menguji alur checkout Sandbox Gateway.
                      </td>
                    </tr>
                  ) : (
                    s.saasInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono font-semibold text-[#2B211A]">
                          {inv.id}
                        </td>
                        <td className="py-2.5 pr-3">
                          {inv.planCode === "yearly" ? "Lisensi Tahunan" : "Lisensi Bulanan"}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">{fmtDate(inv.paidAt)}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{inv.paymentMethod}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-emerald-700 tabular-nums">
                          {rupiah(inv.amount)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              s.openModal({
                                type: "doc",
                                doc: { kind: "saasInvoice", saasInvoiceId: inv.id },
                              })
                            }
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E6E2D8] px-2.5 text-[11.5px] font-semibold text-slate-700 hover:bg-white"
                          >
                            <FileDown className="size-3.5" /> Cetak PDF
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === "property" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
          <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#E6E2D8] pb-3">
              <Building2 className="size-5 text-[#5C432C]" />
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#2B211A]">
                  Profil Properti &amp; Rekening Pembayaran Sewa
                </h2>
                <p className="text-[11.5px] text-slate-500">
                  Rekening di bawah otomatis tampil di portal bayar penghuni (/pay) &amp; pesan WhatsApp
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <Field label="Nama Rumah Kost">
                <input
                  value={propName}
                  onChange={(e) => setPropName(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Kota / Wilayah">
                <input
                  value={propArea}
                  onChange={(e) => setPropArea(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field
                label="Daftar Rekening Tujuan Transfer (Mendukung Multi-Bank: BCA, Mandiri, BRI, BNI)"
                hint="Pisahkan dengan tanda titik tengah atau koma jika menggunakan hingga 4 rekening bank."
              >
                <textarea
                  rows={3}
                  value={bankInfo}
                  onChange={(e) => setBankInfo(e.target.value)}
                  className="w-full rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 text-[12.5px] text-[#2B211A] outline-none focus:border-[#5C432C] focus:ring-3 focus:ring-[#5C432C]/15"
                />
              </Field>
            </div>

            <div className="flex justify-end pt-2">
              <Btn
                onClick={() =>
                  s.updatePropertySettings({
                    name: propName.trim() || s.property.name,
                    area: propArea.trim() || s.property.area,
                    bankInfo: bankInfo.trim() || s.property.bankInfo,
                  })
                }
              >
                <CheckCircle2 className="size-4" /> Simpan Pengaturan Properti
              </Btn>
            </div>
          </section>

          <section className="rounded-xl border border-[#E2D3C1] bg-[#F6EFE6] p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-xl border border-[#E2D3C1]">
                <img
                  src="/images/kost-exterior.jpg"
                  alt={s.property.name}
                  className="h-36 w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded-md bg-[#2B211A]/85 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#FAF8F5]">
                  {s.property.name} · {s.property.area}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5C432C] ring-1 ring-[#E2D3C1]">
                Multi-Property Switcher · {s.propertySummaries.length} Cabang Aktif
              </span>
              <h3 className="font-display text-[17px] font-bold text-[#2B211A]">
                Kelola Banyak Lokasi Kos dari Satu Akun
              </h3>
              <p className="text-[12px] leading-relaxed text-[#5C432C]/90">
                Tambah cabang properti kos baru langsung dari cockpit tanpa registrasi
                ulang. Setiap properti terisolasi aman oleh Row-Level Security
                PostgreSQL.
              </p>
              <ul className="space-y-1.5 pt-2 text-[12px] text-[#2B211A]">
                {s.propertySummaries.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 ring-1 ring-[#E2D3C1]"
                  >
                    <span className="font-semibold">
                      {p.name}{" "}
                      <span className="font-normal text-stone-500">({p.rooms} Kamar)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => s.switchProperty(p.id)}
                      className="text-[11px] font-bold text-[#5C432C] hover:underline"
                    >
                      {p.id === s.propId ? "Sedang Dibuka" : "Buka →"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <Btn onClick={() => setAddingBranch(true)} className="w-full">
              <Plus className="size-4" /> Tambah Cabang Properti Kos Baru
            </Btn>
          </section>
        </div>
      )}

      {tab === "team" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E6E2D8] pb-3">
                <Users className="size-5 text-[#5C432C]" />
                <h2 className="font-display text-[15px] font-bold text-[#2B211A]">
                  Anggota Pengelola {s.property.name}
                </h2>
              </div>
              <ul className="divide-y divide-[#E6E2D8]">
                {s.propertyMembers.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-[#2B211A]">{m.name}</p>
                      <p className="truncate text-[11px] text-slate-500 font-mono">
                        {m.email ||
                          (m.role === "owner"
                            ? s.currentUser?.email || "Owner Properti"
                            : "Akun Staf Properti")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          m.role === "owner"
                            ? "bg-[#5C432C] text-[#FAF8F5]"
                            : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        }`}
                      >
                        {m.role === "owner"
                          ? "Owner / Manajer"
                          : m.role === "manager"
                            ? "Manajer Operasional"
                            : "Staf Penjaga"}
                      </span>
                      {m.role !== "owner" && (
                        <button
                          type="button"
                          onClick={() => s.removePropertyMember(m.id)}
                          title="Cabut akses anggota"
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E6E2D8] pb-3">
                <UserPlus className="size-5 text-[#5C432C]" />
                <h2 className="font-display text-[15px] font-bold text-[#2B211A]">
                  Undang Penjaga Kos / Manajer Baru
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_1fr] gap-2.5">
                <Field label="Email Staf (Opsional)">
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="penjaga@gmail.com"
                    className={inputCls}
                  />
                </Field>
                <Field label="Peran Akses (RBAC)">
                  <SelectBox
                    value={inviteRole}
                    onChange={(v) => setInviteRole(v === "manager" ? "manager" : "staff")}
                  >
                    <option value="staff">Staf Penjaga (Mode HP)</option>
                    <option value="manager">Manajer Operasional</option>
                  </SelectBox>
                </Field>
              </div>
              <Btn
                onClick={() => {
                  s.createStaffInvite(inviteEmail, inviteRole)
                  setInviteEmail("")
                }}
              >
                <UserPlus className="size-4" /> Buat Kode &amp; Link Undangan (/join)
              </Btn>

              {s.staffInvites.length > 0 && (
                <div className="border-t border-[#E6E2D8] pt-3 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Riwayat Undangan ({s.staffInvites.length})
                  </p>
                  <ul className="space-y-1.5">
                    {s.staffInvites.map((inv) => {
                      const joinUrl =
                        typeof window !== "undefined"
                          ? `${window.location.origin}/join?code=${inv.inviteCode}`
                          : `/join?code=${inv.inviteCode}`
                      return (
                        <li
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2 text-[11.5px]"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#2B211A]">
                              {inv.inviteCode}
                            </span>{" "}
                            · <span className="text-stone-600">{inv.invitedEmail}</span>{" "}
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#5C432C]">
                              {inv.status}
                            </span>
                          </div>
                          {inv.status === "pending" && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  void navigator.clipboard?.writeText(joinUrl)
                                  s.notify(`Link undangan /join?code=${inv.inviteCode} disalin`)
                                }}
                                className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-semibold text-[#5C432C] ring-1 ring-[#E6E2D8]"
                              >
                                <Copy className="size-3" /> Salin Link
                              </button>
                              <button
                                type="button"
                                onClick={() => s.revokeStaffInvite(inv.id)}
                                className="rounded px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                Cabut
                              </button>
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </section>
          </div>

          <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 border-b border-[#E6E2D8] pb-3">
              <ShieldCheck className="size-5 text-emerald-700" />
              <h2 className="font-display text-[15px] font-bold text-[#2B211A]">
                Matriks Hak Akses (RBAC &amp; PostgreSQL RLS)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[12px]">
              <div className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2.5">
                <span>Denah, Check-In, Tunai &amp; Checklist</span>
                <span className="font-semibold text-emerald-700">Owner + Staf</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2.5">
                <span>Deposit Escrow &amp; Laba Rugi</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#5C432C]">
                  <Lock className="size-3" /> Khusus Owner
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2.5">
                <span>Aktivasi Langganan SaaS</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#5C432C]">
                  <Lock className="size-3" /> Admin HQ / RPC
                </span>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === "support" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-4">
          <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 border-b border-[#E6E2D8] pb-3">
              <LifeBuoy className="size-5 text-[#5C432C]" />
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#2B211A]">
                  Kirim Tiket Bantuan ke Pengelola SUPERKOST HQ
                </h2>
                <p className="text-[11.5px] text-slate-500">
                  Terhubung langsung ke inbox Super Admin (/admin) untuk billing, migrasi data, atau kendala teknis
                </p>
              </div>
            </div>
            <Field label="Subjek Bantuan">
              <input
                value={supSubject}
                onChange={(e) => setSupSubject(e.target.value)}
                placeholder="Mis. Minta perpanjang trial 7 hari atau migrasi data Excel"
                className={inputCls}
              />
            </Field>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Kategori">
                <SelectBox value={supCategory} onChange={setSupCategory}>
                  <option>Billing</option>
                  <option>Onboarding</option>
                  <option>Teknis</option>
                  <option>Data &amp; RLS</option>
                </SelectBox>
              </Field>
              <Field label="Prioritas">
                <SelectBox
                  value={supPriority}
                  onChange={(v) =>
                    setSupPriority(
                      v === "urgent" ? "urgent" : v === "high" ? "high" : "normal",
                    )
                  }
                >
                  <option value="normal">Normal</option>
                  <option value="high">Tinggi</option>
                  <option value="urgent">Mendesak (Urgent)</option>
                </SelectBox>
              </Field>
            </div>
            <Field label="Detail Pesan">
              <textarea
                rows={4}
                value={supMsg}
                onChange={(e) => setSupMsg(e.target.value)}
                placeholder="Jelaskan kebutuhan atau kendala pada properti kos Anda..."
                className="w-full rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 text-[12.5px] outline-none focus:border-[#5C432C]"
              />
            </Field>
            <Btn
              disabled={!supSubject.trim() || !supMsg.trim()}
              onClick={() => {
                s.submitSupportTicket({
                  subject: supSubject,
                  category: supCategory,
                  message: supMsg,
                  priority: supPriority,
                })
                setSupSubject("")
                setSupMsg("")
              }}
            >
              <Send className="size-4" /> Kirim Tiket ke Tim SUPERKOST
            </Btn>
          </section>

          <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-3">
              <h2 className="font-display text-[15px] font-bold text-[#2B211A]">
                Riwayat Tiket Bantuan Properti Ini
              </h2>
              <span className="text-[11px] text-stone-500">
                {s.supportTickets.length} tiket
              </span>
            </div>
            {s.supportTickets.length === 0 ? (
              <p className="py-10 text-center text-[12px] text-stone-500">
                Belum ada tiket bantuan yang dikirim. Gunakan formulir di sebelah kiri jika butuh bantuan tim SUPERKOST.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {s.supportTickets.map((t) => (
                  <li
                    key={t.id}
                    className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-bold text-[#2B211A]">{t.subject}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          t.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800"
                            : t.status === "in_progress"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-stone-200 text-stone-700"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500">
                      {t.category} · Prioritas {t.priority} · {fmtDate(t.createdAt)}
                    </p>
                    <p className="text-[12px] text-stone-700">{t.message}</p>
                    {t.adminReply && (
                      <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11.5px] text-emerald-900">
                        <b>Balasan Admin SUPERKOST:</b> {t.adminReply}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* SaaS Sandbox Payment Gateway Modal */}
      {checkoutPlan && (
        <ModalShell
          title="Pembayaran Langganan SaaS (Sandbox Gateway)"
          subtitle={`Upgrade ${s.property.name} ke ${checkoutPlan === "yearly" ? "Lisensi Tahunan" : "Lisensi Bulanan"}`}
          icon={<Landmark className="size-[18px]" />}
          onClose={() => setCheckoutPlan(null)}
          width={560}
          footer={
            <>
              <Btn variant="secondary" onClick={() => setCheckoutPlan(null)}>
                Batal
              </Btn>
              <Btn variant="success" onClick={handleCheckoutComplete}>
                <CheckCircle2 className="size-4" /> Simulasikan Pembayaran Berhasil (Trigger Webhook)
              </Btn>
            </>
          }
        >
          <div className="space-y-4 p-5 text-[12.5px]">
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
              <b>Mode Sandbox Payment Gateway:</b> Alur pembayaran identik dengan Midtrans/Xendit (QRIS Dinamis &amp; Virtual Account), berjalan tanpa pendebetan uang asli.
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <Tag className="size-3.5 text-[#5C432C]" /> Kode Promo / Voucher (Opsional)
              </p>
              <div className="flex items-center gap-2">
                <input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Coba: UNAIR2026 atau EARLYBIRD50"
                  className={inputCls}
                />
                {matchedPromo && (
                  <span className="shrink-0 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700">
                    -{rupiah(checkoutDiscount)}
                  </span>
                )}
              </div>
              {promoInput.trim() && !matchedPromo && (
                <p className="mt-1 text-[11px] text-stone-400">
                  Kode tidak ditemukan atau tidak aktif.
                </p>
              )}
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Pilih Kanal Pembayaran
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(["QRIS Dinamis", "VA BCA", "VA Mandiri", "VA BRI", "VA BNI"] as const).map(
                  (ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setPayChannel(ch)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 px-2 text-[12px] font-semibold transition-colors ${
                        payChannel === ch
                          ? "border-[#5C432C] bg-[#F6EFE6] text-[#5C432C]"
                          : "border-[#E6E2D8] bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {ch === "QRIS Dinamis" ? (
                        <QrCode className="size-3.5" />
                      ) : (
                        <Landmark className="size-3.5" />
                      )}
                      {ch}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 flex flex-col sm:flex-row items-center gap-4">
              {payChannel === "QRIS Dinamis" ? (
                <>
                  <SandboxQrSvg />
                  <div className="space-y-1 text-center sm:text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C432C]">
                      QRIS Dinamis · Berlaku 15:00
                    </p>
                    <p className="font-display text-[22px] font-bold text-[#2B211A] tabular-nums">
                      {rupiah(finalCheckoutPrice)}
                    </p>
                    {checkoutDiscount > 0 && (
                      <p className="text-[11px] text-emerald-700 font-semibold">
                        Harga normal {rupiah(baseCheckoutPrice)} · Hemat {rupiah(checkoutDiscount)}
                      </p>
                    )}
                    <p className="text-[11.5px] text-slate-500">
                      Mendukung BCA Mobile, Livin&apos; Mandiri, BRImo, GoPay, OVO, Dana &amp; ShopeePay.
                    </p>
                  </div>
                </>
              ) : (
                <div className="w-full space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-semibold text-stone-500">
                      Nomor Virtual Account ({payChannel})
                    </span>
                    <span className="font-bold text-[#2B211A] tabular-nums">
                      {rupiah(finalCheckoutPrice)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-[#E6E2D8] bg-white px-3 py-2.5">
                    <span className="font-mono text-[16px] font-bold tracking-wider text-[#2B211A]">
                      {vaNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(vaNumber)
                        setCopiedVa(true)
                        window.setTimeout(() => setCopiedVa(false), 1500)
                      }}
                      className="inline-flex items-center gap-1 rounded bg-[#F6EFE6] px-2 py-1 text-[11px] font-semibold text-[#5C432C]"
                    >
                      {copiedVa ? <Check className="size-3" /> : <Copy className="size-3" />}
                      {copiedVa ? "Disalin" : "Salin VA"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </ModalShell>
      )}

      {/* Add New Property Branch Modal */}
      {addingBranch && (
        <ModalShell
          title="Tambah Cabang Properti Kos Baru"
          subtitle="Membuat cabang, denah kamar otomatis, AC unit, aturan WA & langganan trial"
          icon={<Building2 className="size-[18px]" />}
          onClose={() => setAddingBranch(false)}
          width={520}
          footer={
            <>
              <Btn variant="secondary" onClick={() => setAddingBranch(false)}>
                Batal
              </Btn>
              <Btn
                disabled={!branchName.trim() || branchBusy}
                onClick={async () => {
                  setBranchBusy(true)
                  const ok = await s.createPropertyBranch({
                    name: branchName,
                    area: branchArea,
                    totalRooms: branchRooms,
                    defaultPrice: branchPrice,
                    defaultDeposit: branchDeposit,
                    bankInfo: branchBank,
                  })
                  setBranchBusy(false)
                  if (ok) {
                    setAddingBranch(false)
                    setBranchName("")
                  }
                }}
              >
                {branchBusy ? "Menyiapkan Cabang..." : "Buat Cabang & Buka Dashboard"}
              </Btn>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-5">
            <Field label="Nama Cabang Kost" className="sm:col-span-2">
              <input
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Contoh: Kost Ketintang Indah"
                className={inputCls}
              />
            </Field>
            <Field label="Kota / Wilayah">
              <input
                value={branchArea}
                onChange={(e) => setBranchArea(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Jumlah Kamar">
              <input
                type="number"
                min={1}
                max={200}
                value={branchRooms}
                onChange={(e) => setBranchRooms(Number(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="Tarif Sewa Standar / Bln">
              <MoneyInput value={branchPrice} onChange={setBranchPrice} />
            </Field>
            <Field label="Uang Deposit Standar">
              <MoneyInput value={branchDeposit} onChange={setBranchDeposit} />
            </Field>
            <Field label="Rekening Tujuan Transfer" className="sm:col-span-2">
              <input
                value={branchBank}
                onChange={(e) => setBranchBank(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
        </ModalShell>
      )}
    </div>
  )
}
