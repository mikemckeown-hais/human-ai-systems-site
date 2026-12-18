// Cloudflare Pages Function: receives form submissions and forwards them to a
// Google Apps Script web app that appends each one to a Google Sheet.
// Endpoint: POST /api/submit
//
// Forms, told apart by the `form` field in the JSON body:
//   "newsletter"  Field-notes subscription (Insights pages). Needs a Turnstile token.
//   "interest"    Register Your Interest (retired page, kept for old links)
//   "feedback"    Webinar Feedback (/webinar/stop-prompting/feedback/)
//
// Configuration (Cloudflare Pages, Settings, Variables and Secrets):
//   FORMS_WEBHOOK_URL    the Apps Script web app /exec URL (required)
//   FORMS_SHARED_SECRET  optional shared secret, also set in the Apps Script
//   TURNSTILE_SECRET     secret of the "has-site-forms" Turnstile widget. When set,
//                        newsletter sign-ups without a valid token are refused.
//
// Hardened 18 Dec 2026 (security review, 08 Operations/AI Setup/security-review-2026-12-17.md):
// same-site callers only, a size cap, only the expected fields reach the Sheet, and any
// value that a spreadsheet would read as a formula is neutralised.

const MAX_BODY = 8192;
const MAX_FIELD = 2000;
const NEWSLETTER_FIELDS = ['email', 'page', 'submitted_at'];
const OK_HOSTS = /^(www\.)?human-ai-systems\.com$|^([a-z0-9-]+\.)?has-site\.pages\.dev$/;

export async function onRequestPost(context) {
  const { request, env } = context;

  // Browsers always send Origin on a POST; refuse other sites' pages.
  const origin = request.headers.get('origin');
  if (origin) {
    let host = '';
    try { host = new URL(origin).hostname; } catch (e) { /* bad origin */ }
    if (!OK_HOSTS.test(host)) return json({ ok: false, error: 'Forbidden' }, 403);
  }

  const text = await request.text();
  if (text.length > MAX_BODY) return json({ ok: false, error: 'Too large' }, 413);
  let input;
  try { input = JSON.parse(text); } catch (err) { return json({ ok: false, error: 'Invalid JSON' }, 400); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return json({ ok: false, error: 'Invalid JSON' }, 400);

  const form = String(input.form || '').toLowerCase();
  if (form !== 'interest' && form !== 'feedback' && form !== 'newsletter') {
    return json({ ok: false, error: 'Unknown form type' }, 400);
  }
  if (form === 'interest' || form === 'newsletter') {
    const email = String(input.email || '').trim();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ ok: false, error: 'A valid email is required' }, 400);
    }
  }

  if (form === 'newsletter' && env.TURNSTILE_SECRET) {
    const passed = await turnstileOk(env.TURNSTILE_SECRET, input.turnstile, request.headers.get('cf-connecting-ip'));
    if (!passed) return json({ ok: false, error: 'Verification failed' }, 403);
  }

  // Only expected fields go on to the Sheet: a fixed list for the newsletter, plain
  // scalar values (at most 40) for the older forms whose field lists vary.
  const data = { form };
  const keys = form === 'newsletter' ? NEWSLETTER_FIELDS : Object.keys(input).slice(0, 40);
  for (const k of keys) {
    if (k === 'form' || k === 'secret' || k === 'turnstile' || !/^[a-z0-9_]{1,40}$/i.test(k)) continue;
    const v = input[k];
    if (v === undefined || v === null || typeof v === 'object') continue;
    data[k] = safeCell(String(v).slice(0, MAX_FIELD));
  }
  if (data.email) data.email = data.email.trim();

  // Request metadata, for triage.
  data.country = request.headers.get('cf-ipcountry') || '';
  data.user_agent = safeCell((request.headers.get('user-agent') || '').slice(0, 300));
  if (!data.submitted_at) data.submitted_at = new Date().toISOString();
  if (env.FORMS_SHARED_SECRET) data.secret = env.FORMS_SHARED_SECRET;

  if (!env.FORMS_WEBHOOK_URL) {
    return json({ ok: false, error: 'Forms backend not configured' }, 503);
  }

  try {
    const res = await fetch(env.FORMS_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      redirect: 'follow'
    });
    if (!res.ok) return json({ ok: false, error: 'Upstream error' }, 502);
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: 'Upstream error' }, 502);
  }
}

// A cell starting with = + - @ (or a tab or carriage return) is read by Sheets as a
// formula; a leading apostrophe makes it plain text.
function safeCell(s) {
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

async function turnstileOk(secret, token, ip) {
  if (!token || typeof token !== 'string' || token.length > 2048) return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const out = await r.json();
    return out.success === true;
  } catch (e) {
    return false;
  }
}

export async function onRequestGet() {
  return json({ ok: false, error: 'Method not allowed' }, 405);
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
