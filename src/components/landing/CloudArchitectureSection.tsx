"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Database,
  HardDrive,
  Laptop,
  Lock,
  MessageCircle,
  Radio,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from "lucide-react";

export default function CloudArchitectureSection() {
  return (
    <section
      id="arsitektur"
      className="scroll-mt-24 py-24 bg-[#423020] text-[#FAF8F5] border-b border-stone-800"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C5A572]">
            Infrastruktur Cloud &amp; BaaS
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Arsitektur Multi-Peran Berbasis Supabase PostgreSQL &amp; RLS
          </h2>
          <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
            Bukan sekadar mockup statis. SUPERKOST memisahkan ketat hak akses antar
            peran dan antar properti di level database cloud, sambil tetap
            menyediakan jalur sandbox aman untuk uji coba bebas.
          </p>
        </div>

        {/* 3-Layer Visual BaaS Architecture Diagram */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Layer 1: 3 Peran Pengguna */}
          <div className="rounded-2xl border border-white/10 bg-[#4D3825] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C5A572]">
                Layer 01 · Klien 3 Peran
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-stone-200">
                Tanpa App Penghuni
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Multi-Device Client
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <Laptop className="size-4 text-[#C5A572] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Owner / Manajer Kos</p>
                  <p className="text-stone-400">
                    Kontrol penuh multi-properti, verifikasi mutasi 4 bank, escrow deposit &amp; laba rugi.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <Smartphone className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Penjaga Kos (Mode Staf HP)</p>
                  <p className="text-stone-400">
                    3 tombol besar anti-gaptek: catat tunai, cek kamar kosong &amp; checklist harian.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <MessageCircle className="size-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Penghuni Kos (Cukup WhatsApp)</p>
                  <p className="text-stone-400">
                    Terima tagihan H-3, Hari-H, dan kuitansi lunas tanpa install aplikasi tambahan.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Layer 2: BaaS Security & Realtime */}
          <div className="rounded-2xl border border-[#C5A572]/35 bg-[#4D3825] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C5A572]">
                Layer 02 · Supabase BaaS
              </span>
              <span className="rounded-full bg-emerald-950/70 border border-emerald-700/50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                RLS Terverifikasi
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Auth RBAC, RLS &amp; Realtime Sync
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <Lock className="size-4 text-[#C5A572] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Row-Level Security (25 Tabel)</p>
                  <p className="text-stone-400">
                    Setiap query disaring berdasarkan <code className="font-mono text-stone-200">property_id</code> &amp; role (<code className="font-mono text-stone-200">super_admin</code>, <code className="font-mono text-stone-200">owner</code>, <code className="font-mono text-stone-200">staff</code>). Akun anon hanya mengakses RPC tagihan spesifik.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <Radio className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">PostgreSQL Realtime Channel</p>
                  <p className="text-stone-400">
                    Pembayaran tunai atau tiket kerusakan dari HP penjaga langsung muncul otomatis di dashboard pemilik.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <ShieldCheck className="size-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Audit Trail &amp; Database Trigger</p>
                  <p className="text-stone-400">
                    Tiket servis selesai otomatis mencatat biaya ke Buku Kas; checkout otomatis mengosongkan status kamar.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Layer 3: PostgreSQL Cloud & Private Storage */}
          <div className="rounded-2xl border border-white/10 bg-[#4D3825] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C5A572]">
                Layer 03 · Data &amp; Storage
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-stone-200">
                Persisten Cloud
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              PostgreSQL &amp; Private Storage
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <Database className="size-4 text-[#C5A572] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Skema Relasional Terstruktur</p>
                  <p className="text-stone-400">
                    Multi-properti, kamar, penghuni, tagihan, escrow deposit, pengeluaran, aset AC, dan log outbox WA.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-[#3A291A] p-3 border border-white/5">
                <HardDrive className="size-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Private Storage Buckets</p>
                  <p className="text-stone-400">
                    Bucket privat <code className="font-mono text-stone-200">tenant-documents</code> (KTP) &amp; <code className="font-mono text-stone-200">damage-evidence</code> dengan akses signed URL.
                  </p>
                </div>
              </div>
              <div className="pt-1">
                <Link
                  href="/connection-check"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C5A572]/40 bg-[#C5A572]/15 px-4 py-2.5 text-xs font-semibold text-[#D8B884] hover:bg-[#C5A572]/25 transition-colors"
                >
                  <span>Uji Koneksi Supabase &amp; Query RLS Langsung</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Two Safe Access Paths Explained */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          <div className="rounded-2xl border border-emerald-700/40 bg-[#362719] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/80 border border-emerald-700/50 px-3 py-1 text-[11px] font-bold text-emerald-300">
                Jalur 1 · Live Cloud Workspace (Wajib Login)
              </span>
              <h4 className="font-display text-lg font-bold text-white">
                Simpan Permanen ke Supabase PostgreSQL
              </h4>
              <p className="text-xs text-stone-300 leading-relaxed">
                Gunakan akun demo terdaftar (<b>Owner:</b>{" "}
                <code className="font-mono text-[#D8B884]">maulana@superkost.id</code>{" "}
                atau <b>Staf:</b>{" "}
                <code className="font-mono text-[#D8B884]">darto.staf@superkost.id</code>)
                atau daftar properti baru untuk menguji database live, RLS, upload
                KTP/bukti kerusakan, serta sinkronisasi realtime lintas perangkat.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C5A572] px-5 py-3 text-xs font-bold text-[#2B211A] hover:bg-[#D4B685] transition-colors"
            >
              <span>Masuk ke Live Cloud App</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#362719] p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-950/60 border border-amber-700/40 px-3 py-1 text-[11px] font-bold text-amber-200">
                Jalur 2 · Sandbox Demo (Tanpa Login · 0 Akses DB)
              </span>
              <h4 className="font-display text-lg font-bold text-white">
                Eksplorasi Bebas di Memori Browser (Aman)
              </h4>
              <p className="text-xs text-stone-300 leading-relaxed">
                Cocok untuk peninjauan cepat tanpa akun. Mode Sandbox berjalan 100%
                lokal menggunakan dataset simulasi 30 kamar tanpa pernah menyentuh
                atau mengotori database cloud Supabase.
              </p>
            </div>
            <Link
              href="/app"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-xs font-bold text-white hover:bg-white/15 transition-colors"
            >
              <UserCheck className="size-3.5 text-[#C5A572]" />
              <span>Buka Sandbox Demo (Tanpa Login)</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
