import { NextResponse } from "next/server";
import { verifyAuthenticatedUser } from "@/lib/supabase-server";
import {
  provisionOwnerProperty,
  type OnboardingPayload,
} from "@/services/onboarding.service";

export async function POST(request: Request) {
  const auth = await verifyAuthenticatedUser(request);
  if (!auth) {
    return NextResponse.json(
      { ok: false, error: "Sesi tidak valid atau belum login." },
      { status: 401 },
    );
  }

  const { data: profile } = await auth.client
    .from("profiles")
    .select("role")
    .eq("id", auth.user.id)
    .single();

  if (profile?.role === "staff") {
    return NextResponse.json(
      { ok: false, error: "Akun staf tidak dapat membuat properti kos baru." },
      { status: 403 },
    );
  }

  let body: OnboardingPayload;
  try {
    body = (await request.json()) as OnboardingPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format payload onboarding tidak valid." },
      { status: 400 },
    );
  }

  if (!body?.propertyName?.trim()) {
    return NextResponse.json(
      { ok: false, error: "Nama rumah kos wajib diisi." },
      { status: 400 },
    );
  }

  const roomsNum = Number(body.totalRooms);
  if (!Number.isFinite(roomsNum) || roomsNum < 1 || roomsNum > 200) {
    return NextResponse.json(
      { ok: false, error: "Jumlah kamar harus antara 1 hingga 200." },
      { status: 400 },
    );
  }

  const result = await provisionOwnerProperty(auth.client, auth.user.id, body);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error || "Gagal menyiapkan properti kos." },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true, property: result.property });
}
