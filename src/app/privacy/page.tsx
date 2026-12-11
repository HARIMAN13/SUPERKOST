import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#FAF8F5] px-4 py-12 text-[#2B211A]">
      <div className="mx-auto max-w-3xl rounded-2xl border border-[#E6E2D8] bg-white p-6 sm:p-10 shadow-sm space-y-6">
        <Link
          href="/"
          className="inline-flex items-center text-xs font-semibold text-[#5C432C] hover:underline"
        >
          ← Kembali ke Beranda SUPERKOST
        </Link>
        <div className="border-b border-[#E6E2D8] pb-4">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#5C432C]">
            Kepatuhan Privasi &amp; UU PDP
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold">
            Kebijakan Privasi &amp; Keamanan Data
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Pembaruan terakhir: Desember 2026 · Selaras Prinsip Perlindungan Data Pribadi (UU PDP)
          </p>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="font-display font-bold text-[#2B211A]">1. Data Pribadi yang Dikelola</h2>
            <p className="mt-1">
              Platform mengelola data akun pengelola, daftar kamar, kontak darurat, riwayat tagihan, serta dokumen identitas (foto KTP) penghuni dan foto bukti transfer atau kerusakan fisik kamar semata-mata untuk operasional pengelolaan kos.
            </p>
          </section>
          <section>
            <h2 className="font-display font-bold text-[#2B211A]">2. Penyimpanan Terenkripsi &amp; Private Storage</h2>
            <p className="mt-1">
              Dokumen identitas KTP (<code className="font-mono text-xs">tenant-documents</code>), bukti transfer (<code className="font-mono text-xs">payment-proofs</code>), dan foto kerusakan (<code className="font-mono text-xs">damage-evidence</code>) disimpan pada bucket penyimpanan privat dengan akses bertanda tangan (<i>Signed URL</i>) terbatas bagi anggota properti terautentikasi.
            </p>
          </section>
          <section>
            <h2 className="font-display font-bold text-[#2B211A]">3. Isolasi Data Publik &amp; Mode Sandbox</h2>
            <p className="mt-1">
              Pengunjung tanpa akun hanya mengakses Mode Sandbox lokal di browser tanpa akses ke database produksi. Portal pembayaran publik (<code className="font-mono text-xs">/pay</code>) menyamarkan nama penghuni dan hanya membaca satu tagihan spesifik melalui prosedur RPC tervalidasi tanpa membuka daftar penghuni lain.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
