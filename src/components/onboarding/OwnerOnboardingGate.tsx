"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  DoorOpen,
  LogOut,
  MapPin,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/store/store";
import type { BillingCycle, KosType } from "@/services/onboarding.service";

export default function OwnerOnboardingGate() {
  const router = useRouter();
  const s = useStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [propertyName, setPropertyName] = useState("");
  const [kosType, setKosType] = useState<KosType>("Campur");
  const [city, setCity] = useState("Surabaya Timur");
  const [address, setAddress] = useState("");
  const [totalRooms, setTotalRooms] = useState(12);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("monthly");
  const [businessDescription, setBusinessDescription] = useState("");

  const [defaultPrice, setDefaultPrice] = useState(1_500_000);
  const [defaultDeposit, setDefaultDeposit] = useState(1_000_000);
  const [bankName, setBankName] = useState("BCA");
  const [bankAccount, setBankAccount] = useState("");
  const [bankHolder, setBankHolder] = useState(s.userProfile?.full_name || "");

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!propertyName.trim()) {
      setErrorMsg("Mohon isi nama rumah kos Anda terlebih dahulu.");
      return;
    }
    if (!address.trim()) {
      setErrorMsg("Mohon lengkapi alamat usaha kos Anda.");
      return;
    }
    if (!businessDescription.trim() || businessDescription.trim().length < 12) {
      setErrorMsg(
        "Mohon jelaskan singkat usaha & kendala kos Anda (minimal 12 karakter).",
      );
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!bankAccount.trim()) {
      setErrorMsg("Masukkan nomor rekening penerima pembayaran sewa.");
      return;
    }

    setBusy(true);
    try {
      const token = supabase
        ? (await supabase.auth.getSession()).data.session?.access_token
        : null;
      if (!token) {
        setErrorMsg("Sesi login tidak ditemukan. Silakan masuk ulang.");
        setBusy(false);
        return;
      }

      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          propertyName,
          kosType,
          city,
          address,
          totalRooms,
          billingCycle,
          businessDescription,
          defaultPrice,
          defaultDeposit,
          bankName,
          bankAccount,
          bankHolder: bankHolder || s.userProfile?.full_name || propertyName,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Gagal menyimpan profil usaha kos.");
        setBusy(false);
        return;
      }

      localStorage.removeItem("sk_pending_property");
      s.refreshSession();
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat menyiapkan properti.");
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#FAF8F5] text-[#2B211A] px-4 py-8 sm:py-12"
      style={{
        backgroundImage:
          "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.16) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.1) 0px, transparent 50%)",
      }}
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <span className="font-display text-2xl font-bold tracking-[-0.04em] text-[#2B211A]">
              SUPERKOST
            </span>
            <span className="ml-1 size-2 rounded-full bg-[#8A623E]" />
          </div>
          <button
            type="button"
            onClick={async () => {
              await s.signOut();
              router.push("/login");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 hover:text-rose-600"
          >
            <LogOut className="size-3.5" /> Keluar ({s.currentUser?.email})
          </button>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] bg-white p-6 sm:p-8 shadow-xl shadow-stone-900/5 space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6EFE6] px-3 py-1 text-[11px] font-bold text-[#5C432C]">
              <Sparkles className="size-3.5 text-[#C5A572]" /> Langkah Awal Pemilik Kos Baru
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#2B211A]">
              Ceritakan Usaha Kos Anda Sebelum Masuk Cockpit
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
              Halo <b>{s.userProfile?.full_name || s.currentUser?.email}</b>, lengkapi detail properti agar SUPERKOST menyiapkan denah kamar, template penagihan, dan uji coba gratis 14 hari secara otomatis.
            </p>
          </div>

          {/* Step progress bar */}
          <div className="flex items-center gap-3 border-y border-[#F0ECE4] py-3 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`flex size-6 items-center justify-center rounded-full font-bold ${
                  step >= 1
                    ? "bg-[#5C432C] text-[#FAF8F5]"
                    : "bg-stone-200 text-stone-600"
                }`}
              >
                {step > 1 ? <CheckCircle2 className="size-3.5" /> : "1"}
              </span>
              <span className="font-semibold text-[#2B211A]">
                1. Profil Usaha Kos
              </span>
            </div>
            <span className="h-0.5 flex-1 bg-[#E6E2D8]" />
            <div className="flex items-center gap-2">
              <span
                className={`flex size-6 items-center justify-center rounded-full font-bold ${
                  step === 2
                    ? "bg-[#5C432C] text-[#FAF8F5]"
                    : "bg-stone-200 text-stone-600"
                }`}
              >
                2
              </span>
              <span
                className={`font-semibold ${
                  step === 2 ? "text-[#2B211A]" : "text-stone-400"
                }`}
              >
                2. Tarif &amp; Rekening Utama
              </span>
            </div>
          </div>

          {(errorMsg || s.dbError) && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {errorMsg || s.dbError}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleNext} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Nama Rumah Kos *
                  </span>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={propertyName}
                      onChange={(e) => setPropertyName(e.target.value)}
                      placeholder="Contoh: Kost Melati Airlangga"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 pr-9 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                    />
                    <Building2 className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Kategori Penghuni Kos *
                  </span>
                  <select
                    value={kosType}
                    onChange={(e) => setKosType(e.target.value as KosType)}
                    className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                  >
                    <option value="Campur">Kos Campur</option>
                    <option value="Putra">Kos Putra</option>
                    <option value="Putri">Kos Putri</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Kota / Area *
                  </span>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Surabaya Timur"
                      className="h-10 w-full rounded-lg border border-stone-300 px-3 pr-9 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                    />
                    <MapPin className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Jumlah Kamar *
                    </span>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={200}
                        required
                        value={totalRooms}
                        onChange={(e) => setTotalRooms(Number(e.target.value) || 1)}
                        className="h-10 w-full rounded-lg border border-stone-300 px-3 pr-8 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                      />
                      <DoorOpen className="size-4 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                      Siklus Sewa
                    </span>
                    <select
                      value={billingCycle}
                      onChange={(e) =>
                        setBillingCycle(e.target.value as BillingCycle)
                      }
                      className="h-10 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs outline-none focus:border-[#5C432C]"
                    >
                      <option value="monthly">Bulanan</option>
                      <option value="quarterly">Per 3 Bulan</option>
                      <option value="yearly">Tahunan</option>
                    </select>
                  </label>
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                  Alamat Lengkap Properti Kos *
                </span>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Mulyorejo Tengah No. 14, Kec. Mulyorejo, Surabaya"
                  className="h-10 w-full rounded-lg border border-stone-300 px-3 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                  Ceritakan Usaha &amp; Kendala Pengelolaan Kos Anda *
                </span>
                <textarea
                  rows={3}
                  required
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Contoh: Kos dekat kampus dengan 12 kamar AC, selama ini mencatat di buku tulis & Excel sehingga penagihan telat dan uang deposit sering selisih."
                  className="w-full rounded-lg border border-stone-300 p-3 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                />
              </label>

              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5C432C] text-sm font-semibold text-[#FAF8F5] hover:bg-[#483422]"
              >
                <span>Lanjut ke Tarif &amp; Rekening</span>
                <ArrowRight className="size-4 text-[#C5A572]" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Tarif Sewa Dasar / Bulan (Rp)
                  </span>
                  <input
                    type="number"
                    min={100000}
                    step={50000}
                    required
                    value={defaultPrice}
                    onChange={(e) => setDefaultPrice(Number(e.target.value) || 0)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Uang Deposit Default (Rp)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    required
                    value={defaultDeposit}
                    onChange={(e) => setDefaultDeposit(Number(e.target.value) || 0)}
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-xs sm:text-sm outline-none focus:border-[#5C432C]"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#2B211A]">
                  <CreditCard className="size-4 text-[#5C432C]" /> Rekening Utama Penerima Pembayaran Sewa (0% Komisi)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold text-stone-600">
                      Bank
                    </span>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs outline-none focus:border-[#5C432C]"
                    >
                      <option value="BCA">BCA</option>
                      <option value="Mandiri">Mandiri</option>
                      <option value="BRI">BRI</option>
                      <option value="BNI">BNI</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold text-stone-600">
                      Nomor Rekening *
                    </span>
                    <input
                      type="text"
                      required
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value)}
                      placeholder="1234567890"
                      className="h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs outline-none focus:border-[#5C432C]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold text-stone-600">
                      Atas Nama *
                    </span>
                    <input
                      type="text"
                      required
                      value={bankHolder}
                      onChange={(e) => setBankHolder(e.target.value)}
                      placeholder="Nama Pemilik Rekening"
                      className="h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs outline-none focus:border-[#5C432C]"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-300 text-xs sm:text-sm font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <ArrowLeft className="size-4" /> Kembali
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex h-11 flex-[1.5] items-center justify-center gap-2 rounded-xl bg-[#5C432C] text-xs sm:text-sm font-semibold text-[#FAF8F5] hover:bg-[#483422] disabled:opacity-50"
                >
                  <span>
                    {busy ? "Menyiapkan Cockpit Kos..." : "Simpan & Buka Cockpit Kos"}
                  </span>
                  <ArrowRight className="size-4 text-[#C5A572]" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
