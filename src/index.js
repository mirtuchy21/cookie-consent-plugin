import { createLogger } from './debug.js';
import { applyDefaults, applyUpdate } from './consent-mode.js';
import { logConsent } from './logging.js';
import { scanDom, bindInteractions } from './adapter/dom-binder.js';
import { initEmbeds, matchesKnownEmbedDomain } from './adapter/embeds.js';

// All configuration lives as attributes on this <script> tag — no separate
// JS config object, matching the Finsweet Cookie Consent contract. Requires
// this script to run synchronously (no defer/async), so document.currentScript
// resolves correctly.
const scriptEl = document.currentScript;
const ds = (scriptEl && scriptEl.dataset) || {};

const config = {
  mode: ds.ccMode || 'opt-in',
  expiration: ds.ccExpiration ? Number(ds.ccExpiration) : 6,
  revision: ds.ccRevision ? Number(ds.ccRevision) : 0,
  consentMode: ds.ccConsentMode || 'both', // 'gtm' | 'gtag' | 'both' | 'off'
  gpcDeny: ds.ccGpcDeny !== undefined ? ds.ccGpcDeny : 'marketing', // category name to deny, or 'off'
  loggingEndpoint: ds.ccLoggingEndpoint || null,
  debug: ds.ccDebug === 'true',
};

const logger = createLogger(config.debug);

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
logger.log('mode:', config.mode, '| expiration (months):', config.expiration, '| revision:', config.revision);

// Must happen synchronously, at script-parse time — before the GTM/gtag
// snippet loads — so Consent Mode defaults are queued in dataLayer first.
// This is why the installation snippet goes in <head>, not a deferred
// footer script: GTM reads whatever is already in dataLayer on init.
applyDefaults(config.consentMode, logger);
logger.groupEnd();

// Category names only exist once the markup is parsed — data-cc-category
// on the actual banner/modal is the single source of truth (no JS list).
onDomReady(() => {
  const { byRole, categories } = scanDom(logger);

  // An iframe pointing at a known embed provider (YouTube, Vimeo, etc.) with
  // no explicit data-cc-category implicitly needs "marketing" registered —
  // otherwise embeds.js would have nothing to unblock it into once accepted.
  const hasAutoDetectableEmbed = Array.from(document.querySelectorAll('iframe[src]')).some(
    (el) => !el.hasAttribute('data-cc-category') && matchesKnownEmbedDomain(el.getAttribute('src'))
  );
  if (hasAutoDetectableEmbed && !categories.names.includes('marketing')) {
    categories.names.push('marketing');
  }

  const gpcActive = config.gpcDeny !== 'off' && navigator.globalPrivacyControl === true;
  if (gpcActive) {
    logger.log(`Global Privacy Control detected — denying "${config.gpcDeny}" by default`);
  }

  const ccCategories = {};
  for (const name of categories.names) {
    const isNecessary = name === 'necessary';
    const deniedByGpc = gpcActive && name === config.gpcDeny;
    ccCategories[name] = {
      readOnly: isNecessary,
      enabled: isNecessary ? true : config.mode === 'opt-out' && !deniedByGpc,
    };
  }

  CookieConsent.run({
    categories: ccCategories,
    language: { default: 'en', translations: { en: {} } },
    mode: config.mode,
    revision: config.revision,
    cookie: { expiresAfterDays: config.expiration * 30 },
    autoShow: false,
    lazyHtmlGeneration: true,
    manageScriptTags: true,
    onFirstConsent: () => handleConsentChange('first-consent'),
    onConsent: () => handleConsentChange('load'),
    onChange: () => handleConsentChange('change'),
  }).then(() => {
    const binder = bindInteractions({ CookieConsent, byRole, logger });
    initEmbeds({ CookieConsent, logger });

    if (CookieConsent.validConsent()) {
      logger.log('valid stored consent found — banner suppressed');
    } else {
      binder.showBanner();
    }
  });

  function handleConsentChange(source) {
    const prefs = CookieConsent.getUserPreferences();
    const accepted = prefs.acceptedCategories;

    logger.group(`consent ${source}`);
    applyUpdate(categories.fields, accepted, config.consentMode, logger);

    const entry = {
      timestamp: new Date().toISOString(),
      revision: config.revision,
      source,
      acceptedCategories: accepted,
      rejectedCategories: prefs.rejectedCategories,
    };
    logConsent(config.loggingEndpoint, entry, logger);

    document.dispatchEvent(new CustomEvent('cc:consent-updated', { detail: entry }));
    logger.groupEnd();
  }
});

function onDomReady(fn) {
  if (document.readyState !== 'loading') fn();
  else document.addEventListener('DOMContentLoaded', fn);
}
