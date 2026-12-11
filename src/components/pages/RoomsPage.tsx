import { UserPlus } from "lucide-react"
import { useStore } from "@/store/store"
import { rupiah, type Room } from "@/lib/data"
import RoomGrid from "../RoomGrid"
import { PageHeader } from "../ui"

export function useRoomAction() {
  const s = useStore()
  return (r: Room) => {
    if (r.status === "overdue") s.sendReminder([r.no])
    if (r.status === "verify") s.navigate("billing")
    if (r.status === "vacant") s.openModal({ type: "checkIn", roomNo: r.no })
  }
}

export default function RoomsPage() {
  const s = useStore()
  const onAction = useRoomAction()
  const types = [...new Set(s.rooms.map((r) => r.type))]
  return (
    <div className="space-y-4">
      <PageHeader
        crumb="Denah & Manajemen Kamar"
        title={`Denah ${s.property.name}`}
        actions={
          <button
            onClick={() => s.openModal({ type: "checkIn" })}
            className="flex h-10 items-center gap-2 rounded-lg bg-[#5C432C] px-4 text-[13px] font-semibold text-white hover:bg-[#483422]"
          >
            <UserPlus className="size-4" /> Check-In Penghuni Baru
          </button>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-xl border border-[#E6E2D8] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E6E2D8]">
        {[
          [
            "Total Kamar",
            `${s.rooms.length} kamar`,
            `${[...new Set(s.rooms.map((r) => r.floor))].length} lantai`,
            false,
          ],
          [
            "Terisi",
            `${s.stats.occupied} kamar`,
            `${s.rooms.length ? ((s.stats.occupied / s.rooms.length) * 100).toFixed(1) : "0"}% okupansi`,
            false,
          ],
          [
            "Kosong & Siap Huni",
            `${s.stats.vacant} kamar`,
            s.stats.vacant
              ? "klik kartu kosong untuk check-in"
              : "okupansi penuh",
            false,
          ],
          [
            "Tarif per Tipe",
            types.length
              ? types
                  .map((t) =>
                    `${t} ${rupiah(s.rooms.find((r) => r.type === t)!.price / 1000)}rb`.replace(
                      "Rp",
                      "",
                    ),
                  )
                  .join(" · ")
              : "—",
            "ubah lewat tombol Tarif di kartu kamar",
            true,
          ],
        ].map(([l, v, sub, isPricing]) => (
          <div key={String(l)} className="px-3.5 sm:px-4 py-3">
            <p className="text-[11px] font-medium text-stone-500">{l}</p>
            <p
              className={`mt-0.5 font-display font-bold text-[#2B211A] ${
                isPricing
                  ? "text-[13px] sm:text-[15px] leading-snug"
                  : "text-[16px] sm:text-[17px]"
              }`}
            >
              {v}
            </p>
            <p className="text-[11px] text-stone-500">{sub}</p>
          </div>
        ))}
      </div>
      <RoomGrid
        rooms={s.rooms}
        onAction={onAction}
        onOpen={(r) => s.openDrawer(r.no)}
        cols="grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8"
      />
    </div>
  )
}
