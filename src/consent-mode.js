function gtag(...args) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

/**
 * Sets Google Consent Mode v2 defaults. Must run before any GTM/gtag tag fires,
 * i.e. before CookieConsent.run() and before the GTM/gtag snippet itself.
 */
export function applyDefaults(config, logger) {
  const cm = config.consentMode || {};
  if (!cm.enabled) return;

  const defaults = cm.defaults || {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  };

  sendUpdate('default', defaults, cm.integration, logger);
}

/**
 * Translates accepted categories into a Consent Mode v2 update, based on each
 * category's `consentModeFields` mapping in CookieConsentConfig.
 */
export function applyUpdate(config, acceptedCategories, logger) {
  const cm = config.consentMode || {};
  if (!cm.enabled) return;

  const fields = {};
  for (const [name, def] of Object.entries(config.categories || {})) {
    if (!def.consentModeFields) continue;
    const granted = acceptedCategories.includes(name);
    for (const field of def.consentModeFields) {
      fields[field] = granted ? 'granted' : 'denied';
    }
  }

  if (Object.keys(fields).length === 0) return;
  sendUpdate('update', fields, cm.integration, logger);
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
    logger.warn(`unknown consentMode.integration "${mode}" — expected "gtm", "gtag" or "both"`);
  } else if ((mode === 'gtag' || mode === 'both') && typeof window.gtag !== 'function') {
    logger.warn('consentMode.integration includes "gtag" but window.gtag is not defined');
  }
}
