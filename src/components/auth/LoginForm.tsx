/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  ArrowRight,
  Mail,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const NON_ADMIN_DEMO_EMAILS = new Set([
  "maulana@superkost.id",
  "pemula@superkost.id",
  "darto.staf@superkost.id",
]);

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const handleForgotPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setResetNotice(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMessage(
        "Masukkan alamat email akun terlebih dahulu untuk mengirim tautan reset sandi.",
      );
      return;
    }

    if (!supabase) {
      setResetNotice(
        "Mode pratinjau lokal aktif. Hubungkan Supabase env untuk menggunakan fitur reset sandi.",
      );
      return;
    }

    setResetBusy(true);
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) {
        setErrorMessage(`Gagal mengirim email reset: ${error.message}`);
      } else {
        setResetNotice(
          `Tautan reset kata sandi telah dikirim ke ${email.trim()}. Periksa kotak masuk atau folder spam Anda.`,
        );
      }
    } catch {
      setErrorMessage("Tidak dapat memproses permintaan reset sandi saat ini.");
    } finally {
      setResetBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setResetNotice(null);
    setIsLoading(true);

    if (!supabase) {
      setTimeout(() => {
        setIsLoading(false);
        router.push("/app");
      }, 400);
      return;
    }

    try {
      const { data: authRes, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(
          error.message === "Invalid login credentials"
            ? "Email atau kata sandi tidak cocok. Silakan periksa kembali."
            : error.message,
        );
        setIsLoading(false);
        return;
      }

      if (authRes.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("role, is_platform_admin")
          .eq("id", authRes.user.id)
          .single();

        const cleanEmail = (authRes.user.email || "").trim().toLowerCase();
        const isTrueAdmin =
          Boolean(prof?.is_platform_admin) && !NON_ADMIN_DEMO_EMAILS.has(cleanEmail);

        if (isTrueAdmin) {
          router.push("/admin");
          return;
        }
        if (prof?.role === "staff") {
          router.push("/app?page=staff");
          return;
        }
      }

      router.push("/app");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat masuk.";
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
            Supabase Auth + RLS
          </span>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="space-y-2.5">
            <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight">
              Kendali Penuh Bisnis Kos dalam Satu Cockpit Cloud.
            </h1>
            <p className="text-sm leading-relaxed text-stone-300">
              Pantau okupansi real-time, verifikasi transfer 4 rekening bank, kunci deposit escrow bebas sengketa, hingga kelola staf lapangan tanpa kerumitan spreadsheet.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <p className="font-display text-lg font-extrabold text-[#C5A572]">0%</p>
              <p className="text-[11px] text-stone-300">Komisi Omzet</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <p className="font-display text-lg font-extrabold text-[#C5A572]">25 Tabel</p>
              <p className="text-[11px] text-stone-300">PostgreSQL RLS</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
              <p className="font-display text-lg font-extrabold text-[#C5A572]">Multi-Role</p>
              <p className="text-[11px] text-stone-300">Owner &amp; Staf Terpisah</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#423020]/85 p-4 backdrop-blur-md">
            <img
              src="/images/avatar-owner-1.jpg"
              alt="Ibu Ratna Wijaya"
              className="size-11 shrink-0 rounded-full object-cover ring-2 ring-[#C5A572]/60"
            />
            <div className="min-w-0">
              <p className="text-xs italic leading-relaxed text-stone-200">
                &ldquo;Verifikasi mutasi kini cukup satu klik dan kuitansi resmi langsung terbit.&rdquo;
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#E6C99B]">
                Ibu Ratna Wijaya · Pemilik Kos Mitra
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Login Card */}
      <div className="flex flex-col justify-center py-10 px-4 sm:px-8 lg:px-12">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="text-center mb-5">
            <Link
              href="/"
              className="text-xs font-semibold text-stone-600 hover:text-[#2B211A] transition-colors inline-flex items-center gap-1"
            >
              ← Kembali ke Beranda Superkost
            </Link>
          </div>

          <div className="text-center">
            <div className="inline-flex items-center">
              <span className="font-display text-3xl font-bold tracking-[-0.04em] text-[#2B211A]">
                SUPERKOST
              </span>
              <span className="ml-1 size-2 rounded-full bg-[#9A7B4F]" />
            </div>
            <h2 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-[#2B211A]">
              Masuk ke Akun Anda
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-500">
              Sistem otomatis menyesuaikan tampilan sesuai hak akses akun Anda.
            </p>
          </div>
        </div>

        <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-stone-900/5 sm:rounded-2xl border border-stone-200/90 animate-fade-in">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-stone-700 mb-1.5"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-10 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15 transition-all"
                  />
                  <Mail className="size-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    disabled={resetBusy}
                    onClick={handleForgotPassword}
                    className="text-[11px] font-semibold text-[#5C432C] hover:text-[#2B211A] disabled:opacity-50"
                  >
                    {resetBusy ? "Mengirim..." : "Lupa sandi?"}
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 pr-10 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none"
                    aria-label="Lihat password"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg bg-[#FAF8F5] border border-stone-200/80 px-3 py-2 text-[11px] text-stone-600">
                <ShieldCheck className="size-4 shrink-0 text-emerald-700" />
                <span>Sesi terenkripsi oleh Supabase Auth &amp; Row-Level Security</span>
              </div>

              {errorMessage && (
                <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                  <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {resetNotice && (
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{resetNotice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#5C432C] py-3 text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-sm hover:bg-[#483422] transition-all disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Memverifikasi Akun...</span>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="size-4 text-[#C5A572]" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-stone-100 space-y-2.5 text-center">
              <p className="text-xs text-stone-500">
                Belum punya akun kos?{" "}
                <Link
                  href="/register"
                  className="font-bold text-[#5C432C] hover:text-[#2B211A]"
                >
                  Daftar sekarang (Gratis 14 hari)
                </Link>
              </p>
              <p className="text-[11.5px] text-stone-400">
                Ingin mencoba tanpa login?{" "}
                <Link
                  href="/app"
                  className="font-semibold text-[#5C432C] hover:underline"
                >
                  Buka Sandbox Demo →
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
