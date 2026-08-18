import * as a11y from './a11y.js';
import { dispatch, EVENTS } from './events.js';

const VISIBLE_CLASS = 'is-cc-visible';
const ROLE_ATTR = 'data-cc';
const CATEGORY_ATTR = 'data-cc-category';

const VALID_ROLES = new Set([
  'banner',
  'modal',
  'allow-all',
  'deny-all',
  'allow-selected',
  'open-preferences',
  'close-modal',
]);

function scan(logger, knownCategories) {
  const nodes = Array.from(document.querySelectorAll(`[${ROLE_ATTR}], [${CATEGORY_ATTR}]`));
  const rows = [];
  const byRole = {};

  for (const el of nodes) {
    const role = el.getAttribute(ROLE_ATTR);
    const category = el.getAttribute(CATEGORY_ATTR);

    if (role) {
      if (!VALID_ROLES.has(role)) {
        logger.warn(`unrecognized data-cc="${role}" on`, el);
      } else {
        (byRole[role] = byRole[role] || []).push(el);
      }
    }

    if (category && !knownCategories.includes(category)) {
      logger.warn(`data-cc-category="${category}" has no matching entry in CookieConsentConfig.categories`, el);
    }

    rows.push({ element: el.tagName.toLowerCase(), role: role || '(none)', category: category || '(none)' });
  }

  logger.table(rows);
  return byRole;
}

function categoryInputsWithin(container) {
  return Array.from(container.querySelectorAll(`[${CATEGORY_ATTR}]`));
}

// The data-cc-category attribute may sit directly on a checkable element
// (Webflow: attribute added straight to the checkbox) or on a wrapper div
// around one (Framer's CCCategoryToggle) — resolve to the actual toggle.
function resolveToggleTarget(el) {
  if ('checked' in el) return el;
  return el.querySelector('input[type="checkbox"], [role="switch"], [aria-checked]') || el;
}

function readCheckedCategories(modalEl) {
  return categoryInputsWithin(modalEl)
    .filter((el) => {
      const target = resolveToggleTarget(el);
      return 'checked' in target ? target.checked : target.getAttribute('aria-checked') === 'true';
    })
    .map((el) => el.getAttribute(CATEGORY_ATTR));
}

function reflectCategoryState(modalEl, CookieConsent) {
  for (const el of categoryInputsWithin(modalEl)) {
    const category = el.getAttribute(CATEGORY_ATTR);
    const accepted = CookieConsent.acceptedCategory(category);
    const target = resolveToggleTarget(el);
    if ('checked' in target) target.checked = accepted;
    else target.setAttribute('aria-checked', String(accepted));
  }
}

export function init({ CookieConsent, config, logger }) {
  const knownCategories = Object.keys(config.categories || {});
  const byRole = scan(logger, knownCategories);

  const banner = byRole.banner && byRole.banner[0];
  const modal = byRole.modal && byRole.modal[0];

  const openModal = () => {
    if (!modal) return;
    if (modal) reflectCategoryState(modal, CookieConsent);
    a11y.show(modal, { visibleClass: VISIBLE_CLASS, trapFocusEnabled: true, onEscapeOrOutside: closeModal });
    dispatch(EVENTS.SHOW, { target: 'modal' });
    logger.log('modal opened');
  };

  const closeModal = () => {
    if (!modal) return;
    a11y.hide(modal, { visibleClass: VISIBLE_CLASS });
    dispatch(EVENTS.HIDE, { target: 'modal' });
    logger.log('modal closed (no changes saved)');
  };

  const closeBanner = () => {
    if (!banner) return;
    a11y.hide(banner, { visibleClass: VISIBLE_CLASS });
    dispatch(EVENTS.HIDE, { target: 'banner' });
  };

  const showBanner = () => {
    if (!banner) return;
    a11y.show(banner, { visibleClass: VISIBLE_CLASS, trapFocusEnabled: false, onEscapeOrOutside: () => {} });
    dispatch(EVENTS.SHOW, { target: 'banner' });
    logger.log('banner shown (no valid stored consent)');
  };

  const save = (categories) => {
    logger.log(`saving consent: [${categories === 'all' ? 'all' : categories.join(', ') || 'none'}]`);
    CookieConsent.acceptCategory(categories);
    closeBanner();
    closeModal();
  };

  const bind = (role, handler) => {
    for (const el of byRole[role] || []) {
      el.addEventListener('click', (event) => {
        event.preventDefault();
        handler();
      });
    }
  };

  bind('open-preferences', openModal);
  bind('close-modal', closeModal);
  bind('allow-all', () => save('all'));
  bind('deny-all', () => save([]));
  bind('allow-selected', () => save(modal ? readCheckedCategories(modal) : []));

  return { banner, modal, showBanner, closeBanner };
}
