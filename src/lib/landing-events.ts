// Classification of landing transitions into exactly four GA4 events.
// Values are fixed lists: no URLs, amounts, names or identifiers are ever sent.

export type LandingEventName = "landing_cta_click" | "catalog_open" | "feature_click" | "pricing_view";
export type LandingEvent = { name: LandingEventName; params: Record<string, string> };
export type Marks = { section?: string; target?: string; feature?: string; ctaId?: string };

const SECTIONS = [
  "hero", "coverage", "instruments", "issuers", "yield", "portfolio",
  "notifications", "guides", "faq", "header", "footer",
];
const CATALOG_TARGETS = ["companies", "tokens", "bonds", "shares", "offers"];
const TARGETS = [
  ...CATALOG_TARGETS,
  "portfolio", "portfolio_import", "calendar", "notifications", "market_stats", "offers_stats",
  "telegram_bot", "guide_ytm", "guide_issuer", "guide_portfolio", "guide_account", "guide_how",
  "reports_archive", "about",
];
const FEATURES = [
  "portfolio", "import", "calendar", "notifications", "statistics", "guide", "bot", "reports", "about",
];
const CTA_IDS = ["explore", "create_portfolio"];

/** No reliable proof of closed-test admission exists on the landing, so this stays off. */
export const PRICING_VIEW_ENABLED = false;

/** One click, one event: hero first, then catalog, then feature. */
export function classify(marks: Marks): LandingEvent | null {
  const { section, target, feature, ctaId } = marks;
  if (!section || !target || !SECTIONS.includes(section) || !TARGETS.includes(target)) return null;
  if (section === "hero") {
    if (!ctaId || !CTA_IDS.includes(ctaId)) return null;
    return { name: "landing_cta_click", params: { section, target, cta_id: ctaId } };
  }
  if (CATALOG_TARGETS.includes(target)) return { name: "catalog_open", params: { section, target } };
  if (feature && FEATURES.includes(feature)) return { name: "feature_click", params: { section, feature, target } };
  return null;
}

/** Never derived from the URL, a local flag or page visibility. */
export function pricingView(admissionConfirmed: boolean): LandingEvent | null {
  if (!PRICING_VIEW_ENABLED || !admissionConfirmed) return null;
  return { name: "pricing_view", params: { section: "closed_test", target: "pricing" } };
}

export type Gate = { analyticsChoice: "granted" | "denied" | null; libraryReady: boolean };

/** Sends at most one event, and only with a granted analytics choice and a loaded library. */
export function dispatch(marks: Marks, gate: Gate, send: (event: LandingEvent) => void): boolean {
  if (gate.analyticsChoice !== "granted" || !gate.libraryReady) return false;
  const event = classify(marks);
  if (!event) return false;
  send(event);
  return true;
}
