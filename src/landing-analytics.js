// Landing transition events. One delegated listener, one GA4 path (gtag),
// sent only with a granted analytics choice. Navigation is never intercepted.
import { readChoice } from './lib/consent.ts';
import { dispatch } from './lib/landing-events.ts';

document.addEventListener('click', (event) => {
  const origin = event.target instanceof Element ? event.target : null;
  const link = origin?.closest('a[data-section][data-target]');
  if (!link) return;
  const root = document.documentElement;
  dispatch(
    {
      section: link.dataset.section,
      target: link.dataset.target,
      feature: link.dataset.feature,
      ctaId: link.dataset.ctaId,
    },
    {
      analyticsChoice: readChoice('analytics'),
      // Set by cookie-consent.js once gtag.js has actually loaded; clicks are never queued for later.
      libraryReady: root.dataset.gaLoaded === '1' && typeof window.gtag === 'function',
    },
    ({ name, params }) => window.gtag('event', name, params),
  );
});
