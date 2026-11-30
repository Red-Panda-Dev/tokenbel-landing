import { test, expect, beforeEach } from 'bun:test';
import { canTrack, saveChoices, readChoice, needsAnswer } from './consent';

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: Object.assign(new EventTarget(), { consentAskEverywhere: true, gtag() {} }) });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { globalPrivacyControl: false } });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } });
});
test('no Google purpose is permitted before consent', async () => {
  expect(await canTrack('analytics')).toBe(false);
  expect(await canTrack('advertising')).toBe(false);
});
test('every visitor without an answer is asked regardless of country', async () => {
  expect(await needsAnswer(['analytics', 'advertising'])).toBe(true);
});
test('saved answers prevent prompting again', async () => {
  saveChoices({ analytics: 'granted', advertising: 'denied' });
  expect(await needsAnswer(['analytics', 'advertising'])).toBe(false);
});
test('an unanswered purpose still requires a prompt', async () => {
  saveChoices({ analytics: 'granted' });
  expect(await needsAnswer(['analytics', 'advertising'])).toBe(true);
});
test('analytics acceptance never grants advertising', async () => {
  saveChoices({ analytics: 'granted' });
  expect(await canTrack('analytics')).toBe(true);
  expect(await canTrack('advertising')).toBe(false);
});
test('withdrawal immediately revokes both purposes', async () => {
  saveChoices({ analytics: 'granted', advertising: 'granted' });
  saveChoices({ analytics: 'denied', advertising: 'denied' });
  expect(await canTrack('analytics')).toBe(false);
  expect(await canTrack('advertising')).toBe(false);
});
test('browser privacy control overrides saved acceptance', async () => {
  saveChoices({ analytics: 'granted', advertising: 'granted' });
  Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
  expect(readChoice('analytics')).toBe('denied');
  expect(await canTrack('advertising')).toBe(false);
  expect(await needsAnswer(['analytics', 'advertising'])).toBe(false);
});