"use client";

import { useCallback, useState } from "react"
import Link from "next/link"
import { AlertTriangle, Ban, BookOpen, Database, Loader2, LogOut, PauseCircle, RefreshCw, Shield, Sparkles, X } from "lucide-react"
import { StoreProvider, useStore } from "@/store/store";
import BrandLogo from "./BrandLogo";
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
import SettingsPage from "./pages/SettingsPage";
import CheckInModal from "./modals/CheckInModal";
import PaymentModal from "./modals/PaymentModal";
import TicketModal from "./modals/TicketModal";
import RoomActionModal from "./modals/RoomActionModal";
import DocumentModal from "./modals/DocumentModal";
import DemoGuideModal from "./modals/DemoGuideModal";
import OwnerOnboardingGate from "./onboarding/OwnerOnboardingGate";
import { rupiah, TODAY } from "@/lib/data";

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
  const subStatus = s.subscription.status;
  const isTrialExpired =
    subStatus === "trialing" && s.subscription.trialEndsAt < TODAY;
  const isSuspendedLock = subStatus === "suspended" && s.page !== "settings";

  if (s.isWorkspaceHydrating) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 text-[#2B211A]"
        style={{
          backgroundImage:
            "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.14) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
        }}
      >
        <div className="w-full max-w-sm rounded-2xl border border-[#E6E2D8] bg-white p-7 text-center shadow-lg shadow-stone-900/5 space-y-4">
          <BrandLogo size="md" className="justify-center" />
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#5C432C]">
            <Loader2 className="size-4 animate-spin" />
            <span>Menyiapkan workspace properti kos Anda...</span>
          </div>
        </div>
      </div>
    );
  }

  if (s.needsOnboarding) {
    return <OwnerOnboardingGate />;
  }

  // Anti-sandbox leak guard: logged-in Supabase users without an active property must NEVER fall back into Sandbox demo data
  if (s.currentUser && !s.isLiveDb) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 text-[#2B211A]"
        style={{
          backgroundImage:
            "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.14) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
        }}
      >
        <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] bg-white p-8 text-center shadow-xl shadow-stone-900/5 space-y-4">
          <BrandLogo size="md" className="justify-center" />
          <h1 className="font-display text-lg font-bold text-[#2B211A]">
            {s.isPlatformAdmin ? "Akun Pengelola Platform SUPERKOST" : "Workspace Belum Terhubung"}
          </h1>
          <p className="text-xs leading-relaxed text-stone-600">
            {s.dbError ||
              (s.isPlatformAdmin
                ? "Akun ini terdaftar sebagai Pengelola Platform SUPERKOST HQ."
                : "Akun Anda belum terhubung ke properti aktif. Silakan muat ulang atau hubungi pemilik kos Anda.")}
          </p>
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            {s.isPlatformAdmin && (
              <Link
                href="/admin"
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#5C432C] px-4 text-xs font-semibold text-[#FAF8F5] hover:bg-[#483422]"
              >
                <Shield className="size-3.5 text-[#C5A572]" /> Buka SUPERKOST HQ
              </Link>
            )}
            <button
              type="button"
              onClick={s.refreshSession}
              className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] px-4 text-xs font-semibold text-[#5C432C] hover:bg-[#F3EFE8]"
            >
              <RefreshCw className="size-3.5" /> Coba Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => void s.signOut()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="size-3.5" /> Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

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
    settings: <SettingsPage />,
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
        className={`flex flex-col min-h-screen pb-28 lg:pb-0 transition-[padding] duration-300 ease-in-out ${
          s.sidebarOpen ? "lg:pl-[212px]" : "lg:pl-0"
        }`}
      >
        <Topbar />
        {s.dbError && (
          <div className="border-b border-rose-200 bg-rose-50 px-3 sm:px-6 py-2.5 text-[11.5px] text-rose-900">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-rose-700">
                <AlertTriangle className="size-3.5 shrink-0" /> Diagnostik Koneksi Supabase:
              </span>
              <span className="font-mono text-[11px]">{s.dbError}</span>
              <div className="ml-auto flex items-center gap-2">
                <Link
                  href="/connection-check"
                  className="inline-flex items-center rounded-md border border-rose-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Cek Status RLS &amp; DB
                </Link>
                <button
                  type="button"
                  onClick={s.triggerRefresh}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                >
                  <RefreshCw className="size-3" /> Coba Lagi
                </button>
              </div>
            </div>
          </div>
        )}
        {!s.isAuthLoading && !s.isLiveDb && !bannerDismissed && (
          <div className="border-b border-amber-200/80 bg-amber-50/90 px-3 sm:px-6 py-2 text-[11.5px] text-amber-950">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                <Database className="size-3.5 shrink-0" /> Mode Sandbox Lokal (Tanpa Login):
              </span>
              <span className="text-amber-900/90">
                Data contoh di browser (aman, tidak mengubah database cloud). Untuk simpan permanen ke <b>PostgreSQL Supabase</b>, masuk lewat{" "}
                <Link href="/login" className="font-bold underline hover:text-[#5C432C]">
                  Login Akun Live Cloud
                </Link>
                .
              </span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => s.openModal({ type: "guide" })}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5C432C] hover:bg-amber-100/60"
                >
                  <BookOpen className="size-3" /> Panduan Mode Demo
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
        {subStatus === "paused" && !s.isStaff && (
          <div className="border-b border-stone-300 bg-stone-100 px-3 sm:px-6 py-2 text-[11.5px] text-stone-800">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <PauseCircle className="size-3.5 text-amber-700 shrink-0" />
                Mode Pause Plan (Renovasi): Langganan sedang dijeda sementara.
              </span>
              <button
                type="button"
                onClick={() => s.navigate("settings")}
                className="rounded-md bg-[#5C432C] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[#483422]"
              >
                Aktifkan Kembali / Billing →
              </button>
            </div>
          </div>
        )}
        {(subStatus === "past_due" || isTrialExpired) && !s.isStaff && (
          <div className="border-b border-rose-200 bg-rose-50 px-3 sm:px-6 py-2 text-[11.5px] text-rose-900">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Sparkles className="size-3.5 text-rose-600 shrink-0" />
                {isTrialExpired
                  ? "Masa Trial Gratis 14 Hari telah berakhir. Aktivasi paket untuk menjaga akses penuh."
                  : "Tagihan perpanjangan SaaS menunggu pembayaran."}
              </span>
              <button
                type="button"
                onClick={() => s.navigate("settings")}
                className="rounded-md bg-rose-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-700"
              >
                Perpanjang Paket Sekarang →
              </button>
            </div>
          </div>
        )}
        <main
          key={`${s.page}-${s.propId}`}
          className="p-3 sm:p-6 flex-1 max-w-[1600px] w-full mx-auto animate-fade-in"
        >
          {s.isAuthLoading || (s.isLiveDb && s.isDataLoading && s.rooms.length === 0) ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-8 w-64 rounded-lg bg-stone-200/80" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="h-28 rounded-xl border border-[#E6E2D8] bg-white p-4" />
                ))}
              </div>
              <div className="h-96 rounded-xl border border-[#E6E2D8] bg-white p-4" />
            </div>
          ) : isSuspendedLock ? (
            <div className="mx-auto my-10 max-w-lg rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-lg space-y-4">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <Ban className="size-6" />
              </span>
              <h2 className="font-display text-xl font-bold text-[#2B211A]">
                Akses Properti Ditangguhkan Sementara
              </h2>
              <p className="text-xs leading-relaxed text-stone-600">
                Langganan properti <b>{s.property.name}</b> berstatus <b>Suspended</b> oleh tim Pengelola SUPERKOST HQ. Silakan buka halaman Pengaturan &amp; Bantuan untuk mengajukan pemulihan akun atau pelunasan.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {!s.isStaff && (
                  <button
                    type="button"
                    onClick={() => s.navigate("settings")}
                    className="rounded-xl bg-[#5C432C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#483422]"
                  >
                    Buka Pengaturan &amp; Tiket Bantuan
                  </button>
                )}
                <button
                  type="button"
                  onClick={s.signOut}
                  className="rounded-xl border border-[#E6E2D8] px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Keluar Akun
                </button>
              </div>
            </div>
          ) : (
            page
          )}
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

