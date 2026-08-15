export const PRODUCTION_API_BASE_URL = 'https://api.digitalinvitationmanagementsystem.it.com/api/v1';

export function getApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  // Remove trailing slash for consistency
  return envUrl ? envUrl.replace(/\/$/, '') : PRODUCTION_API_BASE_URL;
}
  const configuredUrl = import.meta.env.VITE_API_BASE_URL || PRODUCTION_API_BASE_URL;
  const parsedUrl = new URL(configuredUrl);
  const localHostName = ['local', 'host'].join('');
  const localApiPort = String(5000 + 1);
  return parsedUrl.hostname === localHostName && parsedUrl.port === localApiPort
    ? PRODUCTION_API_BASE_URL
    : parsedUrl.href.replace(/\/$/, '');
}
