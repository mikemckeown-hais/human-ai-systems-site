# _shell: the masters for every page's shared parts

*R-002331, 19 Dec 2026. Not served: the middleware returns 404 for this folder.*

| File | What it is | Goes where in each page |
|---|---|---|
| `header.html` | Logo, primary nav (with the Training menu), mobile menu | Replaces `<header class="site-header">`, between `<!-- shell:header -->` markers |
| `footer.html` | Footer | Replaces `<footer class="site-footer">`, between `<!-- shell:footer -->` markers |
| `end.html` | Cloudflare Web Analytics beacon, engagement script (`/assets/analytics/engage.js`), mobile menu script (`/assets/shell.js`, which steps aside on pages that have their own) | Before `</body>`, ahead of the Alan loader, between `<!-- shell:end -->` markers |
| (`../assets/shell.css`) | Header, nav, mobile menu and footer styles | Linked last in `<head>` with a version tag, between `<!-- shell:head -->` markers |
| `shell.json` | Pages that skip the shell or keep their own header (with the reason), the active-section rules | Read by the tool |

Change a master, then from `06 Marketing/Website/`:

```
python3 site_shell.py apply          # rewrite every page from the shell; prints the files changed
python3 site_shell.py check          # list any page that differs (git_push.py runs this before every push)
```

Check a few pages on dev at desktop and phone width (open the mobile menu), then push the changed files with `git_push.py full`. The master design is the 18 Dec 2026 home page. Full rules: `SITE_RULES.md`, "Site shell".
