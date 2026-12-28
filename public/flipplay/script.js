const searchInput = document.querySelector("#search-input");
const auraButtons = document.querySelectorAll(".aura-btn");
const vibeGrid = document.querySelector("#vibe-grid");
const loadingMessage = document.querySelector("#loading-message");
const errorMessage = document.querySelector("#error-message");

const FALLBACK_IMAGE = "https://via.placeholder.com/210x295?text=No+Image";
const MAX_LARAVEL_PAGES = 20;

let mediaData = [];
let selectedAura = "All";
let searchTimer;
let latestRequestId = 0;
let activeController = null;

const escapeHtml = (value) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const normalizeTitle = (title) => {
  return String(title || "").trim().toLowerCase().replace(/\s+/g, " ");
};

const normalizeGenres = (genres = []) => {
  if (Array.isArray(genres)) {
    return genres
      .map((genre) => String(genre).trim().toLowerCase())
      .filter(Boolean);
  }

  return String(genres || "")
    .split(/[,/|]+/)
    .flatMap((part) => part.trim().split(/\s+/))
    .map((genre) => genre.trim().toLowerCase())
    .filter(Boolean);
};

const getAura = (genres = []) => {
  const normalized = normalizeGenres(genres);

  if (
    normalized.includes("drama") ||
    normalized.includes("suspense") ||
    normalized.includes("romance")
  ) {
    return "Melancholy";
  } else if (
    normalized.includes("action") ||
    normalized.includes("anime") ||
    normalized.includes("adventure")
  ) {
    return "High Energy";
  } else {
    return "Binge Mode";
  }
};

const renderMedia = (list) => {
  if (list.length === 0) {
    vibeGrid.innerHTML = `<p class="text-gray-600 text-center col-span-full">Tidak ada tayangan yang ditemukan.</p>`;
    return;
  }

  vibeGrid.innerHTML = list
    .map((item) => {
      const { title, imageUrl, score, aura, type } = item;
      const safeTitle = escapeHtml(title);
      const safeImageUrl = escapeHtml(imageUrl || FALLBACK_IMAGE);
      const safeAura = escapeHtml(aura);
      const safeType = escapeHtml(type || "Series");
      const safeScore = escapeHtml(score ?? "-");

      return `
        <article class="bg-white p-4 rounded shadow flex flex-col justify-between border border-gray-200">
          <div>
            <img src="${safeImageUrl}" alt="${safeTitle}" class="w-full h-52 object-cover rounded mb-4">
            <div class="flex gap-2 mb-2">
              <span class="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">
                ${safeAura}
              </span>
              <span class="bg-gray-200 text-gray-800 text-xs font-semibold px-2 py-1 rounded">
                ${safeType}
              </span>
            </div>
            <h3 class="text-lg font-bold mb-1">${safeTitle}</h3>
          </div>
          <div class="mt-2 pt-2 border-t text-gray-600 text-sm flex justify-between">
            <span>⭐ Skor: ${safeScore}</span>
            <span>🎬 Tayangan</span>
          </div>
        </article>
      `;
    })
    .join("");
};

const filterMedia = () => {
  const filtered = mediaData.filter((item) => {
    return selectedAura === "All" || item.aura === selectedAura;
  });
  renderMedia(filtered);
};

const buildLaravelMediaUrl = (page, searchKeyword) => {
  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (searchKeyword) {
    params.set("search", searchKeyword);
  }
  const queryString = params.toString();
  return queryString ? `/api/media?${queryString}` : "/api/media";
};

const extractNextPage = (nextUrl, currentPage) => {
  if (!nextUrl) {
    return null;
  }

  try {
    const parsed = new URL(nextUrl, window.location.origin);
    const pageParam = Number(parsed.searchParams.get("page"));
    if (Number.isInteger(pageParam) && pageParam > currentPage) {
      return pageParam;
    }
  } catch {
    // Fallback to sequential page increment
  }

  return currentPage + 1;
};

const fetchLaravelMedia = async (searchKeyword, signal) => {
  const items = [];
  const visitedPages = new Set();
  let page = 1;

  while (
    page !== null &&
    !visitedPages.has(page) &&
    visitedPages.size < MAX_LARAVEL_PAGES
  ) {
    visitedPages.add(page);
    const url = buildLaravelMediaUrl(page, searchKeyword);

    const response = await fetch(url, {
      signal,
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Gagal mengambil data Laravel (status ${response.status})`);
    }

    const result = await response.json();
    const rows = Array.isArray(result?.data) ? result.data : [];

    rows.forEach((media) => {
      if (!media || !media.title) {
        return;
      }

      items.push({
        id: media.id,
        source: "laravel",
        title: media.title,
        imageUrl: FALLBACK_IMAGE,
        score: "-",
        type: media.type || "Series",
        aura: getAura(media.genre || ""),
      });
    });

    page = result?.links?.next
      ? extractNextPage(result.links.next, page)
      : null;
  }

  return items;
};

const fetchTvMazeMedia = async (tvMazeQuery, signal) => {
  if (!navigator.onLine) {
    throw new Error("Tidak ada koneksi internet");
  }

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

    const imageUrl = show.image
      ? show.image.medium
      : FALLBACK_IMAGE;

    const score =
      show.rating && show.rating.average
        ? show.rating.average
        : "-";

    return {
      id: show.id,
      source: "tvmaze",
      title: show.name,
      imageUrl: imageUrl,
      score: score,
      type: show.type || "Series",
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

const fetchMediaAPI = async (rawKeyword = "") => {
  const requestId = ++latestRequestId;

  if (activeController) {
    activeController.abort();
  }
  const controller = new AbortController();
  activeController = controller;

  const trimmedKeyword = String(rawKeyword || "").trim();
  const laravelSearch = trimmedKeyword;
  const tvMazeQuery = trimmedKeyword === "" ? "anime" : trimmedKeyword;

  loadingMessage.textContent = "Loading data...";
  errorMessage.textContent = "";

  const [laravelResult, tvMazeResult] = await Promise.allSettled([
    fetchLaravelMedia(laravelSearch, controller.signal),
    fetchTvMazeMedia(tvMazeQuery, controller.signal),
  ]);

  if (requestId !== latestRequestId || controller.signal.aborted) {
    return;
  }

  const laravelOk = laravelResult.status === "fulfilled";
  const tvMazeOk = tvMazeResult.status === "fulfilled";

  const laravelItems = laravelOk ? laravelResult.value : [];
  const tvMazeItems = tvMazeOk ? tvMazeResult.value : [];

  loadingMessage.textContent = "";

  if (!laravelOk && !tvMazeOk) {
    mediaData = [];
    vibeGrid.innerHTML = "";

    const tvMazeError = tvMazeResult.reason;
    if (!navigator.onLine) {
      errorMessage.textContent =
        "Koneksi internet terputus. Periksa Wi-Fi kamu lalu coba lagi.";
    } else if (tvMazeError instanceof TypeError) {
      errorMessage.textContent =
        "Gagal terhubung ke server. Periksa koneksi internet kamu.";
    } else if (
      tvMazeError &&
      tvMazeError.message === "Tidak ada koneksi internet"
    ) {
      errorMessage.textContent =
        "Tidak ada koneksi internet. Aktifkan Wi-Fi lalu coba lagi.";
    } else {
      errorMessage.textContent =
        "Data gagal dimuat. Coba lagi nanti.";
    }

    console.error("Terjadi error Fetch:", {
      laravel: laravelResult.reason?.message,
      tvmaze: tvMazeResult.reason?.message,
    });
    return;
  }

  if (!tvMazeOk) {
    errorMessage.textContent = !navigator.onLine
      ? "Koneksi internet terputus. Menampilkan data katalog lokal FlipPlay."
      : "Sebagian data dari TVMaze gagal dimuat. Menampilkan data katalog lokal FlipPlay.";
    console.error("Terjadi error Fetch TVMaze:", tvMazeResult.reason?.message);
  } else if (!laravelOk) {
    errorMessage.textContent =
      "Sebagian data dari katalog lokal gagal dimuat. Menampilkan hasil TVMaze.";
    console.error("Terjadi error Fetch Laravel:", laravelResult.reason?.message);
  } else {
    errorMessage.textContent = "";
  }

  mediaData = mergeMediaSources(laravelItems, tvMazeItems);
  filterMedia();
};

window.addEventListener("offline", () => {
  errorMessage.textContent =
    "Koneksi internet terputus. Periksa Wi-Fi kamu lalu coba lagi.";
});

window.addEventListener("online", () => {
  errorMessage.textContent = "";
  fetchMediaAPI(searchInput.value);
});

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    fetchMediaAPI(searchInput.value);
  }, 500);
});

// 8. Event Handling 2: Aura-Based
auraButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedAura = button.getAttribute("data-aura");

    auraButtons.forEach((btn) => {
      btn.classList.remove("bg-blue-600", "text-white");
      btn.classList.add("bg-gray-200", "text-gray-800");
    });

    button.classList.remove("bg-gray-200", "text-gray-800");
    button.classList.add("bg-blue-600", "text-white");

    filterMedia();
  });
});

// Jalankan fetch API saat halaman pertama kali dibuka
fetchMediaAPI("");
