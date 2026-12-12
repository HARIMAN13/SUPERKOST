#!/usr/bin/env node
/**
 * SUPERKOST Automated Demo Accounts Seeder
 * Membuat/menyelaraskan 4 akun demo resmi lewat Supabase Admin API (Service Role):
 * 1. maulana@superkost.id   -> Owner Keisi (sudah punya Kost Mulyorejo Asri & Gubeng Jaya)
 * 2. pemula@superkost.id    -> Owner Putihan/Pemula (0 properti, langsung uji Onboarding Usaha)
 * 3. darto.staf@superkost.id -> Staf Penjaga Kos (Mode 3 tombol, terhubung ke properti Maulana)
 * 4. admin@superkost.id     -> Admin Platform SUPERKOST HQ (is_platform_admin = true)
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal(rootDir) {
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

async function ensureAuthUser(admin, { email, password, fullName, role }) {
  const { data: listRes, error: listErr } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) throw listErr;

  const existing = listRes.users.find(
    (u) => (u.email || "").toLowerCase() === email.toLowerCase(),
  );
  if (existing) {
    const { data, error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: {
        ...(existing.user_metadata || {}),
        full_name: fullName,
        role,
      },
    });
    if (error) throw error;
    return data.user;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role },
  });
  if (error || !data.user) throw error || new Error(`Gagal buat user ${email}`);
  return data.user;
}

async function main() {
  const rootDir = process.cwd();
  loadEnvLocal(rootDir);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const demoPass = process.env.DEMO_SEED_PASSWORD || "Superkost2026!";

  if (!url || !serviceKey) {
    console.error(
      "[db:seed] ERROR: NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diset di .env.local.",
    );
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const specs = [
    {
      email: "maulana@superkost.id",
      fullName: "Muhamad Maulana Rizki",
      role: "owner",
      isPlatformAdmin: false,
    },
    {
      email: "pemula@superkost.id",
      fullName: "Pemilik Kos Baru (Pemula)",
      role: "owner",
      isPlatformAdmin: false,
    },
    {
      email: "darto.staf@superkost.id",
      fullName: "Pak Darto (Penjaga Kost)",
      role: "staff",
      isPlatformAdmin: false,
    },
    {
      email: "admin@superkost.id",
      fullName: "Tim Pengelola SUPERKOST HQ",
      role: "owner",
      isPlatformAdmin: true,
    },
  ];

  const usersByEmail = {};
  for (const s of specs) {
    const u = await ensureAuthUser(admin, {
      email: s.email,
      password: demoPass,
      fullName: s.fullName,
      role: s.role,
    });
    usersByEmail[s.email] = u;
    await admin.from("profiles").upsert({
      id: u.id,
      email: s.email,
      full_name: s.fullName,
      role: s.role,
      is_platform_admin: s.isPlatformAdmin,
    });
    console.log(`[db:seed] OK user + profile: ${s.email} (admin=${s.isPlatformAdmin})`);
  }

  // Pastikan pemula@superkost.id tetap bersih (0 properti) agar demo onboarding mulai dari nol
  const pemulaUser = usersByEmail["pemula@superkost.id"];
  if (pemulaUser) {
    await admin.from("property_members").delete().eq("user_id", pemulaUser.id);
    await admin.from("properties").delete().eq("owner_id", pemulaUser.id);
    console.log("[db:seed] Reset properti pemula@superkost.id -> 0 properti (siap demo onboarding).");
  }

  // Pastikan Pak Darto tertaut ke properti milik Maulana
  const maulanaUser = usersByEmail["maulana@superkost.id"];
  const dartoUser = usersByEmail["darto.staf@superkost.id"];
  if (maulanaUser && dartoUser) {
    const { data: props } = await admin
      .from("properties")
      .select("id")
      .eq("owner_id", maulanaUser.id);
    for (const p of props || []) {
      await admin
        .from("property_members")
        .upsert(
          { property_id: p.id, user_id: dartoUser.id, role: "staff" },
          { onConflict: "property_id,user_id" },
        );
    }
    console.log(`[db:seed] Pak Darto tertaut ke ${(props || []).length} properti Maulana.`);
  }

  console.log("[db:seed] Selesai! 4 akun demo resmi siap digunakan.");
}

main().catch((err) => {
  console.error("[db:seed] GAGAL:", err?.message || err);
  process.exit(1);
});
