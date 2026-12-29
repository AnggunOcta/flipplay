import { apiFetch } from './api.js';
import { getToken, renderNavigation, verifySession } from './auth.js';
import { mapLaravelMedia, renderMediaCards } from './cards.js';

const gridEl = document.getElementById('home-media-grid');
const loadingEl = document.getElementById('home-loading-message');
const errorEl = document.getElementById('home-error-message');

async function loadLatestCatalog(preserveMessage = '') {
    if (!gridEl) {
        return;
    }

    if (loadingEl) {
        loadingEl.textContent = 'Memuat konten terbaru...';
    }
    if (errorEl) {
        errorEl.textContent = preserveMessage;
    }

    try {
        const result = await apiFetch('/media?page=1', { skipAuthRedirect: true });
        const rows = Array.isArray(result?.data) ? result.data : [];
        const latestItems = rows.slice(0, 4).map(mapLaravelMedia);

        renderMediaCards(gridEl, latestItems, {
            showLaravelActions: false,
            emptyText: 'Belum ada konten di katalog FlipPlay. Creator dapat menambahkan konten lewat Creator Studio.',
        });
    } catch (error) {
        if (errorEl) {
            errorEl.textContent = preserveMessage
                ? `${preserveMessage} Gagal memuat katalog terbaru: ${error.message}`
                : `Gagal memuat katalog terbaru: ${error.message}`;
        }
    } finally {
        if (loadingEl) {
            loadingEl.textContent = '';
        }
    }
}

async function syncHomeAuth() {
    if (!getToken()) {
        renderNavigation();
        return { ok: true, notice: '' };
    }

    try {
        const user = await verifySession({ redirectOn401: true });
        if (!user) {
            renderNavigation();
        }
        return { ok: true, notice: '' };
    } catch (error) {
        if (error.status === 401) {
            return { ok: false, notice: '' };
        }

        renderNavigation();

        if (error.status === 0) {
            return {
                ok: true,
                notice: 'Tidak dapat terhubung ke server untuk memverifikasi sesi. Menampilkan katalog publik jika tersedia.',
            };
        }

        if (error.status === 403) {
            return {
                ok: true,
                notice: 'Verifikasi sesi ditolak (403). Anda tetap dapat melihat katalog publik.',
            };
        }

        return {
            ok: true,
            notice: 'Server sedang mengalami gangguan saat memverifikasi sesi. Menampilkan katalog publik.',
        };
    }
}

async function refreshHome() {
    const authResult = await syncHomeAuth();
    if (!authResult.ok) {
        return;
    }

    await loadLatestCatalog(authResult.notice);
}

// Jalankan ulang hanya saat navigasi Back/Forward dari BFCache agar tidak terjadi pemanggilan awal ganda
window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        refreshHome();
    }
});

refreshHome();
