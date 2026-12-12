export function isDeveloperAppOrigin(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const host = (window.location.hostname || '').toLowerCase();

  // Shared / public preview app URL must NEVER expose developer-only master keys or codes
  if (host.includes('ais-pre-')) {
    return false;
  }

  // Explicit Google AI Studio developer app origin
  if (host.includes('ais-dev-')) {
    return true;
  }

  // Local developer machine origins
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local')
  ) {
    return true;
  }

  const isViteDev = Boolean(import.meta.env?.DEV);
  return isViteDev && !host.includes('ais-pre-');
}
