import { EVENTS } from './events.js';

const MANUAL_SRC_ATTR = 'data-cc-embed-src';
const CATEGORY_ATTR = 'data-cc-category';
const DEFAULT_CATEGORY = 'marketing';

// Curated, not exhaustive — covers the most common third-party embed
// providers. No backend/server means we can never guarantee winning the
// race against the HTML parser for iframes present in raw static markup
// (see README "Bloqueo de embeds de terceros"); this catches the common
// case of embeds inserted dynamically (e.g. Webflow's own video widget).
export const KNOWN_EMBED_DOMAINS = [
  'youtube.com', 'youtube-nocookie.com', 'youtu.be',
  'vimeo.com', 'player.vimeo.com',
  'google.com/maps', 'maps.google.com',
  'open.spotify.com',
  'soundcloud.com',
  'instagram.com',
  'facebook.com/plugins',
  'twitter.com', 'platform.twitter.com', 'x.com',
  'tiktok.com',
];

export function matchesKnownEmbedDomain(url) {
  try {
    const { hostname, pathname } = new URL(url, location.href);
    return KNOWN_EMBED_DOMAINS.some((d) => (hostname + pathname).includes(d));
  } catch {
    return false;
  }
}

// Remembers the real src for auto-detected iframes once blocked, since
// (unlike the manual data-cc-embed-src case) there's no attribute to read
// it back from after we strip it.
const pendingSrc = new WeakMap();

function categoryFor(el) {
  return el.getAttribute(CATEGORY_ATTR) || DEFAULT_CATEGORY;
}

function evaluate(el, CookieConsent, logger) {
  if (el.tagName !== 'IFRAME') return;

  const manualSrc = el.getAttribute(MANUAL_SRC_ATTR);
  const currentSrc = el.getAttribute('src');
  const autoDetected = !manualSrc && currentSrc && matchesKnownEmbedDomain(currentSrc);
  const realSrc = manualSrc || (autoDetected ? currentSrc : pendingSrc.get(el));

  if (!realSrc) return; // not something this module manages

  const category = categoryFor(el);
  const accepted = typeof CookieConsent.acceptedCategory === 'function' && !!CookieConsent.acceptedCategory(category);

  if (accepted) {
    if (el.getAttribute('src') !== realSrc) {
      el.setAttribute('src', realSrc);
      logger.log(`embed unblocked — category "${category}"`, el);
    }
  } else if (el.getAttribute('src')) {
    pendingSrc.set(el, realSrc);
    el.removeAttribute('src');
    logger.log(`embed blocked — category "${category}" not accepted`, el);
  }
}

export function initEmbeds({ CookieConsent, logger }) {
  const scan = (root) => {
    const iframes = root.tagName === 'IFRAME' ? [root] : Array.from(root.querySelectorAll?.('iframe') || []);
    iframes.forEach((el) => evaluate(el, CookieConsent, logger));
  };

  scan(document);

  // Best effort only — see KNOWN_EMBED_DOMAINS comment above.
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); });
      } else if (m.type === 'attributes' && m.target.tagName === 'IFRAME') {
        evaluate(m.target, CookieConsent, logger);
      }
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src', CATEGORY_ATTR, MANUAL_SRC_ATTR],
  });

  document.addEventListener(EVENTS.CONSENT_UPDATED, () => scan(document));

  return { refresh: () => scan(document) };
}
