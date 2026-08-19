import type { ReactNode } from 'react';

/**
 * Marks its children as the root preferences modal container
 * (data-cc="modal"). Same visibility/no-styling contract as CCBanner.
 */
export default function CCModal(props: { children: ReactNode }) {
  return <div data-cc="modal">{props.children}</div>;
}

CCModal.displayName = 'CC Modal';
