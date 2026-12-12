import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, TODAY } from "@/lib/data";
import { isTruePlatformAdmin } from "@/lib/auth-policy";
import type {
  AdminAuditLog,
  AdminInvoice,
  AdminPlan,
  AdminPromo,
  AdminSubAction,
  AdminSupportTicket,
  PartnerRow,
  SubStatus,
} from "@/types/admin";

export interface AdminSnapshot {
  partners: PartnerRow[] | null;
  invoices: AdminInvoice[] | null;
  plans: AdminPlan[] | null;
  promos: AdminPromo[] | null;
  tickets: AdminSupportTicket[] | null;
  logs: AdminAuditLog[] | null;
}

export interface AssistedPartnerInput {
  fullName: string;
  email: string;
  phone: string;
  propertyName: string;
  city: string;
  kosType: "Campur" | "Putra" | "Putri";
  totalRooms: number;
  businessDescription: string;
}

export async function verifyAdminSession(client: SupabaseClient): Promise<{
  needsLogin: boolean;
  isAdmin: boolean;
  userEmail: string | null;
}> {
  const {
    data: { session },
  } = await client.auth.getSession();

  if (!session?.user) {
    return { needsLogin: true, isAdmin: false, userEmail: null };
  }

  const userEmail = session.user.email ?? null;
  const { data: prof } = await client
    .from("profiles")
    .select("is_platform_admin")
    .eq("id", session.user.id)
    .single();

  return {
    needsLogin: false,
    isAdmin: isTruePlatformAdmin(userEmail, prof?.is_platform_admin),
    userEmail,
  };
}

export async function fetchAdminSnapshot(
  client: SupabaseClient,
): Promise<AdminSnapshot> {
  let propsRows:
    | {
        id: string;
        slug: string;
        name: string;
        area: string;
        owner_id: string | null;
        kos_type?: string | null;
        business_description?: string | null;
      }[]
    | null = null;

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

  const partners: PartnerRow[] | null = propsRows
    ? propsRows.map((p) => {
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
      })
    : null;

  const invoices: AdminInvoice[] | null = invsRes.data
    ? invsRes.data.map((i) => ({
        id: i.id,
        propertyId: i.property_id,
        propertyName: propMap.get(i.property_id)?.name || "Properti Kos",
        planCode: i.plan_code === "yearly" ? "yearly" : "monthly",
        amount: Number(i.amount),
        paymentMethod: i.payment_method,
        gatewayRef: i.gateway_ref,
        status: i.status === "pending" ? "pending" : "paid",
        paidAt: i.paid_at ? i.paid_at.slice(0, 10) : TODAY,
      }))
    : null;

  const plans: AdminPlan[] | null =
    plansRes.data && plansRes.data.length > 0
      ? plansRes.data.map((pl) => ({
          code: pl.code,
          name: pl.name,
          priceAmount: Number(pl.price_amount),
          billingCycleDays: pl.billing_cycle_days,
          isActive: Boolean(pl.is_active),
        }))
      : null;

  const promos: AdminPromo[] | null = promosRes.data
    ? promosRes.data.map((pc) => ({
        code: pc.code,
        description: pc.description || "",
        discountType: pc.discount_type === "fixed" ? "fixed" : "percent",
        discountValue: Number(pc.discount_value),
        usedCount: pc.used_count,
        maxUses: pc.max_uses,
        validUntil: pc.valid_until,
        isActive: Boolean(pc.is_active),
      }))
    : null;

  const tickets: AdminSupportTicket[] | null = tktRes.data
    ? tktRes.data.map((t) => ({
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
      }))
    : null;

  const logs: AdminAuditLog[] | null = logsRes.data
    ? logsRes.data.map((l) => ({
        id: String(l.id),
        actorEmail: l.actor_email || "system",
        actorRole: l.actor_role || "-",
        action: l.action,
        targetTable: l.target_table || "-",
        targetId: l.target_id || "-",
        createdAt: l.created_at ? l.created_at.slice(0, 16).replace("T", " ") : TODAY,
      }))
    : null;

  return { partners, invoices, plans, promos, tickets, logs };
}

export async function updatePartnerStatus(
  client: SupabaseClient,
  propertyId: string,
  action: AdminSubAction,
  days = 7,
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await client.rpc("admin_update_subscription", {
    p_property_id: propertyId,
    p_action: action,
    p_days: days,
  });
  if (error || (data && !(data as { ok?: boolean }).ok)) {
    return {
      ok: false,
      error: error?.message || (data as { error?: string })?.error || "RPC failed",
    };
  }
  return { ok: true };
}

export async function createPromoRecord(
  client: SupabaseClient,
  item: AdminPromo,
): Promise<void> {
  await client.from("promo_codes").upsert({
    code: item.code,
    description: item.description,
    discount_type: item.discountType,
    discount_value: item.discountValue,
    max_uses: item.maxUses,
    valid_until: item.validUntil,
    is_active: true,
  });
}

export async function togglePromoStatus(
  client: SupabaseClient,
  code: string,
  isActive: boolean,
): Promise<void> {
  await client.from("promo_codes").update({ is_active: isActive }).eq("code", code);
}

export async function updatePlanPrice(
  client: SupabaseClient,
  code: string,
  priceAmount: number,
): Promise<void> {
  await client
    .from("subscription_plans")
    .update({ price_amount: priceAmount })
    .eq("code", code);
}

export async function replySupportTicket(
  client: SupabaseClient,
  id: string,
  status: "in_progress" | "resolved",
  reply: string,
): Promise<void> {
  await client
    .from("support_tickets")
    .update({
      status,
      admin_reply: reply,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
}

export async function submitAssistedPartner(
  client: SupabaseClient,
  input: AssistedPartnerInput,
): Promise<{ ok: boolean; error?: string }> {
  const token = (await client.auth.getSession()).data.session?.access_token;
  const res = await fetch("/api/admin/partners", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token || ""}`,
    },
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as { ok?: boolean; error?: string };
  if (!res.ok || !data.ok) {
    return { ok: false, error: data.error || "Gagal mendaftarkan mitra kos baru." };
  }
  return { ok: true };
}
