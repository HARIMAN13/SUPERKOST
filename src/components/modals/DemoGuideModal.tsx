import {
  BookOpen,
  Check,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
  LayoutGrid,
  MessageSquareText,
  Receipt,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Vault,
} from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { useStore } from "@/store/store"
import { Btn, ModalShell } from "../ui"

const CREDENTIALS = [
  {
    role: "Owner / Manajer Kos",
    email: "maulana@superkost.id",
    pass: "Superkost2026!",
    desc: "Akses penuh properti: Denah, Verifikasi Transfer, Deposit Escrow, Keuangan & Pengaturan.",
  },
  {
    role: "Penjaga Kost (Staf / Pak Darto)",
    email: "darto.staf@superkost.id",
    pass: "Superkost2026!",
    desc: "Mode kasir HP: Catat pembayaran tunai, cek kamar kosong, checklist shift & lapor rusak.",
  },
  {
    role: "Pengelola Platform (Admin HQ)",
    email: "admin@superkost.id",
    pass: "Superkost2026!",
    desc: "Back-Office PT SUPERKOST (/admin): pantau MRR/ARR, kelola trial/suspend mitra, voucher & tiket bantuan.",
  },
]

const COLOR_LEGEND = [
  {
    dot: "bg-[#10B981]",
    label: "Hijau — Terisi & Lunas",
    desc: "Sewa bulan berjalan sudah diverifikasi lunas.",
  },
  {
    dot: "bg-[#F59E0B]",
    label: "Kuning — Verifikasi Transfer",
    desc: "Penghuni sudah unggah bukti transfer; tunggu approval.",
  },
  {
    dot: "bg-[#F43F5E]",
    label: "Merah — Menunggak",
    desc: "Melewati tanggal jatuh tempo; siap kirim pengingat WA.",
  },
  {
    dot: "bg-stone-300",
    label: "Abu-abu — Kosong Siap Huni",
    desc: "Klik kartu kamar untuk proses Check-In penghuni baru.",
  },
]

const STEPS = [
  {
    icon: LayoutGrid,
    title: "1. Denah Kamar & Check-In",
    desc: "Klik kamar terisi untuk membuka RoomDrawer (profil, inventaris, riwayat), atau klik kamar kosong (110 / 305) untuk simulasi Check-In.",
    go: "rooms" as const,
  },
  {
    icon: Receipt,
    title: "2. Verifikasi Bukti Transfer",
    desc: "Buka menu Tagihan & Invoice, pilih kamar berstatus Kuning (105 / 209), periksa foto mutasi, lalu klik Setujui Lunas.",
    go: "billing" as const,
  },
  {
    icon: Vault,
    title: "3. Checkout & Escrow Deposit",
    desc: "Buka Rekonsiliasi Deposit lalu klik Proses Clearance pada salah satu kamar untuk menguji kalkulator potongan kerusakan & Berita Acara PDF.",
    go: "deposits" as const,
  },
  {
    icon: MessageSquareText,
    title: "4. Mode Staf & Simulasi WA",
    desc: "Coba tombol besar di Checklist Staf (Pak Darto) atau edit aturan jadwal H-3/H-0/H+1 di pusat WhatsApp Gateway.",
    go: "whatsapp" as const,
  },
]

export default function DemoGuideModal({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [copied, setCopied] = useState<string | null>(null)

  const copy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text)
    setCopied(key)
    window.setTimeout(() => setCopied(null), 1500)
  }

  return (
    <ModalShell
      title="Panduan Uji Coba & Status Sistem SUPERKOST"
      subtitle="Ringkasan alur evaluasi aplikasi, akun demo Supabase, dan mode operasional"
      icon={<BookOpen className="size-[18px]" />}
      onClose={onClose}
      width={720}
      footer={
        <>
          {!s.isLiveDb && (
            <Btn
              variant="secondary"
              onClick={() => {
                s.resetDemo()
                onClose()
              }}
            >
              <RefreshCw className="size-3.5" /> Reset Data Demo
            </Btn>
          )}
          <Link
            href="/connection-check"
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-[12px] font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <ShieldCheck className="size-3.5" /> Cek Koneksi &amp; RLS
          </Link>
          <Link
            href="/login"
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2D3C1] bg-[#F6EFE6] px-3.5 text-[12.5px] font-semibold text-[#5C432C] hover:bg-[#ECE5D8]"
          >
            <KeyRound className="size-3.5" />{" "}
            {s.isLiveDb ? "Ganti Akun Login" : "Login ke Live DB"}
          </Link>
          <Btn onClick={onClose}>Mengerti, Lanjutkan</Btn>
        </>
      }
    >
      <div className="space-y-4 p-5 text-[12.5px]">
        {/* Connection status banner */}
        <div
          className={`flex items-start gap-3 rounded-xl border p-3.5 ${
            s.isLiveDb
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-amber-200 bg-amber-50/70"
          }`}
        >
          <span
            className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${
              s.isLiveDb
                ? "bg-emerald-600 text-white"
                : "bg-amber-600 text-white"
            }`}
          >
            <Database className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[13px] font-bold text-[#2B211A]">
              {s.isLiveDb
                ? `Terhubung ke Live Database Supabase (${s.currentUser?.email})`
                : "Saat ini aktif: Mode Demo Interaktif (Data Contoh Lokal)"}
            </p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-stone-600">
              {s.isLiveDb
                ? "Seluruh perubahan (Check-In, Approve Bayar, Checkout Deposit, Pengeluaran, Tiket, Checklist) disimpan langsung ke database PostgreSQL Supabase dengan isolasi Row-Level Security (RLS)."
                : "Mode Sandbox berjalan 100% lokal di browser agar aman dicoba tanpa menyentuh database cloud. Untuk menguji penyimpanan permanen ke PostgreSQL Supabase, masuk melalui halaman Login."}
            </p>
            <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="rounded-lg bg-white/80 px-2.5 py-1.5 ring-1 ring-stone-200/70">
                <p className="text-stone-400">Status DB</p>
                <p className="font-bold text-[#2B211A]">
                  {s.isLiveDb ? "Live PostgreSQL" : "Sandbox Lokal"}
                </p>
              </div>
              <div className="rounded-lg bg-white/80 px-2.5 py-1.5 ring-1 ring-stone-200/70">
                <p className="text-stone-400">Role Aktif</p>
                <p className="font-bold text-[#2B211A]">
                  {s.isStaff ? "Staf Penjaga" : "Owner / Manajer"}
                </p>
              </div>
              <div className="rounded-lg bg-white/80 px-2.5 py-1.5 ring-1 ring-stone-200/70">
                <p className="text-stone-400">Properti RLS</p>
                <p className="font-bold text-[#2B211A]">
                  {s.propertySummaries.length} Properti
                </p>
              </div>
              <div className="rounded-lg bg-white/80 px-2.5 py-1.5 ring-1 ring-stone-200/70">
                <p className="text-stone-400">Sinkronisasi</p>
                <p className="font-bold text-[#2B211A]">
                  {s.lastSyncedAt ? `${s.lastSyncedAt} WIB` : "Lokal"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Demo credentials */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            <UserCheck className="size-3.5 text-[#5C432C]" /> Akun Demo Terdaftar (Database Supabase)
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {CREDENTIALS.map((c) => (
              <div
                key={c.email}
                className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3"
              >
                <p className="text-[12px] font-bold text-[#2B211A]">{c.role}</p>
                <p className="mt-0.5 text-[11px] text-stone-500">{c.desc}</p>
                <div className="mt-2 space-y-1 text-[11.5px]">
                  <div className="flex items-center justify-between rounded-md bg-white px-2.5 py-1 ring-1 ring-[#E6E2D8]">
                    <span className="font-mono text-stone-700">{c.email}</span>
                    <button
                      type="button"
                      onClick={() => copy(c.email, c.email)}
                      className="text-[#5C432C] hover:text-[#2B211A]"
                      title="Salin email"
                    >
                      {copied === c.email ? (
                        <Check className="size-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="flex items-center justify-between rounded-md bg-white px-2.5 py-1 ring-1 ring-[#E6E2D8]">
                    <span className="font-mono text-stone-700">{c.pass}</span>
                    <button
                      type="button"
                      onClick={() => copy(c.pass, `${c.email}-pw`)}
                      className="text-[#5C432C] hover:text-[#2B211A]"
                      title="Salin kata sandi"
                    >
                      {copied === `${c.email}-pw` ? (
                        <Check className="size-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4 color legend */}
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Arti 4 Warna Status Denah Kamar
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {COLOR_LEGEND.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-2.5 rounded-lg border border-[#E6E2D8] bg-white px-3 py-2"
              >
                <span className={`mt-1 size-2.5 shrink-0 rounded-full ${item.dot}`} />
                <div>
                  <p className="text-[12px] font-semibold text-[#2B211A]">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-stone-500">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4 quick test flows */}
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            4 Alur Utama yang Dapat Langsung Diuji
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {STEPS.map((st) => (
              <button
                key={st.title}
                type="button"
                onClick={() => {
                  s.navigate(st.go)
                  onClose()
                }}
                className="flex items-start gap-2.5 rounded-xl border border-[#E6E2D8] bg-white p-3 text-left hover:border-[#C5A572] hover:bg-[#FAF8F5] transition-colors"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#F6EFE6] text-[#5C432C]">
                  <st.icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between text-[12px] font-bold text-[#2B211A]">
                    <span>{st.title}</span>
                    <ExternalLink className="size-3 text-stone-400" />
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-stone-500">
                    {st.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* External Portals & Promo Codes */}
        <div className="rounded-xl border border-[#E2D3C1] bg-[#FAF8F5] p-3.5 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C432C]">
            Akses Cepat Portal Eksternal &amp; Voucher Demo
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2B211A] px-2.5 py-1.5 text-[11px] font-semibold text-[#E6C99B] hover:bg-[#423020]"
            >
              SUPERKOST HQ (/admin) <ExternalLink className="size-3" />
            </Link>
            <Link
              href="/pay"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6E2D8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#5C432C] hover:bg-[#F6EFE6]"
            >
              Portal Bayar Penghuni (/pay) <ExternalLink className="size-3" />
            </Link>
            <Link
              href="/join?code=SK-DEMO26"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6E2D8] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#5C432C] hover:bg-[#F6EFE6]"
            >
              Gabung Staf (/join?code=SK-DEMO26) <ExternalLink className="size-3" />
            </Link>
          </div>
          <p className="text-[11px] text-stone-600">
            Kode promo aktif saat upgrade paket di Pengaturan: <code className="font-mono font-bold text-[#2B211A]">UNAIR2026</code> (diskon 20%) atau <code className="font-mono font-bold text-[#2B211A]">EARLYBIRD50</code> (potongan Rp50.000).
          </p>
        </div>

        {/* Sandbox disclaimer */}
        <div className="flex items-start gap-2 rounded-lg bg-[#F3EFE8] px-3 py-2.5 text-[11.5px] text-stone-600">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#5C432C]" />
          <p>
            <b>Catatan Gateway WhatsApp:</b> Pengiriman pesan WhatsApp otomatis
            (Fonnte API) berjalan pada <b>Mode Simulasi / Sandbox</b> agar tidak
            mengirim tagihan sungguhan ke nomor pribadi selama masa pengujian.
            Arsitektur Edge Function &amp; Cron tersedia lengkap di repositori.
          </p>
        </div>
      </div>
    </ModalShell>
  )
}
