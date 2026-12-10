// Applies db/migrations/*.sql in name order, each once, recorded in schema_migrations.
// Usage: npm run db:migrate:dev (local dev branch, from .env.local) · runs by itself in every Vercel build
import { readdir, readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';

// --optional (used by the build): skip quietly where no database is attached, e.g. GitHub CI.
// On Vercel each deployment migrates its own database: Preview its Neon branch, Production main.
const url = process.env.DATABASE_URL;
if (!url) {
  if (process.argv.includes('--optional')) {
    console.log('db:migrate skipped (no DATABASE_URL)');
    process.exit(0);
  }
  throw new Error('DATABASE_URL is not set');
}
const sql = neon(url);
const dir = new URL('../db/migrations/', import.meta.url);

await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name as string));
for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
  if (done.has(name)) continue;
  const body = await readFile(new URL(name, dir), 'utf8');
  // one transaction per file: the statements and the record land together or not at all
  const statements = body.split(/;\s*$/m).map((s) => s.trim()).filter((s) => s && !/^(--[^\n]*\n?)+$/.test(s));
  await sql.transaction([...statements.map((s) => sql.query(s)), sql`insert into schema_migrations (name) values (${name})`]);
  console.log('applied', name);
}
console.log('database up to date');
