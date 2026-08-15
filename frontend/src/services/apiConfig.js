export const PRODUCTION_API_BASE_URL = 'https://api.digitalinvitationmanagementsystem.it.com/api/v1';

function normalizeApiBaseUrl(url) {
  const cleanUrl = String(url || '').replace(/\/$/, '');
  if (!cleanUrl) return PRODUCTION_API_BASE_URL;
  if (/\/api\/v1$/i.test(cleanUrl)) return cleanUrl;
  if (/\/api$/i.test(cleanUrl)) return `${cleanUrl}/v1`;
  return cleanUrl;
}

export function getApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  return normalizeApiBaseUrl(envUrl || PRODUCTION_API_BASE_URL);
}
