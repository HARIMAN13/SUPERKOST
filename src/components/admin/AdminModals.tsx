import { X } from "lucide-react";
import type { PartnerRow } from "@/types/admin";

interface AdminPartnerModalProps {
  open: boolean;
  busy: boolean;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  kosName: string;
  kosCity: string;
  kosType: "Campur" | "Putra" | "Putri";
  kosRooms: number;
  kosDesc: string;
  onClose: () => void;
  onOwnerNameChange: (v: string) => void;
  onOwnerEmailChange: (v: string) => void;
  onOwnerPhoneChange: (v: string) => void;
  onKosNameChange: (v: string) => void;
  onKosCityChange: (v: string) => void;
  onKosTypeChange: (v: "Campur" | "Putra" | "Putri") => void;
  onKosRoomsChange: (v: number) => void;
  onKosDescChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function AdminPartnerModal({
  open,
  busy,
  ownerName,
  ownerEmail,
  ownerPhone,
  kosName,
  kosCity,
  kosType,
  kosRooms,
  kosDesc,
  onClose,
  onOwnerNameChange,
  onOwnerEmailChange,
  onOwnerPhoneChange,
  onKosNameChange,
  onKosCityChange,
  onKosTypeChange,
  onKosRoomsChange,
  onKosDescChange,
  onSubmit,
}: AdminPartnerModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[#E6E2D8] bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#2B211A]">
              Daftarkan Mitra Kos Baru (Assisted Onboarding)
            </h3>
            <p className="text-[11.5px] text-stone-500">
              Buat akun Owner + properti awal + Trial 14 Hari langsung dari Console HQ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block font-semibold text-stone-700">
                Nama Pemilik Kos *
              </span>
              <input
                required
                value={ownerName}
                onChange={(e) => onOwnerNameChange(e.target.value)}
                placeholder="Budi Santoso"
                className="h-9 w-full rounded-lg border border-stone-300 px-3 outline-none focus:border-[#5C432C]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-stone-700">
                Email Pemilik *
              </span>
              <input
                type="email"
                required
                value={ownerEmail}
                onChange={(e) => onOwnerEmailChange(e.target.value)}
                placeholder="owner@kosbaru.id"
                className="h-9 w-full rounded-lg border border-stone-300 px-3 outline-none focus:border-[#5C432C]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block font-semibold text-stone-700">
                No. WhatsApp
              </span>
              <input
                value={ownerPhone}
                onChange={(e) => onOwnerPhoneChange(e.target.value)}
                placeholder="0812..."
                className="h-9 w-full rounded-lg border border-stone-300 px-3 outline-none focus:border-[#5C432C]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-stone-700">
                Nama Rumah Kos *
              </span>
              <input
                required
                value={kosName}
                onChange={(e) => onKosNameChange(e.target.value)}
                placeholder="Kost Klampis Jaya"
                className="h-9 w-full rounded-lg border border-stone-300 px-3 outline-none focus:border-[#5C432C]"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="mb-1 block font-semibold text-stone-700">Kota</span>
              <input
                value={kosCity}
                onChange={(e) => onKosCityChange(e.target.value)}
                className="h-9 w-full rounded-lg border border-stone-300 px-2.5 outline-none focus:border-[#5C432C]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-stone-700">Kategori</span>
              <select
                value={kosType}
                onChange={(e) =>
                  onKosTypeChange(e.target.value as "Campur" | "Putra" | "Putri")
                }
                className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2 outline-none focus:border-[#5C432C]"
              >
                <option value="Campur">Campur</option>
                <option value="Putra">Putra</option>
                <option value="Putri">Putri</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold text-stone-700">Kamar</span>
              <input
                type="number"
                min={1}
                max={200}
                value={kosRooms}
                onChange={(e) => onKosRoomsChange(Number(e.target.value) || 10)}
                className="h-9 w-full rounded-lg border border-stone-300 px-2.5 outline-none focus:border-[#5C432C]"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block font-semibold text-stone-700">
              Catatan Profil Usaha
            </span>
            <textarea
              rows={2}
              value={kosDesc}
              onChange={(e) => onKosDescChange(e.target.value)}
              placeholder="Kebutuhan khusus onboarding / migrasi data Excel..."
              className="w-full rounded-lg border border-stone-300 p-2.5 outline-none focus:border-[#5C432C]"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-stone-300 px-4 font-semibold text-stone-700 hover:bg-stone-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-9 rounded-lg bg-[#5C432C] px-4 font-semibold text-white hover:bg-[#483422] disabled:opacity-50"
            >
              {busy ? "Menyimpan..." : "Buat Akun & Properti"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AdminManualPaymentModalProps {
  open: boolean;
  partners: PartnerRow[];
  selectedPropertyId: string;
  plan: "monthly" | "yearly";
  method: string;
  onClose: () => void;
  onSelectProperty: (id: string) => void;
  onSelectPlan: (plan: "monthly" | "yearly") => void;
  onMethodChange: (method: string) => void;
  onConfirm: () => void;
}

export function AdminManualPaymentModal({
  open,
  partners,
  selectedPropertyId,
  plan,
  method,
  onClose,
  onSelectProperty,
  onSelectPlan,
  onMethodChange,
  onConfirm,
}: AdminManualPaymentModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] bg-white p-6 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-3">
          <h3 className="font-display text-base font-bold text-[#2B211A]">
            Catat Pembayaran Langganan B2B Manual
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
          >
            <X className="size-4" />
          </button>
        </div>
        <label className="block">
          <span className="mb-1 block font-semibold text-stone-700">
            Pilih Properti Mitra
          </span>
          <select
            value={selectedPropertyId || partners[0]?.propertyId || ""}
            onChange={(e) => onSelectProperty(e.target.value)}
            className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5"
          >
            {partners.map((p) => (
              <option key={p.propertyId} value={p.propertyId}>
                {p.propertyName} ({p.ownerName})
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block font-semibold text-stone-700">
            Paket yang Dibayar
          </span>
          <select
            value={plan}
            onChange={(e) => onSelectPlan(e.target.value as "monthly" | "yearly")}
            className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5"
          >
            <option value="monthly">Lisensi Bulanan — Rp149.000</option>
            <option value="yearly">Lisensi Tahunan — Rp1.490.000</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block font-semibold text-stone-700">
            Metode Pembayaran B2B
          </span>
          <input
            value={method}
            onChange={(e) => onMethodChange(e.target.value)}
            className="h-9 w-full rounded-lg border border-stone-300 px-3"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-stone-300 px-4 font-semibold text-stone-700"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 rounded-lg bg-[#5C432C] px-4 font-semibold text-white hover:bg-[#483422]"
          >
            Konfirmasi &amp; Aktifkan Paket
          </button>
        </div>
      </div>
    </div>
  );
}
