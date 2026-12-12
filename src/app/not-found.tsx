import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <main
      className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 py-12 text-[#2B211A]"
      style={{
        backgroundImage:
          "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.14) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] bg-white p-8 text-center shadow-xl shadow-stone-900/5 space-y-4">
        <BrandLogo size="md" className="justify-center" />
        <p className="font-display text-5xl font-extrabold tracking-tight text-[#5C432C]">
          404
        </p>
        <div className="space-y-1">
          <h1 className="font-display text-lg font-bold text-[#2B211A]">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-xs leading-relaxed text-stone-500">
            Tautan yang Anda tuju tidak tersedia atau telah dipindahkan ke modul lain di sistem SUPERKOST.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex h-10 items-center justify-center rounded-xl bg-[#5C432C] px-5 text-xs font-semibold text-[#FAF8F5] hover:bg-[#483422]"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/app"
            className="w-full sm:w-auto inline-flex h-10 items-center justify-center rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-5 text-xs font-semibold text-[#5C432C] hover:bg-[#F3EFE8]"
          >
            Buka Cockpit
          </Link>
        </div>
      </div>
    </main>
  );
}
