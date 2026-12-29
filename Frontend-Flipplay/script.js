import { apiFetch, clearSessionStorage, escapeHtml, sanitizeUrl, showToast } from './js/api.js';
import { getToken, renderNavigation, setAuthNotice, verifySession } from './js/auth.js';
import {
    FALLBACK_IMAGE,
    getAura,
    mapLaravelMedia,
    normalizeTitle,
    renderMediaCards,
} from './js/cards.js';

const searchInput = document.querySelector('#search-input');
const auraButtons = document.querySelectorAll('.aura-btn');
const typeButtons = document.querySelectorAll('.type-btn');
const vibeGrid = document.querySelector('#vibe-grid');
const loadingMessage = document.querySelector('#loading-message');
const errorMessage = document.querySelector('#error-message');
const tabCatalogBtn = document.querySelector('#tab-catalog');
const tabCollectionBtn = document.querySelector('#tab-collection');

// Detail Modal elements
const detailModal = document.querySelector('#detail-modal');
const modalCoverWrap = document.querySelector('#modal-cover-wrap');
const modalTitle = document.querySelector('#modal-title');
const modalMeta = document.querySelector('#modal-meta');
const modalDesc = document.querySelector('#modal-desc');
const modalFileUrl = document.querySelector('#modal-file-url');
const modalCollectionBtn = document.querySelector('#modal-collection-btn');
const closeModalBtn = document.querySelector('#close-modal-btn');

const MAX_LARAVEL_PAGES = 20;

let mediaData = [];
let selectedAura = 'All';
let selectedType = '';
let activeView = 'catalog'; // 'catalog' | 'collection'
let collectionIds = new Set();
let activeModalMedia = null;
let searchTimer;
let latestRequestId = 0;
let activeController = null;

const filterMedia = () => {
    const keyword = searchInput.value.trim().toLowerCase();

    const filtered = mediaData.filter((item) => {
        const matchesAura = selectedAura === 'All' || item.aura === selectedAura;
        const matchesType =
            !selectedType ||
            String(item.type || '').toLowerCase() === selectedType.toLowerCase();
        const matchesKeyword =
            activeView !== 'collection' ||
            !keyword ||
            String(item.title || '').toLowerCase().includes(keyword);

        return matchesAura && matchesType && matchesKeyword;
    });

    const emptyText =
        activeView === 'collection'
            ? 'Koleksi kamu masih kosong atau tidak ada yang cocok dengan filter.'
            : 'Tidak ada tayangan yang ditemukan.';

    renderMediaCards(vibeGrid, filtered, {
        showLaravelActions: true,
        collectionIds,
        emptyText,
    });
};

const buildLaravelMediaUrl = (page, searchKeyword, typeFilter) => {
    const params = new URLSearchParams();
    if (page > 1) {
        params.set('page', String(page));
    }
    if (searchKeyword) {
        params.set('search', searchKeyword);
    }
    if (typeFilter) {
        params.set('type', typeFilter);
    }
    const queryString = params.toString();
    return queryString ? `/media?${queryString}` : '/media';
};

const extractNextPage = (nextUrl, currentPage) => {
    if (!nextUrl) {
        return null;
    }

    try {
        const parsed = new URL(nextUrl, window.location.origin);
        const pageParam = Number(parsed.searchParams.get('page'));
        if (Number.isInteger(pageParam) && pageParam > currentPage) {
            return pageParam;
        }
    } catch {
        // Fallback to sequential increment
    }

    return currentPage + 1;
};

const fetchLaravelMedia = async (searchKeyword, typeFilter, signal) => {
    const items = [];
    const visitedPages = new Set();
    let page = 1;

    while (
        page !== null &&
        !visitedPages.has(page) &&
        visitedPages.size < MAX_LARAVEL_PAGES
    ) {
        visitedPages.add(page);
        const endpoint = buildLaravelMediaUrl(page, searchKeyword, typeFilter);

        const result = await apiFetch(endpoint, {
            signal,
            skipAuthRedirect: true,
        });

        const rows = Array.isArray(result?.data) ? result.data : [];
        rows.forEach((media) => {
            if (!media || !media.title) {
                return;
            }
            items.push(mapLaravelMedia(media));
        });

        page = result?.links?.next
            ? extractNextPage(result.links.next, page)
            : null;
    }

    return items;
};

const fetchTvMazeMedia = async (tvMazeQuery, signal) => {
    if (!navigator.onLine) {
        throw new Error('Tidak ada koneksi internet');
    }

    // Tidak menggunakan apiFetch agar JWT tidak pernah dikirim ke TVMaze
    const response = await fetch(
        `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(tvMazeQuery)}`,
        { signal }
    );

    if (!response.ok) {
        throw new Error(`Gagal mengambil data (status ${response.status})`);
    }

    const result = await response.json();

    return (Array.isArray(result) ? result : []).map((item) => {
        const show = item.show;
        const genres = show.genres || [];
        const imageUrl = show.image ? show.image.medium : FALLBACK_IMAGE;
        const score = show.rating && show.rating.average ? show.rating.average : '-';

        return {
            id: show.id,
            source: 'tvmaze',
            title: show.name,
            imageUrl,
            score,
            type: show.type || 'Series',
            aura: getAura(genres),
        };
    });
};

const mergeMediaSources = (laravelItems, tvMazeItems) => {
    const merged = [];
    const seenLaravelIds = new Set();
    const seenTvMazeIds = new Set();
    const laravelTitles = new Set();

    laravelItems.forEach((item) => {
        if (item.id !== undefined && item.id !== null) {
            const key = `laravel:${item.id}`;
            if (seenLaravelIds.has(key)) {
                return;
            }
            seenLaravelIds.add(key);
        }

        const titleKey = normalizeTitle(item.title);
        if (titleKey) {
            laravelTitles.add(titleKey);
        }
        merged.push(item);
    });

    tvMazeItems.forEach((item) => {
        if (item.id !== undefined && item.id !== null) {
            const key = `tvmaze:${item.id}`;
            if (seenTvMazeIds.has(key)) {
                return;
            }
            seenTvMazeIds.add(key);
        }

        const titleKey = normalizeTitle(item.title);
        if (titleKey && laravelTitles.has(titleKey)) {
            return;
        }
        merged.push(item);
    });

    return merged;
};

const updateViewTabStyles = () => {
    if (!tabCatalogBtn || !tabCollectionBtn) {
        return;
    }

    if (activeView === 'catalog') {
        tabCatalogBtn.className = 'bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold';
        tabCollectionBtn.className =
            'bg-gray-200 text-gray-800 px-4 py-2 rounded text-sm font-semibold hover:bg-gray-300';
    } else {
        tabCatalogBtn.className =
            'bg-gray-200 text-gray-800 px-4 py-2 rounded text-sm font-semibold hover:bg-gray-300';
        tabCollectionBtn.className = 'bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold';
    }
};

const fetchMediaAPI = async (rawKeyword = '') => {
    const requestId = ++latestRequestId;

    if (activeController) {
        activeController.abort();
    }
    const controller = new AbortController();
    activeController = controller;

    const trimmedKeyword = String(rawKeyword || '').trim();
    const laravelSearch = trimmedKeyword;
    const tvMazeQuery = trimmedKeyword === '' ? 'anime' : trimmedKeyword;

    loadingMessage.textContent = 'Loading data...';
    errorMessage.textContent = '';

    const [laravelResult, tvMazeResult] = await Promise.allSettled([
        fetchLaravelMedia(laravelSearch, selectedType, controller.signal),
        fetchTvMazeMedia(tvMazeQuery, controller.signal),
    ]);

    if (requestId !== latestRequestId || controller.signal.aborted) {
        return;
    }

    const laravelOk = laravelResult.status === 'fulfilled';
    const tvMazeOk = tvMazeResult.status === 'fulfilled';

    const laravelItems = laravelOk ? laravelResult.value : [];
    const tvMazeItems = tvMazeOk ? tvMazeResult.value : [];

    loadingMessage.textContent = '';

    if (!laravelOk && !tvMazeOk) {
        mediaData = [];
        vibeGrid.innerHTML = '';

        const tvMazeError = tvMazeResult.reason;
        if (!navigator.onLine) {
            errorMessage.textContent =
                'Koneksi internet terputus. Periksa Wi-Fi kamu lalu coba lagi.';
        } else if (tvMazeError instanceof TypeError) {
            errorMessage.textContent =
                'Gagal terhubung ke server. Periksa koneksi internet kamu.';
        } else if (
            tvMazeError &&
            tvMazeError.message === 'Tidak ada koneksi internet'
        ) {
            errorMessage.textContent =
                'Tidak ada koneksi internet. Aktifkan Wi-Fi lalu coba lagi.';
        } else {
            errorMessage.textContent = 'Data gagal dimuat. Coba lagi nanti.';
        }

        return;
    }

    if (!tvMazeOk) {
        errorMessage.textContent = !navigator.onLine
            ? 'Koneksi internet terputus. Menampilkan data katalog lokal FlipPlay.'
            : 'Sebagian data dari TVMaze gagal dimuat. Menampilkan data katalog lokal FlipPlay.';
    } else if (!laravelOk) {
        errorMessage.textContent =
            'Sebagian data dari katalog lokal gagal dimuat. Menampilkan hasil TVMaze.';
    } else {
        errorMessage.textContent = '';
    }

    mediaData = mergeMediaSources(laravelItems, tvMazeItems);
    filterMedia();
};

const loadUserCollection = async () => {
    const requestId = ++latestRequestId;
    if (activeController) {
        activeController.abort();
    }

    activeView = 'collection';
    updateViewTabStyles();
    loadingMessage.textContent = 'Memuat Koleksi Saya...';
    errorMessage.textContent = '';

    try {
        if (!getToken()) {
            setAuthNotice('Silakan masuk terlebih dahulu untuk melihat Koleksi Saya.', 'warning');
            window.location.href = './login.html?reason=unauthorized';
            return;
        }

        const user = await verifySession({ redirectOn401: true });
        if (!user || requestId !== latestRequestId) {
            return;
        }

        const result = await apiFetch(`/users/${user.id}/collection`);
        if (requestId !== latestRequestId) {
            return;
        }

        const rows = Array.isArray(result?.data?.collection) ? result.data.collection : [];
        const mapped = rows.map(mapLaravelMedia);
        collectionIds = new Set(mapped.map((item) => Number(item.id)));
        mediaData = mapped;
        filterMedia();
    } catch (error) {
        if (error.status === 401) {
            return;
        }
        errorMessage.textContent = `Gagal memuat Koleksi Saya: ${error.message}`;
        mediaData = [];
        vibeGrid.innerHTML = '';
    } finally {
        if (requestId === latestRequestId) {
            loadingMessage.textContent = '';
        }
    }
};

const syncUserCollectionIds = async () => {
    const token = getToken();
    if (!token) {
        collectionIds.clear();
        return;
    }

    const user = await verifySession({ redirectOn401: true });
    if (!user?.id) {
        collectionIds.clear();
        return;
    }

    // Tidak menelan 401: biarkan apiFetch memicu handleExpiredSession bila token tidak valid
    const result = await apiFetch(`/users/${user.id}/collection`);
    const list = result?.data?.collection || [];
    collectionIds = new Set(list.map((item) => Number(item.id)));
};

const updateModalCollectionButton = (mediaId) => {
    if (!modalCollectionBtn) {
        return;
    }
    const inCollection = collectionIds.has(Number(mediaId));
    modalCollectionBtn.textContent = inCollection
        ? 'Hapus dari Koleksi'
        : '+ Simpan ke Koleksi';
    modalCollectionBtn.className = inCollection
        ? 'bg-red-600 text-white px-4 py-2 rounded text-sm font-semibold hover:bg-red-700 disabled:opacity-50'
        : 'bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold hover:bg-blue-700 disabled:opacity-50';
};

const openDetailModal = async (mediaId) => {
    if (!detailModal) {
        return;
    }

    errorMessage.textContent = '';
    detailModal.classList.remove('hidden');
    modalTitle.textContent = 'Memuat detail...';
    modalMeta.textContent = '';
    modalDesc.textContent = '';
    modalFileUrl.innerHTML = '';
    modalCoverWrap.innerHTML = '';
    if (modalCollectionBtn) {
        modalCollectionBtn.disabled = true;
    }

    try {
        const result = await apiFetch(`/media/${mediaId}`, { skipAuthRedirect: true });
        const media = result?.data;
        if (!media) {
            throw new Error('Data media tidak ditemukan.');
        }

        activeModalMedia = media;
        modalTitle.textContent = media.title || 'Tanpa Judul';
        modalMeta.innerHTML = `
            <span class="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded">${escapeHtml(media.type || 'media')}</span>
            <span>${escapeHtml(media.genre || '-')}</span>
            <span>•</span>
            <span>${escapeHtml(media.release_year || '-')}</span>
        `;
        modalDesc.textContent =
            media.description || 'Belum ada deskripsi untuk konten ini.';

        const thumbUrl = sanitizeUrl(media.thumbnail_url);
        if (thumbUrl) {
            modalCoverWrap.innerHTML = `<img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(media.title)}" class="w-full max-h-64 object-cover rounded mb-3" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';">`;
            modalFileUrl.innerHTML = `<a href="${escapeHtml(thumbUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 hover:underline font-semibold break-all">Buka URL Cover: ${escapeHtml(thumbUrl)} ↗</a>`;
        } else {
            modalCoverWrap.innerHTML = '';
            modalFileUrl.innerHTML = '<span class="text-xs text-gray-500">Konten ini belum memiliki file cover.</span>';
        }

        updateModalCollectionButton(media.id);
    } catch (error) {
        detailModal.classList.add('hidden');
        errorMessage.textContent = `Gagal memuat detail media: ${error.message}`;
    } finally {
        if (modalCollectionBtn) {
            modalCollectionBtn.disabled = false;
        }
    }
};

const toggleCollection = async (mediaId, buttonEl) => {
    const originalText = buttonEl ? buttonEl.textContent : '';
    if (buttonEl) {
        buttonEl.disabled = true;
        buttonEl.textContent = 'Memproses...';
    }

    try {
        if (!getToken()) {
            setAuthNotice('Silakan masuk terlebih dahulu untuk mengelola Koleksi Saya.', 'warning');
            window.location.href = './login.html?reason=unauthorized';
            return;
        }

        const user = await verifySession({ redirectOn401: true });
        if (!user?.id) {
            return;
        }

        const numericId = Number(mediaId);
        const alreadyInCollection = collectionIds.has(numericId);

        if (alreadyInCollection) {
            await apiFetch(`/users/${user.id}/collection/${numericId}`, {
                method: 'DELETE',
            });
            collectionIds.delete(numericId);
            showToast('Konten dihapus dari Koleksi Saya.', 'info');
        } else {
            await apiFetch(`/users/${user.id}/collection`, {
                method: 'POST',
                body: JSON.stringify({ media_id: numericId }),
            });
            collectionIds.add(numericId);
            showToast('Konten ditambahkan ke Koleksi Saya!', 'success');
        }

        if (activeView === 'collection') {
            await loadUserCollection();
        } else {
            filterMedia();
        }

        if (activeModalMedia && Number(activeModalMedia.id) === numericId) {
            updateModalCollectionButton(numericId);
        }
    } catch (error) {
        if (error.status === 401) {
            return;
        }
        if (error.status === 403) {
            errorMessage.textContent =
                'Akses ditolak (403): Kamu hanya dapat mengubah koleksi milikmu sendiri.';
        } else if (error.status === 409) {
            collectionIds.add(Number(mediaId));
            showToast(error.message, 'warning');
            filterMedia();
        } else {
            errorMessage.textContent = `Gagal memperbarui koleksi: ${error.message}`;
        }
    } finally {
        if (buttonEl) {
            buttonEl.disabled = false;
            if (activeModalMedia && buttonEl === modalCollectionBtn) {
                updateModalCollectionButton(activeModalMedia.id);
            } else {
                buttonEl.textContent = originalText;
            }
        }
    }
};

window.addEventListener('offline', () => {
    errorMessage.textContent =
        'Koneksi internet terputus. Periksa Wi-Fi kamu lalu coba lagi.';
});

window.addEventListener('online', () => {
    errorMessage.textContent = '';
    if (activeView === 'collection') {
        loadUserCollection();
    } else {
        fetchMediaAPI(searchInput.value);
    }
});

searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        if (activeView === 'collection') {
            filterMedia();
        } else {
            fetchMediaAPI(searchInput.value);
        }
    }, 500);
});

// Aura-Based filter
auraButtons.forEach((button) => {
    button.addEventListener('click', () => {
        selectedAura = button.getAttribute('data-aura');

        auraButtons.forEach((btn) => {
            btn.classList.remove('bg-blue-600', 'text-white');
            btn.classList.add('bg-gray-200', 'text-gray-800');
        });

        button.classList.remove('bg-gray-200', 'text-gray-800');
        button.classList.add('bg-blue-600', 'text-white');

        filterMedia();
    });
});

// Type filter
typeButtons.forEach((button) => {
    button.addEventListener('click', () => {
        selectedType = button.getAttribute('data-type') || '';

        typeButtons.forEach((btn) => {
            btn.classList.remove('bg-blue-600', 'text-white');
            btn.classList.add('bg-gray-200', 'text-gray-800');
        });

        button.classList.remove('bg-gray-200', 'text-gray-800');
        button.classList.add('bg-blue-600', 'text-white');

        if (activeView === 'collection') {
            filterMedia();
        } else {
            fetchMediaAPI(searchInput.value);
        }
    });
});

if (tabCatalogBtn) {
    tabCatalogBtn.addEventListener('click', () => {
        activeView = 'catalog';
        updateViewTabStyles();
        fetchMediaAPI(searchInput.value);
    });
}

if (tabCollectionBtn) {
    tabCollectionBtn.addEventListener('click', () => {
        loadUserCollection();
    });
}

vibeGrid.addEventListener('click', (event) => {
    const detailBtn = event.target.closest('.btn-detail');
    if (detailBtn) {
        openDetailModal(detailBtn.dataset.id);
        return;
    }

    const collectionBtn = event.target.closest('.btn-toggle-collection');
    if (collectionBtn) {
        toggleCollection(collectionBtn.dataset.id, collectionBtn);
    }
});

if (modalCollectionBtn) {
    modalCollectionBtn.addEventListener('click', () => {
        if (activeModalMedia) {
            toggleCollection(activeModalMedia.id, modalCollectionBtn);
        }
    });
}

if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
        detailModal.classList.add('hidden');
    });
}

if (detailModal) {
    detailModal.addEventListener('click', (event) => {
        if (event.target === detailModal) {
            detailModal.classList.add('hidden');
        }
    });
}

async function initPage() {
    renderNavigation();

    try {
        await syncUserCollectionIds();
    } catch (error) {
        if (error.status === 401) {
            return;
        }
        if (error.status === 403) {
            clearSessionStorage();
            renderNavigation();
        } else {
            errorMessage.textContent = `Gagal menyinkronkan koleksi: ${error.message}`;
        }
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'collection') {
        await loadUserCollection();
    } else {
        activeView = 'catalog';
        updateViewTabStyles();
        await fetchMediaAPI(searchInput.value);
    }
}

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        initPage();
    }
});

initPage();
