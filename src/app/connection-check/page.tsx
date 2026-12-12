"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import BrandLogo from "@/components/BrandLogo";

type Property = { id: string; slug: string; name: string };

export default function ConnectionCheckPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [message, setMessage] = useState("Memeriksa konfigurasi...");
  const [busy, setBusy] = useState(false);

  async function loadProperties() {
    if (!supabase) {
      setMessage("Konfigurasi Supabase belum lengkap. Periksa .env.local dan restart server.");
      return;
    }
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      setMessage(`Gagal membaca sesi: ${sessionError.message}`);
      return;
    }
    const user = sessionData.session?.user;
    setUserEmail(user?.email ?? null);
    if (!user) {
      setProperties([]);
      setMessage("Client Supabase siap. Login diperlukan untuk menguji query yang dilindungi RLS.");
      return;
    }
    const { data, error } = await supabase
      .from("properties")
      .select("id,slug,name")
      .order("name");
    if (error) {
      setProperties([]);
      setMessage(`Login berhasil, tetapi query properties gagal: ${error.message}`);
      return;
    }
    setProperties(data ?? []);
    setMessage(`Terhubung ke Supabase dan query berhasil (${data?.length ?? 0} property terlihat oleh akun ini).`);
  }

  useEffect(() => {
    void loadProperties();
    const client = supabase;
    if (!client) return;
    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") {
        setUserEmail(session?.user.email ?? null);
        void client.from("properties").select("id,slug,name").order("name")
          .then(({ data, error }) => {
            if (error) {
              setProperties([]);
              setMessage(`Login berhasil, tetapi query properties gagal: ${error.message}`);
              return;
            }
            setProperties(data ?? []);
            setMessage(`Terhubung ke Supabase dan query berhasil (${data?.length ?? 0} property terlihat oleh akun ini).`);
          });
      } else if (event === "SIGNED_OUT") {
        setUserEmail(null);
        setProperties([]);
        setMessage("Logout berhasil. Client Supabase masih siap.");
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("Mencoba login...");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setMessage(`Login gagal: ${error.message}`);
      return;
    }
    await loadProperties();
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(`Logout gagal: ${error.message}`);
    else {
      setProperties([]);
      setUserEmail(null);
      setMessage("Logout berhasil. Client Supabase masih siap.");
    }
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 py-12 text-[#2B211A]"
      style={{
        backgroundImage:
          "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.14) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#E6E2D8] bg-white p-6 sm:p-8 shadow-xl shadow-stone-900/5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6E2D8]">
          <BrandLogo size="sm" badge="RLS Check" />
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/" className="text-stone-500 hover:text-[#2B211A]">
              ← Beranda
            </Link>
            <Link href="/app" className="text-[#5C432C] hover:underline">
              Masuk ke Aplikasi →
            </Link>
          </div>
        </div>

        <h1 className="mt-5 font-display text-2xl sm:text-3xl font-bold text-[#2B211A]">
          Verifikasi Koneksi Supabase &amp; RLS
        </h1>
        <p className="mt-3 rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 text-xs sm:text-sm text-stone-700">
          {message}
        </p>

        {!userEmail ? (
          <form onSubmit={signIn} className="mt-6 space-y-4">
            <label className="block text-xs font-semibold text-stone-700">
              Alamat Email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1.5 h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
              />
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Kata Sandi
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="mt-1.5 h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs sm:text-sm text-[#2B211A] outline-none focus:border-[#5C432C]"
              />
            </label>
            <button
              disabled={busy || !supabase}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#5C432C] px-5 text-xs font-semibold text-[#FAF8F5] hover:bg-[#483422] disabled:opacity-50"
            >
              {busy ? "Menghubungkan..." : "Login & Tes Query RLS"}
            </button>
          </form>
        ) : (
          <div className="mt-6">
            <p className="text-xs sm:text-sm text-stone-600">
              Login sebagai <strong className="text-[#2B211A]">{userEmail}</strong>
            </p>
            <button
              onClick={signOut}
              className="mt-3 rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#5C432C] hover:bg-[#F3EFE8]"
            >
              Keluar
            </button>
            <h2 className="mt-6 font-display text-sm font-bold text-[#2B211A]">
              Properti yang Dapat Dibaca (RLS)
            </h2>
            {properties.length ? (
              <ul className="mt-2 list-inside list-disc text-xs sm:text-sm text-stone-700 space-y-1">
                {properties.map((p) => (
                  <li key={p.id}>
                    {p.name}{" "}
                    <span className="text-stone-500 font-mono text-xs">
                      ({p.slug})
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-stone-600">
                Belum ada properti terlihat untuk akun ini. Selesaikan onboarding pemilik terlebih dahulu.
              </p>
            )}
          </div>
        )}
        <p className="mt-8 border-t border-[#E6E2D8] pt-4 text-[11.5px] leading-relaxed text-stone-500">
          Halaman diagnostik ini menguji Supabase Auth dan query SELECT melalui publishable key yang dilindungi PostgreSQL Row-Level Security (RLS).
        </p>
      </div>
    </main>
  );
}
