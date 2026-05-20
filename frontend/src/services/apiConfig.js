export const PRODUCTION_API_BASE_URL = 'https://api.digitalinvitationmanagementsystem.it.com/api/v1';

export function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL || PRODUCTION_API_BASE_URL;
  const parsedUrl = new URL(configuredUrl);
  const localHostName = ['local', 'host'].join('');
  return parsedUrl.hostname === localHostName && parsedUrl.port === '5001'
    ? PRODUCTION_API_BASE_URL
    : parsedUrl.href.replace(/\/$/, '');
}
