"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 py-12 text-[#2B211A]"
      style={{
        backgroundImage:
          "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.14) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] bg-white p-8 text-center shadow-xl shadow-stone-900/5 space-y-5">
        <BrandLogo size="md" className="justify-center" />
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          <AlertTriangle className="size-6" />
        </span>
        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-bold text-[#2B211A]">
            Terjadi Gangguan Sementara
          </h1>
          <p className="text-xs leading-relaxed text-stone-500">
            Halaman mengalami kendala tak terduga saat memuat data. Silakan muat ulang atau kembali ke beranda.
          </p>
          {error?.digest && (
            <p className="font-mono text-[10px] text-stone-400">
              Kode Referensi: {error.digest}
            </p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#5C432C] px-4 text-xs font-semibold text-[#FAF8F5] hover:bg-[#483422]"
          >
            <RotateCcw className="size-3.5 text-[#C5A572]" /> Muat Ulang Halaman
          </button>
          <Link
            href="/"
            className="flex-1 inline-flex h-10 items-center justify-center rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-4 text-xs font-semibold text-[#5C432C] hover:bg-[#F3EFE8]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
