// Checks (or with --write, updates) the Content Security Policy in every page under docs/.
// Inline <script> blocks are allowed only by SHA-256 hash, so run `node scripts/csp.mjs --write`
// after editing one. Vault Diggers has its own stricter policy and is only checked for presence.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const DOCS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const write = process.argv.includes('--write');
const META = /<meta http-equiv="Content-Security-Policy"[^>]*>\n?/;
const REF = '<meta name="referrer" content="no-referrer">';
const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'vendor') walk(p); } else if (e.name.endsWith('.html')) pages.push(p);
  }
})(DOCS);
let bad = 0;
for (const file of pages) {
  const rel = path.relative(DOCS, file);
  let html = fs.readFileSync(file, 'utf8');
  if (rel.startsWith('vault-diggers')) {
    if (!META.test(html)) { console.log(`MISSING  ${rel}`); bad++; }
    continue; // hand-maintained, tested in src/vault-diggers
  }
  const hashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  const csp = ["default-src 'none'", `script-src 'self' ${hashes.join(' ')}`.trim(), "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'none'", "worker-src 'self'", "object-src 'none'",
    "base-uri 'none'", "form-action 'none'"].join('; ');
  const tag = `<meta http-equiv="Content-Security-Policy" content="${csp}">\n${REF}\n`;
  if (write) {
    html = html.replace(META, '').replace(/<meta name="referrer"[^>]*>\n?/, '');
    html = html.replace(/(<meta charset="[^"]*">\n?)/i, `$1${tag}`);
    fs.writeFileSync(file, html);
    console.log(`wrote    ${rel}`);
  } else if (!html.includes(tag)) { console.log(`STALE    ${rel}`); bad++; }
}
if (!write) { if (bad) { console.log('Run: node scripts/csp.mjs --write'); process.exit(1); } console.log(`CSP ok (${pages.length} pages)`); }
