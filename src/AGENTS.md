# src

- Landing transition events: links carry static `data-section`/`data-target` (+ `data-feature`, `data-cta-id`); `lib/landing-events.ts` classifies them into exactly four GA4 events and `landing-analytics.js` (loaded once from `partials/footer.html`) sends through the existing `gtag` only with granted analytics consent — one classifier keeps "one click, one event" testable (`bun test src/lib`).
