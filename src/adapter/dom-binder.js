import * as a11y from './a11y.js';
import { dispatch, EVENTS } from './events.js';

const VISIBLE_CLASS = 'is-cc-visible';
const ROLE_ATTR = 'data-cc';
const CATEGORY_ATTR = 'data-cc-category';
const FIELDS_ATTR = 'data-cc-consent-fields';

const VALID_ROLES = new Set([
  'banner',
  'modal',
  'allow-all',
  'deny-all',
  'allow-selected',
  'open-preferences',
  'close-modal',
]);

// Consent Mode v2 field mapping by category name — matches Finsweet's
// convention so the common case needs zero configuration. Override per
// project with data-cc-consent-fields="field_a,field_b" on the category
// element itself.
const DEFAULT_CONSENT_FIELDS = {
  analytics: ['analytics_storage'],
  marketing: ['ad_storage', 'ad_user_data', 'ad_personalization'],
};

/**
 * Single DOM pass: discovers categories (from data-cc-category usage) and
 * interaction roles (from data-cc). Categories are never declared in JS —
 * whatever names appear in the markup are what CookieConsent.run() gets.
 */
export function scanDom(logger) {
  const nodes = Array.from(document.querySelectorAll(`[${ROLE_ATTR}], [${CATEGORY_ATTR}]`));
  const rows = [];
  const byRole = {};
  const categoryNames = new Set(['necessary']);
  const categoryFields = {};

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

    if (category) {
      categoryNames.add(category);
      const override = el.getAttribute(FIELDS_ATTR);
      if (override) {
        categoryFields[category] = override.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }

    rows.push({ element: el.tagName.toLowerCase(), role: role || '(none)', category: category || '(none)' });
  }

  logger.table(rows);

  for (const name of categoryNames) {
    if (!categoryFields[name] && DEFAULT_CONSENT_FIELDS[name]) {
      categoryFields[name] = DEFAULT_CONSENT_FIELDS[name];
    }
  }

  return { byRole, categories: { names: Array.from(categoryNames), fields: categoryFields } };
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

export function bindInteractions({ CookieConsent, byRole, logger }) {
  const banner = byRole.banner && byRole.banner[0];
  const modal = byRole.modal && byRole.modal[0];

  // Both start hidden regardless of platform CSS — showBanner() is only
  // called afterwards when there's no valid consent yet, and the modal
  // never auto-opens, so neither has another chance to be hidden initially.
  if (banner) banner.style.display = 'none';
  if (modal) modal.style.display = 'none';

  const openModal = () => {
    if (!modal) return;
    reflectCategoryState(modal, CookieConsent);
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
