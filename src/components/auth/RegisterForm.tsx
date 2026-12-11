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
  Lock,
  DoorOpen,
  MapPin,
  AlertCircle,
  MailCheck,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    propertyName: "",
    city: "Surabaya",
    totalRooms: 30,
    agreed: true,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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
      if (!formData.fullName || !formData.phone || !formData.email || !formData.password) {
        setErrorMessage("Mohon lengkapi seluruh data pada langkah 1.");
        return;
      }
      if (formData.password.length < 6) {
        setErrorMessage("Kata sandi minimal 6 karakter.");
        return;
      }
      setStep(2);
      return;
    }

    if (!formData.propertyName) {
      setErrorMessage("Mohon isi nama rumah kos Anda.");
      return;
    }

    setIsLoading(true);

    if (!supabase) {
      setTimeout(() => {
        setIsLoading(false);
        router.push("/app");
      }, 500);
      return;
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim(),
            phone: formData.phone.trim(),
          },
        },
      });

      if (authError) {
        setErrorMessage(authError.message);
        setIsLoading(false);
        return;
      }

      // Simpan data property ke localStorage agar bisa dipakai saat user login pertama kali
      const rawSlug = formData.propertyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const pendingProperty = {
        slug: rawSlug || `kost-${Date.now().toString(36)}`,
        name: formData.propertyName.trim(),
        city: formData.city,
        totalRooms: Math.min(200, Math.max(1, Number(formData.totalRooms) || 10)),
        userId: authData.user?.id ?? "",
      };
      localStorage.setItem("sk_pending_property", JSON.stringify(pendingProperty));

      // Jika session langsung ada (email confirm OFF) → buat property & redirect
      if (authData.session && authData.user) {
        const user = authData.user;
        let createdProp: { id: string; slug: string } | null = null;
        let lastPropError: string | null = null;

        for (const candidateSlug of [
          pendingProperty.slug,
          `${pendingProperty.slug}-${Date.now().toString(36).slice(-4)}`,
        ]) {
          const { data: propData, error: propError } = await supabase
            .from("properties")
            .insert({
              slug: candidateSlug,
              name: pendingProperty.name,
              area: pendingProperty.city,
              owner_id: user.id,
              default_deposit: 1000000,
            })
            .select("id, slug")
            .single();

          if (!propError && propData) {
            createdProp = propData;
            lastPropError = null;
            break;
          }
          lastPropError = propError?.message ?? "Gagal menyimpan properti kos.";
          if (propError?.code !== "23505") break;
        }

        if (lastPropError || !createdProp) {
          setErrorMessage(
            lastPropError || "Properti baru gagal dibuat di database. Silakan coba lagi.",
          );
          setIsLoading(false);
          return;
        }

        await supabase.from("property_members").insert({
          property_id: createdProp.id,
          user_id: user.id,
          role: "owner",
        });

        const count = pendingProperty.totalRooms;
        const roomsToInsert = Array.from({ length: count }, (_, i) => {
          const floor = Math.floor(i / 10) + 1;
          const roomNo = floor * 100 + (i % 10) + 1;
          return {
            property_id: createdProp!.id,
            room_no: roomNo,
            floor,
            type: i % 7 === 0 ? "Deluxe" : "Standard",
            price: i % 7 === 0 ? 1800000 : 1200000,
            is_vip: i % 7 === 0,
            current_status: "vacant",
          };
        });
        const { data: createdRooms } = await supabase
          .from("rooms")
          .insert(roomsToInsert)
          .select("id, room_no, floor");

        if (createdRooms && createdRooms.length > 0) {
          const brands = ["Daikin", "Panasonic", "Sharp", "LG", "Gree"];
          await supabase.from("ac_units").insert(
            createdRooms.map((r) => ({
              property_id: createdProp!.id,
              room_id: r.id,
              brand: brands[r.room_no % brands.length],
              pk: r.floor === 1 ? "3/4 PK" : "1/2 PK",
              last_service_date: "2026-12-11",
            })),
          );
        }

        await supabase.from("wa_rules").insert([
          {
            property_id: createdProp.id,
            id: "h3",
            rule_name: "Pengingat H-3 Jatuh Tempo",
            scheduled_time: "08:00",
            is_active: true,
            template_tag: "Template H-3",
            template_body:
              "Halo Kak {nama_penghuni}, tagihan sewa kamar {nomor_kamar} sebesar Rp{nominal_tagihan} jatuh tempo pada {tanggal_jatuh_tempo}. Mohon transfer ke {rekening_bank}.",
          },
          {
            property_id: createdProp.id,
            id: "h0",
            rule_name: "Pengingat Hari H Jatuh Tempo",
            scheduled_time: "09:00",
            is_active: true,
            template_tag: "Template Hari H",
            template_body:
              "Halo Kak {nama_penghuni}, hari ini ({tanggal_jatuh_tempo}) jatuh tempo sewa kamar {nomor_kamar} Rp{nominal_tagihan}. Transfer ke {rekening_bank}.",
          },
          {
            property_id: createdProp.id,
            id: "late",
            rule_name: "Peringatan Tunggakan H+1",
            scheduled_time: "10:00",
            is_active: true,
            template_tag: "Template Tunggakan",
            template_body:
              "Halo Kak {nama_penghuni}, tagihan kamar {nomor_kamar} Rp{nominal_tagihan} melewati jatuh tempo {tanggal_jatuh_tempo}.",
          },
          {
            property_id: createdProp.id,
            id: "receipt",
            rule_name: "Kuitansi Pembayaran Lunas",
            scheduled_time: null,
            is_active: true,
            template_tag: "Kuitansi Lunas Digital",
            template_body:
              "Terima kasih Kak {nama_penghuni}! Pembayaran sewa kamar {nomor_kamar} sebesar Rp{nominal_tagihan} telah kami terima.",
          },
        ]);

        await supabase.from("vendors").insert([
          {
            property_id: createdProp.id,
            name: "CV Sejuk Abadi",
            specialty: "Servis AC & Cuci Unit",
            phone: "081234567801",
            categories: ["AC"],
            tags: ["AC", "Cuci Rutin"],
          },
          {
            property_id: createdProp.id,
            name: "Pak Slamet Ledeng",
            specialty: "Pompa Air & Pipa",
            phone: "081234567802",
            categories: ["Pompa Air & Ledeng"],
            tags: ["Ledeng", "Toren"],
          },
          {
            property_id: createdProp.id,
            name: "Toko Listrik Terang Jaya",
            specialty: "Instalasi & Token",
            phone: "081234567803",
            categories: ["Listrik"],
            tags: ["Listrik", "Kabel"],
          },
        ]);

        localStorage.removeItem("sk_pending_property");
        router.push("/app");
        return;
      }

      // Tidak ada session → email confirmation aktif, tampilkan kartu verifikasi
      setRegistrationSuccess(formData.email);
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
              Siapkan Sistem Kos Profesional dalam 2 Menit.
            </h1>
            <p className="text-sm leading-relaxed text-stone-300">
              Denah kamar, jadwal servis AC otomatis, aturan WhatsApp Gateway, dan buku escrow deposit langsung terbentuk otomatis begitu akun aktif.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <p className="font-display text-base font-extrabold text-[#C5A572]">
                Rp149rb / bln
              </p>
              <p className="text-[11px] text-stone-300">Setelah masa trial · 0% komisi</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <p className="font-display text-base font-extrabold text-[#C5A572]">
                Kode UNAIR2026
              </p>
              <p className="text-[11px] text-stone-300">Diskon 20% saat aktivasi paket</p>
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
      <div className="flex flex-col justify-center py-10 px-4 sm:px-8 lg:px-12">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          {/* Back link */}
          <div className="text-center mb-5">
            <Link
              href="/"
              className="text-xs font-semibold text-stone-600 hover:text-[#2B211A] transition-colors inline-flex items-center gap-1"
            >
              ← Kembali ke Beranda Superkost
            </Link>
          </div>

        {/* Brand */}
        <div className="text-center">
          <div className="inline-flex items-center">
            <span className="font-display text-3xl font-bold tracking-[-0.04em] text-[#2B211A]">
              SUPERKOST
            </span>
            <span className="ml-1 size-2 rounded-full bg-[#9A7B4F]" />
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-[#2B211A]">
            Daftar Akun Pengelola Kos Baru
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-stone-500">
            Uji coba gratis 14 hari penuh. Akses seluruh modul operasional.
          </p>
        </div>

        {/* Step indicator */}
        {!registrationSuccess && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${step >= 1
                    ? "bg-[#5C432C] text-[#FAF8F5]"
                    : "bg-stone-200 text-stone-600"
                  }`}
              >
                1
              </span>
              <span className="text-xs font-semibold text-stone-700">
                Profil Pengelola
              </span>
            </div>
            <span className="w-8 h-0.5 bg-stone-200" />
            <div className="flex items-center gap-2">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-xs font-bold ${step === 2
                    ? "bg-[#5C432C] text-[#FAF8F5]"
                    : "bg-stone-200 text-stone-600"
                  }`}
              >
                2
              </span>
              <span className="text-xs font-semibold text-stone-700">
                Properti Kos
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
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
              <strong className="text-[#2B211A] font-semibold">{registrationSuccess}</strong>.
              Silakan buka email Anda dan klik tautan verifikasi untuk mengaktifkan akun sebelum masuk.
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
          <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-stone-900/5 sm:rounded-2xl border border-stone-200/90 animate-fade-in">
            <form onSubmit={handleNext} className="space-y-4">
              {errorMessage && (
                <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {step === 1 ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Nama Lengkap Pemilik / Pengelola
                    </label>
                    <div className="relative">
                      <input
                        name="fullName"
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={handleChange}
                        placeholder="Contoh: H. Hendra Maulana"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                      />
                      <User className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Nomor WhatsApp Aktif
                    </label>
                    <div className="relative">
                      <input
                        name="phone"
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="0812-3456-7890"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                      />
                      <Phone className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <span className="text-[11px] text-stone-400 mt-1 block">
                      Digunakan untuk menerima notifikasi sistem &amp; laporan harian.
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Alamat Email
                    </label>
                    <div className="relative">
                      <input
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="nama@email.com"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                      />
                      <Mail className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Buat Kata Sandi
                    </label>
                    <div className="relative">
                      <input
                        name="password"
                        type="password"
                        required
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Minimal 6 karakter"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                      />
                      <Lock className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#5C432C] py-3 text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-sm hover:bg-[#483422] transition-all"
                    >
                      <span>Lanjut ke Data Kos</span>
                      <ArrowRight className="size-4 text-[#C5A572]" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Nama Rumah Kost Pertama
                    </label>
                    <div className="relative">
                      <input
                        name="propertyName"
                        type="text"
                        required
                        value={formData.propertyName}
                        onChange={handleChange}
                        placeholder="Contoh: Kost Mulyorejo Asri"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                      />
                      <Building2 className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Kota / Wilayah
                    </label>
                    <div className="relative">
                      <input
                        name="city"
                        type="text"
                        required
                        value={formData.city}
                        onChange={handleChange}
                        placeholder="Contoh: Surabaya Timur"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                      />
                      <MapPin className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Jumlah Total Kamar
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
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15"
                      />
                      <DoorOpen className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <span className="text-[11px] text-stone-400 mt-1 block">
                      Bisa ditambah atau diubah kapan saja di dashboard.
                    </span>
                  </div>

                  <div className="pt-2">
                    <label className="flex items-start gap-2 cursor-pointer">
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
                  </div>

                  <div className="pt-3 flex items-center gap-3">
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
                      disabled={isLoading}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#5C432C] py-2.5 text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-sm hover:bg-[#483422] disabled:opacity-50"
                    >
                      {isLoading ? (
                        <span>Menyiapkan Kos...</span>
                      ) : (
                        <>
                          <span>Buka Dashboard</span>
                          <ArrowRight className="size-4 text-[#C5A572]" />
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </form>

            <div className="mt-6 text-center pt-4 border-t border-stone-100">
              <p className="text-xs text-stone-500">
                Sudah memiliki akun?{" "}
                <Link
                  href="/login"
                  className="font-bold text-[#5C432C] hover:text-[#2B211A]"
                >
                  Masuk di sini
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
