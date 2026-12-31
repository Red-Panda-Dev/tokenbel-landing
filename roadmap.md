# Cookie consent
- [x] Remove the unwanted analytics scripts and public links on all pages.
- [x] Install shared per-purpose consent and global defaults.
- [x] Verify acceptance, rejection, withdrawal, persistence, cross-tab changes and mobile layout.

# Landing SEO/GEO rework (approved plan 2026-12-31)
- [x] Stage 0: baseline snapshots, anchors, links, raw HTML (in /tmp/baseline).
- [x] Stage 1: four transition events (landing-analytics) with consent gate and tests.
- [x] Stage 2: remove stale market numbers and public pricing mentions.
- [x] Stage 3: new homepage structure, header and footer.
- [x] Stage 4: secondary-market statistics → dashboard (redirect + static fallback).
- [x] Stage 5: SEO metadata, JSON-LD, FAQ, agent-facing files.
- [x] Stage 6: build, browser and event checks, report.
- [ ] After publish (waits on production): verify 301 on tokenbel.info, then drop the old statistics entry from vite.config.ts.
- [ ] Owner decision: `/pricing/` is still reachable by direct link (no separate private build); closing it needs a hosting-side rule. Asked 2026-12-31; meanwhile the page is noindex and has no Markdown twin.
- [ ] Needs Search Console access: export 6–12 months of clicks/impressions for host tokenbel.info (pages, queries, countries, devices). Event collection started 2026-12-31.
