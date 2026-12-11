"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Ban,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Database,
  Download,
  History,
  Layers,
  LifeBuoy,
  Loader2,
  LogOut,
  PauseCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Tag,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fmtDate, rupiah, TODAY, addDays } from "@/lib/data";
import { downloadCsv } from "@/lib/lib";

type AdminTab = "overview" | "partners" | "invoices" | "plans" | "support";
type SubStatus = "trialing" | "active" | "paused" | "past_due" | "suspended";

interface PartnerRow {
  propertyId: string;
  slug: string;
  propertyName: string;
  area: string;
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
    message: "Halo tim SUPERKOST, mohon bantuan tim 14-Day Onboarding untuk impor 160 data penghuni triwulanan kami.",
    priority: "high",
    status: "open",
    adminReply: null,
    createdAt: TODAY,
  },
];

const DEMO_LOGS: AdminAuditLog[] = [
  {
    id: "1",
    actorEmail: "maulana@superkost.id",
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

export default function AdminHqPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SubStatus>("all");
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

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadAdminData = useCallback(async () => {
    if (!supabase) {
      setIsDemoMode(true);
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
        setIsDemoMode(true);
        setIsAdmin(true);
        setLoading(false);
        return;
      }

      setUserEmail(session.user.email ?? null);
      const { data: prof } = await client
        .from("profiles")
        .select("is_platform_admin")
        .eq("id", session.user.id)
        .single();

      if (!prof?.is_platform_admin) {
        setIsAdmin(false);
        setIsDemoMode(false);
        setLoading(false);
        return;
      }

      setIsAdmin(true);
      setIsDemoMode(false);

      const [
        propsRes,
        subsRes,
        invsRes,
        roomsRes,
        profsRes,
        plansRes,
        promosRes,
        tktRes,
        logsRes,
      ] = await Promise.all([
        client.from("properties").select("id, slug, name, area, owner_id").order("name"),
        client
          .from("subscriptions")
          .select("property_id, plan_code, status, price_amount, trial_ends_at, current_period_end, payment_method"),
        client
          .from("saas_invoices")
          .select("id, property_id, plan_code, amount, payment_method, gateway_ref, status, paid_at")
          .order("paid_at", { ascending: false }),
        client.from("rooms").select("property_id, current_status"),
        client.from("profiles").select("id, full_name, email"),
        client.from("subscription_plans").select("code, name, price_amount, billing_cycle_days, is_active"),
        client
          .from("promo_codes")
          .select("code, description, discount_type, discount_value, used_count, max_uses, valid_until, is_active")
          .order("code"),
        client
          .from("support_tickets")
          .select("id, property_id, subject, category, message, priority, status, admin_reply, created_at")
          .order("created_at", { ascending: false }),
        client
          .from("audit_logs")
          .select("id, actor_email, actor_role, action, target_table, target_id, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      const profMap = new Map(
        (profsRes.data ?? []).map((p) => [p.id, { name: p.full_name, email: p.email || "-" }]),
      );
      const subMap = new Map((subsRes.data ?? []).map((s) => [s.property_id, s]));
      const propMap = new Map((propsRes.data ?? []).map((p) => [p.id, p]));

      const roomStats = new Map<string, { total: number; occ: number }>();
      for (const r of roomsRes.data ?? []) {
        const cur = roomStats.get(r.property_id) ?? { total: 0, occ: 0 };
        cur.total += 1;
        if (r.current_status !== "vacant") cur.occ += 1;
        roomStats.set(r.property_id, cur);
      }

      if (propsRes.data) {
        setPartners(
          propsRes.data.map((p) => {
            const owner = p.owner_id ? profMap.get(p.owner_id) : undefined;
            const sub = subMap.get(p.id);
            const rc = roomStats.get(p.id) ?? { total: 0, occ: 0 };
            return {
              propertyId: p.id,
              slug: p.slug,
              propertyName: p.name,
              area: p.area || "Surabaya",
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
          }),
        );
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
            priority: t.priority === "urgent" ? "urgent" : t.priority === "high" ? "high" : "normal",
            status: t.status === "resolved" ? "resolved" : t.status === "in_progress" ? "in_progress" : "open",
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
      notify("Gagal memuat konsol Admin. Pastikan patch SQL terbaru sudah dijalankan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const metrics = useMemo(() => {
    const activeMonthly = partners.filter((p) => p.status === "active" && p.planCode === "monthly").length;
    const activeYearly = partners.filter((p) => p.status === "active" && p.planCode === "yearly").length;
    const mrr = activeMonthly * 149_000 + Math.round((activeYearly * 1_490_000) / 12);
    const arr = mrr * 12;
    const totalRooms = partners.reduce((a, p) => a + p.roomCount, 0);
    const totalOcc = partners.reduce((a, p) => a + p.occupiedCount, 0);
    const paidPartners = partners.filter((p) => p.planCode !== "trial").length;
    const convPct = partners.length ? Math.round((paidPartners / partners.length) * 100) : 0;
    const expiringTrials = partners.filter(
      (p) => p.status === "trialing" && p.trialEndsAt <= addDays(TODAY, 3),
    );
    const openSupport = tickets.filter((t) => t.status !== "resolved").length;
    const uniqueOwners = new Set(partners.map((p) => p.ownerEmail)).size;
    return { mrr, arr, totalRooms, totalOcc, convPct, expiringTrials, openSupport, uniqueOwners };
  }, [partners, tickets]);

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

  const runSubAction = async (
    propertyId: string,
    action: "extend_trial" | "activate_monthly" | "activate_yearly" | "pause" | "suspend" | "unsuspend",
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
            paymentMethod: "Aktivasi Manual Admin HQ",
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
          paymentMethod: "Aktivasi Manual Admin HQ",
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
        actorEmail: userEmail || "admin@superkost.id",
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
        notify(`Gagal sinkron Admin RPC: ${error?.message || (data as { error?: string })?.error}`);
        return;
      }
      void loadAdminData();
    }
    notify(`Aksi ${action} berhasil diterapkan.`);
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
    notify(`Kode promo ${code} aktif.`);
  };

  const replySupport = async (t: AdminSupportTicket, nextStatus: "in_progress" | "resolved") => {
    const reply = (replyDrafts[t.id] ?? t.adminReply ?? "").trim() || "Tim SUPERKOST HQ telah menindaklanjuti permintaan Anda.";
    setTickets((prev) =>
      prev.map((x) => (x.id === t.id ? { ...x, status: nextStatus, adminReply: reply } : x)),
    );
    if (!isDemoMode && supabase) {
      await supabase
        .from("support_tickets")
        .update({ status: nextStatus, admin_reply: reply, updated_at: new Date().toISOString() })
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

  if (!isDemoMode && !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-lg space-y-4">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="size-6" />
          </span>
          <h1 className="font-display text-xl font-bold text-[#2B211A]">
            Akses Khusus Pengelola Platform SUPERKOST
          </h1>
          <p className="text-xs leading-relaxed text-stone-600">
            Akun <b>{userEmail}</b> tidak memiliki hak akses <code className="font-mono">is_platform_admin</code>. Silakan kembali ke cockpit properti Anda atau masuk dengan akun Super Admin.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <Link
              href="/app"
              className="flex-1 rounded-xl bg-[#5C432C] py-2.5 text-xs font-semibold text-white hover:bg-[#483422]"
            >
              Kembali ke Cockpit (/app)
            </Link>
            <button
              type="button"
              onClick={async () => {
                if (supabase) await supabase.auth.signOut();
                router.push("/login");
              }}
              className="flex-1 rounded-xl border border-[#E6E2D8] py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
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

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2B211A]">
      {/* Dark Executive Platform Header */}
      <header className="sticky top-0 z-30 border-b border-stone-800 bg-[#2B211A] text-[#FAF8F5]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#5C432C] text-[#C5A572] ring-1 ring-white/10">
              <Shield className="size-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight">
                  SUPERKOST HQ
                </span>
                <span className="rounded-full bg-[#C5A572]/20 px-2 py-0.5 text-[10px] font-bold text-[#E6C99B]">
                  Back-Office Pengelola Platform
                </span>
              </div>
              <p className="text-[11px] text-stone-400">
                {isDemoMode
                  ? "Mode Pratinjau Simulasi · Tanpa Login Admin"
                  : `Live Cloud Admin · ${userEmail}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isDemoMode && (
              <button
                type="button"
                onClick={() => void loadAdminData()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-semibold text-stone-200 hover:bg-white/10"
              >
                <RefreshCw className="size-3.5" /> Refresh DB
              </button>
            )}
            <Link
              href="/app"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#5C432C] px-3 text-xs font-semibold text-white hover:bg-[#6E5136]"
            >
              <ArrowLeft className="size-3.5" /> Cockpit Properti (/app)
            </Link>
            {!isDemoMode && (
              <button
                type="button"
                onClick={async () => {
                  if (supabase) await supabase.auth.signOut();
                  router.push("/login");
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-400/40 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <LogOut className="size-3.5" /> Keluar
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 sm:px-6 py-6">
        {isDemoMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            <span>
              <Database className="mr-1.5 inline size-4 text-amber-700" />
              <b>Mode Simulasi Admin HQ:</b> Menampilkan portofolio mitra contoh. Untuk mengelola database Supabase nyata, login sebagai <code className="font-mono font-bold">admin@superkost.id</code> (atau <code className="font-mono">maulana@superkost.id</code> bila fallback aktif) via tab Admin HQ di <Link href="/login" className="underline font-bold">/login</Link>.
            </span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto rounded-xl border border-[#E6E2D8] bg-white p-1 gap-1">
          {(
            [
              ["overview", "Overview & MRR", Activity],
              ["partners", `Mitra & Langganan (${partners.length})`, Building2],
              ["invoices", `Ledger SaaS (${invoices.length})`, Layers],
              ["plans", "Paket & Voucher Promo", Tag],
              ["support", `Tiket Bantuan (${metrics.openSupport}) & Audit`, LifeBuoy],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === k
                  ? "bg-[#5C432C] text-white"
                  : "text-stone-600 hover:bg-[#FAF8F5] hover:text-[#2B211A]"
              }`}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-[#5C432C] bg-[#423020] p-4 text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#C5A572]">
                  Monthly Recurring Revenue (MRR)
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">
                  {rupiah(metrics.mrr)}
                </p>
                <p className="mt-1 text-[11.5px] text-stone-300">
                  Proyeksi ARR: <b>{rupiah(metrics.arr)}</b>/thn
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Mitra &amp; Properti Terdaftar
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-[#2B211A] tabular-nums">
                  {partners.length} Properti
                </p>
                <p className="mt-1 text-[11.5px] text-stone-500">
                  {metrics.uniqueOwners} organisasi pemilik · {metrics.totalRooms} total kamar ({metrics.totalOcc} terisi)
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Konversi Trial ke Berbayar
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                  {metrics.convPct}%
                </p>
                <p className="mt-1 text-[11.5px] text-stone-500">
                  {partners.filter((p) => p.status === "active").length} aktif · {partners.filter((p) => p.status === "paused").length} dijeda (renovasi)
                </p>
              </div>
              <div className="rounded-xl border border-[#E6E2D8] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Trial Hampir Habis &amp; Tiket
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold text-amber-700 tabular-nums">
                  {metrics.expiringTrials.length} Trial ≤ 3 Hari
                </p>
                <p className="mt-1 text-[11.5px] text-stone-500">
                  {metrics.openSupport} tiket bantuan mitra menunggu respons
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-2.5">
                  <h2 className="font-display text-sm font-bold text-[#2B211A]">
                    Radar Follow-Up Trial ≤ 3 Hari (Tim Onboarding)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("partners")}
                    className="text-xs font-semibold text-[#5C432C] hover:underline"
                  >
                    Kelola Semua Mitra →
                  </button>
                </div>
                {metrics.expiringTrials.length === 0 ? (
                  <p className="py-6 text-center text-xs text-stone-500">
                    Tidak ada mitra trial yang habis dalam 3 hari ke depan.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {metrics.expiringTrials.map((p) => (
                      <li
                        key={p.propertyId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#2B211A]">{p.propertyName}</p>
                          <p className="text-stone-600">
                            {p.ownerName} ({p.roomCount} kamar) · Habis {fmtDate(p.trialEndsAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void runSubAction(p.propertyId, "extend_trial")}
                          className="rounded-lg bg-[#5C432C] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#483422]"
                        >
                          +7 Hari Trial
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#E6E2D8] pb-2.5">
                  <h2 className="font-display text-sm font-bold text-[#2B211A]">
                    Tiket Bantuan Mitra Terbaru
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab("support")}
                    className="text-xs font-semibold text-[#5C432C] hover:underline"
                  >
                    Buka Inbox →
                  </button>
                </div>
                {tickets.length === 0 ? (
                  <p className="py-6 text-center text-xs text-stone-500">
                    Inbox bantuan bersih.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {tickets.slice(0, 3).map((t) => (
                      <li key={t.id} className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-[#2B211A]">{t.subject}</p>
                          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-[#5C432C]">
                            {t.status}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          {t.propertyName} · {t.category} · {fmtDate(t.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {/* PARTNERS & SUBSCRIPTIONS TAB */}
        {tab === "partners" && (
          <section className="overflow-hidden rounded-xl border border-[#E6E2D8] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E2D8] p-4">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari nama kos, pemilik, email..."
                  className="h-9 w-full rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] pl-9 pr-3 text-xs outline-none focus:border-[#5C432C]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "trialing", "active", "paused", "past_due", "suspended"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${
                        statusFilter === st
                          ? "border-[#5C432C] bg-[#F6EFE6] text-[#5C432C]"
                          : "border-[#E6E2D8] text-stone-600"
                      }`}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-xs">
                <thead className="bg-[#F3EFE8] border-b border-[#E6E2D8] text-left text-[10.5px] font-bold uppercase tracking-wider text-stone-600">
                  <tr>
                    <th className="px-4 py-2.5">Properti Kos</th>
                    <th className="py-2.5 pr-3">Pemilik (Mitra)</th>
                    <th className="py-2.5 pr-3">Kamar</th>
                    <th className="py-2.5 pr-3">Paket</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Aktif Hingga</th>
                    <th className="px-4 py-2.5 text-right">Kontrol Pengelola Platform</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2D8]">
                  {filteredPartners.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-stone-500">
                        Tidak ada mitra yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredPartners.map((p) => (
                      <tr key={p.propertyId} className="hover:bg-[#FAF8F5]/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#2B211A]">{p.propertyName}</p>
                          <p className="text-[11px] text-stone-500">{p.area}</p>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-stone-800">{p.ownerName}</p>
                          <p className="font-mono text-[11px] text-stone-500">{p.ownerEmail}</p>
                        </td>
                        <td className="py-3 pr-3 tabular-nums">
                          <b>{p.occupiedCount}</b>/{p.roomCount}
                        </td>
                        <td className="py-3 pr-3 font-semibold uppercase text-[#5C432C]">
                          {p.planCode}
                        </td>
                        <td className="py-3 pr-3">
                          <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${badgeCls(p.status)}`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-stone-600">
                          {fmtDate(p.currentPeriodEnd)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => void runSubAction(p.propertyId, "extend_trial")}
                              title="Perpanjang Trial +7 Hari"
                              className="inline-flex items-center gap-1 rounded-md border border-[#E6E2D8] bg-white px-2 py-1 text-[11px] font-semibold text-stone-700 hover:bg-[#FAF8F5]"
                            >
                              <CalendarPlus className="size-3" /> +7d Trial
                            </button>
                            <button
                              type="button"
                              onClick={() => void runSubAction(p.propertyId, "activate_monthly")}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <Sparkles className="size-3" /> Aktifkan 1 Bln
                            </button>
                            <button
                              type="button"
                              onClick={() => void runSubAction(p.propertyId, "pause")}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E6E2D8] bg-white px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50"
                            >
                              <PauseCircle className="size-3" /> Pause
                            </button>
                            {p.status === "suspended" ? (
                              <button
                                type="button"
                                onClick={() => void runSubAction(p.propertyId, "unsuspend")}
                                className="inline-flex items-center gap-1 rounded-md bg-[#5C432C] px-2 py-1 text-[11px] font-semibold text-white"
                              >
                                <CheckCircle2 className="size-3" /> Pulihkan
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void runSubAction(p.propertyId, "suspend")}
                                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Ban className="size-3" /> Suspend
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* INVOICES LEDGER TAB */}
        {tab === "invoices" && (
          <section className="overflow-hidden rounded-xl border border-[#E6E2D8] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E2D8] p-4">
              <div>
                <h2 className="font-display text-sm font-bold text-[#2B211A]">
                  Ledger Pendapatan Langganan SaaS PT SUPERKOST
                </h2>
                <p className="text-[11px] text-stone-500">
                  Total terbukukan:{" "}
                  <b className="text-emerald-700">
                    {rupiah(invoices.reduce((a, i) => a + i.amount, 0))}
                  </b>{" "}
                  dari {invoices.length} invoice
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadCsv("Ledger-SaaS-SUPERKOST.csv", [
                    ["No. Invoice", "Properti", "Paket", "Metode", "Ref Gateway", "Tanggal", "Nominal"],
                    ...invoices.map((i) => [
                      i.id,
                      i.propertyName,
                      i.planCode,
                      i.paymentMethod,
                      i.gatewayRef,
                      fmtDate(i.paidAt),
                      i.amount,
                    ]),
                  ])
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E2D8] px-3 text-xs font-semibold text-stone-700 hover:bg-[#FAF8F5]"
              >
                <Download className="size-3.5 text-emerald-700" /> Ekspor Ledger CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-xs">
                <thead className="bg-[#F3EFE8] border-b border-[#E6E2D8] text-left text-[10.5px] font-bold uppercase tracking-wider text-stone-600">
                  <tr>
                    <th className="px-4 py-2.5">Invoice ID</th>
                    <th className="py-2.5 pr-3">Properti Mitra</th>
                    <th className="py-2.5 pr-3">Paket</th>
                    <th className="py-2.5 pr-3">Metode &amp; Ref</th>
                    <th className="py-2.5 pr-3">Tanggal</th>
                    <th className="px-4 py-2.5 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E2D8]">
                  {invoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-stone-500">
                        Belum ada transaksi langganan tercatat.
                      </td>
                    </tr>
                  ) : (
                    invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-[#FAF8F5]/70">
                        <td className="px-4 py-2.5 font-mono font-bold text-[#2B211A]">{inv.id}</td>
                        <td className="py-2.5 pr-3 font-medium">{inv.propertyName}</td>
                        <td className="py-2.5 pr-3 uppercase font-semibold text-[#5C432C]">{inv.planCode}</td>
                        <td className="py-2.5 pr-3 text-stone-600">
                          {inv.paymentMethod} · <span className="font-mono">{inv.gatewayRef}</span>
                        </td>
                        <td className="py-2.5 pr-3 text-stone-600">{fmtDate(inv.paidAt)}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-emerald-700 tabular-nums">
                          {rupiah(inv.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* PLANS & PROMOS TAB */}
        {tab === "plans" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#2B211A] border-b border-[#E6E2D8] pb-2.5">
                Konfigurasi Paket Harga Resmi (`subscription_plans`)
              </h2>
              <div className="space-y-3">
                {plans.map((pl) => (
                  <div
                    key={pl.code}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#2B211A]">{pl.name}</p>
                      <p className="text-[11px] text-stone-500">
                        Siklus {pl.billingCycleDays} hari · Kode <span className="font-mono">{pl.code}</span>
                      </p>
                    </div>
                    <p className="font-display text-base font-extrabold text-[#5C432C] tabular-nums">
                      {rupiah(pl.priceAmount)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#2B211A] border-b border-[#E6E2D8] pb-2.5">
                Voucher &amp; Kode Promo (`promo_codes`)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value)}
                  placeholder="Kode (MIS. KOSTBARU)"
                  className="h-9 rounded-lg border border-[#E6E2D8] px-3 text-xs uppercase outline-none"
                />
                <select
                  value={newPromoType}
                  onChange={(e) => setNewPromoType(e.target.value === "fixed" ? "fixed" : "percent")}
                  className="h-9 rounded-lg border border-[#E6E2D8] px-2.5 text-xs outline-none"
                >
                  <option value="percent">Diskon Persen (%)</option>
                  <option value="fixed">Potongan Rupiah (Rp)</option>
                </select>
                <input
                  type="number"
                  value={newPromoVal}
                  onChange={(e) => setNewPromoVal(Number(e.target.value))}
                  className="h-9 rounded-lg border border-[#E6E2D8] px-3 text-xs outline-none"
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={newPromoDesc}
                  onChange={(e) => setNewPromoDesc(e.target.value)}
                  placeholder="Keterangan singkat promo..."
                  className="h-9 flex-1 rounded-lg border border-[#E6E2D8] px-3 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => void addPromo()}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#5C432C] px-3.5 text-xs font-semibold text-white hover:bg-[#483422]"
                >
                  <Plus className="size-3.5" /> Terbitkan
                </button>
              </div>
              <ul className="divide-y divide-[#E6E2D8] pt-2">
                {promos.map((pr) => (
                  <li key={pr.code} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-mono font-bold text-[#2B211A]">
                        {pr.code}{" "}
                        <span className="font-sans font-semibold text-emerald-700">
                          (
                          {pr.discountType === "percent"
                            ? `${pr.discountValue}%`
                            : rupiah(pr.discountValue)}
                          )
                        </span>
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {pr.description} · Terpakai {pr.usedCount}/{pr.maxUses}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {pr.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* SUPPORT & AUDIT TAB */}
        {tab === "support" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E6E2D8] pb-2.5">
                <Users className="size-4 text-[#5C432C]" />
                <h2 className="font-display text-sm font-bold text-[#2B211A]">
                  Inbox Tiket Bantuan Mitra ({tickets.length})
                </h2>
              </div>
              {tickets.length === 0 ? (
                <p className="py-8 text-center text-xs text-stone-500">
                  Belum ada tiket bantuan masuk.
                </p>
              ) : (
                <ul className="space-y-3">
                  {tickets.map((t) => (
                    <li key={t.id} className="rounded-xl border border-[#E6E2D8] bg-[#FAF8F5] p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[#2B211A]">{t.subject}</p>
                        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-[#5C432C]">
                          {t.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500">
                        {t.propertyName} · {t.category} · Prioritas {t.priority}
                      </p>
                      <p className="text-stone-700">{t.message}</p>
                      <div className="flex gap-2 pt-1">
                        <input
                          value={replyDrafts[t.id] ?? t.adminReply ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          placeholder="Tulis balasan untuk pemilik kos..."
                          className="h-8 flex-1 rounded-lg border border-[#E6E2D8] bg-white px-2.5 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void replySupport(t, "resolved")}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#10B981] px-3 text-[11px] font-semibold text-white hover:bg-[#059669]"
                        >
                          <Send className="size-3" /> Balas &amp; Selesai
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-[#E6E2D8] pb-2.5">
                <History className="size-4 text-[#5C432C]" />
                <h2 className="font-display text-sm font-bold text-[#2B211A]">
                  Audit Log Keamanan &amp; Billing Platform
                </h2>
              </div>
              <ul className="divide-y divide-[#E6E2D8] text-xs">
                {logs.length === 0 ? (
                  <li className="py-8 text-center text-stone-500">
                    Belum ada jejak audit terekam.
                  </li>
                ) : (
                  logs.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div>
                        <p className="font-mono font-bold text-[#2B211A]">{l.action}</p>
                        <p className="text-[11px] text-stone-500">
                          {l.actorEmail} ({l.actorRole}) · {l.targetTable}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-stone-400">
                        {l.createdAt}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#2B211A] px-4 py-2.5 text-xs font-semibold text-[#FAF8F5] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
