import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { supabase } from "@/lib/supabase"
import type { User } from "@supabase/supabase-js"
import {
  createSeed,
  PROPERTIES,
  PERIOD,
  NEXT_PERIOD,
  TODAY,
  nowTime,
  acHealth,
  fmtShort,
  addDays,
  rupiah,
  type DB,
  type PropId,
  type Room,
  type Tenant,
  type Expense,
  type Ticket,
  type TicketCategory,
  type Invoice,
} from "@/lib/data"
import { VENDORS } from "@/lib/vendors"
import { INITIAL_RULES, useWhatsApp, shortName, type OutMsg, type Rule, type RuleId } from "@/lib/wa"
import { Droplets, MapPin, Phone, Snowflake, Wrench, Zap } from "lucide-react"

export interface UserProfile {
  id: string
  full_name: string
  phone: string | null
  role: "owner" | "staff"
  email?: string | null
  is_platform_admin?: boolean
}

export interface VendorItem {
  name: string
  role: string
  icon: typeof Snowflake
  rating: number
  jobs: number
  phone: string
  contact: { label: string; value: string; icon: typeof Phone }
  action: "wa" | "catalog"
  tags: string[]
  categories: TicketCategory[]
}

export interface ActivityItem {
  id: string
  title: string
  sub: string
  time: string
  tone: "emerald" | "amber" | "brown" | "rose"
}

export interface Subscription {
  planCode: "trial" | "monthly" | "yearly"
  status: "trialing" | "active" | "paused" | "past_due" | "suspended"
  priceAmount: number
  trialEndsAt: string
  currentPeriodEnd: string
  paymentMethod?: string
}

export interface SaasInvoice {
  id: string
  propId: PropId
  planCode: "monthly" | "yearly"
  amount: number
  paymentMethod: string
  gatewayRef: string
  status: "paid" | "pending"
  paidAt: string
}

export interface PropertyMemberItem {
  id: string
  name: string
  email?: string | null
  role: "owner" | "staff" | "manager"
}

export interface StaffInvitationItem {
  id: string
  inviteCode: string
  invitedEmail: string
  role: "manager" | "staff"
  status: "pending" | "accepted" | "revoked"
  createdAt: string
}

export interface SupportTicketItem {
  id: string
  subject: string
  category: string
  message: string
  priority: "normal" | "high" | "urgent"
  status: "open" | "in_progress" | "resolved"
  adminReply?: string | null
  createdAt: string
}

export interface PromoCodeItem {
  code: string
  description: string
  discountType: "percent" | "fixed"
  discountValue: number
  isActive: boolean
}

export type Page =
  | "dashboard"
  | "rooms"
  | "tenants"
  | "billing"
  | "deposits"
  | "finance"
  | "maintenance"
  | "staff"
  | "whatsapp"
  | "settings"
export type FinanceTab = "kas" | "laba"
export type Doc =
  | { kind: "receipt"; invoiceId: string }
  | { kind: "clearance"; depositId: string }
  | { kind: "report" }
  | { kind: "saasInvoice"; saasInvoiceId: string }
export type Modal = { type: "checkIn"; roomNo?: number; tenantId?: string } | {
  type: "payment"
  roomNo?: number
  method?: string
} | { type: "ticket"; roomNo?: number | null; category?: TicketCategory } | {
  type: "doc"
  doc: Doc
} | { type: "roomAction"; kind: "tarif" | "move"; roomNo: number } | { type: "guide" } | null

export interface CheckInInput {
  roomNo: number
  name: string
  phone: string
  emergency: { name: string; rel: string; phone: string }
  start: string
  deposit: number
  ktp?: string
  method: string
  billingCycle?: "monthly" | "quarterly" | "yearly"
}

const VALID_PAGES: Page[] = [
  "dashboard",
  "rooms",
  "tenants",
  "billing",
  "deposits",
  "finance",
  "maintenance",
  "staff",
  "whatsapp",
  "settings",
]
const OWNER_ONLY_PAGES: Page[] = ["deposits", "finance", "whatsapp", "settings"]

const TASKS = [
  {
    id: "toren",
    label: "Cek level & kebersihan toren air",
    area: "Atap · 07:00",
  },
  {
    id: "sapu",
    label: "Sapu & pel lorong Lantai 1–3",
    area: "Semua lantai · 08:00",
  },
  {
    id: "sampah",
    label: "Buang sampah ke TPS utama",
    area: "Depan gerbang · 09:00",
  },
  {
    id: "lampu",
    label: "Cek lampu lorong & CCTV parkir",
    area: "Area parkir · 17:00",
  },
  {
    id: "gerbang",
    label: "Cek & kunci gerbang malam",
    area: "Gerbang utama · 22:00",
  },
]

function buildRooms(db: DB, propId: PropId): Room[] {
  const tenants = new Map(
    db.tenants
      .filter((t) => t.active && t.propId === propId)
      .map((t) => [t.roomNo, t]),
  )
  const invoices = new Map(
    db.invoices
      .filter(
        (i) =>
          i.propId === propId && i.period === PERIOD && i.status !== "void",
      )
      .map((i) => [`${i.roomNo}:${i.tenantId}`, i]),
  )
  return (db.rooms[propId] ?? []).map((r) => {
    const t = tenants.get(r.no)
    if (!t) return { ...r, status: "vacant" as const }
    const inv = invoices.get(`${r.no}:${t.id}`)
    const paidOn = inv?.paidOn
      ? inv.paidOn.slice(8, 10) +
        " " +
        [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "Mei",
          "Jun",
          "Jul",
          "Agu",
          "Sep",
          "Okt",
          "Nov",
          "Des",
        ][Number(inv.paidOn.slice(5, 7)) - 1]
      : undefined
    return {
      ...r,
      status:
        inv?.status === "void" || !inv
          ? ("paid" as const)
          : (inv.status as Room["status"]),
      tenant: t.name,
      tenantId: t.id,
      invoiceId: inv?.id,
      paidOn,
      paidUntil: `${String(t.dueDay).padStart(2, "0")} Jan 2027`,
      overdueDays: inv?.overdueDays,
    }
  })
}

function vendorIconFor(cats: TicketCategory[]) {
  if (cats.includes("AC")) return Snowflake
  if (cats.includes("Pompa Air & Ledeng")) return Droplets
  if (cats.includes("Listrik")) return Zap
  return Wrench
}

function defaultAcUnitsPayload(
  propUuid: string,
  rooms: { id: string; room_no: number; floor: number }[],
) {
  const brands = ["Daikin", "Panasonic", "Sharp", "LG", "Gree"]
  return rooms.map((r) => ({
    property_id: propUuid,
    room_id: r.id,
    brand: brands[r.room_no % brands.length],
    pk: r.floor === 1 ? "3/4 PK" : "1/2 PK",
    last_service_date: TODAY,
  }))
}

function defaultWaRulesPayload(propUuid: string) {
  return INITIAL_RULES.map((r) => ({
    property_id: propUuid,
    id: r.id,
    rule_name: r.name,
    scheduled_time: r.time,
    is_active: r.on,
    template_tag: r.tag,
    template_body: r.template,
  }))
}

function defaultVendorsPayload(propUuid: string) {
  return [
    {
      property_id: propUuid,
      name: "CV Sejuk Abadi",
      specialty: "Servis AC & Cuci Unit",
      phone: "081234567801",
      categories: ["AC"],
      tags: ["AC", "Cuci Rutin"],
    },
    {
      property_id: propUuid,
      name: "Pak Slamet Ledeng",
      specialty: "Pompa Air & Pipa",
      phone: "081234567802",
      categories: ["Pompa Air & Ledeng"],
      tags: ["Ledeng", "Toren"],
    },
    {
      property_id: propUuid,
      name: "Toko Listrik Terang Jaya",
      specialty: "Instalasi & Token",
      phone: "081234567803",
      categories: ["Listrik"],
      tags: ["Listrik", "Kabel"],
    },
  ]
}

function useStoreValue() {
  const [db, setDb] = useState<DB>(createSeed)
  const [propId, setPropId] = useState<PropId>("mulyorejo")
  const [page, setPage] = useState<Page>("dashboard")
  const [financeTab, setFinanceTab] = useState<FinanceTab>("kas")
  const [drawerNo, setDrawerNo] = useState<number | null>(null)
  const [checkoutNo, setCheckoutNo] = useState<number | null>(null)
  const [modal, setModal] = useState<Modal>(null)
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null)
  const [tasks, setTasks] = useState(() =>
    TASKS.map((t) => ({
      ...t,
      done: t.id === "toren",
      at: t.id === "toren" ? "07:05" : "",
    })),
  )
  const [nextGenerated, setNextGenerated] = useState<Record<string, boolean>>({})
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [userRole, setUserRole] = useState<"owner" | "staff">("owner")
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [activePropertyUuid, setActivePropertyUuid] = useState<string | null>(null)
  const [propertiesList, setPropertiesList] = useState<
    { id: string; slug: string; name: string; area?: string; bank_account_info?: string | null }[]
  >([])
  const [remoteSummaries, setRemoteSummaries] = useState<
    Record<string, { rooms: number; overdue: number }>
  >({})
  const [vendorsList, setVendorsList] = useState<VendorItem[]>(VENDORS as VendorItem[])
  const [demoProperties, setDemoProperties] = useState<
    { id: PropId; name: string; area: string; bankInfo: string }[]
  >(() =>
    PROPERTIES.map((p) => ({
      ...p,
      bankInfo: "BCA 1234567890 a/n Muhamad Maulana · Mandiri 1420012345678",
    })),
  )
  const [subscriptionsByProp, setSubscriptionsByProp] = useState<Record<string, Subscription>>({})
  const [saasInvoices, setSaasInvoices] = useState<SaasInvoice[]>([])
  const [propertyMembers, setPropertyMembers] = useState<PropertyMemberItem[]>([
    { id: "owner-1", name: "Muhamad Maulana Rizki", email: "maulana@superkost.id", role: "owner" },
    { id: "staff-1", name: "Pak Darto (Penjaga Kost)", email: "darto.staf@superkost.id", role: "staff" },
  ])
  const [staffInvites, setStaffInvites] = useState<StaffInvitationItem[]>([])
  const [supportTickets, setSupportTickets] = useState<SupportTicketItem[]>([])
  const [promoCodes, setPromoCodes] = useState<PromoCodeItem[]>([
    {
      code: "UNAIR2026",
      description: "Diskon 20% Mitra Uji Coba Kampus & Komunitas",
      discountType: "percent",
      discountValue: 20,
      isActive: true,
    },
    {
      code: "EARLYBIRD50",
      description: "Potongan Langsung Rp50.000 Pembayaran Pertama",
      discountType: "fixed",
      discountValue: 50000,
      isActive: true,
    },
  ])
  const [isAuthLoading, setIsAuthLoading] = useState(true)
  const [isDataLoading, setIsDataLoading] = useState(false)
  const [dbError, setDbError] = useState<string | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [syncNonce, setSyncNonce] = useState(0)
  const deepLinkedPageRef = useRef<Page | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const wa = useWhatsApp()

  const notify = useCallback((msg: string) => {
    window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), msg })
    toastTimer.current = window.setTimeout(() => setToast(null), 3500)
  }, [])

  const reportWriteErr = useCallback(
    (action: string, error: { message: string } | null | undefined) => {
      if (!error) return false
      notify(`Gagal sinkronisasi (${action}): ${error.message}`)
      return true
    },
    [notify],
  )

  // Read optional ?page= & ?tab= deep links from Landing Page / external links
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const targetPage = params.get("page") as Page | null
    const targetTab = params.get("tab") as FinanceTab | null
    if (targetPage && VALID_PAGES.includes(targetPage)) {
      deepLinkedPageRef.current = targetPage
      setPage(targetPage)
    }
    if (targetTab === "kas" || targetTab === "laba") {
      setFinanceTab(targetTab)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setIsAuthLoading(false)
      return
    }

    const client = supabase
    let isMounted = true

    async function loadSession() {
      try {
        setDbError(null)
        const {
          data: { session },
          error: sessErr,
        } = await client.auth.getSession()

        if (!isMounted) return
        if (sessErr) {
          setDbError(`Gagal membaca sesi auth: ${sessErr.message}`)
          setIsAuthLoading(false)
          return
        }

        setCurrentUser(session?.user ?? null)

        if (!session?.user) {
          setIsAuthLoading(false)
          return
        }

        let profile: {
          id: string
          full_name: string
          phone: string | null
          role: string
          email?: string | null
          is_platform_admin?: boolean
        } | null = null

        const profFull = await client
          .from("profiles")
          .select("id, full_name, phone, role, email, is_platform_admin")
          .eq("id", session.user.id)
          .single()

        if (!profFull.error && profFull.data) {
          profile = profFull.data
        } else {
          const profBasic = await client
            .from("profiles")
            .select("id, full_name, phone, role")
            .eq("id", session.user.id)
            .single()
          profile = profBasic.data
        }

        if (isMounted && profile) {
          const role = profile.role === "staff" ? "staff" : "owner"
          setUserProfile({
            ...profile,
            role,
            email: profile.email ?? session.user.email ?? null,
            is_platform_admin: Boolean(profile.is_platform_admin),
          })
          setUserRole(role)
          if (role === "staff") {
            const requested = deepLinkedPageRef.current
            if (!requested || OWNER_ONLY_PAGES.includes(requested)) {
              setPage("staff")
            }
          }
        }

        const { data: props, error: propsError } = await client
          .from("properties")
          .select("id, slug, name, area, bank_account_info")
          .order("name")

        if (!isMounted) return

        if (propsError) {
          setDbError(`Akses tabel database gagal: ${propsError.message}`)
          setIsAuthLoading(false)
          return
        }

        // Handle pending property creation from /register flow
        if ((!props || props.length === 0) && session?.user) {
          try {
            const raw = localStorage.getItem("sk_pending_property")
            if (raw) {
              const pending = JSON.parse(raw) as {
                slug: string
                name: string
                city: string
                totalRooms: number
                userId: string
              }
              if (!pending.userId || pending.userId === session.user.id) {
                let insertedProp: { id: string; slug: string } | null = null
                let insertErrMsg: string | null = null

                for (const candidateSlug of [
                  pending.slug,
                  `${pending.slug}-${Date.now().toString(36).slice(-4)}`,
                ]) {
                  const { data: propData, error: propError } = await client
                    .from("properties")
                    .insert({
                      slug: candidateSlug,
                      name: pending.name,
                      area: pending.city,
                      owner_id: session.user.id,
                      default_deposit: 1000000,
                    })
                    .select("id, slug")
                    .single()

                  if (!propError && propData) {
                    insertedProp = propData
                    insertErrMsg = null
                    break
                  }
                  insertErrMsg = propError?.message ?? "Gagal membuat properti"
                  if (propError?.code !== "23505") break
                }

                if (insertErrMsg) {
                  setDbError(`Onboarding properti gagal: ${insertErrMsg}`)
                } else if (insertedProp) {
                  await client.from("property_members").insert({
                    property_id: insertedProp.id,
                    user_id: session.user.id,
                    role: "owner",
                  })

                  const count = Math.min(200, Math.max(1, pending.totalRooms || 10))
                  const roomsToInsert = Array.from({ length: count }, (_, i) => {
                    const floor = Math.floor(i / 10) + 1
                    const roomNo = floor * 100 + (i % 10) + 1
                    return {
                      property_id: insertedProp!.id,
                      room_no: roomNo,
                      floor,
                      type: i % 7 === 0 ? "Deluxe" : "Standard",
                      price: i % 7 === 0 ? 1800000 : 1200000,
                      is_vip: i % 7 === 0,
                      current_status: "vacant",
                    }
                  })
                  const { data: createdRooms } = await client
                    .from("rooms")
                    .insert(roomsToInsert)
                    .select("id, room_no, floor")

                  if (createdRooms && createdRooms.length > 0) {
                    await client
                      .from("ac_units")
                      .insert(defaultAcUnitsPayload(insertedProp.id, createdRooms))
                  }
                  await client
                    .from("wa_rules")
                    .insert(defaultWaRulesPayload(insertedProp.id))
                  await client
                    .from("vendors")
                    .insert(defaultVendorsPayload(insertedProp.id))

                  localStorage.removeItem("sk_pending_property")

                  if (isMounted) {
                    const freshProps = [
                      {
                        id: insertedProp.id,
                        slug: insertedProp.slug,
                        name: pending.name,
                        area: pending.city,
                      },
                    ]
                    setPropertiesList(freshProps)
                    setRemoteSummaries({
                      [insertedProp.slug]: { rooms: count, overdue: 0 },
                    })
                    setActivePropertyUuid(insertedProp.id)
                    setPropId(insertedProp.slug as PropId)
                  }
                  setIsAuthLoading(false)
                  return
                }
              }
            }
          } catch {
            // Continue without pending property if localStorage parse fails
          }
        }

        if (isMounted && props && props.length > 0) {
          setPropertiesList(props)
          const propIds = props.map((p) => p.id)

          const [allRoomsRes, allOverdueRes] = await Promise.all([
            client.from("rooms").select("property_id").in("property_id", propIds),
            client
              .from("invoices")
              .select("property_id")
              .in("property_id", propIds)
              .eq("period", PERIOD)
              .eq("status", "overdue"),
          ])

          if (isMounted) {
            const roomCounts = new Map<string, number>()
            for (const r of allRoomsRes.data ?? []) {
              roomCounts.set(r.property_id, (roomCounts.get(r.property_id) ?? 0) + 1)
            }
            const overdueCounts = new Map<string, number>()
            for (const inv of allOverdueRes.data ?? []) {
              overdueCounts.set(
                inv.property_id,
                (overdueCounts.get(inv.property_id) ?? 0) + 1,
              )
            }
            const summaries: Record<string, { rooms: number; overdue: number }> = {}
            for (const p of props) {
              summaries[p.slug] = {
                rooms: roomCounts.get(p.id) ?? 0,
                overdue: overdueCounts.get(p.id) ?? 0,
              }
            }
            setRemoteSummaries(summaries)
          }

          const matched = props.find((p) => p.slug === propId) ?? props[0]
          setActivePropertyUuid(matched.id)
          if (matched.slug !== propId) {
            setPropId(matched.slug as PropId)
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          setDbError(
            err instanceof Error ? err.message : "Gagal memeriksa sesi Supabase.",
          )
        }
      } finally {
        if (isMounted) setIsAuthLoading(false)
      }
    }

    void loadSession()

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return
      setCurrentUser(session?.user ?? null)
      if (!session?.user) {
        setUserProfile(null)
        setUserRole("owner")
        setActivePropertyUuid(null)
        setPropertiesList([])
        setRemoteSummaries({})
        setDbError(null)
        wa.reset()
        setVendorsList(VENDORS as VendorItem[])
      } else {
        void loadSession()
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setCurrentUser(null)
    setUserProfile(null)
    setUserRole("owner")
    setActivePropertyUuid(null)
    setPropertiesList([])
    setRemoteSummaries({})
    setDbError(null)
    setLastSyncedAt(null)
    setDb(createSeed())
    wa.reset()
    setVendorsList(VENDORS as VendorItem[])
    setPropId("mulyorejo")
  }, [wa])

  // Load full property dataset + subscribe to Supabase Realtime
  useEffect(() => {
    if (!supabase || !activePropertyUuid) return

    const client = supabase
    const propUuid = activePropertyUuid
    let isMounted = true
    let realtimeTimer: number | undefined

    async function loadData(showLoader = false) {
      if (showLoader && isMounted) setIsDataLoading(true)
      try {
        const [
          roomsRes,
          tenantsRes,
          invoicesRes,
          expensesRes,
          depositsRes,
          ticketsRes,
          unitsRes,
          staffTasksRes,
          waRulesRes,
          waOutboxRes,
          vendorsRes,
          subRes,
          saasInvRes,
          membersRes,
          invitesRes,
          supportRes,
          promoRes,
        ] = await Promise.all([
          client
            .from("rooms")
            .select("id, room_no, floor, type, price, is_vip, current_status")
            .eq("property_id", propUuid)
            .order("room_no"),
          client
            .from("tenants")
            .select(
              "id, name, phone, bank_name, bank_account, ktp_url, start_date, due_day, is_active, end_date, emergency_contacts(name, relation, phone), current_room_id",
            )
            .eq("property_id", propUuid),
          client
            .from("invoices")
            .select(
              "id, period, due_date, amount, status, paid_on, payment_method, overdue_days, room_id, tenant_id, payment_proofs(uploaded_at, tx_time, bank_ref_no)",
            )
            .eq("property_id", propUuid)
            .order("due_date", { ascending: false }),
          client
            .from("expenses")
            .select("id, date, category, description, amount, source")
            .eq("property_id", propUuid)
            .order("date", { ascending: false }),
          client
            .from("deposits")
            .select(
              "id, room_id, tenant_id, amount, received_date, status, refund_amount, refund_bank_info, refund_date, deposit_deductions(item_name, amount)",
            )
            .eq("property_id", propUuid),
          client
            .from("service_tickets")
            .select(
              "id, category, job_title, vendor_name, scheduled_date, cost, notes, status, created_at, room_id",
            )
            .eq("property_id", propUuid)
            .order("created_at", { ascending: false }),
          client
            .from("ac_units")
            .select("id, brand, pk, last_service_date, room_id")
            .eq("property_id", propUuid),
          client
            .from("staff_daily_tasks")
            .select("task_key, is_done, completed_at_time")
            .eq("property_id", propUuid)
            .eq("task_date", TODAY),
          client
            .from("wa_rules")
            .select(
              "id, rule_name, scheduled_time, is_active, template_tag, template_body",
            )
            .eq("property_id", propUuid),
          client
            .from("wa_outbox")
            .select(
              "id, room_no, recipient_name, template_used, status, sent_at",
            )
            .eq("property_id", propUuid)
            .order("sent_at", { ascending: false })
            .limit(60),
          client
            .from("vendors")
            .select("name, specialty, phone, contact_person, rating, total_jobs, tags, categories")
            .eq("property_id", propUuid),
          client
            .from("subscriptions")
            .select("plan_code, status, price_amount, trial_ends_at, current_period_end, payment_method")
            .eq("property_id", propUuid)
            .maybeSingle(),
          client
            .from("saas_invoices")
            .select("id, plan_code, amount, payment_method, gateway_ref, status, paid_at")
            .eq("property_id", propUuid)
            .order("paid_at", { ascending: false }),
          client
            .from("property_members")
            .select("user_id, role, profiles(full_name, email)")
            .eq("property_id", propUuid),
          client
            .from("staff_invitations")
            .select("id, invite_code, invited_email, role, status, created_at")
            .eq("property_id", propUuid)
            .order("created_at", { ascending: false }),
          client
            .from("support_tickets")
            .select("id, subject, category, message, priority, status, admin_reply, created_at")
            .eq("property_id", propUuid)
            .order("created_at", { ascending: false }),
          client
            .from("promo_codes")
            .select("code, description, discount_type, discount_value, is_active")
            .eq("is_active", true),
        ])

        if (!isMounted) return

        const firstErr = [
          roomsRes.error,
          tenantsRes.error,
          invoicesRes.error,
          expensesRes.error,
          depositsRes.error,
          ticketsRes.error,
          unitsRes.error,
          staffTasksRes.error,
        ].find(Boolean)

        if (firstErr) {
          setDbError(`Gagal memuat data Supabase: ${firstErr.message}`)
          return
        }

        setDbError(null)
        const roomsData = roomsRes.data ?? []
        const roomsMap = new Map(roomsData.map((r) => [r.id, r.room_no]))

        const mappedRooms = roomsData.map((r) => ({
          no: r.room_no,
          floor: r.floor,
          type: r.type,
          price: Number(r.price),
          vip: r.is_vip,
        }))

        const mappedTenants = (tenantsRes.data ?? []).map((t) => {
          const roomNo = t.current_room_id
            ? (roomsMap.get(t.current_room_id) ?? null)
            : null
          const contact =
            Array.isArray(t.emergency_contacts) && t.emergency_contacts.length > 0
              ? (t.emergency_contacts[0] as {
                  name?: string
                  relation?: string
                  phone?: string
                })
              : { name: "", relation: "", phone: "" }
          return {
            id: t.id,
            propId,
            roomNo,
            name: t.name,
            phone: t.phone,
            emergency: {
              name: contact.name || "",
              rel: contact.relation || "",
              phone: contact.phone || "",
            },
            start: t.start_date,
            dueDay: t.due_day,
            bank: t.bank_name || "BCA",
            ktp: t.ktp_url || undefined,
            active: t.is_active,
            endDate: t.end_date || undefined,
          }
        })

        const mappedInvoices = (invoicesRes.data ?? []).map((inv) => {
          const proofs = Array.isArray(inv.payment_proofs) ? inv.payment_proofs : []
          const firstProof = proofs[0] as
            | { uploaded_at?: string; tx_time?: string; bank_ref_no?: string }
            | undefined
          const roomNo = roomsMap.get(inv.room_id) ?? 0
          return {
            id: inv.id,
            propId,
            roomNo,
            tenantId: inv.tenant_id,
            period: inv.period,
            amount: Number(inv.amount),
            status: inv.status as Invoice["status"],
            paidOn: inv.paid_on || undefined,
            method: inv.payment_method || undefined,
            overdueDays: inv.overdue_days || 0,
            proof: firstProof
              ? {
                  uploaded: firstProof.uploaded_at
                    ? `Diunggah ${firstProof.uploaded_at.slice(11, 16)} WIB`
                    : "Terunggah via Portal",
                  txTime: firstProof.tx_time || "09:00",
                  ref: firstProof.bank_ref_no || `26120${roomNo}0001`,
                }
              : inv.status === "verify"
                ? {
                    uploaded: "Hari ini, 09:15 WIB",
                    txTime: "09:12",
                    ref: `26120${roomNo}0001`,
                  }
                : undefined,
          }
        })

        const tenantNameMap = new Map(mappedTenants.map((t) => [t.id, t.name]))

        const mappedDeposits = (depositsRes.data ?? []).map((dep) => ({
          id: dep.id,
          propId,
          roomNo: roomsMap.get(dep.room_id) ?? 0,
          tenantId: dep.tenant_id,
          tenantName: tenantNameMap.get(dep.tenant_id) || "Penghuni",
          amount: Number(dep.amount),
          date: dep.received_date,
          status: dep.status,
          deductions: (dep.deposit_deductions ?? []).map(
            (d: { item_name: string; amount: number }) => ({
              name: d.item_name,
              amount: Number(d.amount),
            }),
          ),
          refund: dep.refund_amount ? Number(dep.refund_amount) : undefined,
          refundBank: dep.refund_bank_info || undefined,
          refundDate: dep.refund_date || undefined,
        }))

        const mappedExpenses = (expensesRes.data ?? []).map((e) => ({
          id: e.id,
          propId,
          date: e.date,
          category: e.category,
          desc: e.description,
          amount: Number(e.amount),
          source: e.source,
        }))

        const mappedUnits = (unitsRes.data ?? []).map((u) => ({
          room: roomsMap.get(u.room_id) ?? 0,
          brand: u.brand,
          pk: u.pk,
          last: u.last_service_date,
        }))

        const mappedTickets = (ticketsRes.data ?? []).map((t) => ({
          id: t.id,
          propId,
          room: t.room_id ? (roomsMap.get(t.room_id) ?? null) : null,
          category: t.category,
          job: t.job_title,
          vendor: t.vendor_name,
          date: t.scheduled_date,
          cost: Number(t.cost),
          note: t.notes || "",
          status: t.status,
          createdAt: t.created_at ? t.created_at.slice(0, 10) : TODAY,
        }))

        setDb({
          rooms: { [propId]: mappedRooms } as DB["rooms"],
          tenants: mappedTenants,
          invoices: mappedInvoices,
          deposits: mappedDeposits,
          expenses: mappedExpenses,
          units: { [propId]: mappedUnits } as DB["units"],
          tickets: mappedTickets,
        })

        // Keep current property summary synchronized
        setRemoteSummaries((prev) => ({
          ...prev,
          [propId]: {
            rooms: mappedRooms.length,
            overdue: mappedInvoices.filter(
              (i) => i.period === PERIOD && i.status === "overdue",
            ).length,
          },
        }))

        // Hydrate staff checklist
        const savedTasks = staffTasksRes.data ?? []
        const mapTasks = new Map(savedTasks.map((x) => [x.task_key, x]))
        setTasks(
          TASKS.map((t) => {
            const found = mapTasks.get(t.id)
            return {
              ...t,
              done: found ? Boolean(found.is_done) : t.id === "toren",
              at: found?.completed_at_time ?? (t.id === "toren" ? "07:05" : ""),
            }
          }),
        )

        // Hydrate WA rules & outbox from Supabase
        const order: Record<RuleId, number> = { h3: 0, h0: 1, late: 2, receipt: 3 }
        const remoteRules: Rule[] = (waRulesRes.data ?? [])
          .map((r) => ({
            id: r.id as RuleId,
            name: r.rule_name,
            time: r.scheduled_time ? String(r.scheduled_time).slice(0, 5) : null,
            on: Boolean(r.is_active),
            tag: r.template_tag || r.rule_name,
            template: r.template_body,
          }))
          .sort((a, b) => (order[a.id] ?? 9) - (order[b.id] ?? 9))

        const remoteOutbox: OutMsg[] = (waOutboxRes.data ?? []).map((m) => ({
          id: Number(m.id),
          propId,
          time: m.sent_at
            ? new Date(m.sent_at)
                .toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Jakarta",
                })
                .replace(".", ":")
            : nowTime(),
          room: m.room_no ?? null,
          name: shortName(m.recipient_name) || m.recipient_name,
          tpl: m.template_used || "Notifikasi",
          status: m.status === "read" ? "read" : m.status === "sending" ? "sending" : "delivered",
        }))

        wa.hydrate(
          remoteRules.length > 0 ? remoteRules : INITIAL_RULES,
          remoteOutbox,
        )

        // Hydrate vendors from Supabase
        const dbVendors = vendorsRes.data ?? []
        if (dbVendors.length > 0) {
          setVendorsList(
            dbVendors.map((v) => {
              const cats = (v.categories ?? ["Bangunan & Lainnya"]) as TicketCategory[]
              const isElectric = cats.includes("Listrik")
              return {
                name: v.name,
                role: v.specialty,
                icon: vendorIconFor(cats),
                rating: Number(v.rating ?? 4.8),
                jobs: Number(v.total_jobs ?? 12),
                phone: v.phone,
                contact: {
                  label: isElectric ? "Telepon / Toko" : v.contact_person || "Kontak",
                  value: v.phone,
                  icon: isElectric ? MapPin : Phone,
                },
                action: isElectric ? "catalog" : "wa",
                tags: v.tags ?? [],
                categories: cats,
              }
            }),
          )
        } else {
          setVendorsList(VENDORS as VendorItem[])
        }

        // Hydrate subscriptions, SaaS invoices & property team (gracefully ignore if SQL patch not run yet)
        if (!subRes.error && subRes.data) {
          const subData = subRes.data
          setSubscriptionsByProp((prev) => ({
            ...prev,
            [propId]: {
              planCode: (subData.plan_code as Subscription["planCode"]) ?? "trial",
              status: (subData.status as Subscription["status"]) ?? "trialing",
              priceAmount: Number(subData.price_amount ?? 0),
              trialEndsAt: subData.trial_ends_at || addDays(TODAY, 14),
              currentPeriodEnd: subData.current_period_end || addDays(TODAY, 14),
              paymentMethod: subData.payment_method || undefined,
            },
          }))
        }

        if (!saasInvRes.error && saasInvRes.data) {
          setSaasInvoices(
            saasInvRes.data.map((si) => ({
              id: si.id,
              propId,
              planCode: si.plan_code === "yearly" ? "yearly" : "monthly",
              amount: Number(si.amount),
              paymentMethod: si.payment_method,
              gatewayRef: si.gateway_ref,
              status: si.status === "pending" ? "pending" : "paid",
              paidAt: si.paid_at ? si.paid_at.slice(0, 10) : TODAY,
            })),
          )
        }

        if (!membersRes.error && membersRes.data && membersRes.data.length > 0) {
          setPropertyMembers(
            membersRes.data.map((m) => {
              const prof = Array.isArray(m.profiles)
                ? (m.profiles[0] as { full_name?: string; email?: string | null } | undefined)
                : (m.profiles as { full_name?: string; email?: string | null } | null)
              return {
                id: m.user_id,
                name: prof?.full_name || (m.role === "owner" ? "Owner Kos" : "Staf Operasional"),
                email: prof?.email ?? null,
                role: m.role === "staff" ? "staff" : m.role === "manager" ? "manager" : "owner",
              }
            }),
          )
        }

        if (!invitesRes.error && invitesRes.data) {
          setStaffInvites(
            invitesRes.data.map((inv) => ({
              id: inv.id,
              inviteCode: inv.invite_code,
              invitedEmail: inv.invited_email || "-",
              role: inv.role === "manager" ? "manager" : "staff",
              status:
                inv.status === "accepted"
                  ? "accepted"
                  : inv.status === "revoked"
                    ? "revoked"
                    : "pending",
              createdAt: inv.created_at ? inv.created_at.slice(0, 10) : TODAY,
            })),
          )
        }

        if (!supportRes.error && supportRes.data) {
          setSupportTickets(
            supportRes.data.map((st) => ({
              id: st.id,
              subject: st.subject,
              category: st.category,
              message: st.message,
              priority:
                st.priority === "urgent"
                  ? "urgent"
                  : st.priority === "high"
                    ? "high"
                    : "normal",
              status:
                st.status === "resolved"
                  ? "resolved"
                  : st.status === "in_progress"
                    ? "in_progress"
                    : "open",
              adminReply: st.admin_reply,
              createdAt: st.created_at ? st.created_at.slice(0, 10) : TODAY,
            })),
          )
        }

        if (!promoRes.error && promoRes.data && promoRes.data.length > 0) {
          setPromoCodes(
            promoRes.data.map((pc) => ({
              code: pc.code,
              description: pc.description || "",
              discountType: pc.discount_type === "fixed" ? "fixed" : "percent",
              discountValue: Number(pc.discount_value),
              isActive: Boolean(pc.is_active),
            })),
          )
        }

        setLastSyncedAt(nowTime())
      } catch (err: unknown) {
        if (isMounted) {
          setDbError(
            err instanceof Error ? err.message : "Gagal terhubung ke Supabase.",
          )
        }
      } finally {
        if (isMounted) setIsDataLoading(false)
      }
    }

    void loadData(true)

    const channel = client
      .channel(`superkost-prop-${propUuid}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          filter: `property_id=eq.${propUuid}`,
        },
        () => {
          window.clearTimeout(realtimeTimer)
          realtimeTimer = window.setTimeout(() => {
            void loadData(false)
          }, 400)
        },
      )
      .subscribe()

    return () => {
      isMounted = false
      window.clearTimeout(realtimeTimer)
      void client.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePropertyUuid, propId, syncNonce])

  const triggerRefresh = useCallback(() => setSyncNonce((n) => n + 1), [])

  const property = useMemo(() => {
    const fromList = propertiesList.find((p) => p.slug === propId)
    if (fromList) {
      return {
        id: fromList.slug as PropId,
        name: fromList.name,
        area: fromList.area || "Surabaya",
        bankInfo: fromList.bank_account_info || "BCA 1234567890 a/n Muhamad Maulana",
      }
    }
    const base = demoProperties.find((p) => p.id === propId) || demoProperties[0]
    return base
  }, [propertiesList, demoProperties, propId])

  const subscription: Subscription = useMemo(
    () =>
      subscriptionsByProp[propId] ?? {
        planCode: "trial",
        status: "trialing",
        priceAmount: 0,
        trialEndsAt: addDays(TODAY, 14),
        currentPeriodEnd: addDays(TODAY, 14),
      },
    [subscriptionsByProp, propId],
  )

  const propSaasInvoices = useMemo(
    () => saasInvoices.filter((si) => si.propId === propId),
    [saasInvoices, propId],
  )

  const rooms = useMemo(() => buildRooms(db, propId), [db, propId])
  const tenants = useMemo(
    () => db.tenants.filter((t) => t.propId === propId),
    [db, propId],
  )
  const invoices = useMemo(
    () => db.invoices.filter((i) => i.propId === propId && i.period === PERIOD),
    [db, propId],
  )
  const deposits = useMemo(
    () => db.deposits.filter((d) => d.propId === propId),
    [db, propId],
  )
  const expenses = useMemo(
    () =>
      db.expenses
        .filter((e) => e.propId === propId)
        .sort(
          (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
        ),
    [db, propId],
  )
  const units = useMemo(() => db.units[propId] ?? [], [db.units, propId])
  const tickets = useMemo(
    () => db.tickets.filter((t) => t.propId === propId),
    [db, propId],
  )

  const stats = useMemo(() => {
    const paid = invoices.filter((i) => i.status === "paid")
    const income = paid.reduce((s, i) => s + i.amount, 0)
    const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0)
    const otherIncome = deposits
      .filter(
        (d) =>
          d.status === "refunded" &&
          d.refundDate?.startsWith(TODAY.slice(0, 7)),
      )
      .reduce(
        (s, d) => s + (d.deductions ?? []).reduce((a, x) => a + x.amount, 0),
        0,
      )
    const held = deposits.filter((d) => d.status !== "refunded")
    return {
      income,
      paidCount: paid.length,
      otherIncome,
      expenseTotal,
      net: income + otherIncome - expenseTotal,
      depositHeld: held.reduce((s, d) => s + d.amount, 0),
      depositCount: held.length,
      occupied: rooms.filter((r) => r.status !== "vacant").length,
      vacant: rooms.filter((r) => r.status === "vacant").length,
      overdue: rooms.filter((r) => r.status === "overdue"),
      verify: rooms.filter((r) => r.status === "verify"),
      acOverdue: units.filter((u) => acHealth(u.last) === "overdue"),
      totalBilled: invoices
        .filter((i) => i.status !== "void")
        .reduce((s, i) => s + i.amount, 0),
    }
  }, [invoices, expenses, deposits, rooms, units])

  const activities = useMemo<ActivityItem[]>(() => {
    const list: ActivityItem[] = []
    invoices
      .filter((i) => i.status === "paid" && i.paidOn)
      .sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? ""))
      .slice(0, 2)
      .forEach((i) => {
        const name = db.tenants.find((t) => t.id === i.tenantId)?.name ?? "Penghuni"
        list.push({
          id: `act-inv-${i.id}`,
          title: `Sewa Kmr ${i.roomNo} Lunas (${rupiah(i.amount)})`,
          sub: `${name} · ${i.method ?? "Transfer"}`,
          time: i.paidOn === TODAY ? "Hari ini" : fmtShort(i.paidOn!),
          tone: "emerald",
        })
      })
    tickets.slice(0, 2).forEach((t) => {
      list.push({
        id: `act-tkt-${t.id}`,
        title: `${t.status === "done" ? "Servis selesai" : "Tiket servis"}: ${t.job}`,
        sub: `${t.room ? `Kmr ${t.room}` : "Area Umum"} · ${t.vendor}`,
        time: t.createdAt === TODAY ? "Hari ini" : fmtShort(t.createdAt),
        tone: t.status === "done" ? "emerald" : "amber",
      })
    })
    expenses.slice(0, 2).forEach((e) => {
      list.push({
        id: `act-exp-${e.id}`,
        title: `Kas keluar: ${e.desc}`,
        sub: `${e.category} · -${rupiah(e.amount)}`,
        time: e.date === TODAY ? "Hari ini" : fmtShort(e.date),
        tone: "rose",
      })
    })
    tasks
      .filter((t) => t.done)
      .slice(0, 1)
      .forEach((t) => {
        list.push({
          id: `act-task-${t.id}`,
          title: `Checklist staf: ${t.label}`,
          sub: t.area,
          time: t.at || "Hari ini",
          tone: "brown",
        })
      })
    return list.slice(0, 6)
  }, [invoices, tickets, expenses, tasks, db.tenants])

  const isStaff = userRole === "staff"
  const isLiveDb = Boolean(supabase && currentUser && activePropertyUuid)

  const navigate = useCallback(
    (p: Page, tab?: FinanceTab) => {
      if (isStaff && OWNER_ONLY_PAGES.includes(p)) {
        notify("Akses khusus Owner/Manajer (dilindungi Row-Level Security)")
        return
      }
      setPage(p)
      if (tab) setFinanceTab(tab)
      setDrawerNo(null)
      window.scrollTo({ top: 0 })
    },
    [isStaff, notify],
  )

  const resetDemo = useCallback(() => {
    setDb(createSeed())
    setNextGenerated({})
    wa.reset()
    notify("Data demo berhasil direset ke kondisi awal")
  }, [notify, wa])

  const switchProperty = (id: PropId) => {
    setPropId(id)
    const remoteMatch = propertiesList.find((p) => p.slug === id)
    if (remoteMatch) setActivePropertyUuid(remoteMatch.id)
    setDrawerNo(null)
    setCheckoutNo(null)
    setModal(null)
    const propName =
      remoteMatch?.name ??
      PROPERTIES.find((p) => p.id === id)?.name ??
      String(id)
    notify(`Beralih ke ${propName}`)
  }

  const openDrawer = useCallback((no: number | null) => setDrawerNo(no), [])
  const openCheckout = useCallback((no: number | null) => setCheckoutNo(no), [])
  const openModal = useCallback((m: Modal) => setModal(m), [])

  // ---------- Storage Upload Helper ----------
  const uploadEvidence = async (
    bucket: "tenant-documents" | "damage-evidence",
    file: File,
  ): Promise<string | null> => {
    if (supabase && activePropertyUuid) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_")
      const path = `${activePropertyUuid}/${Date.now()}-${safeName}`
      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(path, file, { upsert: true })
      if (!upErr) {
        const { data: signed } = await supabase.storage
          .from(bucket)
          .createSignedUrl(path, 60 * 60 * 24 * 7)
        if (signed?.signedUrl) return signed.signedUrl
        return path
      }
    }
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(file)
    })
  }

  // ---------- helpers ----------
  const tenantName = (id: string) =>
    db.tenants.find((t) => t.id === id)?.name ?? ""
  const findInvoice = (roomNo: number) => {
    const t = db.tenants.find(
      (x) => x.active && x.propId === propId && x.roomNo === roomNo,
    )
    return t
      ? db.invoices.find(
          (i) =>
            i.propId === propId &&
            i.roomNo === roomNo &&
            i.tenantId === t.id &&
            i.period === PERIOD &&
            i.status !== "void",
        )
      : undefined
  }
  const patchInvoice = (id: string, p: Partial<Invoice>) =>
    setDb((d) => ({
      ...d,
      invoices: d.invoices.map((i) => (i.id === id ? { ...i, ...p } : i)),
    }))
  const receiptRuleOn = () =>
    wa.rules.find((r) => r.id === "receipt")?.on ?? false

  const logWaOutbox = useCallback(
    (
      entries: {
        room: number | null
        name: string
        phone?: string
        tpl: string
        body?: string
      }[],
    ) => {
      if (entries.length === 0) return
      wa.push(
        entries.map((e) => ({
          propId,
          time: nowTime(),
          room: e.room,
          name: e.name,
          tpl: e.tpl,
        })),
      )
      if (supabase && activePropertyUuid) {
        const propUuid = activePropertyUuid
        void supabase
          .from("wa_outbox")
          .insert(
            entries.map((e) => ({
              property_id: propUuid,
              room_no: e.room,
              recipient_name: e.name,
              recipient_phone: e.phone || "0812-0000-0000",
              template_used: e.tpl,
              message_body:
                e.body || `[${e.tpl}] Pesan terkirim ke ${e.name}`,
              status: "delivered",
            })),
          )
          .then(({ error }) => {
            reportWriteErr("wa_outbox", error)
          })
      }
    },
    [activePropertyUuid, propId, reportWriteErr, wa],
  )

  const pushWa = (
    roomNo: number | null,
    name: string,
    tpl: string,
    phone?: string,
  ) => logWaOutbox([{ room: roomNo, name, phone, tpl }])

  const saveWaRule = (id: RuleId, patch: Partial<Rule>) => {
    const existing = wa.rules.find((r) => r.id === id)
    if (!existing) return
    const next = { ...existing, ...patch }
    wa.setRules((rs) => rs.map((r) => (r.id === id ? next : r)))
    if (supabase && activePropertyUuid) {
      void supabase
        .from("wa_rules")
        .upsert(
          {
            property_id: activePropertyUuid,
            id: next.id,
            rule_name: next.name,
            scheduled_time: next.time,
            is_active: next.on,
            template_tag: next.tag,
            template_body: next.template,
          },
          { onConflict: "property_id,id" },
        )
        .then(({ error }) => {
          reportWriteErr("wa_rules", error)
        })
    }
  }

  // ---------- payments ----------
  const approvePayment = (roomNo: number) => {
    const inv = findInvoice(roomNo)
    if (!inv) return
    patchInvoice(inv.id, {
      status: "paid",
      paidOn: TODAY,
      method: "Transfer BCA",
      overdueDays: undefined,
    })
    const on = receiptRuleOn()
    const tObj = db.tenants.find((t) => t.id === inv.tenantId)
    if (on)
      pushWa(
        roomNo,
        shortName(tenantName(inv.tenantId)),
        "Kuitansi Lunas Digital",
        tObj?.phone,
      )
    notify(
      `Pembayaran Kmr ${roomNo} disetujui · ${
        on
          ? "kuitansi lunas dikirim otomatis via WA"
          : "otomasi kuitansi WA nonaktif"
      }`,
    )
    if (supabase && activePropertyUuid) {
      void supabase
        .from("invoices")
        .update({
          status: "paid",
          paid_on: TODAY,
          payment_method: "Transfer BCA",
        })
        .eq("id", inv.id)
        .then(({ error }) => {
          reportWriteErr("approvePayment", error)
        })
    }
  }
  const rejectPayment = (roomNo: number) => {
    const inv = findInvoice(roomNo)
    if (!inv) return
    patchInvoice(inv.id, {
      status: "overdue",
      overdueDays: 1,
      proof: undefined,
    })
    const tObj = db.tenants.find((t) => t.id === inv.tenantId)
    pushWa(
      roomNo,
      shortName(tenantName(inv.tenantId)),
      "Minta Kirim Ulang Bukti",
      tObj?.phone,
    )
    notify(
      `Bukti transfer Kmr ${roomNo} ditolak · permintaan kirim ulang dikirim via WA`,
    )
    if (supabase && activePropertyUuid) {
      void supabase
        .from("invoices")
        .update({ status: "overdue", overdue_days: 1 })
        .eq("id", inv.id)
        .then(({ error }) => {
          reportWriteErr("rejectPayment", error)
        })
    }
  }
  const recordPayment = (p: {
    roomNo: number
    amount: number
    method: string
    date: string
    sendWa: boolean
  }) => {
    const inv = findInvoice(p.roomNo)
    if (!inv) return null
    patchInvoice(inv.id, {
      status: "paid",
      paidOn: p.date,
      method: p.method,
      amount: p.amount,
      overdueDays: undefined,
    })
    const tObj = db.tenants.find((t) => t.id === inv.tenantId)
    if (p.sendWa)
      pushWa(
        p.roomNo,
        shortName(tenantName(inv.tenantId)),
        "Kuitansi Lunas Digital",
        tObj?.phone,
      )
    notify(`Pembayaran Kmr ${p.roomNo} dicatat (${p.method}) · status Lunas`)
    if (supabase && activePropertyUuid) {
      void supabase
        .from("invoices")
        .update({
          status: "paid",
          paid_on: p.date,
          payment_method: p.method,
          amount: p.amount,
        })
        .eq("id", inv.id)
        .then(({ error }) => {
          reportWriteErr("recordPayment", error)
        })
    }
    return inv.id
  }
  const sendReminder = (roomNos: number[], tpl = "Template Tunggakan") => {
    const list = rooms.filter((r) => roomNos.includes(r.no) && r.tenant)
    if (!list.length) return
    logWaOutbox(
      list.map((r) => {
        const tObj = tenants.find((x) => x.id === r.tenantId)
        return {
          room: r.no,
          name: shortName(r.tenant),
          phone: tObj?.phone,
          tpl,
        }
      }),
    )
    notify(
      list.length === 1
        ? `${tpl} dikirim ke ${list[0].tenant} (Kmr ${list[0].no}) via Fonnte`
        : `${tpl} dikirim ke ${list.length} penghuni via Fonnte`,
    )
  }

  // ---------- tenants ----------
  const checkIn = (f: CheckInInput) => {
    const tempId = `${propId}-t${f.roomNo}-${Date.now()}`
    const tempDepId = `dep-${tempId}`
    const invId = `INV/2612/${f.roomNo}-${String(Date.now()).slice(-4)}`
    const room = (db.rooms[propId] ?? []).find((r) => r.no === f.roomNo) || {
      price: 1500000,
    }
    const cycleMultiplier =
      f.billingCycle === "yearly" ? 12 : f.billingCycle === "quarterly" ? 3 : 1
    const firstBillAmount = room.price * cycleMultiplier
    const cycleLabel =
      f.billingCycle === "yearly"
        ? "Tahunan (12 Bln)"
        : f.billingCycle === "quarterly"
          ? "Triwulanan (3 Bln)"
          : "Bulanan"
    const dueDay = Math.min(28, Number(f.start.slice(8, 10)))
    const tenant: Tenant = {
      id: tempId,
      propId,
      roomNo: f.roomNo,
      name: f.name,
      phone: f.phone,
      emergency: f.emergency,
      start: f.start,
      dueDay,
      bank: "BCA",
      ktp: f.ktp,
      active: true,
    }
    setDb((d) => ({
      ...d,
      tenants: [...d.tenants, tenant],
      deposits: [
        ...d.deposits,
        {
          id: tempDepId,
          propId,
          roomNo: f.roomNo,
          tenantId: tempId,
          tenantName: f.name,
          amount: f.deposit,
          date: f.start,
          status: "locked",
        },
      ],
      invoices: [
        ...d.invoices,
        {
          id: invId,
          propId,
          roomNo: f.roomNo,
          tenantId: tempId,
          period: PERIOD,
          amount: firstBillAmount,
          status: "paid",
          paidOn: TODAY,
          method: f.method,
        },
      ],
    }))
    pushWa(f.roomNo, shortName(f.name), "Selamat Datang & Kontrak Digital", f.phone)
    notify(
      `${f.name} check-in ke Kamar ${f.roomNo} · deposit & sewa ${cycleLabel} tercatat`,
    )

    if (supabase && activePropertyUuid) {
      const client = supabase
      const propUuid = activePropertyUuid
      void (async () => {
        try {
          const { data: roomRow, error: roomErr } = await client
            .from("rooms")
            .select("id")
            .eq("property_id", propUuid)
            .eq("room_no", f.roomNo)
            .single()
          if (reportWriteErr("checkIn.room", roomErr)) return

          const { data: tenantRow, error: tErr } = await client
            .from("tenants")
            .insert({
              property_id: propUuid,
              current_room_id: roomRow?.id ?? null,
              name: f.name,
              phone: f.phone,
              start_date: f.start,
              due_day: dueDay,
              bank_name: "BCA",
              ktp_url: f.ktp || null,
              is_active: true,
            })
            .select("id")
            .single()
          if (reportWriteErr("checkIn.tenant", tErr) || !tenantRow) return

          if (f.emergency.name && f.emergency.phone) {
            const { error: ecErr } = await client
              .from("emergency_contacts")
              .insert({
                tenant_id: tenantRow.id,
                name: f.emergency.name,
                relation: f.emergency.rel,
                phone: f.emergency.phone,
              })
            reportWriteErr("checkIn.emergency", ecErr)
          }

          const { data: depRow, error: depErr } = await client
            .from("deposits")
            .insert({
              property_id: propUuid,
              room_id: roomRow?.id ?? null,
              tenant_id: tenantRow.id,
              amount: f.deposit,
              received_date: f.start,
              status: "locked",
            })
            .select("id")
            .single()
          reportWriteErr("checkIn.deposit", depErr)

          const { error: invErr } = await client.from("invoices").insert({
            id: invId,
            property_id: propUuid,
            room_id: roomRow?.id ?? null,
            tenant_id: tenantRow.id,
            period: PERIOD,
            due_date: f.start,
            amount: firstBillAmount,
            status: "paid",
            paid_on: TODAY,
            payment_method: f.method,
          })
          reportWriteErr("checkIn.invoice", invErr)

          if (roomRow?.id) {
            const { error: rmUpdErr } = await client
              .from("rooms")
              .update({ current_status: "paid" })
              .eq("id", roomRow.id)
            reportWriteErr("checkIn.roomStatus", rmUpdErr)
          }

          setDb((d) => ({
            ...d,
            tenants: d.tenants.map((t) =>
              t.id === tempId ? { ...t, id: tenantRow.id } : t,
            ),
            deposits: d.deposits.map((dep) =>
              dep.id === tempDepId
                ? {
                    ...dep,
                    id: depRow?.id ?? dep.id,
                    tenantId: tenantRow.id,
                  }
                : dep,
            ),
            invoices: d.invoices.map((inv) =>
              inv.id === invId ? { ...inv, tenantId: tenantRow.id } : inv,
            ),
          }))
        } catch {
          notify("Gagal menyinkronkan Check-In ke Supabase")
        }
      })()
    }
  }
  const updateTenant = (id: string, p: Partial<Tenant>) => {
    setDb((d) => ({
      ...d,
      tenants: d.tenants.map((t) => (t.id === id ? { ...t, ...p } : t)),
      deposits: p.name
        ? d.deposits.map((x) =>
            x.tenantId === id ? { ...x, tenantName: p.name! } : x,
          )
        : d.deposits,
    }))
    notify("Data penghuni diperbarui")
    if (supabase && activePropertyUuid) {
      const client = supabase
      void (async () => {
        try {
          const patch: Record<string, unknown> = {}
          if (p.name !== undefined) patch.name = p.name
          if (p.phone !== undefined) patch.phone = p.phone
          if (p.ktp !== undefined) patch.ktp_url = p.ktp || null
          if (Object.keys(patch).length > 0) {
            const { error } = await client.from("tenants").update(patch).eq("id", id)
            reportWriteErr("updateTenant", error)
          }
          if (p.emergency) {
            const { data: existing } = await client
              .from("emergency_contacts")
              .select("id")
              .eq("tenant_id", id)
              .limit(1)
            if (existing && existing.length > 0) {
              const { error } = await client
                .from("emergency_contacts")
                .update({
                  name: p.emergency.name,
                  relation: p.emergency.rel,
                  phone: p.emergency.phone,
                })
                .eq("id", existing[0].id)
              reportWriteErr("updateTenant.emergency", error)
            } else if (p.emergency.name && p.emergency.phone) {
              const { error } = await client.from("emergency_contacts").insert({
                tenant_id: id,
                name: p.emergency.name,
                relation: p.emergency.rel,
                phone: p.emergency.phone,
              })
              reportWriteErr("updateTenant.emergencyInsert", error)
            }
          }
        } catch {
          notify("Gagal menyimpan perubahan data penghuni ke Supabase")
        }
      })()
    }
  }
  const checkout = (
    roomNo: number,
    c: {
      deductions: { name: string; amount: number; photoUrl?: string }[]
      bank: string
      account: string
    },
  ) => {
    const t = db.tenants.find(
      (x) => x.active && x.propId === propId && x.roomNo === roomNo,
    )
    if (!t) return null
    const dep = db.deposits.find(
      (x) => x.tenantId === t.id && x.status !== "refunded",
    )
    const total = c.deductions.reduce((s, x) => s + x.amount, 0)
    const refundAmt = dep ? Math.max(0, dep.amount - total) : 0
    const refundBankInfo = `${c.bank} · ${c.account}`
    setDb((d) => ({
      ...d,
      tenants: d.tenants.map((x) =>
        x.id === t.id
          ? { ...x, active: false, roomNo: null, endDate: TODAY }
          : x,
      ),
      invoices: d.invoices.map((i) =>
        i.tenantId === t.id && i.period === PERIOD && i.status !== "paid"
          ? { ...i, status: "void" }
          : i,
      ),
      deposits: d.deposits.map((x) =>
        x.id === dep?.id
          ? {
              ...x,
              status: "refunded",
              deductions: c.deductions.map((ded) => ({
                name: ded.name,
                amount: ded.amount,
              })),
              refund: Math.max(0, x.amount - total),
              refundBank: refundBankInfo,
              refundDate: TODAY,
            }
          : x,
      ),
    }))
    setDrawerNo(null)
    setCheckoutNo(null)
    pushWa(roomNo, shortName(t.name), "Berita Acara Checkout", t.phone)

    if (supabase && activePropertyUuid) {
      const client = supabase
      const propUuid = activePropertyUuid
      void (async () => {
        try {
          const { error: tErr } = await client
            .from("tenants")
            .update({
              is_active: false,
              current_room_id: null,
              end_date: TODAY,
            })
            .eq("id", t.id)
          reportWriteErr("checkout.tenant", tErr)

          const { error: rErr } = await client
            .from("rooms")
            .update({ current_status: "vacant" })
            .eq("property_id", propUuid)
            .eq("room_no", roomNo)
          reportWriteErr("checkout.room", rErr)

          const { error: iErr } = await client
            .from("invoices")
            .update({ status: "void" })
            .eq("tenant_id", t.id)
            .in("status", ["overdue", "verify"])
          reportWriteErr("checkout.invoice", iErr)

          if (dep?.id) {
            const { error: dErr } = await client
              .from("deposits")
              .update({
                status: "refunded",
                refund_amount: refundAmt,
                refund_bank_info: refundBankInfo,
                refund_date: TODAY,
              })
              .eq("id", dep.id)
            reportWriteErr("checkout.deposit", dErr)

            if (c.deductions.length > 0) {
              const { error: dedErr } = await client
                .from("deposit_deductions")
                .insert(
                  c.deductions.map((ded) => ({
                    deposit_id: dep.id,
                    item_name: ded.name,
                    amount: ded.amount,
                    evidence_photo_url: ded.photoUrl || null,
                  })),
                )
              reportWriteErr("checkout.deductions", dedErr)
            }
          }
        } catch {
          notify("Gagal menyinkronkan proses Check-Out ke Supabase")
        }
      })()
    }
    return dep?.id ?? null
  }
  const setDepositStatus = (id: string, status: "locked" | "dispute") => {
    setDb((d) => ({
      ...d,
      deposits: d.deposits.map((x) => (x.id === id ? { ...x, status } : x)),
    }))
    notify(
      status === "dispute"
        ? "Deposit ditandai sengketa · dana ditahan hingga mediasi selesai"
        : "Status deposit dikembalikan ke Terkunci Aman",
    )
    if (supabase && activePropertyUuid) {
      void supabase
        .from("deposits")
        .update({ status })
        .eq("id", id)
        .then(({ error }) => {
          reportWriteErr("setDepositStatus", error)
        })
    }
  }

  // ---------- rooms ----------
  const setRoomPrice = (no: number, price: number) => {
    const inv = findInvoice(no)
    setDb((d) => ({
      ...d,
      rooms: {
        ...d.rooms,
        [propId]: d.rooms[propId].map((r) =>
          r.no === no ? { ...r, price } : r,
        ),
      },
      invoices:
        inv && inv.status !== "paid"
          ? d.invoices.map((i) =>
              i.id === inv.id ? { ...i, amount: price } : i,
            )
          : d.invoices,
    }))
    notify(`Tarif Kamar ${no} diperbarui`)
    if (supabase && activePropertyUuid) {
      void supabase
        .from("rooms")
        .update({ price })
        .eq("property_id", activePropertyUuid)
        .eq("room_no", no)
        .then(({ error }) => {
          reportWriteErr("setRoomPrice", error)
        })
    }
  }
  const moveRoom = (from: number, to: number) => {
    const t = db.tenants.find(
      (x) => x.active && x.propId === propId && x.roomNo === from,
    )
    if (!t) return
    const inv = findInvoice(from)
    setDb((d) => ({
      ...d,
      tenants: d.tenants.map((x) => (x.id === t.id ? { ...x, roomNo: to } : x)),
      invoices: d.invoices.map((i) =>
        i.tenantId === t.id && i.period === PERIOD ? { ...i, roomNo: to } : i,
      ),
      deposits: d.deposits.map((x) =>
        x.tenantId === t.id && x.status !== "refunded"
          ? { ...x, roomNo: to }
          : x,
      ),
    }))
    setDrawerNo(to)
    notify(`${t.name} dipindahkan dari Kamar ${from} ke Kamar ${to}`)
    if (supabase && activePropertyUuid) {
      const client = supabase
      const propUuid = activePropertyUuid
      void (async () => {
        try {
          const { data: roomRows, error: qErr } = await client
            .from("rooms")
            .select("id, room_no")
            .eq("property_id", propUuid)
            .in("room_no", [from, to])
          if (reportWriteErr("moveRoom.lookup", qErr)) return
          const fromRow = roomRows?.find((r) => r.room_no === from)
          const toRow = roomRows?.find((r) => r.room_no === to)
          if (!toRow) return
          const nextStatus =
            inv?.status && inv.status !== "void" ? inv.status : "paid"

          const { error: tErr } = await client
            .from("tenants")
            .update({ current_room_id: toRow.id })
            .eq("id", t.id)
          reportWriteErr("moveRoom.tenant", tErr)

          if (fromRow) {
            await client
              .from("rooms")
              .update({ current_status: "vacant" })
              .eq("id", fromRow.id)
          }
          await client
            .from("rooms")
            .update({ current_status: nextStatus })
            .eq("id", toRow.id)
          if (inv?.id) {
            await client
              .from("invoices")
              .update({ room_id: toRow.id })
              .eq("id", inv.id)
          }
          await client
            .from("deposits")
            .update({ room_id: toRow.id })
            .eq("tenant_id", t.id)
            .neq("status", "refunded")
        } catch {
          notify("Gagal memindahkan kamar di Supabase")
        }
      })()
    }
  }

  // ---------- finance ----------
  const addExpense = (e: Omit<Expense, "id" | "propId">) => {
    const tempId = `${propId}-e${Date.now()}`
    setDb((d) => ({
      ...d,
      expenses: [...d.expenses, { ...e, id: tempId, propId }],
    }))
    if (supabase && activePropertyUuid) {
      const client = supabase
      void client
        .from("expenses")
        .insert({
          property_id: activePropertyUuid,
          date: e.date,
          category: e.category,
          description: e.desc,
          amount: e.amount,
          source: e.source,
        })
        .select("id")
        .single()
        .then(({ data, error }) => {
          if (reportWriteErr("addExpense", error)) return
          if (data?.id) {
            setDb((d) => ({
              ...d,
              expenses: d.expenses.map((x) =>
                x.id === tempId ? { ...x, id: data.id } : x,
              ),
            }))
          }
        })
    }
  }
  const removeExpense = (id: string) => {
    setDb((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) }))
    notify("Entri pengeluaran dihapus")
    if (supabase && activePropertyUuid) {
      void supabase
        .from("expenses")
        .delete()
        .eq("id", id)
        .then(({ error }) => {
          reportWriteErr("removeExpense", error)
        })
    }
  }

  // ---------- maintenance ----------
  const createTicket = (
    t: Omit<Ticket, "id" | "propId" | "status" | "createdAt">,
    sendWa: boolean,
  ) => {
    const tktId = `TKT-${String(Date.now()).slice(-5)}`
    setDb((d) => ({
      ...d,
      tickets: [
        ...d.tickets,
        {
          ...t,
          id: tktId,
          propId,
          status: "open",
          createdAt: TODAY,
        },
      ],
    }))
    const vendorObj = vendorsList.find((v) => v.name === t.vendor)
    if (sendWa) pushWa(t.room, t.vendor, "Tiket Servis Vendor", vendorObj?.phone)
    notify(
      `Tiket ${t.category}${
        t.room ? ` Kamar ${t.room}` : " Area Umum"
      } dibuat · ${t.vendor} dijadwalkan${
        sendWa ? " · detail dikirim via WA" : ""
      }`,
    )
    if (supabase && activePropertyUuid) {
      const client = supabase
      const propUuid = activePropertyUuid
      void (async () => {
        try {
          let roomId: string | null = null
          if (t.room) {
            const { data: rRow } = await client
              .from("rooms")
              .select("id")
              .eq("property_id", propUuid)
              .eq("room_no", t.room)
              .single()
            roomId = rRow?.id ?? null
          }
          const { error } = await client.from("service_tickets").insert({
            id: tktId,
            property_id: propUuid,
            room_id: roomId,
            category: t.category,
            job_title: t.job,
            vendor_name: t.vendor,
            scheduled_date: t.date,
            cost: t.cost,
            notes: t.note,
            status: "open",
          })
          reportWriteErr("createTicket", error)
        } catch {
          notify("Gagal menyimpan tiket servis ke Supabase")
        }
      })()
    }
  }
  const completeTicket = (id: string) => {
    const t = db.tickets.find((x) => x.id === id)
    if (!t) return
    setDb((d) => ({
      ...d,
      tickets: d.tickets.map((x) =>
        x.id === id ? { ...x, status: "done" } : x,
      ),
      units:
        t.category === "AC" && t.room
          ? {
              ...d.units,
              [propId]: d.units[propId].map((u) =>
                u.room === t.room ? { ...u, last: TODAY } : u,
              ),
            }
          : d.units,
      expenses: [
        ...d.expenses,
        {
          id: `${propId}-e${Date.now()}`,
          propId,
          date: TODAY,
          category: t.category === "AC" ? "Servis AC" : "Perbaikan",
          desc: `${t.category === "AC" ? "Cuci/Servis AC" : t.job} ${
            t.room ? `Kamar ${t.room}` : "Area Umum"
          } (${t.vendor})`,
          amount: t.cost,
          source: "Tiket Servis",
        },
      ],
    }))
    notify(
      `Tiket ${
        t.room ? `Kamar ${t.room}` : "Area Umum"
      } selesai · biaya Rp${t.cost.toLocaleString("id-ID")} dicatat ke Buku Kas`,
    )
    if (supabase && activePropertyUuid) {
      void supabase
        .from("service_tickets")
        .update({ status: "done" })
        .eq("id", id)
        .then(({ error }) => {
          reportWriteErr("completeTicket", error)
        })
    }
  }

  // ---------- staff ----------
  const toggleTask = (id: string) => {
    const current = tasks.find((t) => t.id === id)
    if (!current) return
    const nextDone = !current.done
    const nextAt = nextDone ? nowTime() : ""
    setTasks((ts) =>
      ts.map((t) => (t.id === id ? { ...t, done: nextDone, at: nextAt } : t)),
    )
    if (supabase && activePropertyUuid) {
      void supabase
        .from("staff_daily_tasks")
        .upsert(
          {
            property_id: activePropertyUuid,
            task_date: TODAY,
            task_key: id,
            task_label: current.label,
            area_schedule: current.area,
            is_done: nextDone,
            completed_at_time: nextAt || null,
            completed_by: currentUser?.id ?? null,
          },
          { onConflict: "property_id,task_date,task_key" },
        )
        .then(({ error }) => {
          reportWriteErr("toggleTask", error)
        })
    }
  }
  const generateNext = () => {
    setNextGenerated((g) => ({ ...g, [propId]: true }))
    notify(
      `${stats.occupied} tagihan periode ${NEXT_PERIOD} dibuat & dijadwalkan kirim via WhatsApp`,
    )
    if (supabase && activePropertyUuid) {
      const client = supabase
      const propUuid = activePropertyUuid
      void (async () => {
        try {
          const { data: roomRows } = await client
            .from("rooms")
            .select("id, room_no, price")
            .eq("property_id", propUuid)
          const roomIdByNo = new Map(
            (roomRows ?? []).map((r) => [r.room_no, r.id]),
          )
          const activeTenants = db.tenants.filter(
            (t) => t.active && t.propId === propId && t.roomNo,
          )
          const rows = activeTenants
            .map((t) => {
              const rId = roomIdByNo.get(t.roomNo!)
              const roomPrice =
                (db.rooms[propId] ?? []).find((r) => r.no === t.roomNo)?.price ??
                1500000
              if (!rId) return null
              const prefix =
                propId === "mulyorejo"
                  ? ""
                  : propId.slice(0, 3).toUpperCase() + "-"
              return {
                id: `INV/2701/${prefix}${t.roomNo}`,
                property_id: propUuid,
                room_id: rId,
                tenant_id: t.id,
                period: NEXT_PERIOD,
                due_date: `2027-01-${String(Math.min(28, t.dueDay || 1)).padStart(2, "0")}`,
                amount: roomPrice,
                status: "overdue",
                overdue_days: 0,
              }
            })
            .filter((x): x is NonNullable<typeof x> => Boolean(x))
          if (rows.length > 0) {
            const { error } = await client
              .from("invoices")
              .upsert(rows, { onConflict: "id", ignoreDuplicates: true })
            reportWriteErr("generateNext", error)
          }
        } catch {
          notify("Gagal membuat tagihan periode berikutnya di Supabase")
        }
      })()
    }
  }

  const propertySummaries = useMemo(() => {
    const list =
      propertiesList.length > 0
        ? propertiesList.map((p) => ({
            id: p.slug as PropId,
            name: p.name,
            area: p.area || "Surabaya",
          }))
        : demoProperties

    return list.map((p) => {
      const localRooms = (db.rooms[p.id] ?? []).length
      const localOverdue = db.invoices.filter(
        (i) => i.propId === p.id && i.period === PERIOD && i.status === "overdue",
      ).length
      const remote = remoteSummaries[p.id]
      const isActive = p.id === propId
      return {
        ...p,
        rooms: isLiveDb && !isActive && remote ? remote.rooms : localRooms || remote?.rooms || 0,
        overdue:
          isLiveDb && !isActive && remote
            ? remote.overdue
            : localOverdue,
      }
    })
  }, [db, propertiesList, demoProperties, remoteSummaries, isLiveDb, propId])

  // ---------- SaaS Subscription & Property Settings Actions ----------
  const upgradeSubscription = (
    planCode: "monthly" | "yearly",
    paymentMethod: string,
    promoCode?: string,
  ): string => {
    const baseAmount = planCode === "yearly" ? 1_490_000 : 149_000
    const normalizedPromo = promoCode?.trim().toUpperCase() || ""
    const promo = normalizedPromo
      ? promoCodes.find((p) => p.isActive && p.code.toUpperCase() === normalizedPromo)
      : undefined
    const discount = promo
      ? promo.discountType === "percent"
        ? Math.round((baseAmount * promo.discountValue) / 100)
        : promo.discountValue
      : 0
    const amount = Math.max(0, baseAmount - discount)
    const nextEnd = addDays(TODAY, planCode === "yearly" ? 365 : 30)
    const invId = `SK-SUB-${TODAY.replace(/-/g, "").slice(2, 6)}-${String(Date.now()).slice(-4)}`
    const gatewayRef = `SBX-GW-${String(Date.now()).slice(-8)}`

    const nextSub: Subscription = {
      planCode,
      status: "active",
      priceAmount: amount,
      trialEndsAt: subscription.trialEndsAt,
      currentPeriodEnd: nextEnd,
      paymentMethod,
    }
    const nextInv: SaasInvoice = {
      id: invId,
      propId,
      planCode,
      amount,
      paymentMethod,
      gatewayRef,
      status: "paid",
      paidAt: TODAY,
    }

    setSubscriptionsByProp((prev) => ({ ...prev, [propId]: nextSub }))
    setSaasInvoices((prev) => [nextInv, ...prev])
    notify(
      `Paket ${planCode === "yearly" ? "Tahunan" : "Bulanan"} aktif hingga ${fmtShort(nextEnd)}${discount > 0 ? ` (hemat ${rupiah(discount)})` : ""}`,
    )

    if (supabase && activePropertyUuid) {
      const propUuid = activePropertyUuid
      void supabase
        .rpc("sandbox_upgrade_subscription", {
          p_property_id: propUuid,
          p_plan_code: planCode,
          p_payment_method: paymentMethod,
          p_promo_code: normalizedPromo || null,
        })
        .then(({ data, error }) => {
          if (error) {
            reportWriteErr("sandbox_upgrade_subscription", error)
            return
          }
          const res = data as { ok?: boolean; error?: string } | null
          if (res && !res.ok) {
            notify(res.error || "Gagal memproses upgrade langganan.")
          } else {
            triggerRefresh()
          }
        })
    }

    return invId
  }

  const togglePauseSubscription = () => {
    if (subscription.status === "suspended") {
      notify("Akun disuspend oleh Pengelola SUPERKOST. Ajukan tiket bantuan di tab Dukungan.")
      return
    }
    const nextStatus = subscription.status === "paused" ? "active" : "paused"
    const nextSub: Subscription = { ...subscription, status: nextStatus }
    setSubscriptionsByProp((prev) => ({ ...prev, [propId]: nextSub }))
    notify(
      nextStatus === "paused"
        ? "Langganan dijeda sementara (Pause Plan · mode arsip renovasi)"
        : "Langganan diaktifkan kembali",
    )
    if (supabase && activePropertyUuid) {
      void supabase
        .rpc("toggle_pause_subscription", { p_property_id: activePropertyUuid })
        .then(({ data, error }) => {
          if (error) {
            reportWriteErr("toggle_pause_subscription", error)
            return
          }
          const res = data as { ok?: boolean; error?: string } | null
          if (res && !res.ok && res.error) notify(res.error)
        })
    }
  }

  const createStaffInvite = (email: string, role: "staff" | "manager" = "staff"): string => {
    const cleanEmail = email.trim().toLowerCase()
    const code = `SK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
    const tempId = `inv-${Date.now()}`
    setStaffInvites((prev) => [
      {
        id: tempId,
        inviteCode: code,
        invitedEmail: cleanEmail || "(Link Undangan Umum)",
        role,
        status: "pending",
        createdAt: TODAY,
      },
      ...prev,
    ])
    notify(`Tautan undangan staf dibuat (${code})`)
    if (supabase && activePropertyUuid && currentUser) {
      void supabase
        .from("staff_invitations")
        .insert({
          property_id: activePropertyUuid,
          invite_code: code,
          invited_email: cleanEmail || null,
          role,
          status: "pending",
          created_by: currentUser.id,
        })
        .select("id")
        .single()
        .then(({ data, error }) => {
          if (reportWriteErr("staff_invitations", error)) return
          if (data) {
            setStaffInvites((prev) =>
              prev.map((x) => (x.id === tempId ? { ...x, id: data.id } : x)),
            )
          }
        })
    }
    return code
  }

  const revokeStaffInvite = (inviteId: string) => {
    setStaffInvites((prev) =>
      prev.map((x) => (x.id === inviteId ? { ...x, status: "revoked" } : x)),
    )
    notify("Undangan staf dicabut")
    if (supabase && activePropertyUuid) {
      void supabase
        .from("staff_invitations")
        .update({ status: "revoked" })
        .eq("id", inviteId)
        .then(({ error }) => reportWriteErr("revokeStaffInvite", error))
    }
  }

  const removePropertyMember = (memberUserId: string) => {
    const target = propertyMembers.find((m) => m.id === memberUserId)
    if (!target || target.role === "owner") {
      notify("Akun Owner utama tidak dapat dihapus dari properti.")
      return
    }
    setPropertyMembers((prev) => prev.filter((m) => m.id !== memberUserId))
    notify(`Akses ${target.name} dicabut dari ${property.name}`)
    if (supabase && activePropertyUuid) {
      void supabase
        .from("property_members")
        .delete()
        .eq("property_id", activePropertyUuid)
        .eq("user_id", memberUserId)
        .then(({ error }) => reportWriteErr("removePropertyMember", error))
    }
  }

  const submitSupportTicket = (input: {
    subject: string
    category: string
    message: string
    priority: "normal" | "high" | "urgent"
  }) => {
    const tempId = `sup-${Date.now()}`
    setSupportTickets((prev) => [
      {
        id: tempId,
        subject: input.subject.trim(),
        category: input.category,
        message: input.message.trim(),
        priority: input.priority,
        status: "open",
        createdAt: TODAY,
      },
      ...prev,
    ])
    notify("Tiket bantuan terkirim ke tim pengelola SUPERKOST HQ (/admin)")
    if (supabase && activePropertyUuid && currentUser) {
      void supabase
        .from("support_tickets")
        .insert({
          property_id: activePropertyUuid,
          user_id: currentUser.id,
          subject: input.subject.trim(),
          category: input.category,
          message: input.message.trim(),
          priority: input.priority,
          status: "open",
        })
        .select("id")
        .single()
        .then(({ data, error }) => {
          if (reportWriteErr("support_tickets", error)) return
          if (data) {
            setSupportTickets((prev) =>
              prev.map((t) => (t.id === tempId ? { ...t, id: data.id } : t)),
            )
          }
        })
    }
  }

  const updatePropertySettings = (patch: {
    name: string
    area: string
    bankInfo: string
  }) => {
    if (propertiesList.length > 0) {
      setPropertiesList((prev) =>
        prev.map((p) =>
          p.slug === propId
            ? {
                ...p,
                name: patch.name,
                area: patch.area,
                bank_account_info: patch.bankInfo,
              }
            : p,
        ),
      )
    } else {
      setDemoProperties((prev) =>
        prev.map((p) =>
          p.id === propId
            ? { ...p, name: patch.name, area: patch.area, bankInfo: patch.bankInfo }
            : p,
        ),
      )
    }
    notify(`Profil & rekening tujuan ${patch.name} disimpan`)

    if (supabase && activePropertyUuid) {
      void supabase
        .from("properties")
        .update({
          name: patch.name,
          area: patch.area,
          bank_account_info: patch.bankInfo,
        })
        .eq("id", activePropertyUuid)
        .then(({ error }) => {
          reportWriteErr("updatePropertySettings", error)
        })
    }
  }

  const createPropertyBranch = async (input: {
    name: string
    area: string
    totalRooms: number
    defaultPrice: number
    defaultDeposit: number
    bankInfo: string
  }): Promise<boolean> => {
    const baseSlug =
      input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `kost-${Date.now().toString(36)}`
    const count = Math.min(200, Math.max(1, input.totalRooms || 10))
    const newRooms = Array.from({ length: count }, (_, i) => {
      const floor = Math.floor(i / 10) + 1
      const no = floor * 100 + (i % 10) + 1
      return {
        no,
        floor,
        type: (floor === 1 ? "Deluxe" : "Standard") as "Deluxe" | "Standard",
        price: input.defaultPrice || 1500000,
        vip: i % 8 === 0,
      }
    })

    if (supabase && currentUser) {
      let createdProp: { id: string; slug: string } | null = null
      let lastErr: string | null = null

      for (const candidateSlug of [
        baseSlug,
        `${baseSlug}-${Date.now().toString(36).slice(-4)}`,
      ]) {
        const { data: propData, error: propError } = await supabase
          .from("properties")
          .insert({
            slug: candidateSlug,
            name: input.name.trim(),
            area: input.area.trim(),
            owner_id: currentUser.id,
            default_deposit: input.defaultDeposit || 1000000,
            bank_account_info: input.bankInfo.trim(),
          })
          .select("id, slug")
          .single()

        if (!propError && propData) {
          createdProp = propData
          lastErr = null
          break
        }
        lastErr = propError?.message ?? "Gagal membuat cabang properti"
        if (propError?.code !== "23505") break
      }

      if (lastErr || !createdProp) {
        notify(`Gagal menambah cabang: ${lastErr}`)
        return false
      }

      await supabase.from("property_members").insert({
        property_id: createdProp.id,
        user_id: currentUser.id,
        role: "owner",
      })

      const { data: roomRows } = await supabase
        .from("rooms")
        .insert(
          newRooms.map((r) => ({
            property_id: createdProp!.id,
            room_no: r.no,
            floor: r.floor,
            type: r.type,
            price: r.price,
            is_vip: r.vip,
            current_status: "vacant",
          })),
        )
        .select("id, room_no, floor")

      if (roomRows && roomRows.length > 0) {
        await supabase
          .from("ac_units")
          .insert(defaultAcUnitsPayload(createdProp.id, roomRows))
      }
      await supabase.from("wa_rules").insert(defaultWaRulesPayload(createdProp.id))
      await supabase.from("vendors").insert(defaultVendorsPayload(createdProp.id))
      // subscriptions row is automatically provisioned by trg_property_create_trial trigger

      const slugId = createdProp.slug as PropId
      setPropertiesList((prev) => [
        ...prev,
        {
          id: createdProp!.id,
          slug: createdProp!.slug,
          name: input.name.trim(),
          area: input.area.trim(),
          bank_account_info: input.bankInfo.trim(),
        },
      ])
      setRemoteSummaries((prev) => ({
        ...prev,
        [createdProp!.slug]: { rooms: count, overdue: 0 },
      }))
      setActivePropertyUuid(createdProp.id)
      setPropId(slugId)
      setPage("dashboard")
      notify(`Cabang baru ${input.name} (${count} kamar) siap dikelola!`)
      return true
    }

    // Sandbox Demo mode branch creation
    const demoSlug = `${baseSlug}-${Date.now().toString(36).slice(-3)}` as PropId
    setDemoProperties((prev) => [
      ...prev,
      {
        id: demoSlug,
        name: input.name.trim(),
        area: input.area.trim(),
        bankInfo: input.bankInfo.trim(),
      },
    ])
    setDb((d) => ({
      ...d,
      rooms: { ...d.rooms, [demoSlug]: newRooms },
      units: {
        ...d.units,
        [demoSlug]: newRooms.map((r) => ({
          room: r.no,
          brand: "Daikin",
          pk: "1/2 PK",
          last: TODAY,
        })),
      },
    }))
    setPropId(demoSlug)
    setPage("dashboard")
    notify(`Cabang demo ${input.name} (${count} kamar) ditambahkan!`)
    return true
  }

  return {
    db,
    propId,
    property,
    propertySummaries,
    switchProperty,
    rooms,
    tenants,
    invoices,
    deposits,
    expenses,
    units,
    tickets,
    vendorsList,
    activities,
    stats,
    page,
    navigate,
    financeTab,
    setFinanceTab,
    drawerNo,
    openDrawer,
    checkoutNo,
    openCheckout,
    modal,
    openModal,
    toast,
    notify,
    wa,
    saveWaRule,
    logWaOutbox,
    tasks,
    toggleTask,
    nextGenerated: !!nextGenerated[propId],
    generateNext,
    approvePayment,
    rejectPayment,
    recordPayment,
    sendReminder,
    checkIn,
    updateTenant,
    checkout,
    setDepositStatus,
    setRoomPrice,
    moveRoom,
    addExpense,
    removeExpense,
    mobileMenuOpen,
    setMobileMenuOpen,
    sidebarOpen,
    setSidebarOpen,
    userRole,
    setUserRole,
    isStaff,
    isPlatformAdmin: Boolean(userProfile?.is_platform_admin),
    currentUser,
    userProfile,
    activePropertyUuid,
    propertiesList,
    isAuthLoading,
    isDataLoading,
    dbError,
    lastSyncedAt,
    triggerRefresh,
    uploadEvidence,
    isLiveDb,
    resetDemo,
    signOut,
    createTicket,
    completeTicket,
    subscription,
    saasInvoices: propSaasInvoices,
    propertyMembers,
    staffInvites,
    supportTickets,
    promoCodes,
    upgradeSubscription,
    togglePauseSubscription,
    createStaffInvite,
    revokeStaffInvite,
    removePropertyMember,
    submitSupportTicket,
    updatePropertySettings,
    createPropertyBranch,
  }
}

export type Store = ReturnType<typeof useStoreValue>
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue()
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error("useStore must be used inside StoreProvider")
  return s
}
