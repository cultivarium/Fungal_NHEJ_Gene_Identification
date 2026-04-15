// In production (Modal), use relative path to avoid Mixed Content errors (HTTP vs HTTPS)
export const API_BASE_URL = import.meta.env.PROD
    ? ''
    : (import.meta.env.VITE_API_BASE_URL || `http://${window.location.hostname}:8000`);
