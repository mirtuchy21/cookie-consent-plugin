const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

let lastFocusedEl = null;

function getFocusable(container) {
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null
  );
}

function onKeydown(container, onEscape) {
  return (event) => {
    if (event.key === 'Escape') {
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = getFocusable(container);
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
}

function onClickOutside(container, onOutside) {
  return (event) => {
    if (!container.contains(event.target)) onOutside();
  };
}

/**
 * Reveals an element. Visibility is enforced directly (inline `display`),
 * so show/hide works with zero CSS setup on the platform side — the
 * `visibleClass` is still toggled alongside it purely as an optional hook
 * for custom Webflow/Framer transitions, it's never the only thing
 * controlling whether the element is visible.
 */
export function show(el, { visibleClass, trapFocusEnabled, onEscapeOrOutside }) {
  lastFocusedEl = document.activeElement;
  el.style.removeProperty('display');
  el.classList.add(visibleClass);
  el.setAttribute('aria-hidden', 'false');

  if (trapFocusEnabled) {
    const focusable = getFocusable(el);
    if (focusable.length) focusable[0].focus();

    const keydownHandler = onKeydown(el, onEscapeOrOutside);
    const clickHandler = onClickOutside(el, onEscapeOrOutside);
    document.addEventListener('keydown', keydownHandler);
    document.addEventListener('click', clickHandler, true);

    el._ccA11yCleanup = () => {
      document.removeEventListener('keydown', keydownHandler);
      document.removeEventListener('click', clickHandler, true);
    };
  }
}

export function hide(el, { visibleClass }) {
  el.style.display = 'none';
  el.classList.remove(visibleClass);
  el.setAttribute('aria-hidden', 'true');

  if (el._ccA11yCleanup) {
    el._ccA11yCleanup();
    el._ccA11yCleanup = null;
  }

  if (lastFocusedEl && document.contains(lastFocusedEl)) {
    lastFocusedEl.focus();
  }
  lastFocusedEl = null;
}
