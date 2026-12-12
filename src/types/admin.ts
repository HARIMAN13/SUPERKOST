import { addDays, TODAY } from "@/lib/data";

export type AdminTab = "overview" | "partners" | "invoices" | "plans" | "support";
export type SubStatus = "trialing" | "active" | "paused" | "past_due" | "suspended";
export type AdminSubAction =
  | "extend_trial"
  | "activate_monthly"
  | "activate_yearly"
  | "pause"
  | "suspend"
  | "unsuspend";

export interface PartnerRow {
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

export interface AdminInvoice {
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

export interface AdminPlan {
  code: string;
  name: string;
  priceAmount: number;
  billingCycleDays: number;
  isActive: boolean;
}

export interface AdminPromo {
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  usedCount: number;
  maxUses: number;
  validUntil: string;
  isActive: boolean;
}

export interface AdminSupportTicket {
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

export interface AdminAuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetTable: string;
  targetId: string;
  createdAt: string;
}

export interface AdminMetrics {
  mrr: number;
  arr: number;
  totalRooms: number;
  totalOcc: number;
  occRate: number;
  paidPartners: number;
  activeMonthly: number;
  activeYearly: number;
  activeCount: number;
  trialCount: number;
  pausedOrSuspended: number;
  convPct: number;
  arpu: number;
  expiringTrials: PartnerRow[];
  openSupport: number;
  uniqueOwners: number;
  totalLedgerPaid: number;
  growthSeries: { m: string; val: number }[];
}

export const SUB_STATUS_BADGE: Record<SubStatus, string> = {
  trialing: "bg-amber-50 text-amber-800 border-amber-200",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  paused: "bg-stone-100 text-stone-700 border-stone-300",
  past_due: "bg-rose-50 text-rose-700 border-rose-200",
  suspended: "bg-rose-100 text-rose-900 border-rose-300",
};

export const DEMO_PARTNERS: PartnerRow[] = [
  {
    propertyId: "demo-prop-1",
    slug: "mulyorejo",
    propertyName: "Kost Mulyorejo Asri",
    area: "Surabaya Timur",
    kosType: "Campur",
    businessDescription:
      "Kos 3 lantai modern area UNAIR C, fokus deposit escrow & tagihan 4 bank.",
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
    businessDescription:
      "Kos skala besar 160 kamar siklus bayar 3 bulanan, butuh migrasi Excel & jadwal AC 5 bulan.",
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
    businessDescription:
      "Sedang renovasi lantai 2, mengaktifkan fitur Pause Plan sementara.",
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

export const DEMO_INVOICES: AdminInvoice[] = [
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

export const DEMO_PLANS: AdminPlan[] = [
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

export const DEMO_PROMOS: AdminPromo[] = [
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

export const DEMO_TICKETS: AdminSupportTicket[] = [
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

export const DEMO_LOGS: AdminAuditLog[] = [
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
