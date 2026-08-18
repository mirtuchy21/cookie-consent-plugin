import type { ReactNode } from 'react';

/**
 * Marks its children as the root cookie banner container. Wrap your fully
 * designed Framer frame with this component — it renders no styles of its
 * own, it only stamps data-cc="banner" so the core script can find it and
 * toggle the shared `is-cc-visible` state class (control visibility with a
 * Framer Variant bound to that class, or a Code Override).
 */
export default function CCBanner(props: { children: ReactNode }) {
  return <div data-cc="banner">{props.children}</div>;
}

CCBanner.displayName = 'CC Banner';
