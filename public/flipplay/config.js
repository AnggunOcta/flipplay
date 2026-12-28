/**
 * Konfigurasi terpusat Frontend FlipPlay (satu server dengan Laravel API).
 * Dapat dioverride melalui window.__FLIPPLAY_CONFIG__ = { API_BASE_URL: '...' }.
 */
const DEFAULT_API_BASE_URL = '/api';

function resolveApiBaseUrl() {
    if (window.__FLIPPLAY_CONFIG__ && window.__FLIPPLAY_CONFIG__.API_BASE_URL) {
        return window.__FLIPPLAY_CONFIG__.API_BASE_URL.replace(/\/+$/, '');
    }

    const customUrl = localStorage.getItem('flipplay_api_base_url');
    if (customUrl) {
        const trimmed = customUrl.trim();
        if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
            return trimmed.replace(/\/+$/, '');
        }
    }

    return DEFAULT_API_BASE_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();
