const noop = () => {};

/**
 * Console-only debug logger. Returns a no-op logger when disabled so
 * minifiers can dead-code-eliminate the calls in production builds.
 */
export function createLogger(enabled) {
  if (!enabled) {
    return { group: noop, groupEnd: noop, log: noop, table: noop, warn: noop, error: noop };
  }

  const prefix = '%c[cc-debug]';
  const style = 'color:#7c3aed;font-weight:bold';

  return {
    group: (label) => console.group(prefix, style, label),
    groupEnd: () => console.groupEnd(),
    log: (...args) => console.log(prefix, style, ...args),
    table: (data) => console.table(data),
    warn: (...args) => console.warn(prefix, style, ...args),
    error: (...args) => console.error(prefix, style, ...args),
  };
}
