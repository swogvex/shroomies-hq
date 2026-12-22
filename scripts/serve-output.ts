// Serves the built Vercel output (.vercel/output) the way Vercel routes it, for e2e tests:
// static files, the config.json redirects and 404 rules, and /api/* through the built server function.
// `astro preview` stopped working once the site gained server routes (the Vercel adapter has no preview).
// Usage: node scripts/serve-output.ts [port]
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const port = Number(process.argv[2] ?? 4321);
const out = join(process.cwd(), '.vercel/output');
const staticDir = join(out, 'static');
type Route = { src?: string; dest?: string; status?: number; headers?: Record<string, string>; continue?: boolean; handle?: string };
const { routes } = JSON.parse(await readFile(join(out, 'config.json'), 'utf8')) as { routes: Route[] };
const fn = (await import(pathToFileURL(join(out, 'functions/_render.func/.vercel/output/server/entry.mjs')).href)).default as {
  fetch: (r: Request) => Promise<Response>;
};

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.xml': 'application/xml', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

/** A file under static/ for this path (directories → index.html), never outside it. */
async function file(path: string): Promise<string | null> {
  let p: string;
  try {
    p = normalize(join(staticDir, decodeURIComponent(path)));
  } catch {
    return null; // malformed escapes (/%ff/): a 404, not a crash
  }
  if (!p.startsWith(staticDir)) return null;
  for (const c of [p, join(p, 'index.html')]) {
    try {
      if ((await stat(c)).isFile()) return c;
    } catch {}
  }
  return null;
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  const extra: Record<string, string> = {};
  const send = async (path: string, status = 200) => {
    res.writeHead(status, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', ...extra });
    res.end(await readFile(path));
  };
  let filesystem = false;
  for (const r of routes) {
    if (r.handle === 'filesystem') {
      filesystem = true;
      const f = await file(url.pathname);
      if (f) return send(f);
      continue;
    }
    if (r.handle || !r.src) continue;
    const m = url.pathname.match(new RegExp(r.src));
    if (!m) continue;
    const fill = (s: string) => s.replace(/\$(\d)/g, (_, i) => m[Number(i)] ?? '');
    if (r.status && r.headers?.Location) {
      res.writeHead(r.status, { Location: fill(r.headers.Location) + url.search });
      return res.end();
    }
    if (r.headers) Object.assign(extra, r.headers);
    if (r.continue) continue;
    if (r.dest === '_render') {
      const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await new Promise<Buffer>((ok) => {
        const chunks: Buffer[] = [];
        req.on('data', (c) => chunks.push(c)).on('end', () => ok(Buffer.concat(chunks)));
      });
      const headers = new Headers(req.headers as Record<string, string>);
      // like Vercel: the client's own X-Forwarded-For is overwritten, so rate limits cannot be dodged by sending one
      headers.set('x-forwarded-for', req.socket.remoteAddress ?? '127.0.0.1');
      const response = await fn.fetch(new Request(url, { method: req.method, headers, body: body && new Uint8Array(body) }));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      return res.end(Buffer.from(await response.arrayBuffer()));
    }
    if (r.dest && filesystem) {
      const f = await file(r.dest);
      if (f) return send(f, r.status ?? 200);
    }
  }
  return send(join(staticDir, '404.html'), 404);
}

// a request Node cannot represent (TRACE, a malformed URL) is answered, never a crash
createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(400);
    res.end();
  });
}).listen(port, () => console.log(`serving .vercel/output on http://localhost:${port}/`));
