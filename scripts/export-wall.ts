// Saves every approved wall note, with its reaction counts, to a dated JSON file. Read-only: it never writes to the database.
// Usage: npm run export-wall · DATABASE_URL comes from .env.production.local (the production database, kept out of git),
// or from the environment. Output: docs/private/wall-exports/wall-YYYY-MM-DD.json (outside the public repo).
import { mkdir, writeFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set: put the production connection string in .env.production.local');
const sql = neon(url);

// public fields only: never the delete-code hash, device hashes or moderation notes
const notes = await sql`
  select n.id, n.created_at, n.message, n.nickname, n.country, n.style, n.lang, n.open_on, n.featured_week,
         coalesce(jsonb_object_agg(r.emoji, r.n) filter (where r.emoji is not null), '{}'::jsonb) as reactions
  from notes n
  left join (select note_id, emoji, count(*)::int as n from reactions group by note_id, emoji) r on r.note_id = n.id
  where n.status = 'approved'
  group by n.id
  order by n.created_at, n.id`;

const day = new Date().toLocaleDateString('sv'); // local YYYY-MM-DD
const dir = new URL('../docs/private/wall-exports/', import.meta.url);
await mkdir(dir, { recursive: true });
const file = new URL(`wall-${day}.json`, dir);
await writeFile(file, JSON.stringify({ exportedAt: new Date().toISOString(), database: new URL(url).host, count: notes.length, notes }, null, 2) + '\n');
console.log(`${notes.length} approved notes from ${new URL(url).host} → docs/private/wall-exports/wall-${day}.json`);
