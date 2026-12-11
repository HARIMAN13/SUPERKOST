import Link from "next/link";

export default function TermsPage() {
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
            Dokumen Legal SaaS
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold">
            Ketentuan Layanan Platform SUPERKOST
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Pembaruan terakhir: Desember 2026 · PT SUPERKOST INOVASI DIGITAL (Purwarupa Akademik Vokasi UNAIR)
          </p>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="font-display font-bold text-[#2B211A]">1. Ruang Lingkup Layanan</h2>
            <p className="mt-1">
              SUPERKOST adalah perangkat lunak manajemen operasional properti rumah kos berbasis cloud (PropTech B2B SaaS) yang mencakup denah kamar visual, penagihan sewa, buku besar deposit escrow, pencatatan arus kas, serta manajemen pemeliharaan aset.
            </p>
          </section>
          <section>
            <h2 className="font-display font-bold text-[#2B211A]">2. Skema Lisensi &amp; 0% Komisi</h2>
            <p className="mt-1">
              Layanan menggunakan skema langganan flat (Rp149.000/properti/bulan atau Rp1.490.000/properti/tahun) setelah masa uji coba gratis 14 hari. SUPERKOST mengenakan <b>0% komisi</b> atas pendapatan sewa kamar mitra kos dan menyediakan fasilitas <i>Pause Plan</i> saat properti sedang direnovasi.
            </p>
          </section>
          <section>
            <h2 className="font-display font-bold text-[#2B211A]">3. Tanggung Jawab Data &amp; Hak Akses</h2>
            <p className="mt-1">
              Pemilik properti bertanggung jawab atas kebenaran data penghuni dan penetapan peran akun staf. Isolasi data antar properti ditegakkan melalui mekanisme Row-Level Security (RLS) pada infrastruktur database PostgreSQL Supabase.
            </p>
          </section>
          <section>
            <h2 className="font-display font-bold text-[#2B211A]">4. Status Mode Sandbox</h2>
            <p className="mt-1">
              Pada tahap evaluasi akademik, kanal WhatsApp Gateway (Fonnte API) serta Payment Gateway (QRIS/Virtual Account) berjalan pada Mode Simulasi / Sandbox tanpa memotong dana atau mengirim pesan ke nomor pribadi di luar lingkungan uji.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
