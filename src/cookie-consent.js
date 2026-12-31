import './cookie-consent.css';
import { canTrack, readChoice, needsAnswer, saveChoices, onConsentChange } from './lib/consent.ts';

const purposes = ['analytics', 'advertising'];
const GA_ID = 'G-PWRYBGJXLM';
let analyticsLoaded = false;
let managerLoaded = false;
let previousFocus;
let trackingStopped = false;

function blockedGoogleRequest(url) {
  let host;
  try { host = new URL(String(url), location.href).hostname; } catch { return false; }
  if (!/(^|\.)(google-analytics\.com|googletagmanager\.com|doubleclick\.net|googleadservices\.com)$/.test(host)) return false;
  if (trackingStopped) return true;
  return host.endsWith('google-analytics.com') ? readChoice('analytics') !== 'granted' :
    (host.endsWith('doubleclick.net') || host.endsWith('googleadservices.com')) && readChoice('advertising') !== 'granted';
}

// Google may flush an engagement beacon during page unload. Enforce the latest
// choice at transmission time too, not just when its script is first loaded.
const originalBeacon = navigator.sendBeacon.bind(navigator);
navigator.sendBeacon = (url, data) => blockedGoogleRequest(url) ? false : originalBeacon(url, data);
const originalFetch = window.fetch.bind(window);
window.fetch = (input, options) => blockedGoogleRequest(input instanceof Request ? input.url : input) ?
  Promise.reject(new DOMException('Tracking permission withdrawn', 'AbortError')) : originalFetch(input, options);
const originalOpen = XMLHttpRequest.prototype.open;
const originalSend = XMLHttpRequest.prototype.send;
const requestUrls = new WeakMap();
XMLHttpRequest.prototype.open = function(method, url, ...args) {
  requestUrls.set(this, url);
  return originalOpen.call(this, method, url, ...args);
};
XMLHttpRequest.prototype.send = function(body) {
  if (blockedGoogleRequest(requestUrls.get(this))) { this.abort(); return; }
  return originalSend.call(this, body);
};

function addScript(src, onload) {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  if (onload) script.addEventListener('load', onload);
  document.head.appendChild(script);
}

function stopLoadedTags() {
  trackingStopped = true;
  delete document.documentElement.dataset.gaLoaded;
  window['ga-disable-' + GA_ID] = true;
  // Queue Consent Mode updates locally before reloading, rather than letting
  // the loaded Google runtime send a cookieless withdrawal ping.
  window.dataLayer.push = Array.prototype.push;
}

function clearGoogleStorage(analytics = true, advertising = true) {
  // Only remove Google's identifiers, never hosting or sign-in cookies.
  const labels = location.hostname.split('.');
  const domains = ['', ...labels.map((_, i) => '.' + labels.slice(i).join('.'))];
  for (const item of document.cookie.split(';')) {
    const name = item.trim().split('=')[0];
    const remove = (analytics && /^(_ga(?:_|$)|_gid$|_gat)/.test(name)) || (advertising && /^_gcl_/.test(name));
    if (!remove) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/;${domain ? ` domain=${domain};` : ''}`;
    }
  }
  try { if (advertising) localStorage.removeItem('_gcl_ls'); } catch { /* Storage may be unavailable. */ }
}

async function syncTags() {
  const [analytics, advertising] = await Promise.all(purposes.map(canTrack));
  if ((analyticsLoaded && !analytics) || (managerLoaded && (!analytics || !advertising))) {
    stopLoadedTags();
    clearGoogleStorage();
    // Already-running GTM tags cannot be safely unloaded individually.
    // Reload with the saved refusal so no tag is reinitialised, in every tab.
    location.reload();
    return;
  }
  if (!analytics || !advertising) clearGoogleStorage(!analytics, !advertising);
  if (analytics && !analyticsLoaded && document.documentElement.dataset.googleAnalytics !== 'off') {
    analyticsLoaded = true;
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { allow_google_signals: advertising, allow_ad_personalization_signals: advertising });
    addScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`, () => { document.documentElement.dataset.gaLoaded = '1'; });
  }
  // The container may include analytics and advertising; both permissions are required.
  if (analytics && advertising && !managerLoaded) {
    managerLoaded = true;
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    addScript('https://www.googletagmanager.com/gtm.js?id=GTM-NZ6G8T8C');
  }
}

const GPC_NOTICE_KEY = 'gpc_notice_seen';

// Visitors whose browser sends Global Privacy Control are already refused;
// tell them once, without any way to turn Google on.
function showGpcNotice() {
  if (navigator.globalPrivacyControl !== true) return;
  try { if (localStorage.getItem(GPC_NOTICE_KEY)) return; } catch { /* Storage may be unavailable. */ }
  const notice = document.createElement('section');
  notice.className = 'consent-panel consent-notice';
  notice.setAttribute('role', 'region');
  notice.setAttribute('aria-label', 'Конфиденциальность');
  notice.setAttribute('tabindex', '-1');
  notice.innerHTML = `
    <span class="consent-notice-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
           stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3l7 3v5.2c0 4.3-2.9 8.1-7 9.3-4.1-1.2-7-5-7-9.3V6l7-3z"/>
        <path d="M9.1 12l2 2 3.8-4"/>
      </svg>
    </span>
    <p class="consent-notice-text">Ваш браузер попросил не отслеживать вас, аналитика и реклама отключены.</p>
    <button type="button" class="consent-notice-button" data-gpc-ok>Понятно</button>`;
  document.body.appendChild(notice);
  notice.querySelector('[data-gpc-ok]').addEventListener('click', () => {
    try { localStorage.setItem(GPC_NOTICE_KEY, '1'); } catch { /* Storage may be unavailable. */ }
    notice.remove();
  });
  notice.focus({ preventScroll: true });
}

function init() {
  const panel = document.createElement('section');
  panel.className = 'consent-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-labelledby', 'consent-heading');
  panel.setAttribute('tabindex', '-1');
  panel.innerHTML = `
    <h2 id="consent-heading">Ваш выбор конфиденциальности</h2>
    <p>Мы считаем посещения без идентификации посетителей. С вашего согласия измеряем клики и используем аналитические cookie для анализа посещений, а рекламные — для оценки эффективности рекламы и её персонализации.</p>
    <p><a href="https://wiki.tokenbel.info/policies/privacy-policy/" target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a></p>
    <div data-preferences hidden>
      <p data-gpc hidden>В браузере включён сигнал защиты конфиденциальности. Аналитика и реклама отключены.</p>
      <div class="consent-row"><div><strong>Необходимые</strong><small>Работа сайта и сохранение вашего выбора</small></div><span>Всегда включены</span></div>
      <label class="consent-row"><span><strong>Аналитика</strong><small>Предоставляет Google</small></span><input type="checkbox" role="switch" name="analytics" aria-label="Аналитика"></label>
      <label class="consent-row"><span><strong>Реклама</strong><small>Предоставляет Google</small></span><input type="checkbox" role="switch" name="advertising" aria-label="Реклама"></label>
    </div>
    <div class="consent-actions">
      <button type="button" class="consent-button" data-accept>Принять все</button>
      <button type="button" class="consent-button" data-reject>Отклонить все</button>
      <button type="button" class="consent-button consent-wide" data-customize>Настроить cookie</button>
      <button type="button" class="consent-button consent-wide" data-save hidden>Сохранить выбор</button>
      <button type="button" class="consent-button consent-wide" data-close hidden>Закрыть без изменений</button>
    </div>`;
  document.body.appendChild(panel);
  const preferences = panel.querySelector('[data-preferences]');

  function show(settings = false) {
    previousFocus = document.activeElement;
    preferences.hidden = !settings;
    panel.querySelector('[data-customize]').hidden = settings;
    panel.querySelector('[data-save]').hidden = !settings;
    panel.querySelector('[data-close]').hidden = !settings;
    const gpc = navigator.globalPrivacyControl === true;
    panel.querySelector('[data-gpc]').hidden = !gpc;
    panel.querySelector('[data-accept]').disabled = gpc;
    for (const purpose of purposes) {
      const input = panel.querySelector(`[name="${purpose}"]`);
      input.checked = readChoice(purpose) === 'granted';
      input.disabled = gpc;
    }
    panel.hidden = false;
    panel.focus({ preventScroll: true });
  }
  function close() {
    panel.hidden = true;
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
  }
  function save(choices) {
    const withdrawing = (analyticsLoaded && choices.analytics !== 'granted') ||
      (managerLoaded && (choices.analytics !== 'granted' || choices.advertising !== 'granted'));
    if (withdrawing) stopLoadedTags();
    close();
    saveChoices(choices);
  }
  panel.querySelector('[data-accept]').addEventListener('click', () => save({ analytics: 'granted', advertising: 'granted' }));
  panel.querySelector('[data-reject]').addEventListener('click', () => save({ analytics: 'denied', advertising: 'denied' }));
  panel.querySelector('[data-customize]').addEventListener('click', () => show(true));
  panel.querySelector('[data-close]').addEventListener('click', close);
  panel.querySelector('[data-save]').addEventListener('click', () => save(Object.fromEntries(purposes.map(purpose => [purpose, panel.querySelector(`[name="${purpose}"]`).checked ? 'granted' : 'denied']))));
  document.querySelectorAll('[data-cookie-settings]').forEach(button => button.addEventListener('click', () => show(true)));
  // Register before the consent module's storage listener applies its updates.
  window.addEventListener('storage', event => {
    if (event.key === null || purposes.some(purpose => event.key === `cookie_consent_${purpose}`)) {
      if ((analyticsLoaded && readChoice('analytics') !== 'granted') ||
        (managerLoaded && (readChoice('analytics') !== 'granted' || readChoice('advertising') !== 'granted'))) stopLoadedTags();
    }
  });
  onConsentChange(() => { close(); void syncTags(); });
  void needsAnswer(purposes).then(needed => { if (needed) show(); else showGpcNotice(); });
  void syncTags();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();