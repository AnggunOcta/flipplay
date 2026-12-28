import { escapeHtml, sanitizeUrl } from './api.js';

export const FALLBACK_IMAGE = 'https://via.placeholder.com/210x295?text=No+Image';

export function normalizeTitle(title) {
    return String(title || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeGenres(genres = []) {
    if (Array.isArray(genres)) {
        return genres
            .map((genre) => String(genre).trim().toLowerCase())
            .filter(Boolean);
    }

    return String(genres || '')
        .split(/[,/|]+/)
        .flatMap((part) => part.trim().split(/\s+/))
        .map((genre) => genre.trim().toLowerCase())
        .filter(Boolean);
}

export function getAura(genres = []) {
    const normalized = normalizeGenres(genres);

    if (
        normalized.includes('drama') ||
        normalized.includes('suspense') ||
        normalized.includes('romance')
    ) {
        return 'Melancholy';
    } else if (
        normalized.includes('action') ||
        normalized.includes('anime') ||
        normalized.includes('adventure')
    ) {
        return 'High Energy';
    } else {
        return 'Binge Mode';
    }
}

export function mapLaravelMedia(media) {
    const safeCover = sanitizeUrl(media?.thumbnail_url);

    return {
        id: media.id,
        source: 'laravel',
        title: media.title,
        imageUrl: safeCover || FALLBACK_IMAGE,
        score: '-',
        type: media.type || 'Series',
        genre: media.genre || '',
        release_year: media.release_year || null,
        description: media.description || '',
        thumbnail_url: safeCover,
        aura: getAura(media.genre || ''),
    };
}

/**
 * Renderer kartu bersama untuk The Vibe Grid dan Konten Terbaru di Home.
 */
export function renderMediaCards(container, list, options = {}) {
    const {
        showLaravelActions = false,
        collectionIds = new Set(),
        emptyText = 'Tidak ada tayangan yang ditemukan.',
    } = options;

    if (!container) {
        return;
    }

    if (!list || list.length === 0) {
        container.innerHTML = `<p class="text-gray-600 text-center col-span-full">${escapeHtml(emptyText)}</p>`;
        return;
    }

    container.innerHTML = list
        .map((item) => {
            const { id, source, title, imageUrl, score, aura, type } = item;
            const safeTitle = escapeHtml(title);
            const safeImageUrl = escapeHtml(sanitizeUrl(imageUrl) || FALLBACK_IMAGE);
            const safeAura = escapeHtml(aura);
            const safeType = escapeHtml(type || 'Series');
            const safeScore = escapeHtml(score ?? '-');
            const isLaravel = source === 'laravel' && id !== undefined && id !== null;
            const inCollection = isLaravel && collectionIds.has(Number(id));

            const actionsHtml =
                showLaravelActions && isLaravel
                    ? `
                    <div class="mt-3 flex gap-2">
                        <button
                            type="button"
                            class="btn-detail flex-1 bg-gray-200 text-gray-800 text-xs font-semibold px-2 py-1.5 rounded hover:bg-gray-300 disabled:opacity-50"
                            data-id="${Number(id)}"
                        >
                            Detail
                        </button>
                        <button
                            type="button"
                            class="btn-toggle-collection flex-1 ${
                                inCollection
                                    ? 'bg-green-600 text-white hover:bg-green-700'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                            } text-xs font-semibold px-2 py-1.5 rounded disabled:opacity-50"
                            data-id="${Number(id)}"
                        >
                            ${inCollection ? '✓ Di Koleksi' : '+ Koleksi'}
                        </button>
                    </div>
                `
                    : '';

            return `
                <article class="bg-white p-4 rounded shadow flex flex-col justify-between border border-gray-200 min-w-0">
                    <div class="min-w-0">
                        <img
                            src="${safeImageUrl}"
                            alt="${safeTitle}"
                            class="w-full h-52 object-cover rounded mb-4"
                            onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';"
                        >
                        <div class="flex flex-wrap gap-2 mb-2">
                            <span class="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">
                                ${safeAura}
                            </span>
                            <span class="bg-gray-200 text-gray-800 text-xs font-semibold px-2 py-1 rounded">
                                ${safeType}
                            </span>
                        </div>
                        <h3 class="text-lg font-bold mb-1 break-words">${safeTitle}</h3>
                    </div>
                    <div>
                        <div class="mt-2 pt-2 border-t text-gray-600 text-sm flex justify-between">
                            <span>⭐ Skor: ${safeScore}</span>
                            <span>🎬 Tayangan</span>
                        </div>
                        ${actionsHtml}
                    </div>
                </article>
            `;
        })
        .join('');
}
