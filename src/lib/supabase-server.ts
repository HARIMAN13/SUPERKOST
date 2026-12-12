import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const NON_ADMIN_DEMO_EMAILS = new Set([
  "maulana@superkost.id",
  "pemula@superkost.id",
  "darto.staf@superkost.id",
]);

export function isTruePlatformAdmin(
  email: string | null | undefined,
  flag: boolean | null | undefined,
): boolean {
  if (!flag) return false;
  const clean = (email || "").trim().toLowerCase();
  return Boolean(clean) && !NON_ADMIN_DEMO_EMAILS.has(clean);
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

export function createUserClient(accessToken: string): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export function createAdminClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseServiceKey) return null;
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function verifyAuthenticatedUser(request: Request): Promise<{
  token: string;
  client: SupabaseClient;
  user: User;
} | null> {
  const token = extractBearerToken(request);
  if (!token) return null;
  const client = createUserClient(token);
  if (!client) return null;

  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) return null;
  return { token, client, user: data.user };
}
