// Cloudflare Pages middleware: keeps internal repo files off the public site.
// The repo is the build directory, so every file in it is served unless stopped here.
// It runs only on the paths listed in /_routes.json (the internal files and the
// existing Functions), so ordinary pages never invoke a Function.
// Added 18 Dec 2026, security review (08 Operations/AI Setup/security-review-2026-12-17.md).

const BLOCKED = /(^|\/)\.[^/]+$|\.md$|^\/_shell\//i; // dotfiles, markdown and the page shell masters (_shell/, R-002331); llms.txt stays public

export async function onRequest(context) {
  const path = new URL(context.request.url).pathname;
  if (BLOCKED.test(path)) {
    let body = 'Not found';
    let type = 'text/plain; charset=utf-8';
    try {
      const page = await context.env.ASSETS.fetch(new URL('/404.html', context.request.url));
      if (page.ok) { body = await page.text(); type = 'text/html; charset=utf-8'; }
    } catch (e) { /* fall back to plain text */ }
    return new Response(body, { status: 404, headers: { 'Content-Type': type, 'Cache-Control': 'no-store' } });
  }
  return context.next();
}
