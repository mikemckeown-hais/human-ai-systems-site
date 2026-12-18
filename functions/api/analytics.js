// Cloudflare Pages Function — proxies analytics requests to Cloudflare GraphQL API
// Endpoint: /api/analytics?days=7
// Keeps the API token server-side (no CORS issues, no token exposure).
// The token is the Cloudflare Pages secret CF_ANALYTICS_TOKEN (Account Analytics: Read only).
// Never put a token in this file: the repo is public.

const ACCOUNT_ID = '3614369217d7b85560ee32bbf8437012';
// No siteTag filter — account has one domain, capture all RUM data
const GQL_URL    = 'https://api.cloudflare.com/client/v4/graphql';


// Locked 18 Dec 2026 (security review): answers only a request carrying a verified
// Cloudflare Access sign-in for the application whose audience tag is the Pages
// variable ANALYTICS_ACCESS_AUD. With that variable unset (as now) the endpoint is
// closed everywhere, the pages.dev previews included, and returns 404.
const TEAM_DOMAIN = 'human-ai-systems.cloudflareaccess.com';
const b64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return atob(s + '='.repeat((4 - (s.length % 4)) % 4)); };
const b64bytes = s => Uint8Array.from(b64(s), c => c.charCodeAt(0));
async function verifyAccess(request, aud) {
  if (!aud) return null;
  let token = request.headers.get('cf-access-jwt-assertion');
  if (!token) { const m = /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(request.headers.get('cookie') || ''); token = m && m[1]; }
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try { header = JSON.parse(b64(parts[0])); payload = JSON.parse(new TextDecoder().decode(b64bytes(parts[1]))); } catch (e) { return null; }
  if (header.alg !== 'RS256' || !header.kid) return null;
  let keys = [];
  try { const r = await fetch(`https://${TEAM_DOMAIN}/cdn-cgi/access/certs`); if (r.ok) keys = (await r.json()).keys || []; } catch (e) { return null; }
  const jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  let ok = false;
  try {
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64bytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  } catch (e) { return null; }
  if (!ok) return null;
  const t = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp < t) return null;
  if (payload.iss !== `https://${TEAM_DOMAIN}`) return null;
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  return auds.includes(aud) ? payload : null;
}

export async function onRequestGet(context) {
  if (!(await verifyAccess(context.request, context.env && context.env.ANALYTICS_ACCESS_AUD))) {
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  const CF_TOKEN = context.env && context.env.CF_ANALYTICS_TOKEN;
  if (!CF_TOKEN) {
    return new Response(JSON.stringify({ error: 'CF_ANALYTICS_TOKEN is not set for this environment' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const url = new URL(context.request.url);
  const days = parseInt(url.searchParams.get('days') || '7');

  // Clamp days to sensible range
  const safeDays = Math.min(Math.max(days, 1), 365);

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - safeDays);

  const startISO = start.toISOString().split('T')[0] + 'T00:00:00Z';
  const endISO   = end.toISOString().split('T')[0] + 'T23:59:59Z';

  const filter = `{AND: [{datetime_geq: "${startISO}"}, {datetime_leq: "${endISO}"}]}`;
  const timeGranularity = safeDays <= 1 ? 'datetimeHour' : 'date';

  const query = `{
    viewer {
      accounts(filter: {accountTag: "${ACCOUNT_ID}"}) {

        timeline: rumPageloadEventsAdaptiveGroups(
          filter: ${filter}, limit: 200, orderBy: [${timeGranularity}_ASC]
        ) { count dimensions { ${timeGranularity} } }

        pages: rumPageloadEventsAdaptiveGroups(
          filter: ${filter}, limit: 20, orderBy: [count_DESC]
        ) { count dimensions { requestPath } }

        referrers: rumPageloadEventsAdaptiveGroups(
          filter: ${filter}, limit: 20, orderBy: [count_DESC]
        ) { count dimensions { refererHost } }

        countries: rumPageloadEventsAdaptiveGroups(
          filter: ${filter}, limit: 15, orderBy: [count_DESC]
        ) { count dimensions { countryName } }

        devices: rumPageloadEventsAdaptiveGroups(
          filter: ${filter}, limit: 15, orderBy: [count_DESC]
        ) { count dimensions { deviceType userAgentBrowser } }

        visits: rumPageloadEventsAdaptiveGroups(
          filter: ${filter}, limit: 1
        ) { count sum { visits } }

      }
    }
  }`;

  try {
    const res = await fetch(GQL_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CF_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query })
    });

    const json = await res.json();

    return new Response(JSON.stringify(json), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'private, no-store'  // cache 5 min
      }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
