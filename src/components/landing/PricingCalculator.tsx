"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Calculator, ArrowRight } from "lucide-react";
import { rupiah } from "@/lib/data";

export default function PricingCalculator() {
  const [rooms, setRooms] = useState(30);
  const [avgRent, setAvgRent] = useState(1500000);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");

  const monthlyTurnover = rooms * avgRent;
  const potentialLatePayment = monthlyTurnover * 0.15;
  const timeSavedHours = Math.round(rooms * 0.7);

  return (
    <section id="kalkulator" className="scroll-mt-24 py-24 bg-[#F3F0EA] border-b border-stone-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5C432C]">
            Valuasi &amp; Lisensi
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#2B211A]">
            Investasi Terukur untuk Efisiensi Properti
          </h2>
          <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
            Biaya berlangganan Superkost setara dengan kurang dari 10% tarif sewa
            satu kamar per bulan.
          </p>
        </div>

        {/* Interactive ROI Calculator Card */}
        <div className="mt-12 mx-auto max-w-4xl rounded-2xl border border-stone-300/80 bg-[#FAF8F5] p-6 sm:p-9 shadow-sm">
          <div className="flex items-center gap-2.5 mb-7 pb-4 border-b border-stone-200">
            <Calculator className="size-5 text-[#5C432C]" />
            <h3 className="font-display text-lg font-bold text-[#2B211A]">
              Simulasi Efisiensi &amp; Arus Kas Properti Anda
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 items-center">
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-xs font-semibold text-stone-700 mb-2.5">
                  <span>Kapasitas Unit Kamar:</span>
                  <span className="text-[#2B211A] font-bold text-sm">
                    {rooms} Kamar
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="160"
                  step="1"
                  value={rooms}
                  onChange={(e) => setRooms(Number(e.target.value))}
                  className="w-full accent-[#5C432C] cursor-pointer h-1.5 bg-stone-300 rounded-lg"
                />
                <div className="flex justify-between text-[11px] text-stone-500 mt-1.5">
                  <span>5 Kamar</span>
                  <span>80 Kamar</span>
                  <span>160 Kamar</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-stone-700 mb-2.5">
                  <span>Rata-Rata Tarif Sewa / Kamar:</span>
                  <span className="text-[#2B211A] font-bold text-sm">
                    {rupiah(avgRent)} / bln
                  </span>
                </div>
                <input
                  type="range"
                  min="500000"
                  max="3500000"
                  step="100000"
                  value={avgRent}
                  onChange={(e) => setAvgRent(Number(e.target.value))}
                  className="w-full accent-[#5C432C] cursor-pointer h-1.5 bg-stone-300 rounded-lg"
                />
                <div className="flex justify-between text-[11px] text-stone-500 mt-1.5">
                  <span>Rp500rb</span>
                  <span>Rp2 Jt</span>
                  <span>Rp3.5 Jt</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#423020] text-[#FAF8F5] p-6 space-y-4 border border-white/10">
              <div>
                <p className="text-[11px] text-stone-400 font-medium uppercase tracking-wider">
                  Estimasi Omzet Sewa Bulanan
                </p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#FAF8F5] mt-1">
                  {rupiah(monthlyTurnover)}
                </p>
              </div>

              <div className="border-t border-white/10 pt-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-400">
                    Potensi piutang macet terlindungi:
                  </span>
                  <span className="font-semibold text-[#C5A572]">
                    ~{rupiah(potentialLatePayment)} / bln
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-400">
                    Efisiensi waktu administrasi:
                  </span>
                  <span className="font-semibold text-stone-200">
                    ~{timeSavedHours} Jam / bln
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pricing Cards Section */}
        <div id="harga" className="scroll-mt-24 mt-16 text-center max-w-xl mx-auto mb-10 space-y-2">
          <div className="inline-flex rounded-xl border border-stone-300/80 bg-[#ECE8E0] p-1">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${billingCycle === "monthly"
                ? "bg-[#5C432C] text-[#FAF8F5] shadow-2xs"
                : "text-stone-600 hover:text-[#2B211A]"
                }`}
            >
              Lisensi Bulanan
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all flex items-center gap-2 ${billingCycle === "yearly"
                ? "bg-[#5C432C] text-[#FAF8F5] shadow-2xs"
                : "text-stone-600 hover:text-[#2B211A]"
                }`}
            >
              <span>Tahunan</span>
              <span className={`text-[10px] font-medium ${billingCycle === "yearly" ? "text-[#C5A572]" : "text-emerald-700"}`}>
                Hemat 2 Bulan
              </span>
            </button>
          </div>
          <p className="text-[11.5px] text-stone-500">
            {billingCycle === "yearly"
              ? "Paket Tahunan aktif: setara Rp124.167/bln (hemat Rp298.000/tahun) · Unlimited kamar & 0% komisi."
              : "Paket Bulanan aktif: Rp149.000/properti/bln tanpa komitmen jangka panjang · Unlimited kamar & 0% komisi."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Paket Bulanan */}
          <div
            className={`rounded-2xl border p-7 sm:p-9 flex flex-col justify-between transition-all ${
              billingCycle === "monthly"
                ? "border-[#5C432C] ring-2 ring-[#5C432C] bg-white shadow-xl"
                : "border-stone-300/90 bg-[#FAF8F5] shadow-2xs opacity-90"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-stone-500">
                  Paket Fleksibel
                </p>
                {billingCycle === "monthly" && (
                  <span className="rounded-full bg-[#F6EFE6] px-2.5 py-0.5 text-[10px] font-bold text-[#5C432C]">
                    Pilihan Aktif
                  </span>
                )}
              </div>
              <h4 className="font-display text-2xl font-bold text-[#2B211A] mt-1.5">
                Lisensi Bulanan
              </h4>
              <p className="text-xs text-stone-500 mt-1">
                Berlangganan per bulan tanpa komitmen jangka panjang.
              </p>

              <div className="mt-6 flex items-baseline">
                <span className="font-display text-4xl font-bold text-[#2B211A]">
                  Rp149.000
                </span>
                <span className="ml-2 text-xs text-stone-500 font-medium">
                  / properti / bulan
                </span>
              </div>

              <ul className="mt-7 space-y-3.5 text-xs sm:text-[13px] text-stone-700 border-t border-stone-200 pt-6">
                {[
                  "Unlimited Kamar per properti (0% komisi omzet)",
                  "Cloud Database PostgreSQL + Row-Level Security (RLS)",
                  "WhatsApp Auto-Billing Engine (siap hubung Fonnte API)",
                  "Visual Denah Kamar 4 Warna multi-lantai & Mode Staf HP",
                  "Buku Besar Deposit Ledger & cetak Berita Acara PDF",
                  "14-Day Assisted Onboarding di lokasi untuk staf awam",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <Check className="size-4 text-[#5C432C] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/register"
              className={`mt-8 block w-full rounded-xl py-3.5 text-center text-xs font-bold transition-colors ${
                billingCycle === "monthly"
                  ? "bg-[#5C432C] text-[#FAF8F5] hover:bg-[#483422]"
                  : "border border-stone-300 bg-white text-[#2B211A] hover:bg-stone-100"
              }`}
            >
              Pilih Lisensi Bulanan
            </Link>
          </div>

          {/* Paket Tahunan */}
          <div
            className={`rounded-2xl border bg-[#423020] text-[#FAF8F5] p-7 sm:p-9 relative flex flex-col justify-between transition-all ${
              billingCycle === "yearly"
                ? "border-[#C5A572] ring-2 ring-[#C5A572] shadow-2xl"
                : "border-white/10 shadow-xl opacity-90"
            }`}
          >
            <div className="absolute -top-3.5 right-6 rounded-full border border-[#D4B483]/40 bg-[#5C432C] px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#FAF8F5]">
              {billingCycle === "yearly" ? "Pilihan Aktif · Hemat 2 Bln" : "Rekomendasi Eksekutif"}
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#C5A572]">
                Lisensi Tahunan
              </p>
              <h4 className="font-display text-2xl font-bold text-white mt-1.5">
                Lisensi 1 Tahun Penuh
              </h4>
              <p className="text-xs text-stone-400 mt-1">
                Setara Rp124.167/bln — bayar 10 bulan untuk 12 bulan penuh.
              </p>

              <div className="mt-6 flex items-baseline">
                <span className="font-display text-4xl font-bold text-[#C5A572]">
                  Rp1.490.000
                </span>
                <span className="ml-2 text-xs text-stone-400 font-medium">
                  / properti / tahun
                </span>
              </div>

              <ul className="mt-7 space-y-3.5 text-xs sm:text-[13px] text-stone-300 border-t border-stone-800 pt-6">
                {[
                  "Unlimited Kamar & seluruh modul tanpa batasan fitur",
                  "Penghematan langsung Rp298.000 per tahun + 0% komisi",
                  "14-Day Assisted Onboarding & migrasi data Excel/buku tulis",
                  "Re-training staf penjaga baru gratis tanpa biaya tambahan",
                  "Laporan ROI penagihan bulanan & dukungan prioritas",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <Check className="size-4 text-[#C5A572] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/register"
              className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C5A572] py-3.5 text-center text-xs font-bold text-[#2B211A] hover:bg-[#D4B685] transition-colors"
            >
              <span>Mulai Lisensi Tahunan (14 Hari Gratis)</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
