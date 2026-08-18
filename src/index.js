import { createLogger } from './debug.js';
import { resolveLocale } from './locale.js';
import { applyDefaults, applyUpdate } from './consent-mode.js';
import { logConsent } from './logging.js';
import { init as initDomBinder } from './adapter/dom-binder.js';

const config = window.CookieConsentConfig || {};
const logger = createLogger(config.debug === true);

// vanilla-cookieconsent is loaded separately (CDN <script> before this one) —
// this layer never bundles it, so its version stays pinned per snippet install.
const CookieConsent = window.CookieConsent;
if (!CookieConsent) {
  throw new Error(
    '[cookie-consent-framework] window.CookieConsent is not defined. ' +
      'Load the vanilla-cookieconsent <script> before cookie-consent.min.js.'
  );
}

logger.group('init');
logger.log('mode:', config.mode || 'opt-in', '| expiration (months):', config.expiration || 6, '| revision:', config.revision || 0);
const { locale, strings } = resolveLocale(config, logger);
window.CookieConsentStrings = strings; // exposed for Webflow/Framer a11y bindings (aria-label, etc.)

const respectGpc = config.gpc && config.gpc.respect && navigator.globalPrivacyControl === true;
if (respectGpc) {
  logger.log(`Global Privacy Control detected — denying "${config.gpc.categoryToDeny}" by default`);
}

const ccCategories = {};
for (const [name, def] of Object.entries(config.categories || {})) {
  const forceDenied = respectGpc && name === config.gpc.categoryToDeny;
  ccCategories[name] = {
    readOnly: !!def.readOnly,
    enabled: forceDenied ? false : !!def.enabled,
    ...(def.services ? { services: def.services } : {}),
  };
}

// Must happen synchronously, at script-parse time — before the GTM/gtag
// snippet loads — so Consent Mode defaults are queued in dataLayer first.
// This is why the installation snippet goes in <head>, not a deferred
// footer script: GTM reads whatever is already in dataLayer on init.
applyDefaults(config, logger);
logger.groupEnd();

CookieConsent.run({
  categories: ccCategories,
  language: { default: locale, translations: { [locale]: {} } },
  mode: config.mode || 'opt-in',
  revision: config.revision || 0,
  cookie: { expiresAfterDays: (config.expiration || 6) * 30 },
  autoShow: false,
  lazyHtmlGeneration: true,
  manageScriptTags: true,
  onFirstConsent: () => handleConsentChange('first-consent'),
  onConsent: () => handleConsentChange('load'),
  onChange: () => handleConsentChange('change'),
}).then(() => {
  // dom-binder needs data-cc elements to exist — safe to wait for those
  // separately from the (already-synchronous) Consent Mode defaults above.
  onDomReady(() => {
    const binder = initDomBinder({ CookieConsent, config, logger });

    if (CookieConsent.validConsent()) {
      logger.log('valid stored consent found — banner suppressed');
    } else {
      binder.showBanner();
    }
  });
});

function onDomReady(fn) {
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}

function handleConsentChange(source) {
  const prefs = CookieConsent.getUserPreferences();
  const accepted = prefs.acceptedCategories;

  logger.group(`consent ${source}`);
  applyUpdate(config, accepted, logger);

  const entry = {
    timestamp: new Date().toISOString(),
    revision: config.revision || 0,
    source,
    acceptedCategories: accepted,
    rejectedCategories: prefs.rejectedCategories,
  };
  logConsent(config, entry, logger);

  document.dispatchEvent(new CustomEvent('cc:consent-updated', { detail: entry }));
  logger.groupEnd();
}
