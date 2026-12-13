/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  Building2,
  User,
  Phone,
  Mail,
  DoorOpen,
  MapPin,
  AlertCircle,
  MailCheck,
  Eye,
  EyeOff,
  CreditCard,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import BrandLogo from "@/components/BrandLogo";
import type { BillingCycle, KosType, OnboardingPayload } from "@/services/onboarding.service";

export default function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    propertyName: "",
    kosType: "Campur" as KosType,
    city: "Surabaya Timur",
    address: "",
    totalRooms: 20,
    billingCycle: "monthly" as BillingCycle,
    businessDescription: "",
    defaultPrice: 1_500_000,
    defaultDeposit: 1_000_000,
    bankName: "BCA",
    bankAccount: "",
    bankHolder: "",
    agreed: true,
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (step === 1) {
      if (!formData.fullName.trim() || !formData.phone.trim() || !formData.email.trim() || !formData.password) {
        setErrorMessage("Mohon lengkapi seluruh data profil pemilik pada langkah 1.");
        return;
      }
      const cleanDigits = formData.phone.replace(/\D/g, "");
      if (cleanDigits.length < 10) {
        setErrorMessage("Nomor WhatsApp aktif minimal 10 digit.");
        return;
      }
      if (formData.password.length < 6) {
        setErrorMessage("Kata sandi minimal 6 karakter.");
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setErrorMessage("Konfirmasi kata sandi tidak cocok.");
        return;
      }
      if (!formData.bankHolder.trim()) {
        setFormData((prev) => ({ ...prev, bankHolder: prev.fullName.trim() }));
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!formData.propertyName.trim() || !formData.city.trim() || !formData.address.trim()) {
        setErrorMessage("Mohon lengkapi nama kos, kota, dan alamat lengkap properti.");
        return;
      }
      if (!formData.businessDescription.trim() || formData.businessDescription.trim().length < 12) {
        setErrorMessage(
          "Mohon jelaskan singkat usaha kos & kendala operasional Anda (minimal 12 karakter).",
        );
        return;
      }
      setStep(3);
      return;
    }

    if (!formData.bankAccount.trim()) {
      setErrorMessage("Mohon isi nomor rekening utama penerima sewa kos.");
      return;
    }

    setIsLoading(true);

    if (!supabase) {
      setTimeout(() => {
        setIsLoading(false);
        router.push("/app");
      }, 400);
      return;
    }

    const onboardingPayload: OnboardingPayload = {
      propertyName: formData.propertyName.trim(),
      kosType: formData.kosType,
      city: formData.city.trim(),
      address: formData.address.trim(),
      totalRooms: Math.min(200, Math.max(1, Number(formData.totalRooms) || 10)),
      billingCycle: formData.billingCycle,
      businessDescription: formData.businessDescription.trim(),
      defaultPrice: Math.max(100_000, Number(formData.defaultPrice) || 1_200_000),
      defaultDeposit: Math.max(0, Number(formData.defaultDeposit) || 0),
      bankName: formData.bankName,
      bankAccount: formData.bankAccount.trim(),
      bankHolder: (formData.bankHolder || formData.fullName).trim(),
    };

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          emailRedirectTo:
            typeof window !== "undefined" ? `${window.location.origin}/app` : undefined,
          data: {
            full_name: formData.fullName.trim(),
            phone: formData.phone.trim(),
            role: "owner",
            onboarding_payload: onboardingPayload,
          },
        },
      });

      if (authError) {
        setErrorMessage(authError.message);
        setIsLoading(false);
        return;
      }

      localStorage.setItem(
        "sk_pending_property",
        JSON.stringify({
          ...onboardingPayload,
          userId: authData.user?.id ?? "",
        }),
      );

      // Jika session langsung ada (email confirm OFF) -> provisioning terpusat lewat API server
      if (authData.session?.access_token) {
        const res = await fetch("/api/onboarding/complete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authData.session.access_token}`,
          },
          body: JSON.stringify(onboardingPayload),
        });
        const apiData = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !apiData.ok) {
          setErrorMessage(
            apiData.error || "Akun terbuat, tetapi gagal menyiapkan data kos.",
          );
          setIsLoading(false);
          return;
        }
        localStorage.removeItem("sk_pending_property");
        router.push("/app");
        return;
      }

      setRegistrationSuccess(formData.email.trim());
      setIsLoading(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Pendaftaran gagal diproses.";
      setErrorMessage(msg);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#FAF8F5]">
      {/* Left Visual Architecture Showcase Panel */}
      <aside className="hidden lg:flex relative flex-col justify-between overflow-hidden bg-[#2B211A] p-10 xl:p-12 text-[#FAF8F5]">
        <img
          src="/images/kost-exterior.jpg"
          alt="Arsitektur Properti Kos Modern SUPERKOST"
          className="absolute inset-0 size-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2B211A] via-[#2B211A]/75 to-[#423020]/55" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center">
            <span className="font-display text-2xl font-bold tracking-[-0.04em] text-white">
              SUPERKOST
            </span>
            <span className="ml-1 size-2 rounded-full bg-[#C5A572]" />
          </Link>
          <span className="rounded-full border border-[#C5A572]/40 bg-[#423020]/80 px-3 py-1 text-[11px] font-semibold text-[#E6C99B]">
            Trial Gratis 14 Hari
          </span>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="space-y-2.5">
            <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight">
              Siapkan Sistem Kos Profesional dalam 3 Langkah.
            </h1>
            <p className="text-sm leading-relaxed text-stone-300">
              Ceritakan profil usaha kos Anda agar denah kamar, tarif dasar, rekening pembayaran, jadwal AC, dan template WhatsApp langsung siap pakai begitu akun aktif.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <p className="font-display text-base font-extrabold text-[#C5A572]">
                Rp149rb / bln
              </p>
              <p className="text-[11px] text-stone-300">Unlimited kamar · 0% komisi</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <p className="font-display text-base font-extrabold text-[#C5A572]">
                Onboarding 14 Hari
              </p>
              <p className="text-[11px] text-stone-300">Pendampingan migrasi Excel</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#423020]/85 p-4 backdrop-blur-md">
            <img
              src="/images/avatar-staff-3.jpg"
              alt="Pak Darto"
              className="size-11 shrink-0 rounded-full object-cover ring-2 ring-[#C5A572]/60"
            />
            <div className="min-w-0">
              <p className="text-xs italic leading-relaxed text-stone-200">
                &ldquo;Mode Kasir Staf di HP cuma ada 3 tombol besar. Saya langsung bisa pakai hari pertama.&rdquo;
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#E6C99B]">
                Pak Darto · Koordinator Lapangan Kost
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Registration Panel */}
      <div className="flex flex-col justify-center py-8 px-4 sm:px-8 lg:px-10">
        <div className="sm:mx-auto sm:w-full sm:max-w-lg">
          <div className="text-center mb-4">
            <Link
              href="/"
              className="text-xs font-semibold text-stone-600 hover:text-[#2B211A] transition-colors inline-flex items-center gap-1"
            >
              ← Kembali ke Beranda SUPERKOST
            </Link>
          </div>

          <div className="text-center">
            <BrandLogo size="lg" className="justify-center" />
            <h2 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-[#2B211A]">
              Daftar Akun Pemilik Kos Baru
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-500">
              Uji coba gratis 14 hari penuh · Akses seluruh modul operasional.
            </p>
          </div>

          {/* 3-Step indicator */}
          {!registrationSuccess && (
            <div className="mt-5 flex items-center justify-center gap-2 text-[11.5px]">
              {[
                { n: 1, label: "Profil Pemilik" },
                { n: 2, label: "Usaha Kos" },
                { n: 3, label: "Tarif & Bank" },
              ].map((sItem, idx) => (
                <div key={sItem.n} className="flex items-center gap-2">
                  <span
                    className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${
                      step >= sItem.n
                        ? "bg-[#5C432C] text-[#FAF8F5]"
                        : "bg-stone-200 text-stone-600"
                    }`}
                  >
                    {sItem.n}
                  </span>
                  <span
                    className={`font-semibold ${
                      step >= sItem.n ? "text-[#2B211A]" : "text-stone-400"
                    }`}
                  >
                    {sItem.label}
                  </span>
                  {idx < 2 && <span className="w-5 h-0.5 bg-stone-200" />}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 sm:mx-auto sm:w-full sm:max-w-lg">
          {registrationSuccess ? (
            <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-stone-900/5 sm:rounded-2xl border border-stone-200/90 animate-fade-in text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 mb-4 ring-8 ring-emerald-50/50">
                <MailCheck className="size-7" />
              </div>
              <h3 className="text-lg font-bold text-[#2B211A]">
                Pendaftaran Berhasil!
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
                Tautan aktivasi akun telah dikirimkan ke{" "}
                <strong className="text-[#2B211A] font-semibold">
                  {registrationSuccess}
                </strong>
                . Silakan konfirmasi email Anda lalu masuk via halaman Login — profil usaha kos Anda sudah kami siapkan otomatis.
              </p>
              <div className="mt-6 pt-4 border-t border-stone-100 flex flex-col gap-2">
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center rounded-xl bg-[#5C432C] py-2.5 text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-sm hover:bg-[#483422] transition-colors"
                >
                  Buka Halaman Login
                </Link>
                <span className="text-[11px] text-stone-400">
                  Periksa juga folder Spam jika email belum terlihat di kotak masuk.
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-white py-7 px-6 sm:px-8 shadow-xl shadow-stone-900/5 sm:rounded-2xl border border-stone-200/90 animate-fade-in">
              <form onSubmit={handleNext} className="space-y-4">
                {errorMessage && (
                  <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                    <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {step === 1 && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                        Nama Lengkap Pemilik / Pengelola *
                      </label>
                      <div className="relative">
                        <input
                          name="fullName"
                          type="text"
                          required
                          value={formData.fullName}
                          onChange={handleChange}
                          placeholder="Contoh: H. Hendra Wijaya"
                          className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-9 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                        />
                        <User className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Nomor WhatsApp Aktif *
                        </label>
                        <div className="relative">
                          <input
                            name="phone"
                            type="tel"
                            required
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="081234567890"
                            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-9 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C]"
                          />
                          <Phone className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Alamat Email *
                        </label>
                        <div className="relative">
                          <input
                            name="email"
                            type="email"
                            required
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="nama@email.com"
                            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-9 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C]"
                          />
                          <Mail className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Buat Kata Sandi *
                        </label>
                        <div className="relative">
                          <input
                            name="password"
                            type={showPass ? "text" : "password"}
                            required
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Minimal 6 karakter"
                            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-9 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass(!showPass)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                            aria-label="Tampilkan kata sandi"
                          >
                            {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Konfirmasi Kata Sandi *
                        </label>
                        <div className="relative">
                          <input
                            name="confirmPassword"
                            type={showConfirmPass ? "text" : "password"}
                            required
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder="Ulangi kata sandi"
                            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-9 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPass(!showConfirmPass)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                            aria-label="Tampilkan konfirmasi kata sandi"
                          >
                            {showConfirmPass ? (
                              <EyeOff className="size-4" />
                            ) : (
                              <Eye className="size-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#5C432C] py-3 text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-sm hover:bg-[#483422] transition-all"
                    >
                      <span>Lanjut: Jelaskan Usaha Kos</span>
                      <ArrowRight className="size-4 text-[#C5A572]" />
                    </button>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Nama Rumah Kos Pertama *
                        </label>
                        <div className="relative">
                          <input
                            name="propertyName"
                            type="text"
                            required
                            value={formData.propertyName}
                            onChange={handleChange}
                            placeholder="Contoh: Kost Melati Airlangga"
                            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-9 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
                          />
                          <Building2 className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Kategori Penghuni Kos *
                        </label>
                        <select
                          name="kosType"
                          value={formData.kosType}
                          onChange={handleChange}
                          className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
                        >
                          <option value="Campur">Kos Campur</option>
                          <option value="Putra">Kos Putra</option>
                          <option value="Putri">Kos Putri</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Kota / Area *
                        </label>
                        <div className="relative">
                          <input
                            name="city"
                            type="text"
                            required
                            value={formData.city}
                            onChange={handleChange}
                            placeholder="Surabaya Timur"
                            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-9 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
                          />
                          <MapPin className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                            Total Kamar *
                          </label>
                          <div className="relative">
                            <input
                              name="totalRooms"
                              type="number"
                              min="1"
                              max="200"
                              required
                              value={formData.totalRooms}
                              onChange={handleChange}
                              className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 pr-8 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
                            />
                            <DoorOpen className="size-4 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                            Siklus Bayar
                          </label>
                          <select
                            name="billingCycle"
                            value={formData.billingCycle}
                            onChange={handleChange}
                            className="h-10 w-full rounded-lg border border-stone-300 bg-white px-2 text-xs text-[#2B211A] outline-none focus:border-[#5C432C]"
                          >
                            <option value="monthly">Bulanan</option>
                            <option value="quarterly">Per 3 Bulan</option>
                            <option value="yearly">Tahunan</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                        Alamat Lengkap Properti *
                      </label>
                      <input
                        name="address"
                        type="text"
                        required
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="Jl. Mulyorejo Tengah No. 14, Kec. Mulyorejo, Surabaya"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                        Jelaskan Usaha &amp; Kendala Operasional Kos Anda *
                      </label>
                      <textarea
                        name="businessDescription"
                        rows={3}
                        required
                        value={formData.businessDescription}
                        onChange={handleChange}
                        placeholder="Contoh: Mengelola 20 kamar dekat kampus, selama ini masih pakai buku & WhatsApp sehingga penagihan telat dan uang deposit sering selisih."
                        className="w-full rounded-lg border border-stone-300 bg-white p-3 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C]"
                      />
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="flex-1 flex items-center justify-center gap-1 rounded-xl border border-stone-300 py-2.5 text-xs sm:text-sm font-semibold text-stone-700 hover:bg-stone-50"
                      >
                        <ArrowLeft className="size-4" />
                        <span>Kembali</span>
                      </button>
                      <button
                        type="submit"
                        className="flex-[1.5] flex items-center justify-center gap-1.5 rounded-xl bg-[#5C432C] py-2.5 text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-sm hover:bg-[#483422]"
                      >
                        <span>Lanjut: Tarif &amp; Rekening</span>
                        <ArrowRight className="size-4 text-[#C5A572]" />
                      </button>
                    </div>
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Tarif Sewa Dasar / Bulan (Rp)
                        </label>
                        <input
                          name="defaultPrice"
                          type="number"
                          min="100000"
                          step="50000"
                          required
                          value={formData.defaultPrice}
                          onChange={handleChange}
                          className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Uang Deposit Default (Rp)
                        </label>
                        <input
                          name="defaultDeposit"
                          type="number"
                          min="0"
                          step="50000"
                          required
                          value={formData.defaultDeposit}
                          onChange={handleChange}
                          className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3.5 space-y-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[#2B211A]">
                        <CreditCard className="size-4 text-[#5C432C]" /> Rekening Utama Penerima Sewa (0% Komisi)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                            Bank
                          </label>
                          <select
                            name="bankName"
                            value={formData.bankName}
                            onChange={handleChange}
                            className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs outline-none focus:border-[#5C432C]"
                          >
                            <option value="BCA">BCA</option>
                            <option value="Mandiri">Mandiri</option>
                            <option value="BRI">BRI</option>
                            <option value="BNI">BNI</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                            Nomor Rekening *
                          </label>
                          <input
                            name="bankAccount"
                            type="text"
                            required
                            value={formData.bankAccount}
                            onChange={handleChange}
                            placeholder="1234567890"
                            className="h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs outline-none focus:border-[#5C432C]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                            Atas Nama *
                          </label>
                          <input
                            name="bankHolder"
                            type="text"
                            required
                            value={formData.bankHolder}
                            onChange={handleChange}
                            placeholder="Nama Pemilik"
                            className="h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs outline-none focus:border-[#5C432C]"
                          />
                        </div>
                      </div>
                    </div>

                    <label className="flex items-start gap-2 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        name="agreed"
                        checked={formData.agreed}
                        onChange={handleChange}
                        required
                        className="mt-0.5 rounded border-stone-300 accent-[#5C432C] size-4"
                      />
                      <span className="text-xs text-stone-600 leading-tight">
                        Saya menyetujui{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          className="font-semibold text-[#5C432C] underline underline-offset-2 hover:text-[#453120]"
                        >
                          Ketentuan Layanan
                        </Link>{" "}
                        &amp;{" "}
                        <Link
                          href="/privacy"
                          target="_blank"
                          className="font-semibold text-[#5C432C] underline underline-offset-2 hover:text-[#453120]"
                        >
                          Kebijakan Privasi
                        </Link>{" "}
                        Superkost.
                      </span>
                    </label>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="flex-1 flex items-center justify-center gap-1 rounded-xl border border-stone-300 py-2.5 text-xs sm:text-sm font-semibold text-stone-700 hover:bg-stone-50"
                      >
                        <ArrowLeft className="size-4" />
                        <span>Kembali</span>
                      </button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="flex-[1.5] flex items-center justify-center gap-1.5 rounded-xl bg-[#5C432C] py-2.5 text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-sm hover:bg-[#483422] disabled:opacity-50"
                      >
                        <span>
                          {isLoading ? "Menyiapkan Kos..." : "Aktifkan & Buka Cockpit"}
                        </span>
                        <ArrowRight className="size-4 text-[#C5A572]" />
                      </button>
                    </div>
                  </>
                )}
              </form>

              <div className="mt-5 text-center pt-4 border-t border-stone-100 space-y-1.5">
                <p className="text-xs text-stone-500">
                  Sudah memiliki akun?{" "}
                  <Link
                    href="/login"
                    className="font-bold text-[#5C432C] hover:text-[#2B211A]"
                  >
                    Masuk di sini
                  </Link>
                </p>
                <p className="text-[11px] text-stone-400">
                  Punya kode undangan penjaga kos dari Pemilik?{" "}
                  <Link
                    href="/join"
                    className="font-semibold text-[#5C432C] hover:underline"
                  >
                    Gabung sebagai Staf →
                  </Link>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
