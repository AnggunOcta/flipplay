import { API_BASE_URL } from '../config.js';

/**
 * Menghapus seluruh data sesi pengguna dari localStorage.
 */
export function clearSessionStorage() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('user');
}

/**
 * Penanganan global saat server membalas 401 Unauthorized.
 */
export function handleExpiredSession(
    message = 'Sesi kamu telah berakhir atau token tidak valid. Silakan login kembali.'
) {
    clearSessionStorage();
    sessionStorage.setItem(
        'authNotice',
        JSON.stringify({
            type: 'warning',
            message,
        })
    );

    const isOnLoginPage =
        window.location.pathname.endsWith('/login.html') ||
        window.location.pathname.endsWith('login.html');

    if (!isOnLoginPage) {
        window.location.href = './login.html?reason=expired';
    }
}

/**
 * Fetch terpusat khusus untuk FlipPlay Laravel REST API.
 * Jangan gunakan fungsi ini untuk URL pihak ketiga (seperti TVMaze).
 */
export async function apiFetch(endpoint, options = {}) {
    const { skipAuthRedirect = false, ...fetchOptions } = options;
    const token = localStorage.getItem('token');

    const headers = {
        Accept: 'application/json',
        ...(fetchOptions.headers || {}),
    };

    const isFormData = fetchOptions.body instanceof FormData;
    if (!isFormData && fetchOptions.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    if (token && !headers.Authorization) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            cache: fetchOptions.cache || 'no-store',
            ...fetchOptions,
            headers,
        });
    } catch (err) {
        if (err && err.name === 'AbortError') {
            throw err;
        }
        const networkError = new Error(
            'Tidak dapat terhubung ke server API. Pastikan server backend Laravel berjalan dan konfigurasi CORS sudah benar.'
        );
        networkError.status = 0;
        throw networkError;
    }

    if (response.status === 401) {
        const errorBody = await response.json().catch(() => null);
        const msg = errorBody?.message || 'Sesi berakhir, silakan login ulang.';

        if (!skipAuthRedirect) {
            handleExpiredSession(
                msg === 'Unauthenticated.'
                    ? 'Sesi kamu telah berakhir atau belum login. Silakan login kembali.'
                    : `${msg} Silakan login kembali.`
            );
        }

        const error = new Error(msg);
        error.status = 401;
        error.body = errorBody;
        throw error;
    }

    if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        const error = new Error(
            errorBody?.message || `Terjadi kesalahan pada server (HTTP ${response.status}).`
        );
        error.status = response.status;
        error.body = errorBody;
        throw error;
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

export function escapeHtml(value) {
    if (value === null || value === undefined) {
        return '';
    }

    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') {
        return null;
    }

    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
        return trimmed;
    }

    return null;
}

export function showFieldErrors(form, errors = {}) {
    clearFieldErrors(form);

    Object.entries(errors).forEach(([field, messages]) => {
        const errorEl = form.querySelector(`#error-${field}`);
        const inputEl = form.querySelector(`[name="${field}"]`);

        if (errorEl) {
            errorEl.textContent = Array.isArray(messages) ? messages[0] : String(messages);
        }

        if (inputEl) {
            inputEl.classList.add('border-red-500', 'ring-1', 'ring-red-500');
        }
    });
}

export function clearFieldErrors(form) {
    form.querySelectorAll('[id^="error-"]').forEach((el) => {
        el.textContent = '';
    });

    form.querySelectorAll('.border-red-500').forEach((el) => {
        el.classList.remove('border-red-500', 'ring-1', 'ring-red-500');
    });
}

export function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs';
        document.body.appendChild(container);
    }

    const colorClass =
        type === 'success'
            ? 'bg-green-600'
            : type === 'error'
            ? 'bg-red-600'
            : type === 'warning'
            ? 'bg-yellow-600'
            : 'bg-blue-600';

    const toast = document.createElement('div');
    toast.className = `${colorClass} text-white text-sm font-semibold px-4 py-3 rounded shadow transition-opacity duration-200`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('opacity-0');
        setTimeout(() => toast.remove(), 250);
    }, 3400);
}
