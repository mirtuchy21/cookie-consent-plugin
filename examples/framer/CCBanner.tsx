import type { ReactNode } from 'react';

/**
 * Marks its children as the root cookie banner container. Wrap your fully
 * designed Framer frame with this component — it renders no styles of its
 * own, it only stamps data-cc="banner" so the core script can find it. The
 * script controls its `display` directly (works without any Framer setup);
 * it also toggles the `is-cc-visible` class in parallel purely as an
 * optional hook if you want to bind a Framer Variant/Code Override to it
 * for a custom open/close animation.
 */
export default function CCBanner(props: { children: ReactNode }) {
  return <div data-cc="banner">{props.children}</div>;
}

CCBanner.displayName = 'CC Banner';
