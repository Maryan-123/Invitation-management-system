export const PRODUCTION_API_BASE_URL = 'https://api.digitalinvitationmanagementsystem.it.com/api/v1';

export function getApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  // Remove trailing slash for consistency
  return envUrl ? envUrl.replace(/\/$/, '') : PRODUCTION_API_BASE_URL;
}

