import { addPropertyControls, ControlType } from 'framer';
import type { ReactNode } from 'react';

/**
 * Thin wrapper that stamps the data-cc attribute contract onto its children.
 * Wrap any button/link you've already designed with this component instead
 * of writing attributes by hand — the DOM output is identical to Webflow's
 * Custom Attributes panel, so the same core script works unmodified.
 */
export default function CCTrigger(props: { role: string; children: ReactNode }) {
  return <div data-cc={props.role}>{props.children}</div>;
}

CCTrigger.displayName = 'CC Trigger';

addPropertyControls(CCTrigger, {
  role: {
    type: ControlType.Enum,
    title: 'Role',
    options: ['allow-all', 'deny-all', 'allow-selected', 'open-preferences', 'close-modal'],
    optionTitles: ['Accept all', 'Reject all', 'Save selection', 'Open preferences', 'Close modal'],
    defaultValue: 'open-preferences',
  },
});
