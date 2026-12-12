export const NON_PLATFORM_ADMIN_EMAILS = new Set([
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
  return Boolean(clean) && !NON_PLATFORM_ADMIN_EMAILS.has(clean);
}

export function resolvePostLoginPath(
  role: string | null | undefined,
  email: string | null | undefined,
  isPlatformAdmin: boolean | null | undefined,
): "/admin" | "/app?page=staff" | "/app" {
  if (isTruePlatformAdmin(email, isPlatformAdmin)) {
    return "/admin";
  }
  if (role === "staff") {
    return "/app?page=staff";
  }
  return "/app";
}
