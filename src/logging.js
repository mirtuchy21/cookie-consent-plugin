const STORAGE_KEY = 'cc_consent_log';
const MAX_ENTRIES = 20;

/**
 * Persists a consent event locally (always on — this is the GDPR accountability
 * minimum) and optionally forwards it to a client-owned endpoint.
 */
export function logConsent(config, entry, logger) {
  writeLocal(entry, logger);

  const endpoint = config.logging && config.logging.endpoint;
  if (endpoint) postRemote(endpoint, entry, logger);
}

function writeLocal(entry, logger) {
  let log = [];
  try {
    log = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    log = [];
  }

  log.push(entry);
  if (log.length > MAX_ENTRIES) log = log.slice(-MAX_ENTRIES);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
  logger.log('consent log written to localStorage:', entry);
}

function postRemote(endpoint, entry, logger) {
  fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  })
    .then((res) => logger.log('consent log posted to endpoint:', { endpoint, status: res.status }))
    .catch((err) => logger.warn('consent log POST failed:', { endpoint, error: String(err) }));
}
