import { test, expect } from 'bun:test';
import { classify, dispatch, pricingView, type LandingEvent } from './landing-events';

const granted = { analyticsChoice: 'granted' as const, libraryReady: true };

test('a first-screen button is a hero click even when it leads to a catalog', () => {
  expect(classify({ section: 'hero', target: 'tokens', ctaId: 'explore' })).toEqual({
    name: 'landing_cta_click',
    params: { section: 'hero', target: 'tokens', cta_id: 'explore' },
  });
  expect(classify({ section: 'hero', target: 'portfolio', ctaId: 'create_portfolio' })?.name).toBe('landing_cta_click');
});
test('a catalog link outside the first screen is catalog_open, even with a feature mark', () => {
  expect(classify({ section: 'instruments', target: 'bonds' })).toEqual({
    name: 'catalog_open',
    params: { section: 'instruments', target: 'bonds' },
  });
  expect(classify({ section: 'yield', target: 'offers', feature: 'statistics' })?.name).toBe('catalog_open');
});
test('other marked links are feature_click', () => {
  expect(classify({ section: 'portfolio', feature: 'import', target: 'portfolio_import' })).toEqual({
    name: 'feature_click',
    params: { section: 'portfolio', feature: 'import', target: 'portfolio_import' },
  });
});
test('unknown or incomplete marks produce no event', () => {
  expect(classify({ section: 'portfolio', target: 'https://example.com/?q=1', feature: 'import' })).toBeNull();
  expect(classify({ section: 'portfolio', target: 'portfolio' })).toBeNull();
  expect(classify({ target: 'tokens' })).toBeNull();
});
test('one click sends exactly one event', () => {
  const sent: LandingEvent[] = [];
  dispatch({ section: 'hero', target: 'tokens', ctaId: 'explore' }, granted, (e) => sent.push(e));
  expect(sent.length).toBe(1);
});
test('nothing is sent on refusal, unknown choice or a missing library', () => {
  const sent: LandingEvent[] = [];
  const marks = { section: 'instruments', target: 'tokens' };
  expect(dispatch(marks, { analyticsChoice: 'denied', libraryReady: true }, (e) => sent.push(e))).toBe(false);
  expect(dispatch(marks, { analyticsChoice: null, libraryReady: true }, (e) => sent.push(e))).toBe(false);
  expect(dispatch(marks, { analyticsChoice: 'granted', libraryReady: false }, (e) => sent.push(e))).toBe(false);
  expect(sent.length).toBe(0);
});
test('pricing_view stays disabled without proven admission', () => {
  expect(pricingView(false)).toBeNull();
  expect(pricingView(true)).toBeNull();
});
