"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  Home,
  Layers,
  LifeBuoy,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShieldAlert,
  Tag,
  UserPlus,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { addDays, TODAY } from "@/lib/data";
import BrandLogo from "@/components/BrandLogo";
import AdminOverviewTab from "@/components/admin/AdminOverviewTab";
import AdminPartnersTab from "@/components/admin/AdminPartnersTab";
import AdminLedgerTab from "@/components/admin/AdminLedgerTab";
import AdminPlansTab from "@/components/admin/AdminPlansTab";
import AdminTicketsTab from "@/components/admin/AdminTicketsTab";
import {
  AdminManualPaymentModal,
  AdminPartnerModal,
} from "@/components/admin/AdminModals";
import {
  createPromoRecord,
  fetchAdminSnapshot,
  replySupportTicket,
  submitAssistedPartner,
  togglePromoStatus,
  updatePartnerStatus,
  updatePlanPrice,
  verifyAdminSession,
} from "@/services/admin.service";
import {
  DEMO_INVOICES,
  DEMO_LOGS,
  DEMO_PARTNERS,
  DEMO_PLANS,
  DEMO_PROMOS,
  DEMO_TICKETS,
  type AdminAuditLog,
  type AdminInvoice,
  type AdminMetrics,
  type AdminPlan,
  type AdminPromo,
  type AdminSubAction,
  type AdminSupportTicket,
  type AdminTab,
  type PartnerRow,
  type SubStatus,
} from "@/types/admin";

const TAB_TITLES: Record<AdminTab, { title: string; sub: string }> = {
  overview: {
    title: "Ikhtisar Platform SaaS",
    sub: "Kesehatan pendapatan berlangganan (MRR/ARR), konversi trial, dan portofolio kos aktif.",
  },
  partners: {
    title: "Manajemen Mitra & Langganan",
    sub: "Kendali penuh status langganan properti, perpanjangan trial 14 hari, dan assisted onboarding.",
  },
  invoices: {
    title: "Ledger Pendapatan B2B SaaS",
    sub: "Riwayat pembayaran lisensi bulanan/tahunan mitra kos beserta ekspor pembukuan CSV.",
  },
  plans: {
    title: "Katalog Paket & Kode Promo",
    sub: "Atur skema harga langganan properti kos dan voucher diskon akuisisi mitra.",
  },
  support: {
    title: "Inbox Bantuan Mitra & Audit Log",
    sub: "Tindak lanjuti permintaan migrasi data Excel mitra kos dan pantau keamanan platform.",
  },
};

export default function AdminHqPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SubStatus>("all");
  const [ticketFilter, setTicketFilter] = useState<"all" | "open" | "resolved">("all");
  const [toast, setToast] = useState<string | null>(null);

  const [partners, setPartners] = useState<PartnerRow[]>(DEMO_PARTNERS);
  const [invoices, setInvoices] = useState<AdminInvoice[]>(DEMO_INVOICES);
  const [plans, setPlans] = useState<AdminPlan[]>(DEMO_PLANS);
  const [promos, setPromos] = useState<AdminPromo[]>(DEMO_PROMOS);
  const [tickets, setTickets] = useState<AdminSupportTicket[]>(DEMO_TICKETS);
  const [logs, setLogs] = useState<AdminAuditLog[]>(DEMO_LOGS);

  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoDesc, setNewPromoDesc] = useState("");
  const [newPromoType, setNewPromoType] = useState<"percent" | "fixed">("percent");
  const [newPromoVal, setNewPromoVal] = useState(15);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [planDrafts, setPlanDrafts] = useState<Record<string, number>>({});

  // Assisted Onboarding Modal (+ Daftarkan Mitra Kos)
  const [showAddPartner, setShowAddPartner] = useState(false);
  const [partnerBusy, setPartnerBusy] = useState(false);
  const [newOwnerName, setNewOwnerName] = useState("");
  const [newOwnerEmail, setNewOwnerEmail] = useState("");
  const [newOwnerPhone, setNewOwnerPhone] = useState("");
  const [newKosName, setNewKosName] = useState("");
  const [newKosCity, setNewKosCity] = useState("Surabaya Timur");
  const [newKosType, setNewKosType] = useState<"Campur" | "Putra" | "Putri">("Campur");
  const [newKosRooms, setNewKosRooms] = useState(20);
  const [newKosDesc, setNewKosDesc] = useState("");

  // Manual B2B Payment Modal
  const [showManualPay, setShowManualPay] = useState(false);
  const [manualPropId, setManualPropId] = useState("");
  const [manualPlan, setManualPlan] = useState<"monthly" | "yearly">("monthly");
  const [manualMethod, setManualMethod] = useState("Transfer B2B BCA");

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!supabase) {
      setIsDemoMode(true);
      setNeedsLogin(false);
      setIsAdmin(true);
      setLoading(false);
      return;
    }

    try {
      const auth = await verifyAdminSession(supabase);
      setNeedsLogin(auth.needsLogin);
      setUserEmail(auth.userEmail);

      if (auth.needsLogin || !auth.isAdmin) {
        setIsAdmin(false);
        setIsDemoMode(false);
        setLoading(false);
        return;
      }

      setIsAdmin(true);
      setIsDemoMode(false);

      const snap = await fetchAdminSnapshot(supabase);
      if (snap.partners) {
        setPartners(snap.partners);
        setManualPropId((cur) => cur || snap.partners?.[0]?.propertyId || "");
      }
      if (snap.invoices) setInvoices(snap.invoices);
      if (snap.plans) setPlans(snap.plans);
      if (snap.promos) setPromos(snap.promos);
      if (snap.tickets) setTickets(snap.tickets);
      if (snap.logs) setLogs(snap.logs);
    } catch {
      notify("Gagal memuat data konsol Admin.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const metrics = useMemo<AdminMetrics>(() => {
    const activeMonthly = partners.filter(
      (p) => p.status === "active" && p.planCode === "monthly",
    ).length;
    const activeYearly = partners.filter(
      (p) => p.status === "active" && p.planCode === "yearly",
    ).length;
    const mrr = activeMonthly * 149_000 + Math.round((activeYearly * 1_490_000) / 12);
    const arr = mrr * 12;
    const totalRooms = partners.reduce((a, p) => a + p.roomCount, 0);
    const totalOcc = partners.reduce((a, p) => a + p.occupiedCount, 0);
    const occRate = totalRooms ? Math.round((totalOcc / totalRooms) * 100) : 0;
    const paidPartners = partners.filter((p) => p.planCode !== "trial").length;
    const activeCount = partners.filter((p) => p.status === "active").length;
    const trialCount = partners.filter((p) => p.status === "trialing").length;
    const pausedOrSuspended = partners.filter(
      (p) => p.status === "paused" || p.status === "suspended",
    ).length;
    const convPct = partners.length ? Math.round((paidPartners / partners.length) * 100) : 0;
    const arpu = paidPartners ? Math.round(mrr / paidPartners) : 0;
    const expiringTrials = partners.filter(
      (p) => p.status === "trialing" && p.trialEndsAt <= addDays(TODAY, 3),
    );
    const openSupport = tickets.filter((t) => t.status !== "resolved").length;
    const uniqueOwners = new Set(partners.map((p) => p.ownerEmail)).size;
    const totalLedgerPaid = invoices
      .filter((i) => i.status === "paid")
      .reduce((a, i) => a + i.amount, 0);

    const growthSeries = [
      { m: "Jul", val: Math.max(149_000, Math.round(mrr * 0.42)) },
      { m: "Agu", val: Math.max(149_000, Math.round(mrr * 0.56)) },
      { m: "Sep", val: Math.max(149_000, Math.round(mrr * 0.68)) },
      { m: "Okt", val: Math.max(149_000, Math.round(mrr * 0.81)) },
      { m: "Nov", val: Math.max(149_000, Math.round(mrr * 0.92)) },
      { m: "Des", val: mrr },
    ];

    return {
      mrr,
      arr,
      totalRooms,
      totalOcc,
      occRate,
      paidPartners,
      activeMonthly,
      activeYearly,
      activeCount,
      trialCount,
      pausedOrSuspended,
      convPct,
      arpu,
      expiringTrials,
      openSupport,
      uniqueOwners,
      totalLedgerPaid,
      growthSeries,
    };
  }, [partners, tickets, invoices]);

  const filteredPartners = useMemo(() => {
    const term = q.trim().toLowerCase();
    return partners.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!term) return true;
      return (
        p.propertyName.toLowerCase().includes(term) ||
        p.ownerName.toLowerCase().includes(term) ||
        p.ownerEmail.toLowerCase().includes(term) ||
        p.area.toLowerCase().includes(term)
      );
    });
  }, [partners, q, statusFilter]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === "all") return tickets;
    if (ticketFilter === "open") return tickets.filter((t) => t.status !== "resolved");
    return tickets.filter((t) => t.status === "resolved");
  }, [tickets, ticketFilter]);

  const runSubAction = async (
    propertyId: string,
    action: AdminSubAction,
    customMethod?: string,
  ) => {
    setPartners((prev) =>
      prev.map((p) => {
        if (p.propertyId !== propertyId) return p;
        if (action === "extend_trial") {
          const next = addDays(p.trialEndsAt > TODAY ? p.trialEndsAt : TODAY, 7);
          return { ...p, status: "trialing", planCode: "trial", trialEndsAt: next, currentPeriodEnd: next };
        }
        if (action === "activate_monthly" || action === "activate_yearly") {
          const yearly = action === "activate_yearly";
          return {
            ...p,
            planCode: yearly ? "yearly" : "monthly",
            status: "active",
            priceAmount: yearly ? 1_490_000 : 149_000,
            currentPeriodEnd: addDays(TODAY, yearly ? 365 : 30),
            paymentMethod: customMethod || "Aktivasi Manual Admin HQ",
          };
        }
        if (action === "pause") return { ...p, status: "paused" };
        if (action === "suspend") return { ...p, status: "suspended" };
        return { ...p, status: p.planCode === "trial" ? "trialing" : "active" };
      }),
    );

    if (action === "activate_monthly" || action === "activate_yearly") {
      const prop = partners.find((p) => p.propertyId === propertyId);
      const yearly = action === "activate_yearly";
      setInvoices((prev) => [
        {
          id: `SAAS/ADM/${String(Date.now()).slice(-4)}`,
          propertyId,
          propertyName: prop?.propertyName || "Properti Kos",
          planCode: yearly ? "yearly" : "monthly",
          amount: yearly ? 1_490_000 : 149_000,
          paymentMethod: customMethod || "Aktivasi Manual Admin HQ",
          gatewayRef: `ADM-${String(Date.now()).slice(-6)}`,
          status: "paid",
          paidAt: TODAY,
        },
        ...prev,
      ]);
    }

    setLogs((prev) => [
      {
        id: String(Date.now()),
        actorEmail: userEmail || "admin-hq",
        actorRole: "super_admin",
        action: `admin_${action}`,
        targetTable: "subscriptions",
        targetId: propertyId,
        createdAt: `${TODAY} now`,
      },
      ...prev,
    ]);

    if (!isDemoMode && supabase) {
      const res = await updatePartnerStatus(supabase, propertyId, action, 7);
      if (!res.ok) {
        notify(`Gagal sinkron Admin RPC: ${res.error}`);
        return;
      }
      void loadAdminData();
    }
    notify(`Perubahan status (${action}) berhasil diterapkan.`);
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOwnerName.trim() || !newOwnerEmail.trim() || !newKosName.trim()) {
      notify("Nama pemilik, email, dan nama kos wajib diisi.");
      return;
    }

    setPartnerBusy(true);
    try {
      if (isDemoMode || !supabase) {
        const fakeId = `demo-prop-${Date.now()}`;
        setPartners((prev) => [
          {
            propertyId: fakeId,
            slug: newKosName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            propertyName: newKosName.trim(),
            area: newKosCity.trim() || "Surabaya",
            kosType: newKosType,
            businessDescription: newKosDesc.trim() || "Mitra baru Assisted Onboarding.",
            ownerName: newOwnerName.trim(),
            ownerEmail: newOwnerEmail.trim(),
            roomCount: newKosRooms,
            occupiedCount: 0,
            planCode: "trial",
            status: "trialing",
            priceAmount: 0,
            trialEndsAt: addDays(TODAY, 14),
            currentPeriodEnd: addDays(TODAY, 14),
            paymentMethod: "-",
          },
          ...prev,
        ]);
        setShowAddPartner(false);
        setNewOwnerName("");
        setNewOwnerEmail("");
        setNewKosName("");
        setNewKosDesc("");
        notify("Simulasi mitra baru ditambahkan ke portofolio.");
        return;
      }

      const res = await submitAssistedPartner(supabase, {
        fullName: newOwnerName.trim(),
        email: newOwnerEmail.trim(),
        phone: newOwnerPhone.trim(),
        propertyName: newKosName.trim(),
        city: newKosCity.trim(),
        kosType: newKosType,
        totalRooms: newKosRooms,
        businessDescription: newKosDesc.trim(),
      });
      if (!res.ok) {
        notify(res.error || "Gagal mendaftarkan mitra kos baru.");
        return;
      }

      setShowAddPartner(false);
      setNewOwnerName("");
      setNewOwnerEmail("");
      setNewOwnerPhone("");
      setNewKosName("");
      setNewKosDesc("");
      notify("Akun mitra kos & properti 14 hari trial berhasil dibuat.");
      await loadAdminData();
    } finally {
      setPartnerBusy(false);
    }
  };

  const addPromo = async () => {
    const code = newPromoCode.trim().toUpperCase().replace(/\s+/g, "");
    if (!code || !newPromoVal) return;
    const item: AdminPromo = {
      code,
      description: newPromoDesc.trim() || `Promo ${code}`,
      discountType: newPromoType,
      discountValue: newPromoVal,
      usedCount: 0,
      maxUses: 100,
      validUntil: "2027-12-31",
      isActive: true,
    };
    setPromos((prev) => [item, ...prev.filter((x) => x.code !== code)]);
    setNewPromoCode("");
    setNewPromoDesc("");
    if (!isDemoMode && supabase) await createPromoRecord(supabase, item);
    notify(`Kode promo ${code} diaktifkan.`);
  };

  const togglePromoActive = async (pc: AdminPromo) => {
    const nextState = !pc.isActive;
    setPromos((prev) =>
      prev.map((x) => (x.code === pc.code ? { ...x, isActive: nextState } : x)),
    );
    if (!isDemoMode && supabase) await togglePromoStatus(supabase, pc.code, nextState);
    notify(`Promo ${pc.code} ${nextState ? "diaktifkan" : "dinonaktifkan"}.`);
  };

  const savePlanPrice = async (pl: AdminPlan) => {
    const nextPrice = planDrafts[pl.code] ?? pl.priceAmount;
    if (nextPrice < 0) return;
    setPlans((prev) =>
      prev.map((x) => (x.code === pl.code ? { ...x, priceAmount: nextPrice } : x)),
    );
    if (!isDemoMode && supabase) await updatePlanPrice(supabase, pl.code, nextPrice);
    notify(`Harga paket ${pl.code} diperbarui menjadi Rp${nextPrice.toLocaleString("id-ID")}.`);
  };

  const replySupport = async (
    t: AdminSupportTicket,
    nextStatus: "in_progress" | "resolved",
  ) => {
    const reply =
      (replyDrafts[t.id] ?? t.adminReply ?? "").trim() ||
      "Tim SUPERKOST HQ telah menindaklanjuti permintaan Anda.";
    setTickets((prev) =>
      prev.map((x) =>
        x.id === t.id ? { ...x, status: nextStatus, adminReply: reply } : x,
      ),
    );
    if (!isDemoMode && supabase) {
      await replySupportTicket(supabase, t.id, nextStatus, reply);
    }
    notify(`Tiket "${t.subject}" diperbarui ke ${nextStatus}.`);
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF8F5]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#5C432C]">
          <Loader2 className="size-4 animate-spin" /> Memuat Konsol SUPERKOST HQ...
        </div>
      </main>
    );
  }

  if (needsLogin) {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4"
        style={{
          backgroundImage:
            "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.14) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
        }}
      >
        <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] bg-white p-8 text-center shadow-xl shadow-stone-900/5 space-y-5">
          <div className="flex justify-center">
            <BrandLogo size="sm" badge="HQ" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-[#2B211A]">
              Portal Pengelola Platform SUPERKOST
            </h1>
            <p className="text-xs leading-relaxed text-stone-500">
              Halaman ini khusus tim pengelola internal PT SUPERKOST untuk memantau mitra, langganan SaaS, dan bantuan operasional.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#5C432C] text-xs sm:text-sm font-semibold text-[#FAF8F5] hover:bg-[#483422]"
            >
              <LogIn className="size-4 text-[#C5A572]" /> Masuk dengan Akun Admin HQ
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E6E2D8] text-xs font-semibold text-stone-600 hover:bg-[#FAF8F5]"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!isDemoMode && !isAdmin) {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4"
        style={{
          backgroundImage:
            "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.14) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
        }}
      >
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xl space-y-4">
          <div className="flex justify-center">
            <BrandLogo size="sm" badge="HQ" />
          </div>
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="size-6" />
          </span>
          <h1 className="font-display text-xl font-bold text-[#2B211A]">
            403 · Akses Terbatas Pengelola Platform
          </h1>
          <p className="text-xs leading-relaxed text-stone-600">
            Akun <b>{userEmail}</b> terdaftar sebagai pengelola properti kos, bukan pengelola platform SUPERKOST HQ.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Link
              href="/app"
              className="flex-1 inline-flex h-10 items-center justify-center rounded-xl bg-[#5C432C] text-xs font-semibold text-[#FAF8F5] hover:bg-[#483422]"
            >
              Kembali ke Cockpit (/app)
            </Link>
            <button
              type="button"
              onClick={async () => {
                if (supabase) await supabase.auth.signOut();
                router.push("/login");
              }}
              className="flex-1 inline-flex h-10 items-center justify-center rounded-xl border border-[#E6E2D8] text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Ganti Akun
            </button>
          </div>
        </div>
      </main>
    );
  }

  const navItems: {
    key: AdminTab;
    label: string;
    icon: typeof Activity;
    badge?: number;
  }[] = [
    { key: "overview", label: "Overview & Analitik", icon: Activity },
    { key: "partners", label: "Mitra & Langganan", icon: Building2, badge: partners.length },
    { key: "invoices", label: "Ledger Transaksi SaaS", icon: Layers, badge: invoices.length },
    { key: "plans", label: "Paket & Voucher Promo", icon: Tag },
    {
      key: "support",
      label: "Tiket Bantuan & Audit",
      icon: LifeBuoy,
      badge: metrics.openSupport > 0 ? metrics.openSupport : undefined,
    },
  ];

  return (
    <div
      className="min-h-screen bg-[#FAF8F5] text-[#2B211A]"
      style={{
        backgroundImage:
          "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.13) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
      }}
    >
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-[224px] flex-col bg-[#F3EFE8] text-[#2B211A] border-r border-[#E4DDD0]">
        <div className="flex h-[68px] items-center justify-between border-b border-[#E4DDD0] px-4">
          <Link href="/" className="flex items-center">
            <BrandLogo size="sm" badge="HQ" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
          <p className="px-2.5 pb-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#8C7A68]">
            Konsol Platform B2B
          </p>
          {navItems.map((it) => {
            const Icon = it.icon;
            const on = tab === it.key;
            return (
              <button
                key={it.key}
                type="button"
                onClick={() => setTab(it.key)}
                className={`group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium transition-all ${
                  on
                    ? "bg-[#5C432C] text-[#FAF8F5] font-semibold shadow-sm"
                    : "text-[#524336] hover:bg-[#E7E0D3]/80 hover:text-[#2B211A]"
                }`}
              >
                <Icon
                  className={`size-4 shrink-0 ${
                    on ? "text-[#E6C99B]" : "text-[#8C7A68] group-hover:text-[#5C432C]"
                  }`}
                  strokeWidth={1.8}
                />
                <span className="min-w-0 flex-1 truncate">{it.label}</span>
                {it.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      on
                        ? "bg-white/15 text-[#FAF8F5]"
                        : "bg-[#EAE3D7] text-[#5C432C]"
                    }`}
                  >
                    {it.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E4DDD0] p-2.5 space-y-1.5">
          <div className="flex items-center gap-2 rounded-lg px-2 py-1.5 bg-[#EAE3D7]/75 border border-[#DFD5C6]">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#5C432C] text-[10.5px] font-bold text-[#E6C99B]">
              HQ
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11.5px] font-semibold text-[#2B211A]">
                Tim SUPERKOST HQ
              </p>
              <p className="truncate text-[10px] text-[#7A6857]">
                {userEmail || "Mode Pratinjau"}
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium text-[#524336] hover:bg-[#E7E0D3]/80"
          >
            <Home className="size-3.5 text-[#8C7A68]" /> Ke Halaman Depan
          </Link>
          {!isDemoMode && (
            <button
              type="button"
              onClick={async () => {
                if (supabase) await supabase.auth.signOut();
                router.push("/login");
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-semibold text-rose-700 hover:bg-rose-500/10"
            >
              <LogOut className="size-3.5" /> Keluar Akun
            </button>
          )}
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-[250px] flex-col bg-[#F3EFE8] border-r border-[#E4DDD0] p-3 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E4DDD0] pb-3">
              <BrandLogo size="sm" badge="HQ" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1 text-stone-600 hover:bg-[#E7E0D3]"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 space-y-1">
              {navItems.map((it) => {
                const Icon = it.icon;
                const on = tab === it.key;
                return (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => {
                      setTab(it.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                      on ? "bg-[#5C432C] text-[#FAF8F5]" : "text-[#524336]"
                    }`}
                  >
                    <Icon className="size-4" />
                    <span className="flex-1 text-left">{it.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="lg:pl-[224px] flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex h-[64px] sm:h-[68px] items-center gap-2.5 border-b border-[#E6E2D8] bg-white/95 backdrop-blur-md px-3 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden flex size-9 items-center justify-center rounded-lg border border-[#E6E2D8] text-stone-700"
            aria-label="Menu Admin"
          >
            <Menu className="size-5" />
          </button>

          <div className="hidden sm:block min-w-0">
            <p className="font-display text-sm font-bold text-[#2B211A] truncate">
              {TAB_TITLES[tab].title}
            </p>
            <p className="text-[11px] text-stone-500 truncate">{TAB_TITLES[tab].sub}</p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="relative hidden md:block w-52">
              <Search className="size-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  if (tab !== "partners") setTab("partners");
                }}
                placeholder="Cari mitra kos..."
                className="h-9 w-full rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] pl-8 pr-3 text-xs outline-none focus:border-[#5C432C]"
              />
            </div>

            <div className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[#E6E2D8] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-medium text-stone-600">
              <span
                className={`size-2 rounded-full ${
                  isDemoMode ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
              <span>{isDemoMode ? "Mode Pratinjau" : "Cloud Tersinkron"}</span>
            </div>

            {!isDemoMode && (
              <button
                type="button"
                onClick={() => void loadAdminData()}
                title="Muat ulang data"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-white px-2.5 text-xs font-semibold text-stone-700 hover:bg-[#FAF8F5]"
              >
                <RefreshCw className="size-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAddPartner(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#5C432C] px-3 text-xs font-semibold text-[#FAF8F5] hover:bg-[#483422] whitespace-nowrap"
            >
              <UserPlus className="size-3.5 text-[#C5A572]" />
              <span>Daftarkan Mitra</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-3 sm:px-6 py-5">
          {tab === "overview" && (
            <AdminOverviewTab
              metrics={metrics}
              partners={partners}
              tickets={tickets}
              logs={logs}
              onSwitchTab={setTab}
              onRunSubAction={(id, action) => void runSubAction(id, action)}
            />
          )}

          {tab === "partners" && (
            <AdminPartnersTab
              partners={partners}
              filteredPartners={filteredPartners}
              q={q}
              statusFilter={statusFilter}
              onQueryChange={setQ}
              onStatusFilterChange={setStatusFilter}
              onRunSubAction={(id, action) => void runSubAction(id, action)}
            />
          )}

          {tab === "invoices" && (
            <AdminLedgerTab
              invoices={invoices}
              totalLedgerPaid={metrics.totalLedgerPaid}
              onOpenManualPay={() => setShowManualPay(true)}
            />
          )}

          {tab === "plans" && (
            <AdminPlansTab
              plans={plans}
              planDrafts={planDrafts}
              promos={promos}
              newPromoCode={newPromoCode}
              newPromoDesc={newPromoDesc}
              newPromoType={newPromoType}
              newPromoVal={newPromoVal}
              onPlanDraftChange={(code, val) =>
                setPlanDrafts((p) => ({ ...p, [code]: val }))
              }
              onSavePlanPrice={(pl) => void savePlanPrice(pl)}
              onNewPromoCodeChange={setNewPromoCode}
              onNewPromoDescChange={setNewPromoDesc}
              onNewPromoTypeChange={setNewPromoType}
              onNewPromoValChange={setNewPromoVal}
              onAddPromo={() => void addPromo()}
              onTogglePromoActive={(pc) => void togglePromoActive(pc)}
            />
          )}

          {tab === "support" && (
            <AdminTicketsTab
              filteredTickets={filteredTickets}
              logs={logs}
              ticketFilter={ticketFilter}
              replyDrafts={replyDrafts}
              onTicketFilterChange={setTicketFilter}
              onReplyDraftChange={(id, val) =>
                setReplyDrafts((p) => ({ ...p, [id]: val }))
              }
              onReplySupport={(t, st) => void replySupport(t, st)}
            />
          )}
        </main>
      </div>

      <AdminPartnerModal
        open={showAddPartner}
        busy={partnerBusy}
        ownerName={newOwnerName}
        ownerEmail={newOwnerEmail}
        ownerPhone={newOwnerPhone}
        kosName={newKosName}
        kosCity={newKosCity}
        kosType={newKosType}
        kosRooms={newKosRooms}
        kosDesc={newKosDesc}
        onClose={() => setShowAddPartner(false)}
        onOwnerNameChange={setNewOwnerName}
        onOwnerEmailChange={setNewOwnerEmail}
        onOwnerPhoneChange={setNewOwnerPhone}
        onKosNameChange={setNewKosName}
        onKosCityChange={setNewKosCity}
        onKosTypeChange={setNewKosType}
        onKosRoomsChange={setNewKosRooms}
        onKosDescChange={setNewKosDesc}
        onSubmit={handleCreatePartner}
      />

      <AdminManualPaymentModal
        open={showManualPay}
        partners={partners}
        selectedPropertyId={manualPropId}
        plan={manualPlan}
        method={manualMethod}
        onClose={() => setShowManualPay(false)}
        onSelectProperty={setManualPropId}
        onSelectPlan={setManualPlan}
        onMethodChange={setManualMethod}
        onConfirm={() => {
          const target = manualPropId || partners[0]?.propertyId;
          if (target) {
            void runSubAction(
              target,
              manualPlan === "yearly" ? "activate_yearly" : "activate_monthly",
              manualMethod,
            );
          }
          setShowManualPay(false);
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#2B211A] px-4 py-2.5 text-xs font-semibold text-[#FAF8F5] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
