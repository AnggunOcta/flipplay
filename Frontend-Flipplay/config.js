/**
 * Konfigurasi terpusat Frontend FlipPlay.
 *
 * Default lokal mengarah ke Backend Laravel di http://127.0.0.1:8000/api,
 * sementara Frontend dijalankan di http://127.0.0.1:5500 (atau localhost:5500).
 * Dapat dioverride melalui window.__FLIPPLAY_CONFIG__ = { API_BASE_URL: '...' }
 * atau localStorage key "flipplay_api_base_url".
 */
const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000/api';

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
