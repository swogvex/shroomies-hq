// Checks the wall's env vars WITHOUT printing any value: presence, length, and where the database lives.
// Usage (owner): npm run env:check
const names = ['DATABASE_URL', 'IP_HASH_SECRET', 'DEVICE_HASH_SECRET', 'DELETE_CODE_PEPPER', 'SESSION_SECRET', 'ADMIN_PASSWORD_HASH'];
let ok = true;
for (const k of names) {
  const v = process.env[k];
  console.log(k.padEnd(20), v ? `ok (${v.length} chars)` : 'MISSING');
  if (!v) ok = false;
}
const secrets = names.slice(1, 5).map((k) => process.env[k] ?? '');
if (new Set(secrets).size !== 4) (ok = false), console.log('✗ the four secrets must all be different');
if (secrets.some((s) => s.length < 32)) (ok = false), console.log('✗ each secret needs at least 32 characters');
if (!/^pbkdf2\$\d+\$[\w+/=]+\$[\w+/=]+$/.test(process.env.ADMIN_PASSWORD_HASH ?? ''))
  (ok = false), console.log('✗ ADMIN_PASSWORD_HASH must be the line printed by npm run admin:hash');
try {
  const u = new URL(process.env.DATABASE_URL ?? '');
  const checks: [string, boolean][] = [
    ['postgres URL', /^postgres(ql)?:$/.test(u.protocol)],
    ['Neon host', u.hostname.endsWith('.neon.tech')],
    ['Frankfurt (aws-eu-central-1)', u.hostname.includes('eu-central-1')],
    ['SSL required', u.searchParams.get('sslmode') === 'require'],
  ];
  for (const [label, pass] of checks) console.log(pass ? '✓' : '✗', label), (ok &&= pass);
} catch {
  ok = false;
  console.log('✗ DATABASE_URL is not a valid URL');
}
console.log(ok ? '\nAll good.' : '\nSomething needs fixing (see ✗ above).');
process.exit(ok ? 0 : 1);
