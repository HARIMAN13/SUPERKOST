"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Ban,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Download,
  History,
  Home,
  Layers,
  LifeBuoy,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  PauseCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Tag,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fmtDate, rupiah, TODAY, addDays } from "@/lib/data";
import { downloadCsv } from "@/lib/lib";

type AdminTab = "overview" | "partners" | "invoices" | "plans" | "support";
type SubStatus = "trialing" | "active" | "paused" | "past_due" | "suspended";

const NON_ADMIN_DEMO_EMAILS = new Set([
  "maulana@superkost.id",
  "pemula@superkost.id",
  "darto.staf@superkost.id",
]);

interface PartnerRow {
  propertyId: string;
  slug: string;
  propertyName: string;
  area: string;
  kosType: string;
  businessDescription: string;
  ownerName: string;
  ownerEmail: string;
  roomCount: number;
  occupiedCount: number;
  planCode: "trial" | "monthly" | "yearly";
  status: SubStatus;
  priceAmount: number;
  trialEndsAt: string;
  currentPeriodEnd: string;
  paymentMethod: string;
}

interface AdminInvoice {
  id: string;
  propertyId: string;
  propertyName: string;
  planCode: "monthly" | "yearly";
  amount: number;
  paymentMethod: string;
  gatewayRef: string;
  status: "paid" | "pending";
  paidAt: string;
}

interface AdminPlan {
  code: string;
  name: string;
  priceAmount: number;
  billingCycleDays: number;
  isActive: boolean;
}

interface AdminPromo {
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  usedCount: number;
  maxUses: number;
  validUntil: string;
  isActive: boolean;
}

interface AdminSupportTicket {
  id: string;
  propertyId: string | null;
  propertyName: string;
  subject: string;
  category: string;
  message: string;
  priority: "normal" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved";
  adminReply: string | null;
  createdAt: string;
}

interface AdminAuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetTable: string;
  targetId: string;
  createdAt: string;
}

const DEMO_PARTNERS: PartnerRow[] = [
  {
    propertyId: "demo-prop-1",
    slug: "mulyorejo",
    propertyName: "Kost Mulyorejo Asri",
    area: "Surabaya Timur",
    kosType: "Campur",
    businessDescription: "Kos 3 lantai modern area UNAIR C, fokus deposit escrow & tagihan 4 bank.",
    ownerName: "Muhamad Maulana Rizki",
    ownerEmail: "maulana@superkost.id",
    roomCount: 30,
    occupiedCount: 28,
    planCode: "yearly",
    status: "active",
    priceAmount: 1_490_000,
    trialEndsAt: "2026-11-20",
    currentPeriodEnd: "2027-11-20",
    paymentMethod: "QRIS Dinamis (Sandbox)",
  },
  {
    propertyId: "demo-prop-2",
    slug: "gubeng",
    propertyName: "Kost Gubeng Jaya",
    area: "Surabaya Pusat",
    kosType: "Putri",
    businessDescription: "Kos khusus mahasiswi & karyawati dekat Stasiun Gubeng.",
    ownerName: "Muhamad Maulana Rizki",
    ownerEmail: "maulana@superkost.id",
    roomCount: 16,
    occupiedCount: 14,
    planCode: "monthly",
    status: "active",
    priceAmount: 149_000,
    trialEndsAt: "2026-11-25",
    currentPeriodEnd: "2026-12-25",
    paymentMethod: "VA BCA (Sandbox)",
  },
  {
    propertyId: "demo-prop-3",
    slug: "klampis-grand",
    propertyName: "Grand Klampis Residence (R-03)",
    area: "Surabaya Timur",
    kosType: "Campur",
    businessDescription: "Kos skala besar 160 kamar siklus bayar 3 bulanan, butuh migrasi Excel & jadwal AC 5 bulan.",
    ownerName: "Budi Santoso",
    ownerEmail: "budi.klampis@gmail.com",
    roomCount: 160,
    occupiedCount: 152,
    planCode: "trial",
    status: "trialing",
    priceAmount: 0,
    trialEndsAt: addDays(TODAY, 2),
    currentPeriodEnd: addDays(TODAY, 2),
    paymentMethod: "-",
  },
  {
    propertyId: "demo-prop-4",
    slug: "darmo-indah",
    propertyName: "Kost Darmo Indah",
    area: "Surabaya Selatan",
    kosType: "Putra",
    businessDescription: "Sedang renovasi lantai 2, mengaktifkan fitur Pause Plan sementara.",
    ownerName: "Ibu Ratna Wijaya",
    ownerEmail: "ratna.darmo@gmail.com",
    roomCount: 24,
    occupiedCount: 0,
    planCode: "monthly",
    status: "paused",
    priceAmount: 149_000,
    trialEndsAt: "2026-10-10",
    currentPeriodEnd: "2027-01-10",
    paymentMethod: "VA Mandiri (Sandbox)",
  },
];

const DEMO_INVOICES: AdminInvoice[] = [
  {
    id: "SAAS/2611/8412",
    propertyId: "demo-prop-1",
    propertyName: "Kost Mulyorejo Asri",
    planCode: "yearly",
    amount: 1_490_000,
    paymentMethod: "QRIS Dinamis (Sandbox)",
    gatewayRef: "SBX-PG-881204",
    status: "paid",
    paidAt: "2026-11-20",
  },
  {
    id: "SAAS/2611/9021",
    propertyId: "demo-prop-2",
    propertyName: "Kost Gubeng Jaya",
    planCode: "monthly",
    amount: 149_000,
    paymentMethod: "VA BCA (Sandbox)",
    gatewayRef: "SBX-PG-774129",
    status: "paid",
    paidAt: "2026-11-25",
  },
  {
    id: "SAAS/2612/1148",
    propertyId: "demo-prop-4",
    propertyName: "Kost Darmo Indah",
    planCode: "monthly",
    amount: 149_000,
    paymentMethod: "VA Mandiri (Sandbox)",
    gatewayRef: "SBX-PG-991042",
    status: "paid",
    paidAt: "2026-12-03",
  },
];

const DEMO_PLANS: AdminPlan[] = [
  {
    code: "monthly",
    name: "Lisensi Bulanan — SUPERKOST Pro",
    priceAmount: 149_000,
    billingCycleDays: 30,
    isActive: true,
  },
  {
    code: "yearly",
    name: "Lisensi 1 Tahun Penuh — SUPERKOST Pro",
    priceAmount: 1_490_000,
    billingCycleDays: 365,
    isActive: true,
  },
];

const DEMO_PROMOS: AdminPromo[] = [
  {
    code: "UNAIR2026",
    description: "Diskon 20% Mitra Uji Coba Kampus & Komunitas",
    discountType: "percent",
    discountValue: 20,
    usedCount: 4,
    maxUses: 100,
    validUntil: "2027-12-31",
    isActive: true,
  },
  {
    code: "EARLYBIRD50",
    description: "Potongan Langsung Rp50.000 Pembayaran Pertama",
    discountType: "fixed",
    discountValue: 50_000,
    usedCount: 7,
    maxUses: 100,
    validUntil: "2027-12-31",
    isActive: true,
  },
];

const DEMO_TICKETS: AdminSupportTicket[] = [
  {
    id: "SUP-101",
    propertyId: "demo-prop-3",
    propertyName: "Grand Klampis Residence (R-03)",
    subject: "Permintaan migrasi data 160 kamar dari Excel",
    category: "Onboarding",
    message:
      "Halo tim SUPERKOST, mohon bantuan tim 14-Day Onboarding untuk impor 160 data penghuni triwulanan kami.",
    priority: "high",
    status: "open",
    adminReply: null,
    createdAt: TODAY,
  },
];

const DEMO_LOGS: AdminAuditLog[] = [
  {
    id: "1",
    actorEmail: "owner@mitrakos.id",
    actorRole: "owner",
    action: "saas_subscription_upgraded",
    targetTable: "subscriptions",
    targetId: "demo-prop-1",
    createdAt: "2026-12-10 14:22",
  },
  {
    id: "2",
    actorEmail: "ratna.darmo@gmail.com",
    actorRole: "owner",
    action: "saas_subscription_pause_toggled",
    targetTable: "subscriptions",
    targetId: "demo-prop-4",
    createdAt: "2026-12-09 09:15",
  },
];

function BrandLogo() {
  return (
    <div className="flex items-center">
      <span className="font-display text-[17px] font-bold tracking-[-0.04em] text-[#2B211A]">
        SUPERKOST
      </span>
      <span className="ml-1 size-1.5 rounded-full bg-[#8A623E]" />
      <span className="ml-2 rounded-md bg-[#EAE3D7] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#5C432C]">
        HQ
      </span>
    </div>
  );
}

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

  // Plan Price inline edit state
  const [planDrafts, setPlanDrafts] = useState<Record<string, number>>({});

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadAdminData = useCallback(async () => {
    if (!supabase) {
      setIsDemoMode(true);
      setNeedsLogin(false);
      setIsAdmin(true);
      setLoading(false);
      return;
    }

    const client = supabase;
    try {
      const {
        data: { session },
      } = await client.auth.getSession();

      if (!session?.user) {
        setUserEmail(null);
        setNeedsLogin(true);
        setIsAdmin(false);
        setIsDemoMode(false);
        setLoading(false);
        return;
      }

      setNeedsLogin(false);
      setUserEmail(session.user.email ?? null);

      const { data: prof } = await client
        .from("profiles")
        .select("is_platform_admin")
        .eq("id", session.user.id)
        .single();

      const cleanEmail = (session.user.email || "").trim().toLowerCase();
      const allowed =
        Boolean(prof?.is_platform_admin) && !NON_ADMIN_DEMO_EMAILS.has(cleanEmail);

      if (!allowed) {
        setIsAdmin(false);
        setIsDemoMode(false);
        setLoading(false);
        return;
      }

      setIsAdmin(true);
      setIsDemoMode(false);

      // Select properties with optional onboarding profile columns (graceful fallback)
      let propsRows: {
        id: string;
        slug: string;
        name: string;
        area: string;
        owner_id: string | null;
        kos_type?: string | null;
        business_description?: string | null;
      }[] | null = null;

      const propsRich = await client
        .from("properties")
        .select("id, slug, name, area, owner_id, kos_type, business_description")
        .order("name");

      if (!propsRich.error) {
        propsRows = propsRich.data;
      } else {
        const propsBasic = await client
          .from("properties")
          .select("id, slug, name, area, owner_id")
          .order("name");
        propsRows = propsBasic.data;
      }

      const [
        subsRes,
        invsRes,
        roomsRes,
        profsRes,
        plansRes,
        promosRes,
        tktRes,
        logsRes,
      ] = await Promise.all([
        client
          .from("subscriptions")
          .select(
            "property_id, plan_code, status, price_amount, trial_ends_at, current_period_end, payment_method",
          ),
        client
          .from("saas_invoices")
          .select("id, property_id, plan_code, amount, payment_method, gateway_ref, status, paid_at")
          .order("paid_at", { ascending: false }),
        client.from("rooms").select("property_id, current_status"),
        client.from("profiles").select("id, full_name, email"),
        client
          .from("subscription_plans")
          .select("code, name, price_amount, billing_cycle_days, is_active"),
        client
          .from("promo_codes")
          .select(
            "code, description, discount_type, discount_value, used_count, max_uses, valid_until, is_active",
          )
          .order("code"),
        client
          .from("support_tickets")
          .select(
            "id, property_id, subject, category, message, priority, status, admin_reply, created_at",
          )
          .order("created_at", { ascending: false }),
        client
          .from("audit_logs")
          .select("id, actor_email, actor_role, action, target_table, target_id, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      const profMap = new Map(
        (profsRes.data ?? []).map((p) => [
          p.id,
          { name: p.full_name, email: p.email || "-" },
        ]),
      );
      const subMap = new Map((subsRes.data ?? []).map((s) => [s.property_id, s]));
      const propMap = new Map((propsRows ?? []).map((p) => [p.id, p]));

      const roomStats = new Map<string, { total: number; occ: number }>();
      for (const r of roomsRes.data ?? []) {
        const cur = roomStats.get(r.property_id) ?? { total: 0, occ: 0 };
        cur.total += 1;
        if (r.current_status !== "vacant") cur.occ += 1;
        roomStats.set(r.property_id, cur);
      }

      if (propsRows) {
        const mapped = propsRows.map((p) => {
          const owner = p.owner_id ? profMap.get(p.owner_id) : undefined;
          const sub = subMap.get(p.id);
          const rc = roomStats.get(p.id) ?? { total: 0, occ: 0 };
          return {
            propertyId: p.id,
            slug: p.slug,
            propertyName: p.name,
            area: p.area || "Surabaya",
            kosType: p.kos_type || "Campur",
            businessDescription: p.business_description || "",
            ownerName: owner?.name || "Pemilik Kos",
            ownerEmail: owner?.email || "-",
            roomCount: rc.total,
            occupiedCount: rc.occ,
            planCode: (sub?.plan_code as PartnerRow["planCode"]) ?? "trial",
            status: (sub?.status as SubStatus) ?? "trialing",
            priceAmount: Number(sub?.price_amount ?? 0),
            trialEndsAt: sub?.trial_ends_at || addDays(TODAY, 14),
            currentPeriodEnd: sub?.current_period_end || addDays(TODAY, 14),
            paymentMethod: sub?.payment_method || "-",
          };
        });
        setPartners(mapped);
        if (mapped.length > 0 && !manualPropId) {
          setManualPropId(mapped[0].propertyId);
        }
      }

      if (invsRes.data) {
        setInvoices(
          invsRes.data.map((i) => ({
            id: i.id,
            propertyId: i.property_id,
            propertyName: propMap.get(i.property_id)?.name || "Properti Kos",
            planCode: i.plan_code === "yearly" ? "yearly" : "monthly",
            amount: Number(i.amount),
            paymentMethod: i.payment_method,
            gatewayRef: i.gateway_ref,
            status: i.status === "pending" ? "pending" : "paid",
            paidAt: i.paid_at ? i.paid_at.slice(0, 10) : TODAY,
          })),
        );
      }

      if (plansRes.data && plansRes.data.length > 0) {
        setPlans(
          plansRes.data.map((pl) => ({
            code: pl.code,
            name: pl.name,
            priceAmount: Number(pl.price_amount),
            billingCycleDays: pl.billing_cycle_days,
            isActive: Boolean(pl.is_active),
          })),
        );
      }

      if (promosRes.data) {
        setPromos(
          promosRes.data.map((pc) => ({
            code: pc.code,
            description: pc.description || "",
            discountType: pc.discount_type === "fixed" ? "fixed" : "percent",
            discountValue: Number(pc.discount_value),
            usedCount: pc.used_count,
            maxUses: pc.max_uses,
            validUntil: pc.valid_until,
            isActive: Boolean(pc.is_active),
          })),
        );
      }

      if (tktRes.data) {
        setTickets(
          tktRes.data.map((t) => ({
            id: t.id,
            propertyId: t.property_id,
            propertyName: t.property_id ? propMap.get(t.property_id)?.name || "-" : "Umum",
            subject: t.subject,
            category: t.category,
            message: t.message,
            priority:
              t.priority === "urgent" ? "urgent" : t.priority === "high" ? "high" : "normal",
            status:
              t.status === "resolved"
                ? "resolved"
                : t.status === "in_progress"
                  ? "in_progress"
                  : "open",
            adminReply: t.admin_reply,
            createdAt: t.created_at ? t.created_at.slice(0, 10) : TODAY,
          })),
        );
      }

      if (logsRes.data) {
        setLogs(
          logsRes.data.map((l) => ({
            id: String(l.id),
            actorEmail: l.actor_email || "system",
            actorRole: l.actor_role || "-",
            action: l.action,
            targetTable: l.target_table || "-",
            targetId: l.target_id || "-",
            createdAt: l.created_at ? l.created_at.slice(0, 16).replace("T", " ") : TODAY,
          })),
        );
      }
    } catch {
      notify("Gagal memuat data konsol Admin.");
    } finally {
      setLoading(false);
    }
  }, [manualPropId]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const metrics = useMemo(() => {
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
    action: "extend_trial" | "activate_monthly" | "activate_yearly" | "pause" | "suspend" | "unsuspend",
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
      const { data, error } = await supabase.rpc("admin_update_subscription", {
        p_property_id: propertyId,
        p_action: action,
        p_days: 7,
      });
      if (error || (data && !(data as { ok?: boolean }).ok)) {
        notify(
          `Gagal sinkron Admin RPC: ${error?.message || (data as { error?: string })?.error}`,
        );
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
        setPartnerBusy(false);
        return;
      }

      const token = (await supabase.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/admin/partners", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token || ""}`,
        },
        body: JSON.stringify({
          fullName: newOwnerName.trim(),
          email: newOwnerEmail.trim(),
          phone: newOwnerPhone.trim(),
          propertyName: newKosName.trim(),
          city: newKosCity.trim(),
          kosType: newKosType,
          totalRooms: newKosRooms,
          businessDescription: newKosDesc.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        notify(data.error || "Gagal mendaftarkan mitra kos baru.");
        setPartnerBusy(false);
        return;
      }

      setShowAddPartner(false);
      setNewOwnerName("");
      setNewOwnerEmail("");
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
    if (!isDemoMode && supabase) {
      await supabase.from("promo_codes").upsert({
        code: item.code,
        description: item.description,
        discount_type: item.discountType,
        discount_value: item.discountValue,
        max_uses: item.maxUses,
        valid_until: item.validUntil,
        is_active: true,
      });
    }
    notify(`Kode promo ${code} diaktifkan.`);
  };

  const togglePromoActive = async (pc: AdminPromo) => {
    const nextState = !pc.isActive;
    setPromos((prev) =>
      prev.map((x) => (x.code === pc.code ? { ...x, isActive: nextState } : x)),
    );
    if (!isDemoMode && supabase) {
      await supabase
        .from("promo_codes")
        .update({ is_active: nextState })
        .eq("code", pc.code);
    }
    notify(`Promo ${pc.code} ${nextState ? "diaktifkan" : "dinonaktifkan"}.`);
  };

  const savePlanPrice = async (pl: AdminPlan) => {
    const nextPrice = planDrafts[pl.code] ?? pl.priceAmount;
    if (nextPrice < 0) return;
    setPlans((prev) =>
      prev.map((x) => (x.code === pl.code ? { ...x, priceAmount: nextPrice } : x)),
    );
    if (!isDemoMode && supabase) {
      await supabase
        .from("subscription_plans")
        .update({ price_amount: nextPrice })
        .eq("code", pl.code);
    }
    notify(`Harga paket ${pl.code} diperbarui menjadi ${rupiah(nextPrice)}.`);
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
      await supabase
        .from("support_tickets")
        .update({
          status: nextStatus,
          admin_reply: reply,
          updated_at: new Date().toISOString(),
        })
        .eq("id", t.id);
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

  // Strict unauthenticated screen (when Supabase is active and no session exists)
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
            <BrandLogo />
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

  // Strict 403 gate for Owner/Staff accounts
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
            <BrandLogo />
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

  const badgeCls = (st: SubStatus) =>
    ({
      trialing: "bg-amber-50 text-amber-800 border-amber-200",
      active: "bg-emerald-50 text-emerald-800 border-emerald-200",
      paused: "bg-stone-100 text-stone-700 border-stone-300",
      past_due: "bg-rose-50 text-rose-700 border-rose-200",
      suspended: "bg-rose-100 text-rose-900 border-rose-300",
    })[st];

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

  const tabTitles: Record<AdminTab, { title: string; sub: string }> = {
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

  const maxGrowth = Math.max(...metrics.growthSeries.map((g) => g.val), 1);

  return (
    <div
      className="min-h-screen bg-[#FAF8F5] text-[#2B211A]"
      style={{
        backgroundImage:
          "radial-gradient(at 15% 0%, rgba(212, 180, 131, 0.13) 0px, transparent 50%), radial-gradient(at 85% 10%, rgba(138, 101, 67, 0.09) 0px, transparent 50%)",
      }}
    >
      {/* Desktop Left Sidebar matching /app exact aesthetic */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-[224px] flex-col bg-[#F3EFE8] text-[#2B211A] border-r border-[#E4DDD0]">
        <div className="flex h-[68px] items-center justify-between border-b border-[#E4DDD0] px-4">
          <Link href="/" className="flex items-center">
            <BrandLogo />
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

      {/* Mobile Slide Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-[250px] flex-col bg-[#F3EFE8] border-r border-[#E4DDD0] p-3 space-y-3">
            <div className="flex items-center justify-between border-b border-[#E4DDD0] pb-3">
              <BrandLogo />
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

      {/* Main Content Container */}
      <div className="lg:pl-[224px] flex flex-col min-h-screen">
        {/* Clean White Sticky Topbar matching /app */}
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
              {tabTitles[tab].title}
            </p>
            <p className="text-[11px] text-stone-500 truncate">
              {tabTitles[tab].sub}
            </p>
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
          {/* OVERVIEW & ANALITIK */}
          {tab === "overview" && (
            <div className="space-y-4">
              {/* Row 1: 4 Clean Executive KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-500">
                      Monthly Recurring Revenue (MRR)
                    </span>
                    <span className="flex size-7 items-center justify-center rounded-lg bg-[#F6EFE6] text-[#5C432C]">
                      <TrendingUp className="size-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-[#2B211A] tabular-nums">
                    {rupiah(metrics.mrr)}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                    Proyeksi ARR: <b>{rupiah(metrics.arr)}</b>/thn
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-500">
                      Portofolio Mitra &amp; Kamar
                    </span>
                    <span className="flex size-7 items-center justify-center rounded-lg bg-[#F6EFE6] text-[#5C432C]">
                      <Building2 className="size-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-[#2B211A] tabular-nums">
                    {partners.length} Properti
                  </p>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {metrics.uniqueOwners} pemilik · {metrics.totalOcc}/{metrics.totalRooms} kamar ({metrics.occRate}% terisi)
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-500">
                      Konversi Trial → Berbayar
                    </span>
                    <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="size-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                    {metrics.convPct}%
                  </p>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {metrics.activeCount} aktif · {metrics.trialCount} trial · {metrics.pausedOrSuspended} jeda/nonaktif
                  </p>
                </div>

                <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-stone-500">
                      Radar Onboarding &amp; Tiket
                    </span>
                    <span className="flex size-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                      <Sparkles className="size-4" />
                    </span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-amber-700 tabular-nums">
                    {metrics.expiringTrials.length} Trial ≤ 3 Hari
                  </p>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {metrics.openSupport} tiket bantuan menunggu respons
                  </p>
                </div>
              </div>

              {/* Row 2: MRR Growth Chart + Plan Composition */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4">
                <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#2B211A]">
                        Tren Pertumbuhan MRR (6 Bulan Terakhir)
                      </h2>
                      <p className="text-[11px] text-stone-500">
                        Pendapatan langganan berulang properti mitra · periode berjalan Desember 2026
                      </p>
                    </div>
                    <span className="rounded-full bg-[#F6EFE6] px-2.5 py-0.5 text-[10.5px] font-bold text-[#5C432C]">
                      ARPU: {rupiah(metrics.arpu)}/bln
                    </span>
                  </div>
                  <div className="grid grid-cols-6 items-end gap-3 h-40 pt-4 border-b border-[#E6E2D8] pb-2">
                    {metrics.growthSeries.map((pt, i) => {
                      const pct = Math.max(16, Math.round((pt.val / maxGrowth) * 100));
                      const isCur = i === metrics.growthSeries.length - 1;
                      return (
                        <div key={pt.m} className="flex flex-col items-center justify-end h-full gap-1.5">
                          <span className="text-[10px] font-semibold text-stone-500 tabular-nums">
                            {pt.val >= 1_000_000
                              ? `${(pt.val / 1_000_000).toFixed(1)}jt`
                              : `${Math.round(pt.val / 1000)}rb`}
                          </span>
                          <div
                            className={`w-full max-w-[44px] rounded-t-md transition-all ${
                              isCur ? "bg-[#5C432C]" : "bg-[#D8C7AE]"
                            }`}
                            style={{ height: `${pct}%` }}
                          />
                          <span className="text-[11px] font-semibold text-[#2B211A]">
                            {pt.m}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3.5">
                  <h2 className="font-display text-sm font-bold text-[#2B211A]">
                    Komposisi Paket Langganan Mitra
                  </h2>
                  <div className="space-y-3 text-xs">
                    {[
                      {
                        label: "Lisensi Tahunan (Rp1,49jt/thn)",
                        count: metrics.activeYearly,
                        color: "bg-[#5C432C]",
                      },
                      {
                        label: "Lisensi Bulanan (Rp149rb/bln)",
                        count: metrics.activeMonthly,
                        color: "bg-[#C5A572]",
                      },
                      {
                        label: "Trial Gratis 14 Hari",
                        count: metrics.trialCount,
                        color: "bg-amber-500",
                      },
                      {
                        label: "Dijeda (Renovasi) / Suspended",
                        count: metrics.pausedOrSuspended,
                        color: "bg-stone-400",
                      },
                    ].map((row) => {
                      const pct = partners.length
                        ? Math.round((row.count / partners.length) * 100)
                        : 0;
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="font-medium text-stone-700">{row.label}</span>
                            <span className="font-bold text-[#2B211A] tabular-nums">
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#F3EFE8] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${row.color}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F0ECE4] text-[11px]">
                    <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                      <p className="text-stone-500">Total Ledger SaaS</p>
                      <p className="font-bold text-[#2B211A] text-sm">
                        {rupiah(metrics.totalLedgerPaid)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAF8F5] p-2.5">
                      <p className="text-stone-500">Rata-rata Okupansi</p>
                      <p className="font-bold text-emerald-700 text-sm">
                        {metrics.occRate}% Terisi
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              {/* Row 3: Live Partners Health Table + Combined Right Feed */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4 items-start">
                <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-2.5">
                    <h2 className="font-display text-sm font-bold text-[#2B211A]">
                      Kesehatan Properti &amp; Onboarding Mitra
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("partners")}
                      className="text-xs font-semibold text-[#5C432C] hover:underline"
                    >
                      Kelola Semua →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E6E2D8] text-[10.5px] uppercase text-stone-400">
                          <th className="py-2 pr-3">Properti &amp; Usaha</th>
                          <th className="py-2 pr-3">Okupansi</th>
                          <th className="py-2 pr-3">Paket &amp; Status</th>
                          <th className="py-2 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0ECE4]">
                        {partners.slice(0, 6).map((p) => {
                          const occ = p.roomCount
                            ? Math.round((p.occupiedCount / p.roomCount) * 100)
                            : 0;
                          return (
                            <tr key={p.propertyId} className="hover:bg-[#FAF8F5]">
                              <td className="py-2.5 pr-3 max-w-[230px]">
                                <p className="font-bold text-[#2B211A] truncate">
                                  {p.propertyName}{" "}
                                  <span className="font-normal text-[10.5px] text-stone-500">
                                    ({p.kosType})
                                  </span>
                                </p>
                                <p className="text-[10.5px] text-stone-500 truncate">
                                  {p.ownerName} · {p.area}
                                </p>
                                {p.businessDescription && (
                                  <p className="text-[10px] text-stone-400 truncate">
                                    {p.businessDescription}
                                  </p>
                                )}
                              </td>
                              <td className="py-2.5 pr-3 whitespace-nowrap">
                                <p className="font-semibold text-[#2B211A] tabular-nums">
                                  {p.occupiedCount}/{p.roomCount} ({occ}%)
                                </p>
                                <div className="mt-1 h-1.5 w-20 rounded-full bg-stone-100 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#5C432C]"
                                    style={{ width: `${occ}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-2.5 pr-3 whitespace-nowrap">
                                <span
                                  className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${badgeCls(p.status)}`}
                                >
                                  {p.planCode} · {p.status}
                                </span>
                                <p className="mt-0.5 text-[10px] text-stone-400">
                                  s.d. {fmtDate(p.currentPeriodEnd)}
                                </p>
                              </td>
                              <td className="py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setTab("partners")}
                                  className="rounded-lg border border-[#E6E2D8] px-2.5 py-1 text-[11px] font-semibold text-[#5C432C] hover:bg-[#F6EFE6]"
                                >
                                  Kelola
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-2.5">
                    <h2 className="font-display text-sm font-bold text-[#2B211A]">
                      Radar Trial, Tiket &amp; Aktivitas Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("support")}
                      className="text-xs font-semibold text-[#5C432C] hover:underline"
                    >
                      Lihat Inbox →
                    </button>
                  </div>

                  {metrics.expiringTrials.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">
                        Trial Hampir Habis (≤ 3 Hari)
                      </p>
                      {metrics.expiringTrials.map((p) => (
                        <div
                          key={p.propertyId}
                          className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#2B211A] truncate">
                              {p.propertyName}
                            </p>
                            <p className="text-[11px] text-stone-600">
                              Habis {fmtDate(p.trialEndsAt)} · {p.roomCount} kmr
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void runSubAction(p.propertyId, "extend_trial")}
                            className="shrink-0 rounded-lg bg-[#5C432C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#483422]"
                          >
                            +7 Hari
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-stone-400">
                      Tiket Bantuan Mitra
                    </p>
                    {tickets.slice(0, 3).map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3 text-xs flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#2B211A] truncate">{t.subject}</p>
                          <p className="text-[11px] text-stone-500">
                            {t.propertyName} · {t.category}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab("support")}
                          className="shrink-0 rounded-full border border-[#E2D3C1] bg-white px-2 py-0.5 text-[10px] font-bold text-[#5C432C]"
                        >
                          {t.status === "resolved" ? "Selesai" : "Balas"}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[#F0ECE4]">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-stone-400">
                      Log Audit Terakhir
                    </p>
                    {logs.slice(0, 3).map((l) => (
                      <div
                        key={l.id}
                        className="flex items-center justify-between text-[11px] text-stone-600"
                      >
                        <span className="truncate font-mono">{l.action}</span>
                        <span className="shrink-0 text-stone-400">{l.createdAt}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* PARTNERS TAB */}
          {tab === "partners" && (
            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "active", "trialing", "paused", "suspended"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                          statusFilter === st
                            ? "border-[#5C432C] bg-[#5C432C] text-white"
                            : "border-[#E6E2D8] bg-white text-stone-600 hover:bg-[#FAF8F5]"
                        }`}
                      >
                        {st === "all"
                          ? `Semua (${partners.length})`
                          : st.toUpperCase()}
                      </button>
                    ),
                  )}
                </div>

                <div className="relative flex-1 min-w-[220px] max-w-xs">
                  <Search className="size-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Cari nama kos, pemilik, email..."
                    className="h-9 w-full rounded-lg border border-[#E6E2D8] pl-9 pr-3 text-xs outline-none focus:border-[#5C432C]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {filteredPartners.map((p) => {
                  const occPct = p.roomCount
                    ? Math.round((p.occupiedCount / p.roomCount) * 100)
                    : 0;
                  return (
                    <div
                      key={p.propertyId}
                      className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5]/60 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-[#2B211A]">
                            {p.propertyName}
                          </h3>
                          <span className="rounded-md bg-[#EAE3D7] px-2 py-0.5 text-[10px] font-semibold text-[#5C432C]">
                            Kos {p.kosType}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${badgeCls(p.status)}`}
                          >
                            {p.planCode} · {p.status}
                          </span>
                        </div>
                        <p className="text-xs text-stone-600 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5 text-stone-400" /> {p.ownerName} (
                            <span className="font-mono text-[11px]">{p.ownerEmail}</span>)
                          </span>
                          <span>· {p.area}</span>
                          <span>
                            · Okupansi <b>{p.occupiedCount}/{p.roomCount}</b> ({occPct}%)
                          </span>
                          <span>· Berlaku s.d. {fmtDate(p.currentPeriodEnd)}</span>
                        </p>
                        {p.businessDescription && (
                          <p className="text-[11px] text-stone-500 italic">
                            Catatan usaha: &ldquo;{p.businessDescription}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void runSubAction(p.propertyId, "extend_trial")}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          <CalendarPlus className="size-3.5" /> +7d Trial
                        </button>
                        <button
                          type="button"
                          onClick={() => void runSubAction(p.propertyId, "activate_monthly")}
                          className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          Aktifkan Bulanan
                        </button>
                        <button
                          type="button"
                          onClick={() => void runSubAction(p.propertyId, "activate_yearly")}
                          className="rounded-lg bg-[#5C432C] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#483422]"
                        >
                          Aktifkan Tahunan
                        </button>
                        {p.status !== "paused" && (
                          <button
                            type="button"
                            onClick={() => void runSubAction(p.propertyId, "pause")}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                          >
                            <PauseCircle className="size-3.5" /> Pause
                          </button>
                        )}
                        {p.status === "suspended" ? (
                          <button
                            type="button"
                            onClick={() => void runSubAction(p.propertyId, "unsuspend")}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            Pulihkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void runSubAction(p.propertyId, "suspend")}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Ban className="size-3.5" /> Suspend
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* INVOICES LEDGER TAB */}
          {tab === "invoices" && (
            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#2B211A]">
                    Ledger Pendapatan SaaS ({invoices.length} Transaksi)
                  </h2>
                  <p className="text-xs text-stone-500">
                    Total pendapatan B2B tercatat: <b>{rupiah(metrics.totalLedgerPaid)}</b>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualPay(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5C432C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#483422]"
                  >
                    <Plus className="size-3.5 text-[#C5A572]" /> Catat Bayar B2B Manual
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `superkost-saas-ledger-${TODAY}.csv`,
                        [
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
                        ],
                      )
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
                        <td className="py-3 pr-3 font-mono font-bold text-[#2B211A]">
                          {inv.id}
                        </td>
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
          )}

          {/* PLANS & PROMO TAB */}
          {tab === "plans" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
                <h2 className="font-display text-sm font-bold text-[#2B211A]">
                  Katalog Harga Paket SaaS Resmi
                </h2>
                <div className="space-y-3">
                  {plans.map((pl) => (
                    <div
                      key={pl.code}
                      className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm text-[#2B211A]">{pl.name}</p>
                          <p className="text-[11px] text-stone-500">
                            Kode: <span className="font-mono">{pl.code}</span> · Siklus{" "}
                            {pl.billingCycleDays} hari
                          </p>
                        </div>
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          Aktif
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={planDrafts[pl.code] ?? pl.priceAmount}
                          onChange={(e) =>
                            setPlanDrafts((p) => ({
                              ...p,
                              [pl.code]: Number(e.target.value) || 0,
                            }))
                          }
                          className="h-9 flex-1 rounded-lg border border-[#E6E2D8] bg-white px-3 font-mono text-xs font-bold text-[#2B211A]"
                        />
                        <button
                          type="button"
                          onClick={() => void savePlanPrice(pl)}
                          className="h-9 rounded-lg bg-[#5C432C] px-3 text-xs font-semibold text-white hover:bg-[#483422]"
                        >
                          Simpan Harga
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-4">
                <h2 className="font-display text-sm font-bold text-[#2B211A]">
                  Kelola Voucher Promo
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value)}
                    placeholder="Kode (LAUNCH20)"
                    className="h-9 rounded-lg border border-[#E6E2D8] px-3 text-xs uppercase font-mono"
                  />
                  <select
                    value={newPromoType}
                    onChange={(e) =>
                      setNewPromoType(e.target.value as "percent" | "fixed")
                    }
                    className="h-9 rounded-lg border border-[#E6E2D8] px-2 text-xs bg-white"
                  >
                    <option value="percent">Persen (%)</option>
                    <option value="fixed">Potongan (Rp)</option>
                  </select>
                  <input
                    type="number"
                    value={newPromoVal}
                    onChange={(e) => setNewPromoVal(Number(e.target.value))}
                    className="h-9 rounded-lg border border-[#E6E2D8] px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void addPromo()}
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#5C432C] text-xs font-semibold text-white hover:bg-[#483422]"
                  >
                    <Plus className="size-3.5" /> Tambah
                  </button>
                </div>
                <input
                  value={newPromoDesc}
                  onChange={(e) => setNewPromoDesc(e.target.value)}
                  placeholder="Deskripsi promo (opsional)"
                  className="h-9 w-full rounded-lg border border-[#E6E2D8] px-3 text-xs"
                />
                <div className="space-y-2">
                  {promos.map((pc) => (
                    <div
                      key={pc.code}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-[#2B211A]">
                          {pc.code}{" "}
                          <span className="font-sans font-semibold text-emerald-700">
                            (
                            {pc.discountType === "percent"
                              ? `${pc.discountValue}%`
                              : rupiah(pc.discountValue)}
                            )
                          </span>
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {pc.description} · Terpakai {pc.usedCount}/{pc.maxUses}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void togglePromoActive(pc)}
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border ${
                          pc.isActive
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-stone-300 bg-white text-stone-500"
                        }`}
                      >
                        {pc.isActive ? "Aktif" : "Nonaktif"}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* SUPPORT & AUDIT TAB */}
          {tab === "support" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#2B211A]">
                    Inbox Tiket Bantuan Mitra
                  </h2>
                  <div className="flex gap-1">
                    {(["all", "open", "resolved"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setTicketFilter(f)}
                        className={`rounded-md px-2.5 py-1 text-[10.5px] font-semibold ${
                          ticketFilter === f
                            ? "bg-[#5C432C] text-white"
                            : "bg-[#FAF8F5] text-stone-600"
                        }`}
                      >
                        {f === "all" ? "Semua" : f === "open" ? "Terbuka" : "Selesai"}
                      </button>
                    ))}
                  </div>
                </div>
                {filteredTickets.length === 0 ? (
                  <p className="py-8 text-center text-xs text-stone-400">
                    Tidak ada tiket pada filter ini.
                  </p>
                ) : (
                  filteredTickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#2B211A]">{t.subject}</p>
                          <p className="text-[11px] text-stone-500">
                            {t.propertyName} · {t.category} · {fmtDate(t.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            t.status === "resolved"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-stone-700 leading-relaxed">{t.message}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          "Jadwal 14-Day Assisted Onboarding telah dikonfirmasi tim.",
                          "Konfigurasi 4 rekening & WhatsApp siap digunakan.",
                        ].map((tpl) => (
                          <button
                            key={tpl}
                            type="button"
                            onClick={() =>
                              setReplyDrafts((p) => ({ ...p, [t.id]: tpl }))
                            }
                            className="rounded-md border border-[#E2D3C1] bg-white px-2 py-0.5 text-[10px] text-[#5C432C] hover:bg-[#F6EFE6]"
                          >
                            + Template Balasan
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2 pt-1">
                        <input
                          value={replyDrafts[t.id] ?? t.adminReply ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((p) => ({ ...p, [t.id]: e.target.value }))
                          }
                          placeholder="Tulis balasan resmi tim SUPERKOST..."
                          className="h-8 flex-1 rounded-lg border border-[#E6E2D8] bg-white px-2.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => void replySupport(t, "resolved")}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#5C432C] px-3 text-[11px] font-semibold text-white hover:bg-[#483422]"
                        >
                          <Send className="size-3" /> Selesaikan
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </section>

              <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
                <h2 className="font-display text-sm font-bold text-[#2B211A] flex items-center gap-1.5">
                  <History className="size-4 text-[#5C432C]" /> Audit Log Keamanan Platform
                </h2>
                <div className="space-y-2 max-h-[440px] overflow-y-auto">
                  {logs.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] px-3 py-2 text-[11.5px] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-[#2B211A] truncate">
                          {l.action}
                        </p>
                        <p className="text-stone-500 truncate">
                          {l.actorEmail} ({l.actorRole}) → {l.targetTable}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-stone-400">
                        {l.createdAt}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Modal: Daftarkan Mitra Kos Baru (Assisted Onboarding) */}
      {showAddPartner && (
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
                onClick={() => setShowAddPartner(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePartner} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block font-semibold text-stone-700">
                    Nama Pemilik Kos *
                  </span>
                  <input
                    required
                    value={newOwnerName}
                    onChange={(e) => setNewOwnerName(e.target.value)}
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
                    value={newOwnerEmail}
                    onChange={(e) => setNewOwnerEmail(e.target.value)}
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
                    value={newOwnerPhone}
                    onChange={(e) => setNewOwnerPhone(e.target.value)}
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
                    value={newKosName}
                    onChange={(e) => setNewKosName(e.target.value)}
                    placeholder="Kost Klampis Jaya"
                    className="h-9 w-full rounded-lg border border-stone-300 px-3 outline-none focus:border-[#5C432C]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="mb-1 block font-semibold text-stone-700">Kota</span>
                  <input
                    value={newKosCity}
                    onChange={(e) => setNewKosCity(e.target.value)}
                    className="h-9 w-full rounded-lg border border-stone-300 px-2.5 outline-none focus:border-[#5C432C]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-semibold text-stone-700">Kategori</span>
                  <select
                    value={newKosType}
                    onChange={(e) =>
                      setNewKosType(e.target.value as "Campur" | "Putra" | "Putri")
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
                    value={newKosRooms}
                    onChange={(e) => setNewKosRooms(Number(e.target.value) || 10)}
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
                  value={newKosDesc}
                  onChange={(e) => setNewKosDesc(e.target.value)}
                  placeholder="Kebutuhan khusus onboarding / migrasi data Excel..."
                  className="w-full rounded-lg border border-stone-300 p-2.5 outline-none focus:border-[#5C432C]"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPartner(false)}
                  className="h-9 rounded-lg border border-stone-300 px-4 font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={partnerBusy}
                  className="h-9 rounded-lg bg-[#5C432C] px-4 font-semibold text-white hover:bg-[#483422] disabled:opacity-50"
                >
                  {partnerBusy ? "Menyimpan..." : "Buat Akun & Properti"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Catat Pembayaran B2B Manual */}
      {showManualPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] bg-white p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-3">
              <h3 className="font-display text-base font-bold text-[#2B211A]">
                Catat Pembayaran Langganan B2B Manual
              </h3>
              <button
                type="button"
                onClick={() => setShowManualPay(false)}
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
                value={manualPropId || partners[0]?.propertyId || ""}
                onChange={(e) => setManualPropId(e.target.value)}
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
                value={manualPlan}
                onChange={(e) =>
                  setManualPlan(e.target.value as "monthly" | "yearly")
                }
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
                value={manualMethod}
                onChange={(e) => setManualMethod(e.target.value)}
                className="h-9 w-full rounded-lg border border-stone-300 px-3"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowManualPay(false)}
                className="h-9 rounded-lg border border-stone-300 px-4 font-semibold text-stone-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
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
                className="h-9 rounded-lg bg-[#5C432C] px-4 font-semibold text-white hover:bg-[#483422]"
              >
                Konfirmasi &amp; Aktifkan Paket
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#2B211A] px-4 py-2.5 text-xs font-semibold text-[#FAF8F5] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
