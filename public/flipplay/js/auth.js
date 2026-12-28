import { API_BASE_URL } from '../config.js';
import { apiFetch, clearSessionStorage, escapeHtml } from './api.js';

export function getToken() {
    return localStorage.getItem('token');
}

export function getUserRole() {
    return localStorage.getItem('userRole');
}

export function getStoredUser() {
    try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function isAuthenticated() {
    return Boolean(getToken());
}

export function saveSession(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('userRole', user?.role || 'user');
    localStorage.setItem('user', JSON.stringify(user || null));
}

export function setAuthNotice(message, type = 'info') {
    sessionStorage.setItem('authNotice', JSON.stringify({ type, message }));
}

export function consumeAuthNotice() {
    const raw = sessionStorage.getItem('authNotice');
    if (!raw) {
        return null;
    }

    sessionStorage.removeItem('authNotice');
    try {
        return JSON.parse(raw);
    } catch {
        return { type: 'info', message: raw };
    }
}

export async function loginRequest(email, password) {
    let response;
    try {
        response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        });
    } catch {
        const error = new Error(
            'Tidak dapat terhubung ke server API. Pastikan server Laravel sedang berjalan.'
        );
        error.status = 0;
        throw error;
    }

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        const error = new Error(result?.message || 'Login gagal. Periksa email dan password.');
        error.status = response.status;
        error.body = result;
        throw error;
    }

    const token = result?.access_token || result?.token;
    if (!token) {
        throw new Error('Respons login tidak mengandung token JWT.');
    }

    saveSession(token, result.user);
    return result;
}

export async function registerRequest(payload) {
    let response;
    try {
        response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });
    } catch {
        const error = new Error(
            'Tidak dapat terhubung ke server API. Pastikan server Laravel sedang berjalan.'
        );
        error.status = 0;
        throw error;
    }

    const result = await response.json().catch(() => null);

    if (!response.ok) {
        const error = new Error(result?.message || 'Registrasi gagal.');
        error.status = response.status;
        error.body = result;
        throw error;
    }

    return result;
}

/**
 * Verifikasi sesi aktif langsung ke server melalui GET /api/me.
 */
export async function verifySession({ redirectOn401 = true } = {}) {
    const token = getToken();
    if (!token) {
        return null;
    }

    const result = await apiFetch('/me', {
        skipAuthRedirect: !redirectOn401,
    });

    if (result?.user) {
        saveSession(token, result.user);
        renderNavigation();
        return result.user;
    }

    return null;
}

/**
 * Memanggil endpoint logout untuk mencabut token di server dan membersihkan sesi lokal.
 */
export async function logout(buttonEl = null) {
    const originalText = buttonEl ? buttonEl.textContent : '';
    if (buttonEl) {
        buttonEl.disabled = true;
        buttonEl.textContent = 'Keluar...';
    }

    let noticeMessage = 'Kamu berhasil keluar dari FlipPlay.';
    let noticeType = 'success';
    let redirectReason = 'logout';

    try {
        await apiFetch('/auth/logout', {
            method: 'POST',
            skipAuthRedirect: true,
        });
    } catch (error) {
        if (error.status === 401) {
            noticeMessage = 'Sesi sudah tidak aktif di server. Sesi lokal telah dibersihkan.';
            noticeType = 'info';
        } else {
            noticeMessage =
                'Sesi lokal dibersihkan, tetapi server tidak dapat dihubungi sehingga pencabutan token di server belum terkonfirmasi.';
            noticeType = 'warning';
            redirectReason = 'logout_unverified';
        }
    } finally {
        clearSessionStorage();
        renderNavigation();
        if (buttonEl) {
            buttonEl.disabled = false;
            buttonEl.textContent = originalText;
        }
        setAuthNotice(noticeMessage, noticeType);
        window.location.href = `./login.html?reason=${redirectReason}`;
    }
}

/**
 * Menyesuaikan menu navigasi berdasarkan status login dan role pengguna.
 */
export function renderNavigation() {
    const token = getToken();
    const role = getUserRole();
    const user = getStoredUser();

    const creatorMenuEl = document.getElementById('creator-studio-menu');
    const koleksiMenuEl = document.getElementById('nav-koleksi-link');
    const authNavEl = document.getElementById('nav-auth-area');

    if (creatorMenuEl) {
        if (token && role === 'creator') {
            creatorMenuEl.classList.remove('hidden');
        } else {
            creatorMenuEl.classList.add('hidden');
        }
    }

    if (koleksiMenuEl) {
        if (token && user) {
            koleksiMenuEl.classList.remove('hidden');
        } else {
            koleksiMenuEl.classList.add('hidden');
        }
    }

    if (!authNavEl) {
        return;
    }

    if (token && user) {
        const safeName = escapeHtml(user.name || user.email || 'Pengguna');
        const safeRole = escapeHtml((role || user.role || 'user').toUpperCase());

        authNavEl.innerHTML = `
            <span class="bg-blue-700 text-white px-2.5 py-1 rounded text-xs font-semibold max-w-full truncate">
                ${safeName} (${safeRole})
            </span>
            <button type="button" id="logout-btn" class="border border-white text-white px-3 py-1 rounded text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex-shrink-0">
                Keluar
            </button>
        `;

        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => logout(logoutBtn));
        }
    } else {
        authNavEl.innerHTML = `
            <a href="login.html" class="hover:underline text-sm font-semibold">Masuk</a>
            <a href="register.html" class="bg-white text-blue-600 px-3 py-1 rounded text-sm font-bold hover:bg-gray-200">Daftar</a>
        `;
    }
}
