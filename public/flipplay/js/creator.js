import {
    apiFetch,
    clearFieldErrors,
    escapeHtml,
    sanitizeUrl,
    showFieldErrors,
    showToast,
} from './api.js';
import { getToken, renderNavigation, saveSession, setAuthNotice } from './auth.js';

const guardLoadingEl = document.getElementById('studio-guard-loading');
const mainEl = document.getElementById('studio-main');

const ALERT_CLASSES = {
    info: 'bg-blue-50 border border-blue-200 text-blue-800',
    success: 'bg-green-50 border border-green-200 text-green-800',
    warning: 'bg-yellow-50 border border-yellow-300 text-yellow-800',
    error: 'bg-red-50 border border-red-200 text-red-700',
};

async function verifyAndInitStudio() {
    const token = getToken();
    if (!token) {
        setAuthNotice(
            'Silakan login terlebih dahulu sebagai creator untuk membuka Creator Studio.',
            'warning'
        );
        window.location.replace('./login.html?reason=unauthorized');
        return;
    }

    try {
        const result = await apiFetch('/me');
        const user = result?.user;

        if (!user || user.role !== 'creator') {
            if (user) {
                saveSession(token, user);
            }
            setAuthNotice(
                'Akses ditolak (403): Halaman Creator Studio hanya dapat diakses oleh akun dengan role creator.',
                'error'
            );
            window.location.replace('./login.html?reason=forbidden');
            return;
        }

        saveSession(token, user);
        if (guardLoadingEl) {
            guardLoadingEl.classList.add('hidden');
        }
        mainEl.classList.remove('hidden');
        renderNavigation();
        initCreatorStudio();
    } catch (error) {
        if (error.status !== 401) {
            if (guardLoadingEl) {
                guardLoadingEl.textContent = `Gagal memverifikasi sesi creator: ${error.message}`;
                guardLoadingEl.className = 'max-w-6xl mx-auto px-6 py-12 text-center text-red-600 font-semibold';
            }
        }
    }
}

function initCreatorStudio() {
    const alertEl = document.getElementById('studio-alert');
    const form = document.getElementById('media-form');
    const formHeading = document.getElementById('form-heading');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const editingIdInput = document.getElementById('editing-media-id');
    const titleInput = document.getElementById('title');
    const typeInput = document.getElementById('type');
    const genreInput = document.getElementById('genre');
    const releaseYearInput = document.getElementById('release_year');
    const descriptionInput = document.getElementById('description');
    const thumbnailInput = document.getElementById('thumbnail');
    const previewEl = document.getElementById('upload-preview');
    const submitBtn = document.getElementById('media-submit-btn');

    const listEl = document.getElementById('studio-media-list');
    const loadingEl = document.getElementById('studio-loading');
    const emptyEl = document.getElementById('studio-empty');
    const paginationEl = document.getElementById('studio-pagination');
    const totalCountEl = document.getElementById('studio-total-count');
    const refreshBtn = document.getElementById('studio-refresh-btn');
    const searchForm = document.getElementById('studio-search-form');
    const searchInput = document.getElementById('studio-search-input');

    const state = {
        page: 1,
        search: '',
        items: [],
        previewObjectUrl: null,
    };

    function showAlert(message, type = 'info') {
        if (!message) {
            alertEl.className = 'hidden mb-6 p-3 rounded text-sm font-semibold';
            alertEl.textContent = '';
            return;
        }

        const style = ALERT_CLASSES[type] || ALERT_CLASSES.info;
        alertEl.className = `${style} mb-6 p-3 rounded text-sm font-semibold`;
        alertEl.textContent = message;
    }

    function setPreviewFromUrl(url) {
        if (state.previewObjectUrl) {
            URL.revokeObjectURL(state.previewObjectUrl);
            state.previewObjectUrl = null;
        }

        const safeUrl = sanitizeUrl(url);
        if (safeUrl) {
            previewEl.innerHTML = `<img src="${escapeHtml(safeUrl)}" alt="Preview Cover" class="w-full h-44 object-cover rounded">`;
        } else {
            previewEl.innerHTML = '<span class="text-xs text-gray-500">Belum ada gambar dipilih</span>';
        }
    }

    function removeCustomTypeOptions() {
        typeInput.querySelectorAll('option[data-custom="true"]').forEach((opt) => opt.remove());
    }

    function selectMediaTypeValue(rawType) {
        removeCustomTypeOptions();
        const value = String(rawType || '').trim();
        if (!value) {
            typeInput.value = '';
            return;
        }

        const exactMatch = Array.from(typeInput.options).find((opt) => opt.value === value);
        if (exactMatch) {
            typeInput.value = exactMatch.value;
            return;
        }

        const caseMatch = Array.from(typeInput.options).find(
            (opt) => opt.value.toLowerCase() === value.toLowerCase()
        );
        if (caseMatch && value === caseMatch.value.toLowerCase()) {
            typeInput.value = caseMatch.value;
            return;
        }

        // Pertahankan nilai tipe lama (misal "Movie" atau tipe kustom) agar tidak hilang saat edit
        const customOpt = document.createElement('option');
        customOpt.value = value;
        customOpt.textContent = value;
        customOpt.dataset.custom = 'true';
        typeInput.appendChild(customOpt);
        typeInput.value = value;
    }

    function resetFormToCreateMode() {
        form.reset();
        removeCustomTypeOptions();
        clearFieldErrors(form);
        editingIdInput.value = '';
        formHeading.textContent = 'Tambah Konten Baru';
        submitBtn.textContent = 'Simpan Konten';
        cancelEditBtn.classList.add('hidden');
        setPreviewFromUrl(null);
    }

    function enterEditMode(media) {
        clearFieldErrors(form);
        showAlert('');
        editingIdInput.value = String(media.id);
        titleInput.value = media.title || '';
        selectMediaTypeValue(media.type);
        genreInput.value = media.genre || '';
        releaseYearInput.value = media.release_year ?? '';
        descriptionInput.value = media.description || '';
        thumbnailInput.value = '';

        formHeading.textContent = `Edit Konten #${media.id}`;
        submitBtn.textContent = 'Perbarui Konten';
        cancelEditBtn.classList.remove('hidden');
        setPreviewFromUrl(media.thumbnail_url);

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    thumbnailInput.addEventListener('change', () => {
        const file = thumbnailInput.files?.[0];
        if (!file) {
            if (!editingIdInput.value) {
                setPreviewFromUrl(null);
            }
            return;
        }

        if (state.previewObjectUrl) {
            URL.revokeObjectURL(state.previewObjectUrl);
        }

        state.previewObjectUrl = URL.createObjectURL(file);
        previewEl.innerHTML = `<img src="${state.previewObjectUrl}" alt="Preview Upload" class="w-full h-44 object-cover rounded">`;
    });

    cancelEditBtn.addEventListener('click', () => {
        resetFormToCreateMode();
    });

    function renderStudioList(items) {
        listEl.innerHTML = '';

        if (!items || items.length === 0) {
            emptyEl.classList.remove('hidden');
            return;
        }

        emptyEl.classList.add('hidden');

        listEl.innerHTML = items
            .map((media) => {
                const safeTitle = escapeHtml(media.title);
                const safeType = escapeHtml(media.type || 'media');
                const safeGenre = escapeHtml(media.genre || '-');
                const safeYear = escapeHtml(media.release_year || '-');
                const thumbUrl = sanitizeUrl(media.thumbnail_url);

                const thumbHtml = thumbUrl
                    ? `<img class="w-16 h-20 object-cover rounded border border-gray-200 flex-shrink-0" src="${escapeHtml(thumbUrl)}" alt="${safeTitle}" loading="lazy">`
                    : `<div class="w-16 h-20 bg-gray-100 border border-gray-200 rounded flex items-center justify-center text-xs text-gray-500 text-center flex-shrink-0">No Cover</div>`;

                const fileLinkHtml = thumbUrl
                    ? `<a class="text-xs text-blue-600 hover:underline font-semibold break-all inline-block" href="${escapeHtml(thumbUrl)}" target="_blank" rel="noopener noreferrer">Buka URL Cover ↗</a>`
                    : `<span class="text-xs text-gray-500">Belum ada cover</span>`;

                return `
                    <article class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-gray-200 rounded bg-white min-w-0">
                        <div class="flex items-start gap-3 min-w-0 flex-1">
                            ${thumbHtml}
                            <div class="min-w-0 flex-1">
                                <h3 class="font-bold text-gray-800 truncate">${safeTitle}</h3>
                                <p class="text-xs text-gray-600 mb-1 break-words">${safeType.toUpperCase()} • ${safeGenre} • ${safeYear}</p>
                                ${fileLinkHtml}
                            </div>
                        </div>
                        <div class="flex gap-2 flex-shrink-0">
                            <button type="button" class="btn-edit bg-gray-200 text-gray-800 px-3 py-1.5 rounded text-xs font-semibold hover:bg-gray-300 disabled:opacity-50" data-id="${Number(media.id)}">
                                Edit
                            </button>
                            <button type="button" class="btn-delete bg-red-600 text-white px-3 py-1.5 rounded text-xs font-semibold hover:bg-red-700 disabled:opacity-50" data-id="${Number(media.id)}">
                                Hapus
                            </button>
                        </div>
                    </article>
                `;
            })
            .join('');
    }

    function renderStudioPagination(meta) {
        paginationEl.innerHTML = '';
        if (!meta || meta.last_page <= 1) {
            return;
        }

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'bg-gray-200 text-gray-800 px-3 py-1.5 rounded text-xs font-semibold hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed';
        prevBtn.textContent = '← Sebelumnya';
        prevBtn.disabled = meta.current_page <= 1;
        prevBtn.addEventListener('click', () => loadStudioMedia(meta.current_page - 1));

        const info = document.createElement('span');
        info.className = 'text-xs text-gray-600 font-semibold';
        info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'bg-gray-200 text-gray-800 px-3 py-1.5 rounded text-xs font-semibold hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed';
        nextBtn.textContent = 'Berikutnya →';
        nextBtn.disabled = meta.current_page >= meta.last_page;
        nextBtn.addEventListener('click', () => loadStudioMedia(meta.current_page + 1));

        paginationEl.append(prevBtn, info, nextBtn);
    }

    async function loadStudioMedia(page = 1) {
        state.page = page;
        loadingEl.classList.remove('hidden');
        listEl.innerHTML = '';
        emptyEl.classList.add('hidden');
        paginationEl.innerHTML = '';

        const params = new URLSearchParams();
        params.set('page', String(page));
        if (state.search) {
            params.set('search', state.search);
        }

        try {
            const result = await apiFetch(`/media?${params.toString()}`, { skipAuthRedirect: true });
            state.items = result.data || [];
            totalCountEl.textContent = String(result.meta?.total ?? state.items.length);
            renderStudioList(state.items);
            renderStudioPagination(result.meta);
        } catch (error) {
            showAlert(`Gagal memuat daftar konten: ${error.message}`, 'error');
        } finally {
            loadingEl.classList.add('hidden');
        }
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearFieldErrors(form);
        showAlert('');

        const editingId = editingIdInput.value.trim();
        const isEditing = Boolean(editingId);

        submitBtn.disabled = true;
        submitBtn.textContent = isEditing ? 'Memperbarui konten...' : 'Mengunggah konten...';

        try {
            const formData = new FormData(form);

            const selectedFile = thumbnailInput.files?.[0];
            if (!selectedFile) {
                formData.delete('thumbnail');
            }

            if (String(formData.get('release_year') || '').trim() === '') {
                formData.delete('release_year');
            }

            let endpoint = '/creator/media';
            if (isEditing) {
                endpoint = `/creator/media/${editingId}`;
                formData.append('_method', 'PATCH');
            }

            await apiFetch(endpoint, {
                method: 'POST',
                body: formData,
            });

            showToast(
                isEditing ? 'Konten berhasil diperbarui!' : 'Konten baru berhasil diunggah!',
                'success'
            );
            showAlert(
                isEditing
                    ? 'Perubahan konten berhasil disimpan.'
                    : 'Konten baru berhasil ditambahkan dan kini tampil di katalog FlipPlay.',
                'success'
            );

            resetFormToCreateMode();
            await loadStudioMedia(1);
        } catch (error) {
            if (error.status === 401) {
                return;
            }

            if (error.status === 422 && error.body?.errors) {
                showFieldErrors(form, error.body.errors);
                showAlert('Validasi gagal (422). Perbaiki kolom yang ditandai merah.', 'error');
            } else if (error.status === 403) {
                showAlert('Akses ditolak (403): Kamu tidak memiliki izin creator untuk aksi ini.', 'error');
            } else {
                showAlert(`Gagal menyimpan konten: ${error.message}`, 'error');
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = editingIdInput.value ? 'Perbarui Konten' : 'Simpan Konten';
        }
    });

    async function deleteMedia(mediaId, buttonEl) {
        const target = state.items.find((item) => Number(item.id) === Number(mediaId));
        const label = target ? `"${target.title}"` : `#${mediaId}`;
        const confirmed = window.confirm(
            `Yakin ingin menghapus konten ${label}? Tindakan ini tidak dapat dibatalkan.`
        );

        if (!confirmed) {
            return;
        }

        const originalText = buttonEl.textContent;
        buttonEl.disabled = true;
        buttonEl.textContent = 'Menghapus...';
        showAlert('');

        try {
            await apiFetch(`/creator/media/${mediaId}`, {
                method: 'DELETE',
            });

            if (editingIdInput.value === String(mediaId)) {
                resetFormToCreateMode();
            }

            showToast('Konten berhasil dihapus.', 'success');
            showAlert(`Konten ${label} berhasil dihapus dari FlipPlay.`, 'success');
            await loadStudioMedia(state.page);
        } catch (error) {
            if (error.status === 401) {
                return;
            }

            if (error.status === 403) {
                showAlert('Akses ditolak (403): Kamu tidak memiliki izin untuk menghapus konten.', 'error');
            } else if (error.status === 404) {
                showAlert('Konten tidak ditemukan (404), kemungkinan sudah dihapus sebelumnya.', 'warning');
                await loadStudioMedia(state.page);
            } else {
                showAlert(`Gagal menghapus konten: ${error.message}`, 'error');
            }
        } finally {
            buttonEl.disabled = false;
            buttonEl.textContent = originalText;
        }
    }

    listEl.addEventListener('click', (event) => {
        const editBtn = event.target.closest('.btn-edit');
        if (editBtn) {
            const media = state.items.find((item) => Number(item.id) === Number(editBtn.dataset.id));
            if (media) {
                enterEditMode(media);
            }
            return;
        }

        const deleteBtn = event.target.closest('.btn-delete');
        if (deleteBtn) {
            deleteMedia(deleteBtn.dataset.id, deleteBtn);
        }
    });

    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        state.search = searchInput.value.trim();
        loadStudioMedia(1);
    });

    refreshBtn.addEventListener('click', () => loadStudioMedia(state.page));

    loadStudioMedia(1);
}

verifyAndInitStudio();
