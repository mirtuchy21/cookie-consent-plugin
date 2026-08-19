function gtag(...args) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

const DEFAULT_DENIED = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
};

/**
 * Sets Google Consent Mode v2 defaults. Must run before any GTM/gtag tag fires,
 * i.e. synchronously at parse time, before CookieConsent.run() and before the
 * GTM/gtag snippet itself.
 */
export function applyDefaults(integration, logger) {
  if (integration === 'off') return;
  sendUpdate('default', DEFAULT_DENIED, integration, logger);
}

/**
 * Translates accepted categories into a Consent Mode v2 update, using the
 * field mapping discovered from data-cc-consent-fields / built-in defaults.
 */
export function applyUpdate(categoryFields, acceptedCategories, integration, logger) {
  if (integration === 'off') return;

  const fields = {};
  for (const [name, list] of Object.entries(categoryFields || {})) {
    const granted = acceptedCategories.includes(name);
    for (const field of list) {
      fields[field] = granted ? 'granted' : 'denied';
    }
  }

  if (Object.keys(fields).length === 0) return;
  sendUpdate('update', fields, integration, logger);
}

function sendUpdate(kind, payload, integration, logger) {
  const mode = integration || 'both';

  if (mode === 'gtm' || mode === 'both') {
    gtag('consent', kind, payload);
  }

  if ((mode === 'gtag' || mode === 'both') && typeof window.gtag === 'function') {
    window.gtag('consent', kind, payload);
  }

  logger.log(`consent mode ${kind}:`, { integration: mode, payload });

  if (mode !== 'gtm' && mode !== 'gtag' && mode !== 'both') {
    logger.warn(`unknown data-cc-consent-mode="${mode}" — expected "gtm", "gtag", "both" or "off"`);
  } else if ((mode === 'gtag' || mode === 'both') && typeof window.gtag !== 'function') {
    logger.warn('data-cc-consent-mode includes "gtag" but window.gtag is not defined');
  }
}
