export const getDisplayError = (error, fallback = 'Request failed. Please try again.') => {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  return error.message || error.error || error.statusText || fallback;
};
