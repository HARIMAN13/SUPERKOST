#!/usr/bin/env node
/**
 * SUPERKOST Automated Database Migration Runner
 * Menjalankan seluruh file SQL di supabase/migrations/*.sql secara berurutan & idempotent.
 * Membutuhkan env DATABASE_URL (di .env.local atau environment server).
 */
import fs from "node:fs";
import path from "node:path";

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

async function main() {
  const rootDir = process.cwd();
  loadEnvLocal(rootDir);

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error(
      "[db:migrate] ERROR: DATABASE_URL belum diset di .env.local atau environment.\n" +
        "Ambil Connection String (URI Pooler) dari Supabase Dashboard -> Project Settings -> Database.",
    );
    process.exit(1);
  }

  let pg;
  try {
    pg = await import("pg");
  } catch {
    console.error(
      "[db:migrate] Paket 'pg' belum terpasang. Jalankan terlebih dahulu: npm install -D pg",
    );
    process.exit(1);
  }

  const Client = pg.default?.Client || pg.Client;
  const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    const migDir = path.join(rootDir, "supabase", "migrations");
    if (!fs.existsSync(migDir)) {
      console.log("[db:migrate] Tidak ada folder supabase/migrations.");
      return;
    }

    const files = fs
      .readdirSync(migDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    const { rows: appliedRows } = await client.query(
      "SELECT filename FROM public.schema_migrations",
    );
    const applied = new Set(appliedRows.map((r) => r.filename));

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`[db:migrate] SKIP (sudah diterapkan): ${file}`);
        continue;
      }
      const sql = fs.readFileSync(path.join(migDir, file), "utf8");
      console.log(`[db:migrate] APPLYING: ${file}...`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(
          "INSERT INTO public.schema_migrations(filename) VALUES ($1)",
          [file],
        );
        await client.query("COMMIT");
        count += 1;
        console.log(`[db:migrate] OK: ${file}`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    console.log(
      count === 0
        ? "[db:migrate] Semua migrasi sudah up-to-date."
        : `[db:migrate] Selesai menerapkan ${count} migrasi baru.`,
    );
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("[db:migrate] GAGAL:", err?.message || err);
  process.exit(1);
});
