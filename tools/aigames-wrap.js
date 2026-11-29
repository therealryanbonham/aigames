#!/usr/bin/env node
/*
 * Prepare a compiled index.html for the AI Games site (github.com/therealryanbonham/aigames, served from /aigames/).
 *
 *   node tools/aigames-wrap.js path/to/index.html
 *
 * 1. Adds the site's shared game footer (a link back to all games, the version and "What's new").
 * 2. Adds a strict Content Security Policy and a no-referrer policy.
 *    SugarCube runs story code with eval, so 'unsafe-eval' is required. Its two engine scripts are allowed by SHA-256 hash.
 *    Everything else (fonts, audio, pictures) must come from the site itself.
 * Run it again after every rebuild (the hashes change when the story changes).
 */
const fs = require('fs');
const crypto = require('crypto');

const file = process.argv[2];
if (!file || !fs.existsSync(file)) { console.error('Usage: node tools/aigames-wrap.js path/to/index.html'); process.exit(2); }
let html = fs.readFileSync(file, 'utf8');

// 1. footer: just before the closing body tag, after the engine scripts
const FOOTER = '<div id="aigames-footer" data-game-footer="adventures-in-dreamland" style="margin: 2em 1em 1em; text-align: center;"></div>\n' +
  '<script src="../changelog/data.js"></script>\n<script src="../shared/gamefooter.js"></script>\n';
html = html.replace(/<div id="aigames-footer"[\s\S]*?gamefooter\.js"><\/script>\n/, '');
const end = html.lastIndexOf('</body>');
if (end < 0) { console.error('No </body> in ' + file); process.exit(1); }
html = html.slice(0, end) + FOOTER + html.slice(end);

// 2. CSP: hash every inline script that the browser runs (not the story's text/twine-javascript block)
const hashes = [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g)]
  .filter(m => !/type="text\/twine-javascript"/.test(m[1]))
  .map(m => "'sha256-" + crypto.createHash('sha256').update(m[2]).digest('base64') + "'");
const csp = ["default-src 'none'", "script-src 'self' 'unsafe-eval' " + hashes.join(' '), "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self' data:", "media-src 'self'", "connect-src 'none'", "worker-src 'none'",
  "object-src 'none'", "frame-src 'none'", "base-uri 'none'", "form-action 'none'"].join('; ');
const TAG = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<meta name="referrer" content="no-referrer">\n';
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '').replace(/<meta name="referrer"[^>]*>\n?/, '');
if (!/<meta charset="[^"]*" ?\/?>\n?/i.test(html)) { console.error('No <meta charset> in ' + file); process.exit(1); }
html = html.replace(/(<meta charset="[^"]*" ?\/?>\n?)/i, '$1' + TAG);

fs.writeFileSync(file, html);
console.log('Wrapped for AI Games: footer added, CSP with ' + hashes.length + ' script hashes.');
