import { apiFetch, clearSessionStorage } from './api.js';
import { getToken, renderNavigation, verifySession } from './auth.js';
import { mapLaravelMedia, renderMediaCards } from './cards.js';

const gridEl = document.getElementById('home-media-grid');
const loadingEl = document.getElementById('home-loading-message');
const errorEl = document.getElementById('home-error-message');

async function loadLatestCatalog() {
    if (!gridEl) {
        return;
    }

    if (loadingEl) {
        loadingEl.textContent = 'Memuat konten terbaru...';
    }
    if (errorEl) {
        errorEl.textContent = '';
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
            errorEl.textContent = `Gagal memuat katalog terbaru: ${error.message}`;
        }
    } finally {
        if (loadingEl) {
            loadingEl.textContent = '';
        }
    }
}

async function syncHomeAuth() {
    renderNavigation();

    if (!getToken()) {
        return;
    }

    try {
        await verifySession({ redirectOn401: false });
    } catch (error) {
        if (error.status === 401) {
            clearSessionStorage();
            renderNavigation();
        }
    }
}

async function refreshHome() {
    await syncHomeAuth();
    await loadLatestCatalog();
}

// Tangani navigasi Back / BFCache agar data terbaru dari Creator Studio langsung tampil
window.addEventListener('pageshow', () => {
    refreshHome();
});

refreshHome();
