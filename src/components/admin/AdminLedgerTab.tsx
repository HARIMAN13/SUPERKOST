import { Download, Plus } from "lucide-react";
import { fmtDate, rupiah, TODAY } from "@/lib/data";
import { downloadCsv } from "@/lib/lib";
import type { AdminInvoice } from "@/types/admin";

interface AdminLedgerTabProps {
  invoices: AdminInvoice[];
  totalLedgerPaid: number;
  onOpenManualPay: () => void;
}

export default function AdminLedgerTab({
  invoices,
  totalLedgerPaid,
  onOpenManualPay,
}: AdminLedgerTabProps) {
  return (
    <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-bold text-[#2B211A]">
            Ledger Pendapatan SaaS ({invoices.length} Transaksi)
          </h2>
          <p className="text-xs text-stone-500">
            Total pendapatan B2B tercatat: <b>{rupiah(totalLedgerPaid)}</b>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenManualPay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5C432C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#483422]"
          >
            <Plus className="size-3.5 text-[#C5A572]" /> Catat Bayar B2B Manual
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsv(`superkost-saas-ledger-${TODAY}.csv`, [
                [
                  "Invoice",
                  "Properti",
                  "Paket",
                  "Nominal",
                  "Metode",
                  "Referensi",
                  "Status",
                  "Tanggal",
                ],
                ...invoices.map((i) => [
                  i.id,
                  i.propertyName,
                  i.planCode,
                  i.amount,
                  i.paymentMethod,
                  i.gatewayRef,
                  i.status,
                  i.paidAt,
                ]),
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#5C432C] hover:bg-[#F3EFE8]"
          >
            <Download className="size-3.5" /> Ekspor CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E6E2D8] text-[10.5px] uppercase text-stone-400">
              <th className="py-2.5 pr-3">No. Invoice</th>
              <th className="py-2.5 pr-3">Properti Kos</th>
              <th className="py-2.5 pr-3">Paket</th>
              <th className="py-2.5 pr-3">Metode &amp; Ref</th>
              <th className="py-2.5 pr-3">Tanggal</th>
              <th className="py-2.5 text-right">Nominal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE4]">
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-[#FAF8F5]">
                <td className="py-3 pr-3 font-mono font-bold text-[#2B211A]">{inv.id}</td>
                <td className="py-3 pr-3 font-medium">{inv.propertyName}</td>
                <td className="py-3 pr-3 uppercase font-semibold text-[#5C432C]">
                  {inv.planCode}
                </td>
                <td className="py-3 pr-3 text-stone-600">
                  {inv.paymentMethod} ·{" "}
                  <span className="font-mono text-[10.5px]">{inv.gatewayRef}</span>
                </td>
                <td className="py-3 pr-3 text-stone-500">{fmtDate(inv.paidAt)}</td>
                <td className="py-3 text-right font-bold tabular-nums text-emerald-700">
                  {rupiah(inv.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
