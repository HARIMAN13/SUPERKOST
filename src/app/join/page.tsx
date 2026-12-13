"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function JoinStaffPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<"register" | "login">("register");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggedInEmail, setLoggedInEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const c = new URLSearchParams(window.location.search).get("code");
    if (c) setCode(c.toUpperCase());

    if (supabase) {
      void supabase.auth.getSession().then(({ data }) => {
        setLoggedInEmail(data.session?.user?.email ?? null);
      });
    }
  }, []);

  const acceptInvite = async () => {
    if (!code.trim()) {
      setErrorMsg("Masukkan kode undangan dari Pemilik Kos.");
      return;
    }
    setErrorMsg(null);
    setBusy(true);

    if (!supabase) {
      setDoneMsg(`Simulasi lokal: akun staf bergabung dengan kode ${code.trim().toUpperCase()}. Mengarahkan ke Mode Kasir Staf...`);
      setBusy(false);
      window.setTimeout(() => router.push("/app?page=staff"), 1200);
      return;
    }

    try {
      let currentSession = (await supabase.auth.getSession()).data.session;
      if (!currentSession) {
        if (mode === "register") {
          const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              emailRedirectTo:
                typeof window !== "undefined"
                  ? `${window.location.origin}/join?code=${encodeURIComponent(code.trim().toUpperCase())}`
                  : undefined,
              data: {
                full_name: fullName.trim() || "Staf Operasional",
                role: "staff",
              },
            },
          });
          if (error) {
            setErrorMsg(error.message);
            setBusy(false);
            return;
          }
          currentSession = data.session;
          if (!currentSession) {
            setDoneMsg("Akun staf dibuat! Silakan konfirmasi email Anda lalu masuk lagi dengan kode undangan ini.");
            setBusy(false);
            return;
          }
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (error) {
            setErrorMsg(error.message);
            setBusy(false);
            return;
          }
          currentSession = data.session;
        }
      }

      const { data: rpcRes, error: rpcErr } = await supabase.rpc("accept_staff_invite", {
        p_code: code.trim().toUpperCase(),
      });
      if (rpcErr) {
        setErrorMsg(`Gagal menerima undangan: ${rpcErr.message}`);
        setBusy(false);
        return;
      }
      const parsed = rpcRes as { ok?: boolean; error?: string; role?: string } | null;
      if (parsed && !parsed.ok) {
        setErrorMsg(parsed.error || "Kode undangan tidak valid atau sudah dipakai.");
        setBusy(false);
        return;
      }

      setDoneMsg("Berhasil bergabung ke tim properti! Membuka Mode Kasir Staf...");
      setBusy(false);
      window.setTimeout(() => router.push("/app?page=staff"), 1000);
    } catch {
      setErrorMsg("Terjadi kesalahan saat memproses undangan.");
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 py-10 text-[#2B211A]">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] bg-white p-6 sm:p-8 shadow-xl shadow-stone-900/5 space-y-5">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center">
            <span className="font-display text-2xl font-bold tracking-[-0.04em]">
              SUPERKOST
            </span>
            <span className="ml-1 size-1.5 rounded-full bg-[#9A7B4F]" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#2B211A]">
            Gabung Tim Pengelola Properti
          </h1>
          <p className="text-xs text-stone-500">
            Masukkan kode undangan dari Owner kos untuk mengakses mode Penjaga Kost / Manajer.
          </p>
        </div>

        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-stone-700">
              Kode Undangan Properti
            </span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Contoh: SK-7X9K2M"
              className="h-10 w-full rounded-lg border border-stone-300 bg-[#FAF8F5] px-3 font-mono text-sm font-bold tracking-wider text-[#2B211A] outline-none focus:border-[#5C432C]"
            />
          </label>

          {loggedInEmail ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              Masuk sebagai <b>{loggedInEmail}</b>. Klik tombol di bawah untuk menerima undangan ke properti ini.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 rounded-xl bg-[#F3F0EA] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={`rounded-lg py-1.5 ${mode === "register" ? "bg-white text-[#2B211A] shadow-2xs" : "text-stone-500"}`}
                >
                  Daftar Staf Baru
                </button>
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={`rounded-lg py-1.5 ${mode === "login" ? "bg-white text-[#2B211A] shadow-2xs" : "text-stone-500"}`}
                >
                  Sudah Punya Akun
                </button>
              </div>

              {mode === "register" && (
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-stone-700">
                    Nama Lengkap
                  </span>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Pak Darto"
                    className="h-10 w-full rounded-lg border border-stone-300 px-3 text-xs outline-none focus:border-[#5C432C]"
                  />
                </label>
              )}

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-stone-700">
                  Alamat Email
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staf@email.com"
                  className="h-10 w-full rounded-lg border border-stone-300 px-3 text-xs outline-none focus:border-[#5C432C]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-stone-700">
                  Kata Sandi
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="h-10 w-full rounded-lg border border-stone-300 px-3 text-xs outline-none focus:border-[#5C432C]"
                />
              </label>
            </>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        {doneMsg && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
            <span>{doneMsg}</span>
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={() => void acceptInvite()}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5C432C] text-xs font-bold text-white hover:bg-[#483422] disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : mode === "register" && !loggedInEmail ? (
            <UserPlus className="size-4 text-[#C5A572]" />
          ) : (
            <KeyRound className="size-4 text-[#C5A572]" />
          )}
          Terima Undangan &amp; Masuk Properti
          <ArrowRight className="size-4" />
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-stone-400">
          <ShieldCheck className="size-3.5 text-emerald-700" /> Akses dibatasi otomatis via PostgreSQL RBAC &amp; RLS
        </p>

        <div className="text-center text-xs">
          <Link href="/" className="font-semibold text-[#5C432C] hover:underline">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
