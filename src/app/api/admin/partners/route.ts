import { NextResponse } from "next/server";
import {
  createAdminClient,
  isTruePlatformAdmin,
  verifyAuthenticatedUser,
} from "@/lib/supabase-server";
import {
  provisionOwnerProperty,
  type OnboardingPayload,
} from "@/services/onboarding.service";

interface CreatePartnerBody extends OnboardingPayload {
  fullName: string;
  email: string;
  phone?: string;
  password?: string;
}

export async function POST(request: Request) {
  const auth = await verifyAuthenticatedUser(request);
  if (!auth) {
    return NextResponse.json(
      { ok: false, error: "Autentikasi diperlukan." },
      { status: 401 },
    );
  }

  const { data: profile } = await auth.client
    .from("profiles")
    .select("is_platform_admin")
    .eq("id", auth.user.id)
    .single();

  if (!isTruePlatformAdmin(auth.user.email, profile?.is_platform_admin)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Akses ditolak: hanya Admin Platform SUPERKOST HQ yang diizinkan.",
      },
      { status: 403 },
    );
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum diatur di server environment untuk membuat akun mitra otomatis.",
      },
      { status: 503 },
    );
  }

  let body: CreatePartnerBody;
  try {
    body = (await request.json()) as CreatePartnerBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload tidak valid." },
      { status: 400 },
    );
  }

  const email = (body.email || "").trim().toLowerCase();
  const fullName = (body.fullName || "").trim();
  const tempPassword =
    (body.password || "").trim() || `Superkost#${Math.floor(1000 + Math.random() * 8999)}`;

  if (!email || !fullName || !body.propertyName?.trim()) {
    return NextResponse.json(
      { ok: false, error: "Nama pemilik, email, dan nama kos wajib diisi." },
      { status: 400 },
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Format alamat email pemilik tidak valid." },
      { status: 400 },
    );
  }

  if (tempPassword.length < 6) {
    return NextResponse.json(
      { ok: false, error: "Kata sandi awal minimal 6 karakter." },
      { status: 400 },
    );
  }

  const { data: userCreated, error: createErr } =
    await adminClient.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone: (body.phone || "").trim(),
        role: "owner",
        onboarding_completed: true,
      },
    });

  if (createErr || !userCreated?.user) {
    return NextResponse.json(
      { ok: false, error: createErr?.message || "Gagal membuat akun pemilik kos." },
      { status: 400 },
    );
  }

  const userId = userCreated.user.id;
  await adminClient.from("profiles").upsert({
    id: userId,
    full_name: fullName,
    phone: (body.phone || "").trim() || null,
    role: "owner",
    email,
    is_platform_admin: false,
  });

  const provisioned = await provisionOwnerProperty(adminClient, userId, body);
  if (!provisioned.ok) {
    await adminClient.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { ok: false, error: provisioned.error || "Gagal menyiapkan properti kos. Akun sementara dibersihkan." },
      { status: 400 },
    );
  }

  await adminClient.from("audit_logs").insert({
    actor_id: auth.user.id,
    actor_email: auth.user.email,
    actor_role: "super_admin",
    property_id: provisioned.property?.id ?? null,
    action: "admin_assisted_onboarding_partner",
    target_table: "properties",
    target_id: provisioned.property?.id ?? email,
    metadata: { partner_email: email, kos_name: body.propertyName },
  });

  return NextResponse.json({
    ok: true,
    partner: {
      userId,
      email,
      fullName,
      property: provisioned.property,
    },
  });
}
