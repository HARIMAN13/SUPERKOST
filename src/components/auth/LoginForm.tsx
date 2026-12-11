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
  UserCheck,
  AlertCircle,
  ShieldCheck,
  Database,
  CheckCircle2,
  Shield,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function LoginForm() {
  const router = useRouter();
  const [role, setRole] = useState<"owner" | "staff" | "admin">("owner");
  const [email, setEmail] = useState("maulana@superkost.id");
  const [password, setPassword] = useState("Superkost2026!");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const handleRoleChange = (newRole: "owner" | "staff" | "admin") => {
    setRole(newRole);
    setErrorMessage(null);
    setResetNotice(null);
    if (newRole === "admin") {
      setEmail("admin@superkost.id");
      setPassword("Superkost2026!");
    } else if (newRole === "owner") {
      setEmail("maulana@superkost.id");
      setPassword("Superkost2026!");
    } else {
      setEmail("darto.staf@superkost.id");
      setPassword("Superkost2026!");
    }
  };

  const handleForgotPassword = async (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setResetNotice(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Masukkan alamat email akun terlebih dahulu untuk mengirim tautan reset sandi.");
      return;
    }

    if (!supabase) {
      setResetNotice("Mode lokal aktif. Gunakan akun demo yang tertera di bawah untuk uji coba.");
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
        router.push(role === "admin" ? "/admin" : "/app");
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

      if (role === "admin" && authRes.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("is_platform_admin")
          .eq("id", authRes.user.id)
          .single();
        if (prof?.is_platform_admin) {
          router.push("/admin");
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
            PropTech SaaS · Live BaaS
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
            {[
              ["0%", "Komisi Omzet"],
              ["25 Tabel", "PostgreSQL RLS"],
              ["4 Peran", "Owner · Staf · Penghuni · HQ"],
            ].map(([val, lbl]) => (
              <div
                key={lbl}
                className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm"
              >
                <p className="font-display text-lg font-extrabold text-[#C5A572]">{val}</p>
                <p className="text-[11px] text-stone-300">{lbl}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#423020]/85 p-4 backdrop-blur-md">
            <img
              src="/images/avatar-owner-1.jpg"
              alt="Ibu Ratna Hendra"
              className="size-11 shrink-0 rounded-full object-cover ring-2 ring-[#C5A572]/60"
            />
            <div className="min-w-0">
              <p className="text-xs italic leading-relaxed text-stone-200">
                &ldquo;Verifikasi mutasi kini cukup satu klik dan kuitansi resmi langsung terbit.&rdquo;
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#E6C99B]">
                Ibu Ratna Hendra · Pemilik 35 Kamar Kos
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Authentication Form Panel */}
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
              Masuk ke Live Cloud Cockpit
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-500">
              Autentikasi terhubung langsung ke PostgreSQL Supabase &amp; Row-Level Security.
            </p>
          </div>
        </div>

        <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-stone-900/5 sm:rounded-2xl border border-stone-200/90 animate-fade-in">
          {/* Quick Role Switcher for Demo */}
          <div className="mb-6 rounded-xl bg-[#F3F0EA] p-1 grid grid-cols-3 gap-1 border border-stone-200/80">
            <button
              type="button"
              onClick={() => handleRoleChange("owner")}
              className={`rounded-lg py-2 text-[11.5px] font-semibold transition-all ${
                role === "owner"
                  ? "bg-[#5C432C] text-[#FAF8F5] shadow-2xs"
                  : "text-stone-600 hover:text-[#2B211A]"
              }`}
            >
              Owner Kos
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange("staff")}
              className={`rounded-lg py-2 text-[11.5px] font-semibold transition-all ${
                role === "staff"
                  ? "bg-[#5C432C] text-[#FAF8F5] shadow-2xs"
                  : "text-stone-600 hover:text-[#2B211A]"
              }`}
            >
              Staf Kost
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange("admin")}
              className={`rounded-lg py-2 text-[11.5px] font-semibold transition-all ${
                role === "admin"
                  ? "bg-[#2B211A] text-[#E6C99B] shadow-2xs"
                  : "text-stone-600 hover:text-[#2B211A]"
              }`}
            >
              Admin HQ
            </button>
          </div>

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
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-xs sm:text-sm text-[#2B211A] outline-none placeholder:text-stone-400 focus:border-[#5C432C] focus:ring-2 focus:ring-[#5C432C]/15 transition-all"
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
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                  <span>Masuk ke Live Cloud App</span>
                  <ArrowRight className="size-4 text-[#C5A572]" />
                </>
              )}
            </button>
          </form>

          {/* Direct Demo & Sandbox Distinction */}
          <div className="mt-6 pt-5 border-t border-stone-100 space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-[11px] text-stone-700 space-y-0.5">
              <p className="flex items-center gap-1.5 font-bold text-[#2B211A]">
                <Database className="size-3.5 text-emerald-700" />
                Jalur 1 · Live Cloud DB (Data Permanen ke Supabase):
              </p>
              <p className="pt-0.5">
                • <b>Owner Kos:</b> <span className="font-mono">maulana@superkost.id</span> / <span className="font-mono">Superkost2026!</span>
              </p>
              <p>
                • <b>Staf Penjaga:</b> <span className="font-mono">darto.staf@superkost.id</span> / <span className="font-mono">Superkost2026!</span>
              </p>
              <p>
                • <b>Admin HQ:</b> <span className="font-mono">admin@superkost.id</span> / <span className="font-mono">Superkost2026!</span>
              </p>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/app"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF8F5] py-2 text-[11.5px] font-semibold text-[#2B211A] hover:bg-stone-100 transition-colors"
                >
                  <UserCheck className="size-3.5 text-[#5C432C]" />
                  <span>Demo Cockpit (/app)</span>
                </Link>
                <Link
                  href="/admin"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF8F5] py-2 text-[11.5px] font-semibold text-[#2B211A] hover:bg-stone-100 transition-colors"
                >
                  <Shield className="size-3.5 text-[#5C432C]" />
                  <span>Demo Admin HQ (/admin)</span>
                </Link>
                <Link
                  href="/pay"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF8F5] py-2 text-[11.5px] font-semibold text-[#2B211A] hover:bg-stone-100 transition-colors"
                >
                  <span>Portal Penghuni (/pay)</span>
                </Link>
                <Link
                  href="/join?code=SK-DEMO26"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF8F5] py-2 text-[11.5px] font-semibold text-[#2B211A] hover:bg-stone-100 transition-colors"
                >
                  <span>Undang Staf (/join)</span>
                </Link>
              </div>
              <p className="text-center text-[10.5px] text-stone-400">
                Mode Sandbox berjalan 100% di browser tanpa menyentuh database cloud.
              </p>
            </div>
          </div>

          <div className="mt-5 text-center">
            <p className="text-xs text-stone-500">
              Belum punya akun kos?{" "}
              <Link
                href="/register"
                className="font-bold text-[#5C432C] hover:text-[#2B211A]"
              >
                Daftar sekarang (Gratis 14 hari)
              </Link>
            </p>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
