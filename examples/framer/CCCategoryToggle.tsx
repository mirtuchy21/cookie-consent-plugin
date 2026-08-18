import { addPropertyControls, ControlType } from 'framer';
import type { ReactNode } from 'react';

/**
 * Wrapper for the checkboxes/switches inside your preferences modal.
 * The core script reads/writes the `checked` state of whatever input lives
 * inside this wrapper via the data-cc-category attribute — this component
 * only stamps the attribute, it never renders its own input.
 */
export default function CCCategoryToggle(props: { category: string; children: ReactNode }) {
  return <div data-cc-category={props.category}>{props.children}</div>;
}

CCCategoryToggle.displayName = 'CC Category Toggle';

addPropertyControls(CCCategoryToggle, {
  category: {
    type: ControlType.Enum,
    title: 'Category',
    options: ['necessary', 'preferences', 'analytics', 'marketing'],
    defaultValue: 'analytics',
  },
});
