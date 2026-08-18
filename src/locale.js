const FALLBACK_STRINGS = {
  openPreferences: 'Open cookie preferences',
  closeModal: 'Close',
  bannerLabel: 'Cookie notice',
  modalLabel: 'Cookie preferences',
};

/**
 * Resolves the active locale and its accessibility-only string dictionary.
 * This never touches visible UI text — that lives entirely in Webflow/Framer.
 */
export function resolveLocale(config, logger) {
  const localeConfig = config.locale || {};
  const dictionaries = localeConfig.strings || {};
  const defaultLocale = localeConfig.default || 'en';
  const autoDetect = localeConfig.autoDetect !== undefined ? localeConfig.autoDetect : 'html';

  let detected = defaultLocale;
  if (autoDetect === 'html') {
    detected = document.documentElement.lang || defaultLocale;
  } else if (autoDetect === 'browser') {
    detected = navigator.language || defaultLocale;
  }

  const short = detected.split('-')[0].toLowerCase();
  const dict = dictionaries[detected] || dictionaries[short] || dictionaries[defaultLocale] || {};
  const strings = { ...FALLBACK_STRINGS, ...dict };

  logger.log('locale resolved:', { autoDetect, detected, short, usedDictionary: dictionaries[detected] ? detected : dictionaries[short] ? short : defaultLocale });

  return { locale: short, strings };
}
