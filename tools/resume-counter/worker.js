// Résumé counter: a Cloudflare Worker (resume-counter) with a D1 database (resume-counter-db).
// The site sends POST /hit?k=preview|download|open when a résumé link is used.
// It stores one running total per day (UTC) and kind; nothing about the visitor is stored.
// Table: CREATE TABLE hits (day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, kind))
const ORIGIN = 'https://rajsindhav.github.io';
const KINDS = new Set(['preview', 'download', 'open']);
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless/i;
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'POST' && url.pathname === '/hit') {
      const kind = url.searchParams.get('k');
      if (req.headers.get('Origin') === ORIGIN && KINDS.has(kind) && !BOTS.test(req.headers.get('User-Agent') || '')) {
        const day = new Date().toISOString().slice(0, 10);
        await env.DB.prepare('INSERT INTO hits (day, kind, n) VALUES (?, ?, 1) ON CONFLICT (day, kind) DO UPDATE SET n = n + 1').bind(day, kind).run();
      }
      return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': ORIGIN } });
    }
    return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
  }
};
