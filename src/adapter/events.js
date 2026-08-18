/**
 * Fires custom events on `document` so Webflow Interactions / Framer overrides
 * can hook into state changes without touching the core script.
 */
export function dispatch(name, detail) {
  document.dispatchEvent(new CustomEvent(name, { detail }));
}

export const EVENTS = {
  SHOW: 'cc:show',
  HIDE: 'cc:hide',
  CONSENT_UPDATED: 'cc:consent-updated',
};
