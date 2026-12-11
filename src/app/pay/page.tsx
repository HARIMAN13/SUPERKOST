/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Landmark,
  Loader2,
  Printer,
  QrCode,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fmtDate, rupiah, TODAY } from "@/lib/data";

interface PublicInvoiceData {
  invoice_id: string;
  property_name: string;
  property_area: string;
  bank_account_info: string;
  room_no: number | null;
  room_type: string;
  tenant_name_masked: string;
  period: string;
  amount: number;
  status: string;
  due_date: string;
  paid_on: string | null;
  payment_method: string | null;
}

const VA_PREFIX: Record<string, string> = {
  "VA BCA": "390105",
  "VA Mandiri": "890205",
  "VA BRI": "262105",
  "VA BNI": "881005",
};

function QrisSvg() {
  const cells = [
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1,
    1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1,
    1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1,
    1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1,
    0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0,
    1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0,
    0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1,
    1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1,
    1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
    1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1,
    1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1,
    1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1,
  ];
  return (
    <svg viewBox="0 0 130 130" className="mx-auto size-40 rounded-xl bg-white p-2.5 ring-1 ring-stone-200 shadow-xs">
      {cells.map((on, idx) => {
        if (!on) return null;
        const x = (idx % 13) * 10;
        const y = Math.floor(idx / 13) * 10;
        return <rect key={idx} x={x} y={y} width="9" height="9" rx="1.5" fill="#2B211A" />;
      })}
    </svg>
  );
}

export default function TenantPayPage() {
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<PublicInvoiceData | null>(null);
  const [isRemoteDb, setIsRemoteDb] = useState(false);
  const [notFoundInCloud, setNotFoundInCloud] = useState(false);
  const [payTab, setPayTab] = useState<"instant" | "manual">("instant");
  const [channel, setChannel] = useState<"QRIS Dinamis" | "VA BCA" | "VA Mandiri" | "VA BRI" | "VA BNI">("QRIS Dinamis");
  const [manualBank, setManualBank] = useState("Transfer BCA");
  const [bankRef, setBankRef] = useState("");
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofName, setProofName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copiedVa, setCopiedVa] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl && proofPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const p = new URLSearchParams(window.location.search);
    const invParam = p.get("inv");
    const invId = invParam || "INV/2612/204";
    const fallback: PublicInvoiceData = {
      invoice_id: invId,
      property_name: p.get("prop") || "Kost Mulyorejo Asri",
      property_area: p.get("area") || "Surabaya Timur",
      bank_account_info: p.get("bank") || "BCA 1234567890 a/n Muhamad Maulana",
      room_no: Number(p.get("room") || 204),
      room_type: p.get("type") || "Standard",
      tenant_name_masked: p.get("tenant") || "Dimas W.",
      period: p.get("period") || "Desember 2026",
      amount: Number(p.get("amount") || 1_500_000),
      status: p.get("status") || "overdue",
      due_date: p.get("due") || TODAY,
      paid_on: null,
      payment_method: null,
    };

    async function load() {
      if (!supabase || !invParam) {
        setInvoice(fallback);
        setLoading(false);
        return;
      }
      try {
        const { data, error } = await supabase.rpc("get_public_invoice", {
          p_invoice_id: invId,
        });
        if (!error && data) {
          setInvoice(data as PublicInvoiceData);
          setIsRemoteDb(true);
        } else {
          setNotFoundInCloud(true);
          setInvoice(fallback);
        }
      } catch {
        setNotFoundInCloud(true);
        setInvoice(fallback);
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, []);

  const vaNumber = `${VA_PREFIX[channel] ?? "390105"}${String(invoice?.room_no ?? 204).padStart(4, "0")}`;

  const submitPayment = async (mode: "instant_gateway" | "manual_proof") => {
    if (!invoice) return;
    if (mode === "manual_proof" && !proofName && !bankRef.trim()) {
      setErrorMsg("Unggah foto bukti transfer atau isi nomor referensi mutasi terlebih dahulu.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    const method =
      mode === "instant_gateway" ? `${channel} (Sandbox)` : manualBank;
    const ref =
      bankRef.trim() ||
      `SBX-${invoice.room_no ?? "000"}-${String(Date.now()).slice(-6)}`;

    if (supabase && isRemoteDb) {
      try {
        const { data, error } = await supabase.rpc(
          "submit_public_payment_sandbox",
          {
            p_invoice_id: invoice.invoice_id,
            p_method: method,
            p_bank_ref: ref,
            p_mode: mode,
          },
        );
        if (error) {
          setErrorMsg(`Gagal memproses pembayaran: ${error.message}`);
          setSubmitting(false);
          return;
        }
        const res = data as { ok?: boolean; status?: string; error?: string } | null;
        if (res && !res.ok) {
          setErrorMsg(res.error || "Pembayaran gagal diproses.");
          setSubmitting(false);
          return;
        }
      } catch {
        setErrorMsg("Koneksi ke gateway terputus. Coba ulangi.");
        setSubmitting(false);
        return;
      }
    }

    const nextStatus = mode === "instant_gateway" ? "paid" : "verify";
    setInvoice((prev) =>
      prev
        ? {
            ...prev,
            status: nextStatus,
            paid_on: mode === "instant_gateway" ? TODAY : prev.paid_on,
            payment_method: method,
          }
        : prev,
    );
    setResultMsg(
      mode === "instant_gateway"
        ? "Pembayaran terkonfirmasi otomatis! Status tagihan kini LUNAS dan kuitansi digital siap dicetak."
        : "Bukti transfer berhasil dikirim! Pengelola kos akan memverifikasi pembayaran Anda maksimal 1x24 jam.",
    );
    setSubmitting(false);
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#5C432C]">
          <Loader2 className="size-4 animate-spin" /> Memuat detail tagihan...
        </div>
      </main>
    );
  }

  if (!invoice) return null;

  return (
    <main className="min-h-screen bg-[#FAF8F5] px-4 py-8 text-[#2B211A]">
      <div className="mx-auto max-w-md space-y-4">
        {/* Clean Tenant Brand Header */}
        <div className="flex items-center justify-between print:hidden">
          <div className="flex items-center">
            <span className="font-display text-xl font-bold tracking-[-0.04em] text-[#2B211A]">
              SUPERKOST
            </span>
            <span className="ml-1 size-1.5 rounded-full bg-[#9A7B4F]" />
          </div>
          <span className="rounded-full bg-[#F6EFE6] border border-[#E2D3C1] px-2.5 py-0.5 text-[10.5px] font-bold text-[#5C432C]">
            Portal Bayar Resmi Penghuni
          </span>
        </div>

        {notFoundInCloud && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11.5px] text-amber-900 print:hidden">
            <b>Mode Pratinjau Demo:</b> Nomor tagihan tidak tercatat di database cloud (simulasi lokal di browser).
          </div>
        )}

        {/* Invoice Card */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-white shadow-lg shadow-stone-900/5">
          <div className="bg-gradient-to-r from-[#4A3623] to-[#5C432C] px-5 py-4 text-white">
            <div className="flex items-center justify-between text-[11px] text-[#D8B884]">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Building2 className="size-3.5" /> {invoice.property_name}
              </span>
              <span className="font-mono">{invoice.invoice_id}</span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold tabular-nums">
              {rupiah(invoice.amount)}
            </h1>
            <p className="mt-0.5 text-xs text-stone-300">
              Sewa Kamar {invoice.room_no ?? "-"} ({invoice.room_type}) · {invoice.period}
            </p>
          </div>

          <div className="p-5 space-y-4">
            <dl className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#FAF8F5] border border-[#E6E2D8] p-3 text-xs">
              <div>
                <dt className="text-stone-400">Penghuni</dt>
                <dd className="font-semibold text-[#2B211A]">{invoice.tenant_name_masked}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Status Tagihan</dt>
                <dd>
                  {invoice.status === "paid" ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <CheckCircle2 className="size-3.5" /> LUNAS
                    </span>
                  ) : invoice.status === "verify" ? (
                    <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                      <Clock className="size-3.5" /> Menunggu Verifikasi
                    </span>
                  ) : (
                    <span className="font-bold text-rose-600">Belum Dibayar</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-stone-400">Jatuh Tempo</dt>
                <dd className="font-medium text-stone-700">
                  {invoice.due_date ? fmtDate(invoice.due_date) : "Bulan Berjalan"}
                </dd>
              </div>
              <div>
                <dt className="text-stone-400">Keamanan</dt>
                <dd className="font-medium text-stone-700">
                  {isRemoteDb ? "Terenkripsi Cloud" : "Pratinjau Sandbox"}
                </dd>
              </div>
            </dl>

            {resultMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 space-y-1.5 print:hidden">
                <p className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <BadgeCheck className="size-4 text-emerald-600" /> Transaksi Diproses
                </p>
                <p className="leading-relaxed">{resultMsg}</p>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 print:hidden">
                {errorMsg}
              </div>
            )}

            {invoice.status === "paid" ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-center space-y-2.5">
                <CheckCircle2 className="mx-auto size-9 text-emerald-600" />
                <p className="font-display text-base font-bold text-[#2B211A]">
                  Kuitansi Pembayaran Resmi — LUNAS
                </p>
                <div className="rounded-lg bg-white border border-emerald-100 p-3 text-left text-[11.5px] space-y-1">
                  <p className="flex justify-between">
                    <span className="text-stone-500">No. Invoice:</span>
                    <span className="font-mono font-semibold">{invoice.invoice_id}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-stone-500">Tanggal Lunas:</span>
                    <span className="font-semibold">{fmtDate(invoice.paid_on || TODAY)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-stone-500">Metode:</span>
                    <span className="font-semibold">{invoice.payment_method || "Transfer / QRIS"}</span>
                  </p>
                  <p className="flex justify-between border-t border-stone-100 pt-1">
                    <span className="text-stone-500">Nominal Dibayar:</span>
                    <span className="font-bold text-emerald-700 tabular-nums">{rupiah(invoice.amount)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5C432C] py-2.5 text-xs font-semibold text-white hover:bg-[#483422] print:hidden"
                >
                  <Printer className="size-4" /> Cetak / Simpan Kuitansi PDF
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 rounded-xl bg-[#F3F0EA] p-1 text-xs font-semibold print:hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setPayTab("instant");
                      setErrorMsg(null);
                    }}
                    className={`rounded-lg py-2 transition-colors ${
                      payTab === "instant"
                        ? "bg-white text-[#2B211A] shadow-2xs"
                        : "text-stone-500"
                    }`}
                  >
                    QRIS / VA Otomatis
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayTab("manual");
                      setErrorMsg(null);
                    }}
                    className={`rounded-lg py-2 transition-colors ${
                      payTab === "manual"
                        ? "bg-white text-[#2B211A] shadow-2xs"
                        : "text-stone-500"
                    }`}
                  >
                    Unggah Bukti Transfer
                  </button>
                </div>

                {payTab === "instant" ? (
                  <div className="space-y-3 print:hidden">
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                      <b>Mode Sandbox Gateway:</b> Simulasi pembayaran QRIS Dinamis &amp; Virtual Account tanpa transaksi uang asli.
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["QRIS Dinamis", "VA BCA", "VA Mandiri", "VA BRI", "VA BNI"] as const).map(
                        (ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setChannel(ch)}
                            className={`rounded-lg border py-2 px-1.5 text-[11px] font-semibold ${
                              channel === ch
                                ? "border-[#5C432C] bg-[#F6EFE6] text-[#5C432C]"
                                : "border-[#E6E2D8] text-slate-600"
                            }`}
                          >
                            {ch}
                          </button>
                        ),
                      )}
                    </div>

                    {channel === "QRIS Dinamis" ? (
                      <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 text-center space-y-2">
                        <QrisSvg />
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C432C]">
                          <QrCode className="size-3.5" /> Scan QRIS a/n {invoice.property_name}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3.5 space-y-1.5">
                        <p className="text-[11px] font-medium text-stone-500">
                          Nomor Virtual Account ({channel})
                        </p>
                        <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 border border-[#E6E2D8]">
                          <span className="font-mono text-sm font-bold text-[#2B211A]">
                            {vaNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(vaNumber);
                              setCopiedVa(true);
                              window.setTimeout(() => setCopiedVa(false), 1500);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C432C]"
                          >
                            {copiedVa ? <Check className="size-3" /> : <Copy className="size-3" />}
                            {copiedVa ? "Disalin" : "Salin"}
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitPayment("instant_gateway")}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] text-xs font-bold text-white hover:bg-[#059669] disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )}
                      Simulasikan Bayar Sukses (Webhook Otomatis)
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 print:hidden">
                    <div className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3 text-xs space-y-1">
                      <p className="font-bold text-[#5C432C] flex items-center gap-1.5">
                        <Landmark className="size-3.5" /> Rekening Tujuan Transfer Kos
                      </p>
                      <p className="font-mono text-stone-700 leading-relaxed">{invoice.bank_account_info}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-semibold text-stone-600">
                          Bank Pengirim
                        </span>
                        <select
                          value={manualBank}
                          onChange={(e) => setManualBank(e.target.value)}
                          className="h-9 w-full rounded-lg border border-[#E6E2D8] bg-white px-2.5 text-xs outline-none"
                        >
                          {["Transfer BCA", "Transfer Mandiri", "Transfer BRI", "Transfer BNI"].map(
                            (b) => (
                              <option key={b}>{b}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-semibold text-stone-600">
                          No. Ref Mutasi
                        </span>
                        <input
                          value={bankRef}
                          onChange={(e) => setBankRef(e.target.value)}
                          placeholder="Mis. 261211001"
                          className="h-9 w-full rounded-lg border border-[#E6E2D8] bg-white px-2.5 text-xs outline-none"
                        />
                      </label>
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-[#FAF8F5] p-4 text-xs text-stone-500 hover:border-[#5C432C]">
                      {proofPreviewUrl ? (
                        <div className="w-full space-y-2 text-center">
                          <img
                            src={proofPreviewUrl}
                            alt="Pratinjau bukti transfer"
                            className="mx-auto max-h-40 rounded-lg border border-[#E6E2D8] object-contain"
                          />
                          <p className="font-semibold text-emerald-700">
                            ✓ Foto dipilih: {proofName} (klik untuk ganti)
                          </p>
                        </div>
                      ) : (
                        <>
                          <Upload className="size-5 text-[#5C432C]" />
                          <span className="font-semibold text-[#2B211A]">
                            Pilih Foto Struk / Screenshot m-Banking
                          </span>
                          <span className="text-[11px]">Format JPG / PNG</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          if (proofPreviewUrl && proofPreviewUrl.startsWith("blob:")) {
                            URL.revokeObjectURL(proofPreviewUrl);
                          }
                          setProofName(f.name);
                          setProofPreviewUrl(URL.createObjectURL(f));
                          setErrorMsg(null);
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      disabled={submitting || (!proofName && !bankRef.trim())}
                      onClick={() => void submitPayment("manual_proof")}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5C432C] text-xs font-bold text-white hover:bg-[#483422] disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Upload className="size-4" />
                      )}
                      Kirim Bukti Transfer ke Pemilik Kos
                    </button>
                  </div>
                )}
              </>
            )}

            <p className="flex items-center justify-center gap-1.5 pt-1 text-[10.5px] text-stone-400">
              <ShieldCheck className="size-3.5 text-emerald-600" /> Transaksi tervalidasi oleh sistem resmi {invoice.property_name}
            </p>
          </div>
        </section>

        <div className="text-center text-[11px] text-stone-400 print:hidden">
          Ditenagai oleh{" "}
          <Link href="/" className="font-semibold text-[#5C432C] hover:underline">
            SUPERKOST
          </Link>
        </div>
      </div>
    </main>
  );
}
