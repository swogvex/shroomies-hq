// Makes the value of ADMIN_PASSWORD_HASH from a password typed here (hidden, never stored or printed).
// Usage (owner): npm run admin:hash  → paste the printed line into Vercel → Environment Variables.
import { hashPassword } from '../src/lib/wall/admin.ts';

const MIN = 16;

function ask(prompt: string): Promise<string> {
  return new Promise((done) => {
    process.stdout.write(prompt);
    const stdin = process.stdin;
    let text = '';
    if (stdin.isTTY) stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.off('data', onData);
          if (stdin.isTTY) stdin.setRawMode(false);
          stdin.pause();
          process.stdout.write('\n');
          return done(text);
        }
        if (ch === '\u0003') process.exit(130); // Ctrl+C
        if (ch === '\u007f' || ch === '\b') text = text.slice(0, -1);
        else text += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const first = await ask('Admin password (hidden): ');
if (first.length < MIN) {
  console.error(`✗ Use at least ${MIN} characters (a passphrase of 4–5 words is easy to remember).`);
  process.exit(1);
}
if ((await ask('Again: ')) !== first) {
  console.error('✗ The two passwords are different.');
  process.exit(1);
}
console.log('\nADMIN_PASSWORD_HASH value (paste it into Vercel, Production and Preview):\n');
console.log(await hashPassword(first));
