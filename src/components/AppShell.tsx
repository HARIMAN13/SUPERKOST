"use client";

import { useCallback, useState } from "react"
import Link from "next/link"
import { BookOpen, Database, X } from "lucide-react"
import { StoreProvider, useStore } from "@/store/store";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import MobileNav from "./navigation/MobileNav";
import MobileDrawer from "./navigation/MobileDrawer";
import RoomDrawer from "./RoomDrawer";
import CheckoutModal from "./CheckoutModal";
import BillingPage from "./BillingPage";
import MaintenancePage from "./MaintenancePage";
import WhatsAppPage from "./WhatsAppPage";
import DashboardPage from "./pages/DashboardPage";
import RoomsPage from "./pages/RoomsPage";
import TenantsPage from "./pages/TenantsPage";
import DepositsPage from "./pages/DepositsPage";
import FinancePage from "./pages/FinancePage";
import StaffPage from "./pages/StaffPage";
import CheckInModal from "./modals/CheckInModal";
import PaymentModal from "./modals/PaymentModal";
import TicketModal from "./modals/TicketModal";
import RoomActionModal from "./modals/RoomActionModal";
import DocumentModal from "./modals/DocumentModal";
import DemoGuideModal from "./modals/DemoGuideModal";
import { rupiah } from "@/lib/data";

function Shell() {
  const s = useStore();
  const drawerRoom =
    s.rooms.find((r) => r.no === s.drawerNo && r.status !== "vacant") ?? null;
  const checkoutRoom =
    s.rooms.find((r) => r.no === s.checkoutNo && r.status !== "vacant") ?? null;
  const { openDrawer, openCheckout, openModal } = s;
  const closeDrawer = useCallback(() => openDrawer(null), [openDrawer]);
  const closeCheckout = useCallback(
    () => openCheckout(null),
    [openCheckout]
  );
  const closeModal = useCallback(() => openModal(null), [openModal]);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const m = s.modal;

  const page = {
    dashboard: <DashboardPage />,
    rooms: <RoomsPage />,
    tenants: <TenantsPage />,
    billing: (
      <BillingPage
        key={s.propId}
        rooms={s.rooms}
        onApprove={s.approvePayment}
        onReject={s.rejectPayment}
        notify={s.notify}
      />
    ),
    deposits: <DepositsPage />,
    finance: <FinancePage />,
    maintenance: <MaintenancePage />,
    staff: <StaffPage />,
    whatsapp: (
      <WhatsAppPage
        wa={s.wa}
        rooms={s.rooms}
        propId={s.propId}
        propertyName={s.property.name}
        notify={s.notify}
      />
    ),
  }[s.page];

  return (
    <div
      className="min-h-screen bg-[#FAF8F5] text-[#2B211A] transition-colors"
      style={{
        backgroundImage:
          "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.13) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
      }}
    >
      {/* Desktop fixed sidebar */}
      <Sidebar />

      {/* Mobile slide-out drawer */}
      <MobileDrawer />

      {/* Main container with responsive padding & smooth full-screen toggle */}
      <div
        className={`flex flex-col min-h-screen pb-24 lg:pb-0 transition-[padding] duration-300 ease-in-out ${
          s.sidebarOpen ? "lg:pl-[212px]" : "lg:pl-0"
        }`}
      >
        <Topbar />
        {!s.isLiveDb && !bannerDismissed && (
          <div className="border-b border-amber-200/80 bg-amber-50/90 px-3 sm:px-6 py-2 text-[11.5px] text-amber-950">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                <Database className="size-3.5 shrink-0" /> Mode Demo Interaktif:
              </span>
              <span className="text-amber-900/90">
                Data contoh lokal (reset otomatis saat reload). Untuk penyimpanan permanen ke <b>Supabase</b>, masuk lewat{" "}
                <Link href="/login" className="font-bold underline hover:text-[#5C432C]">
                  Login Akun Demo
                </Link>
                .
              </span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => s.openModal({ type: "guide" })}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5C432C] hover:bg-amber-100/60"
                >
                  <BookOpen className="size-3" /> Panduan Evaluasi
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  aria-label="Tutup banner info"
                  className="rounded p-0.5 text-amber-700 hover:bg-amber-200/50"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
        <main
          key={`${s.page}-${s.propId}`}
          className="p-3 sm:p-6 flex-1 max-w-[1600px] w-full mx-auto animate-fade-in"
        >
          {page}
        </main>
      </div>

      {/* Mobile bottom navigation bar for quick access */}
      <MobileNav />

      {/* Global Room detail drawer */}
      <RoomDrawer
        room={drawerRoom}
        onClose={closeDrawer}
        onCheckout={(r) => s.openCheckout(r.no)}
      />

      {/* Checkout clearance modal */}
      <CheckoutModal
        room={checkoutRoom}
        onClose={closeCheckout}
        onConfirm={(r, refund, c) => {
          const depId = s.checkout(r.no, c);
          s.notify(
            `Kamar ${r.no} kini Kosong (Siap Huni) · refund ${rupiah(
              refund
            )} ke ${c.bank} · deposit Cleared`
          );
          if (depId)
            s.openModal({
              type: "doc",
              doc: { kind: "clearance", depositId: depId },
            });
        }}
      />

      {/* Modals */}
      {m?.type === "checkIn" && (
        <CheckInModal
          key={`${m.roomNo}-${m.tenantId}`}
          roomNo={m.roomNo}
          tenantId={m.tenantId}
          onClose={closeModal}
        />
      )}
      {m?.type === "payment" && (
        <PaymentModal
          key={m.roomNo}
          roomNo={m.roomNo}
          method={m.method}
          onClose={closeModal}
        />
      )}
      {m?.type === "ticket" && (
        <TicketModal
          key={`${m.roomNo}`}
          roomNo={m.roomNo}
          category={m.category}
          onClose={closeModal}
        />
      )}
      {m?.type === "roomAction" && (
        <RoomActionModal kind={m.kind} roomNo={m.roomNo} onClose={closeModal} />
      )}
      {m?.type === "doc" && <DocumentModal doc={m.doc} onClose={closeModal} />}
      {m?.type === "guide" && <DemoGuideModal onClose={closeModal} />}

      {/* Toast notification */}
      {s.toast && (
        <div
          key={s.toast.id}
          className="fixed bottom-20 lg:bottom-6 left-1/2 z-[70] max-w-[90vw] sm:max-w-[640px] -translate-x-1/2 animate-slide-up rounded-xl bg-[#423020]/95 backdrop-blur-md px-4 py-3 text-center text-xs sm:text-sm font-semibold text-[#FAF8F5] shadow-2xl border border-stone-800"
        >
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-[#C5A572]" />
            <span>{s.toast.msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AppShell() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

