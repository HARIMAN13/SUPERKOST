import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-server";

export async function GET() {
  const hasPublicSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  );
  const hasServiceRole = Boolean(createAdminClient());
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);

  return NextResponse.json(
    {
      ok: true,
      mode: hasPublicSupabase ? "live-supabase" : "sandbox-local",
      serverAdminConfigured: hasServiceRole,
      migrationsConfigured: hasDatabaseUrl,
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
