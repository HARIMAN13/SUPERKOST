import {
  LayoutDashboard,
  DoorOpen,
  Users,
  ReceiptText,
  Vault,
  ArrowLeftRight,
  FileBarChart,
  Wrench,
  ClipboardCheck,
  MessageSquareText,
  Home,
  LogIn,
  LogOut,
  PanelLeftClose,
  Lock,
  Settings,
  Shield,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useStore, type Page, type FinanceTab } from "@/store/store"
import BrandLogo from "@/components/BrandLogo"

export default function Sidebar() {
  const router = useRouter()
  const s = useStore()
  const { page, financeTab } = s

  const displayName =
    s.userProfile?.full_name ||
    (s.userRole === "staff" ? "Pak Darto" : "Muhamad Maulana")
  const roleLabel =
    s.userProfile?.role === "staff" || s.userRole === "staff"
      ? "Penjaga Kost (Staf)"
      : "Owner / Manager"
  const userInitials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "SK"

  const items: {
    icon: typeof LayoutDashboard
    label: string
    page: Page
    tab?: FinanceTab
    ownerOnly?: boolean
  }[] = [
    {
      icon: LayoutDashboard,
      label: "Dashboard Utama",
      page: "dashboard",
    },
    {
      icon: DoorOpen,
      label: "Denah & Kamar",
      page: "rooms",
    },
    {
      icon: Users,
      label: "Data Penghuni",
      page: "tenants",
    },
    {
      icon: ReceiptText,
      label: "Tagihan & Invoice",
      page: "billing",
    },
    {
      icon: Vault,
      label: "Rekonsiliasi Deposit",
      page: "deposits",
      ownerOnly: true,
    },
    {
      icon: ArrowLeftRight,
      label: "Arus Kas & Biaya",
      page: "finance",
      tab: "kas",
      ownerOnly: true,
    },
    {
      icon: FileBarChart,
      label: "Laporan Laba Rugi",
      page: "finance",
      tab: "laba",
      ownerOnly: true,
    },
    {
      icon: Wrench,
      label: "Servis & Vendor",
      page: "maintenance",
    },
    {
      icon: ClipboardCheck,
      label: "Checklist Staf",
      page: "staff",
    },
    {
      icon: MessageSquareText,
      label: "WhatsApp Gateway",
      page: "whatsapp",
      ownerOnly: true,
    },
    {
      icon: Settings,
      label: "Pengaturan & Langganan",
      page: "settings",
      ownerOnly: true,
    },
  ]

  return (
    <aside
      className={`hidden lg:flex fixed inset-y-0 left-0 z-30 w-[212px] flex-col bg-[#F3EFE8] text-[#2B211A] border-r border-[#E4DDD0] transition-transform duration-300 ease-in-out ${
        s.sidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex h-[68px] items-center justify-between border-b border-[#E4DDD0] px-4">
        <Link href="/" className="flex items-center">
          <BrandLogo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => s.setSidebarOpen(false)}
          title="Tutup Sidebar (Layar Penuh)"
          aria-label="Tutup Sidebar"
          className="flex size-7 items-center justify-center rounded-lg text-[#7A6857] hover:bg-[#E7E0D3] hover:text-[#2B211A] transition-colors"
        >
          <PanelLeftClose className="size-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3.5">
        <p className="px-2.5 pb-2 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#8C7A68]">
          Modul Operasional
        </p>
        <ul className="space-y-0.5">
          {items.map((it) => {
            const Icon = it.icon
            const on = page === it.page && (!it.tab || it.tab === financeTab)
            const locked = Boolean(s.isStaff && it.ownerOnly)
            return (
              <li key={it.label}>
                <button
                  onClick={() => s.navigate(it.page, it.tab)}
                  className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium transition-all ${
                    on
                      ? "bg-[#5C432C] text-[#FAF8F5] font-semibold shadow-sm"
                      : locked
                        ? "text-[#8C7A68]/70 hover:bg-[#E7E0D3]/50"
                        : "text-[#524336] hover:bg-[#E7E0D3]/80 hover:text-[#2B211A]"
                  }`}
                >
                  <Icon
                    className={`size-4 shrink-0 ${
                      on
                        ? "text-[#E6C99B]"
                        : "text-[#8C7A68] group-hover:text-[#5C432C]"
                    }`}
                    strokeWidth={1.8}
                  />
                  <span className="min-w-0 flex-1 truncate">{it.label}</span>
                  {locked && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#EAE3D7] px-1.5 py-0.5 text-[9px] font-semibold text-[#7A6857]">
                      <Lock className="size-2.5" /> Owner
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t border-[#E4DDD0] p-2.5 space-y-1.5">
        <div className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left bg-[#EAE3D7]/75 border border-[#DFD5C6]">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#5C432C] text-[10.5px] font-bold text-[#E6C99B]">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-semibold text-[#2B211A]">
              {displayName}
            </p>
            <p className="truncate text-[10px] text-[#7A6857]">
              {roleLabel}
            </p>
          </div>
        </div>

        <div className="space-y-0.5">
          {s.isPlatformAdmin && (
            <Link
              href="/admin"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-semibold text-[#5C432C] bg-[#EAE3D7]/60 hover:bg-[#E7E0D3] transition-colors"
            >
              <Shield className="size-3.5 shrink-0 text-[#8A623E]" />
              <span>SUPERKOST HQ (/admin)</span>
            </Link>
          )}
          <Link
            href="/"
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium text-[#524336] hover:bg-[#E7E0D3]/80 hover:text-[#2B211A] transition-colors"
          >
            <Home className="size-3.5 shrink-0 text-[#8C7A68]" />
            <span>Ke Halaman Depan</span>
          </Link>
          {s.isLiveDb ? (
            <button
              type="button"
              onClick={async () => {
                await s.signOut()
                router.push("/login")
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium text-rose-700 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="size-3.5 shrink-0 text-rose-600" />
              <span>Keluar Akun</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-semibold text-[#5C432C] bg-[#EAE3D7]/60 hover:bg-[#E7E0D3] transition-colors"
            >
              <LogIn className="size-3.5 shrink-0 text-[#8A623E]" />
              <span>Masuk Akun Cloud</span>
            </Link>
          )}
        </div>
      </div>
    </aside>
  )
}
