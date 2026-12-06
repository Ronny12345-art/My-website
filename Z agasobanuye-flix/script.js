let currentFilter = { genre: "all", narrator: "all", type: "all" };
let currentSearch = "";
let currentPage = 1;
const moviesPerPage = 24;

// Custom order for Abasobanuzi (you decide the order)
const narratorOrder = [
  "YANGA THE ONE",
  "Sankara",
  "Rocky",
  "Giti",
  "Gaheza",
  "Perfect",
  "Master P",
  "Savimbi",
  "Pk",
  "Skov",
  "Mungeli",
  "Saga",
  "Didier"
];

function highlight(text, query) {
  if (!query) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, "gi");
  return text.replace(regex, '<mark>$1</mark>');
}

function getFilteredMovies() {
  let filtered = [...movies];

  // Type filter still applies
  if (currentFilter.type !== "all") {
    filtered = filtered.filter(m => m.type === currentFilter.type);
  }

  // Only apply Genre & Narrator filters when there is NO search
  if (!currentSearch) {
    if (currentFilter.genre !== "all") {
      filtered = filtered.filter(m => (m.genre || "").toLowerCase() === currentFilter.genre.toLowerCase());
    }
    if (currentFilter.narrator !== "all") {
      filtered = filtered.filter(m => (m.narrator || "").toLowerCase() === currentFilter.narrator.toLowerCase());
    }
  }

  // Search always works on the full list (or filtered by type only)
  if (currentSearch) {
    const q = currentSearch.toLowerCase();
    filtered = filtered.filter(m =>
      m.title.toLowerCase().includes(q) ||
      (m.narrator || "").toLowerCase().includes(q) ||
      (m.genre || "").toLowerCase().includes(q)
    );
  }

  return filtered;
}

function renderMovies(list = null, append = false) {
  const grid = document.getElementById("moviesGrid");
  const filtered = list || getFilteredMovies();

  if (!append) {
    grid.innerHTML = "";
    currentPage = 1;
  }

  const start = (currentPage - 1) * moviesPerPage;
  const end = start + moviesPerPage;
  const pageItems = filtered.slice(start, end);

  document.getElementById("totalCount").textContent = filtered.length + " titles";

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#777;padding:3rem 0;">No results found</p>`;
    document.getElementById("loadMoreBtn")?.remove();
    return;
  }

  pageItems.forEach(item => {
    const card = document.createElement("div");
    card.className = "movie-card";
    card.innerHTML = `
      <img src="${item.thumbnail}" alt="${item.title}" loading="lazy">
      <span class="type-badge">${item.type === "series" ? "Series" : "Movie"}</span>
      <div class="play-overlay"><i class="fas fa-play"></i></div>
      <div class="movie-info">
        <h3>${highlight(item.title, currentSearch)}</h3>
        <div class="movie-meta">
          <span>${item.genre || ""}</span>
          <span>${item.narrator || ""}</span>
        </div>
      </div>
    `;
    card.onclick = () => openPlayer(item);
    grid.appendChild(card);
  });

  // Load More button
  let loadMoreBtn = document.getElementById("loadMoreBtn");
  if (end < filtered.length) {
    if (!loadMoreBtn) {
      loadMoreBtn = document.createElement("button");
      loadMoreBtn.id = "loadMoreBtn";
      loadMoreBtn.textContent = "Load More";
      loadMoreBtn.style.cssText = `
        grid-column: 1 / -1;
        margin: 2rem auto;
        padding: 14px 40px;
        background: var(--accent);
        color: white;
        border: none;
        border-radius: 8px;
        font-size: 1rem;
        font-weight: 600;
        cursor: pointer;
        display: block;
      `;
      loadMoreBtn.onclick = () => {
        currentPage++;
        renderMovies(null, true);
      };
      grid.parentNode.appendChild(loadMoreBtn);
    }
  } else {
    loadMoreBtn?.remove();
  }
}

function applyFilters() {
  currentPage = 1;
  renderMovies();
}

function buildFilters() {
  const genreBox = document.getElementById("genreBtns");
  const narrBox = document.getElementById("narratorBtns");

  genreBox.innerHTML = "";
  narrBox.innerHTML = "";

  // Genres
  const genres = [...new Set(movies.map(m => (m.genre || "").trim()).filter(Boolean))].sort();

  const allGenreBtn = document.createElement("button");
  allGenreBtn.className = "filter-btn active";
  allGenreBtn.dataset.type = "genre";
  allGenreBtn.dataset.value = "all";
  allGenreBtn.textContent = "All";
  genreBox.appendChild(allGenreBtn);

  genres.forEach(g => {
    const btn = document.createElement("button");
    btn.className = "filter-btn";
    btn.dataset.type = "genre";
    btn.dataset.value = g;
    btn.textContent = g;
    genreBox.appendChild(btn);
  });

  // Narrators with custom order
  const allNarrBtn = document.createElement("button");
  allNarrBtn.className = "filter-btn active";
  allNarrBtn.dataset.type = "narrator";
  allNarrBtn.dataset.value = "all";
  allNarrBtn.textContent = "All";
  narrBox.appendChild(allNarrBtn);

  // First add narrators in your preferred order
  narratorOrder.forEach(n => {
    if (movies.some(m => (m.narrator || "").toLowerCase() === n.toLowerCase())) {
      const btn = document.createElement("button");
      btn.className = "filter-btn";
      btn.dataset.type = "narrator";
      btn.dataset.value = n;
      btn.textContent = n;
      narrBox.appendChild(btn);
    }
  });

  // Then add any remaining narrators that were not in the list
  const remaining = [...new Set(movies.map(m => m.narrator).filter(Boolean))]
    .filter(n => !narratorOrder.some(o => o.toLowerCase() === n.toLowerCase()));

  remaining.forEach(n => {
    const btn = document.createElement("button");
    btn.className = "filter-btn";
    btn.dataset.type = "narrator";
    btn.dataset.value = n;
    btn.textContent = n;
    narrBox.appendChild(btn);
  });

  // Click events
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.type;
      const value = btn.dataset.value;

      document.querySelectorAll(`.filter-btn[data-type="${type}"]`).forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      currentFilter[type] = value;
      applyFilters();
    });
  });
}

function openPlayer(item) {
  // Update URL so the movie has its own link
  const slug = encodeURIComponent(item.title.toLowerCase().replace(/\s+/g, "-"));
  history.replaceState(null, "", `?watch=${slug}`);

  document.getElementById("modalTitle").textContent = item.title;
  const frame = document.getElementById("playerFrame");
  const epContainer = document.getElementById("episodesContainer");
  const videoWrapper = document.querySelector(".video-wrapper");

  const oldDownload = document.getElementById("downloadArea");
  if (oldDownload) oldDownload.remove();

  epContainer.innerHTML = "";
  epContainer.style.display = "none";
  frame.style.display = "block";
  frame.src = "";

  function isDownloadLink(url) {
    if (!url) return false;
    return url.includes("mediafire.com") || url.includes("mega.nz");
  }

  function showDownloadScreen(url, titleText) {
    frame.style.display = "none";
    const downloadArea = document.createElement("div");
    downloadArea.id = "downloadArea";
    downloadArea.style.cssText = `
      position: absolute;
      top: 0; left: 0; width: 100%; height: 100%;
      background: #111;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; color: #fff; padding: 20px; z-index: 5;
    `;
    downloadArea.innerHTML = `
      <div style="font-size: 3rem; margin-bottom: 20px;">⬇️</div>
      <h3 style="margin-bottom: 12px; font-size: 1.5rem;">${titleText}</h3>
      <p style="margin-bottom: 30px; color: #aaa; font-size: 1.05rem; max-width: 400px;">
        This video is not available for streaming.<br>
        Click the button below to download and watch offline.
      </p>
      <a href="${url}" target="_blank" rel="noopener"
         style="background:#e74c3c;color:white;text-decoration:none;padding:16px 36px;border-radius:10px;font-size:1.1rem;font-weight:600;display:inline-flex;align-items:center;gap:10px;">
        <i class="fas fa-download"></i> Download Now
      </a>
    `;
    videoWrapper.appendChild(downloadArea);
  }

  if (item.type === "series" && item.seasons && item.seasons.length > 0) {
    epContainer.style.display = "block";
    item.seasons.forEach(season => {
      const seasonTitle = document.createElement("div");
      seasonTitle.className = "season-title";
      seasonTitle.textContent = "Season " + season.season;
      epContainer.appendChild(seasonTitle);

      const epGrid = document.createElement("div");
      epGrid.className = "episodes-grid";

      season.episodes.forEach((ep, index) => {
        const btn = document.createElement("button");
        btn.className = "ep-btn";
        btn.textContent = ep.title || ("Episode " + (index + 1));
        btn.onclick = () => {
          document.querySelectorAll(".ep-btn").forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          const old = document.getElementById("downloadArea");
          if (old) old.remove();
          if (isDownloadLink(ep.embed)) {
            showDownloadScreen(ep.embed, "Episode not available for streaming");
          } else {
            frame.style.display = "block";
            frame.src = ep.embed + (ep.embed.includes("?") ? "&" : "?") + "autoplay=1";
          }
        };
        epGrid.appendChild(btn);
      });
      epContainer.appendChild(epGrid);
    });

    const firstEp = item.seasons[0].episodes[0];
    if (firstEp) {
      if (isDownloadLink(firstEp.embed)) {
        showDownloadScreen(firstEp.embed, "Episode not available for streaming");
      } else {
        frame.src = firstEp.embed + (firstEp.embed.includes("?") ? "&" : "?") + "autoplay=1";
      }
      const firstBtn = epContainer.querySelector(".ep-btn");
      if (firstBtn) firstBtn.classList.add("active");
    }
  }
  else if (item.parts && item.parts.length > 0) {
    epContainer.style.display = "block";
    const seasonTitle = document.createElement("div");
    seasonTitle.className = "season-title";
    seasonTitle.textContent = "Parts";
    epContainer.appendChild(seasonTitle);

    const epGrid = document.createElement("div");
    epGrid.className = "episodes-grid";

    item.parts.forEach((p, index) => {
      const btn = document.createElement("button");
      btn.className = "ep-btn";
      btn.textContent = p.title || ("Part " + (index + 1));
      btn.onclick = () => {
        document.querySelectorAll(".ep-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const old = document.getElementById("downloadArea");
        if (old) old.remove();
        if (isDownloadLink(p.embed)) {
          showDownloadScreen(p.embed, "This part is not available for streaming");
        } else {
          frame.style.display = "block";
          frame.src = p.embed + (p.embed.includes("?") ? "&" : "?") + "autoplay=1";
        }
      };
      epGrid.appendChild(btn);
    });
    epContainer.appendChild(epGrid);

    if (isDownloadLink(item.parts[0].embed)) {
      showDownloadScreen(item.parts[0].embed, "This part is not available for streaming");
    } else {
      frame.src = item.parts[0].embed + (item.parts[0].embed.includes("?") ? "&" : "?") + "autoplay=1";
    }
    const firstBtn = epContainer.querySelector(".ep-btn");
    if (firstBtn) firstBtn.classList.add("active");
  }
  else {
    if (isDownloadLink(item.embed)) {
      showDownloadScreen(item.embed, "This movie is not available for streaming");
    } else {
      frame.src = item.embed + (item.embed.includes("?") ? "&" : "?") + "autoplay=1";
    }
  }

  document.getElementById("playerModal").classList.add("active");
  document.body.style.overflow = "hidden";
}

function closePlayer() {
  document.getElementById("playerModal").classList.remove("active");
  document.getElementById("playerFrame").src = "";
  document.body.style.overflow = "";
  // Remove the movie from URL when closing
  history.replaceState(null, "", window.location.pathname);
}

function setHero() {
  if (movies.length === 0) return;
  const f = movies[0];
  document.getElementById("heroTitle").textContent = f.title;
  document.getElementById("heroType").textContent = f.type === "series" ? "SERIES" : "MOVIE";
  document.getElementById("heroGenre").textContent = f.genre;
  document.getElementById("heroYear").textContent = f.year;
  document.getElementById("heroNarrator").textContent = f.narrator;
  document.querySelector(".hero").style.backgroundImage =
    `linear-gradient(90deg, #0b0b0b 18%, transparent 65%), url('${f.thumbnail}')`;
}

function playFeatured() {
  if (movies.length > 0) openPlayer(movies[0]);
}

function toggleSearchMode(isSearching) {
  const hero = document.querySelector(".hero");
  const filters = document.querySelectorAll(".filter-section");
  const sectionTitle = document.querySelector(".section-header h2");
  if (isSearching) {
    hero.style.display = "none";
    filters.forEach(f => f.style.display = "none");
    sectionTitle.textContent = "Search Results";
  } else {
    hero.style.display = "flex";
    filters.forEach(f => f.style.display = "block");
    sectionTitle.textContent = "Latest Agasobanuye";
  }
}

function goHome() {
  document.getElementById("searchInput").value = "";
  currentSearch = "";
  currentFilter = { genre: "all", narrator: "all", type: "all" };
  currentPage = 1;

  document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
  document.querySelector('.filter-btn[data-value="all"][data-type="genre"]')?.classList.add("active");
  document.querySelector('.filter-btn[data-value="all"][data-type="narrator"]')?.classList.add("active");

  document.querySelectorAll(".nav-links a").forEach(a => a.classList.remove("active"));
  document.querySelector(".nav-links a")?.classList.add("active");

  toggleSearchMode(false);
  applyFilters();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function filterByType(type) {
  currentFilter.type = type;
  currentFilter.genre = "all";
  currentFilter.narrator = "all";
  currentSearch = "";
  currentPage = 1;
  document.getElementById("searchInput").value = "";

  document.querySelectorAll(".filter-btn").forEach(btn => btn.classList.remove("active"));
  document.querySelector('.filter-btn[data-value="all"][data-type="genre"]')?.classList.add("active");
  document.querySelector('.filter-btn[data-value="all"][data-type="narrator"]')?.classList.add("active");

  document.querySelectorAll(".nav-links a").forEach(a => a.classList.remove("active"));
  if (event && event.target) event.target.classList.add("active");

  toggleSearchMode(true);
  document.querySelector(".section-header h2").textContent = type === "movie" ? "Movies" : "Series";
  applyFilters();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Search - FIXED VERSION
document.getElementById("searchInput").addEventListener("input", e => {
  currentSearch = e.target.value.toLowerCase().trim();
  currentPage = 1;

  if (!currentSearch) {
    // When search is cleared → restore normal filters
    toggleSearchMode(false);
    applyFilters();
    return;
  }

  // When user is searching → force Genre & Narrator back to "All"
  currentFilter.genre = "all";
  currentFilter.narrator = "all";

  // Update the buttons visually
  document.querySelectorAll('.filter-btn[data-type="genre"]').forEach(b => b.classList.remove("active"));
  document.querySelector('.filter-btn[data-type="genre"][data-value="all"]')?.classList.add("active");

  document.querySelectorAll('.filter-btn[data-type="narrator"]').forEach(b => b.classList.remove("active"));
  document.querySelector('.filter-btn[data-type="narrator"][data-value="all"]')?.classList.add("active");

  toggleSearchMode(true);
  applyFilters();
});

// Close modal
document.getElementById("playerModal").addEventListener("click", e => {
  if (e.target.id === "playerModal") closePlayer();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closePlayer();
});
window.addEventListener("scroll", () => {
  document.querySelector(".navbar").classList.toggle("scrolled", window.scrollY > 40);
});

// Automatic open movie from URL (for sharing links)
window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const watch = params.get("watch");
  if (watch) {
    const title = decodeURIComponent(watch).replace(/-/g, " ");
    const found = movies.find(m => m.title.toLowerCase() === title.toLowerCase());
    if (found) {
      setTimeout(() => openPlayer(found), 300);
    }
  }
});


const movies = [

  // ========== YOUR EXISTING TITLES (kept) ==========
  {
    title: "Beauty in Black",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/xKk4bFCCpZ9tvjUykvvMYLSBnjo.jpg",
    genre: "Drama",
    year: 2024,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/pzd8cqzir8ei" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/52dt9bl31b7n" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/6ug9kpdi595q" },
          { title: "Episode 4", embed: "https://cybervynx.com/e/nnyprr8w7cqj" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/cxpw330y2ud6" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/womzdgvbdygr" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/hdy35j4vm5xj" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/db7tfmnbqh7b" },
          { title: "Episode 9", embed: "https://hgcloud.to/e/na8hvelxk0um" },
          { title: "Episode 10", embed: "https://hgcloud.to/e/dnws2el5l06k" },
          { title: "Episode 11", embed: "https://hgcloud.to/e/yic8f9gl98c8" },
          { title: "Episode 12", embed: "https://hgcloud.to/e/cfcunze8krm9" },
          { title: "Episode 13", embed: "https://hgcloud.to/e/mfakujgbfqq1" },
          { title: "Episode 14", embed: "https://hgcloud.to/e/zgp2xevssygd" },
          { title: "Episode 15", embed: "https://hgcloud.to/e/u9hztw0jn6jp" },
          { title: "Episode 16", embed: "https://hgcloud.to/e/84qp4oywef1g" },
          { title: "Episode 17", embed: "https://hgcloud.to/e/7xhn27rfj61o" }
        ]
      },
      {
        season: 2,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/0g41asjxvwd9" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/7xhn27rfj61o" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/9av7veqydtgb" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/zn99152usbhz" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/qltzw4br7j7c" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/7ve39a9qw2oq" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/uj8bl2odhfqm" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/d2kdi9yvu072" },
          { title: "Episode 9", embed: "https://hgcloud.to/e/8fwte1xgpzlq" },
          { title: "Episode 10", embed: "https://hgcloud.to/e/e5peysa89314" },
          { title: "Episode 11", embed: "https://hgcloud.to/e/gdjh57rftode" },
          { title: "Episode 12", embed: "https://hgcloud.to/e/o7j31wqhusix" },
          { title: "Episode 13", embed: "https://hgcloud.to/e/lfxtua5z188p" },
          { title: "Episode 14", embed: "https://hgcloud.to/e/3w1agufocrct" },
          { title: "Episode 15", embed: "https://hgcloud.to/e/uvbb5s6asf8b" },
          { title: "Episode 16", embed: "https://hgcloud.to/e/pwdvzpv4f0eu" }
        ]
      },
      {
        season: 3,
        episodes: [
          { title: "Episode 1", embed: "https://filemoon.org/de/0rpmvZNJmRgZ/embed" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/wnjyu2ytkcie" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/fl7gff2yb54e" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/0pm715owyj7p" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/9vopqjymmfp9" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/lgve2s04uz8v" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/qxnt8bj91pc5" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/1chty97xk8fb" }
        ]
      }
    ]
  },
    // ==================== NEW MOVIES ====================
  {
    title: "Drishyam 1",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/gIClWRv5OSe8rl5Koi0AeUcCZ9Z.jpg",
    genre: "Thriller",
    year: 2015,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/iayj0omv3e9u" },
      { title: "Part B", embed: "https://hgcloud.to/e/t27li1qdbh8x" }
    ]
  },
  {
    title: "Drishyam 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6IEboqn0dKnUbu1AlWPuXLzgEtu.jpg",
    genre: "Thriller",
    year: 2022,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/2tqjwnrl9n8a" },
      { title: "Part B", embed: "https://hgcloud.to/e/y8j5dzx0ku0u" },
      { title: "Part C", embed: "https://hgcloud.to/e/gfw10uzm8qa3" }
    ]
  },
  {
    title: "Way of the Warrior Kid",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/atI81xXKNVah7PJFBo3aXqQKtnG.jpg",
    genre: "Drama",
    year: 2026,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://vsembed.com/e/duouo" },
      { title: "Part B", embed: "https://vsembed.com/e/yjgu5" }
    ]
  },
  {
    title: "The Bucket List",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/idbNSe8zsYKQL97dJApfOrDSdya.jpg",
    genre: "Comedy",
    year: 2007,
    narrator: "Rocky",
    embed: "https://vsembed.com/e/qpqrw"
  },
  {
    title: "The Murder Game",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/nVa4WBAQ4nS1RGmiNBaoXFSJpEN.jpg",
    genre: "Thriller",
    year: 2006,
    narrator: "Sankara",
    embed: "https://hgcloud.to/e/5zuxotx650hn"
  },
  {
    title: "The Big Boss",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/9VFYDWYnAhXAgyqgs94lwNmMBbk.jpg",
    genre: "Action",
    year: 1971,
    narrator: "YANGA THE ONE",
    embed: "https://vsembed.com/e/5eind"
  },
  {
    title: "Samson",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/v7Zaj1IEzMMB7KzfglpxdXWB66u.jpg",
    genre: "Action",
    year: 2018,
    narrator: "Rocky",
    embed: "https://vsembed.com/e/c60em"
  },
  {
    title: "Hercules",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/sKNIwY6UENCJ36FvYvnBW3Vdzt7.jpg",
    genre: "Action",
    year: 2014,
    narrator: "Gaheza",
    embed: "https://vsembed.com/e/7k818"
  },
  {
    title: "Top Gun: Maverick",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/n0YuM4f5lvGAP6MAW2kBIzugXnc.jpg",
    genre: "Action",
    year: 2022,
    narrator: "Gaheza",
    embed: "https://vsembed.com/e/sj7et"
  },
  {
    title: "Gemini Man",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/49hNtMyJ9Fbapgi2nATtuBYvtBz.jpg",
    genre: "Action",
    year: 2019,
    narrator: "Rocky",
    embed: "https://vsembed.com/e/9r5jz"
  },
  {
    title: "The System",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uj6BjK7OXSCDhg0AjC2duL34vwQ.jpg",
    genre: "Action",
    year: 2022,
    narrator: "Rocky",
    embed: "https://hglink.to/e/mdr5od1s5t1s"
  },
  {
    title: "The Wrecker",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5JHPHQxcE1b0W2Spbncq5uJKW7i.jpg",
    genre: "Action",
    year: 2025,
    narrator: "Perfect",
    embed: "https://vsembed.com/e/7j8lq"
  },
    // ==================== NEW MOVIES ====================
  {
    title: "Vanamagan",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5H4FzkPOVt5zMGmwalgDKliKZ5e.jpg",
    genre: "Action",
    year: 2017,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://vsembed.com/e/b14dd" },
      { title: "Part B", embed: "https://vsembed.com/e/8wvts" }
    ]
  },
  {
    title: "Heart of the Beast",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6sYemVUn79UPKz1ZsSG6kPU4RVy.jpg",
    genre: "Action",
    year: 2026,
    narrator: "Gaheza",
    embed: "https://vsembed.com/e/pdyp4"
  },
  {
    title: "The Call of the Wild",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/33VdppGbeNxICrFUtW2WpGHvfYc.jpg",
    genre: "Adventure",
    year: 2020,
    narrator: "Gaheza",
    embed: "https://vsembed.com/e/18rsa"
  },
  {
    title: "The Beast",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ocg5JfJP19fodcv5uQUApkmZMdI.jpg",
    genre: "Action",
    year: 2026,
    narrator: "Skov",
    embed: "https://vsembed.com/e/75csy"
  },
  {
    title: "The Odyssey",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5rhTDKUhPYvpdQIijFIs5VoWsON.jpg",
    genre: "Action",
    year: 2026,
    narrator: "Gaheza",
    parts: [
      { title: "Part A", embed: "https://vsembed.com/e/jjx20" },
      { title: "Part B", embed: "https://vsembed.com/e/xbq84" }
    ]
  },
  {
    title: "Resident Evil",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/1UKNef590A0ZaMnxsscIcWuK1Em.jpg",
    genre: "Horror",
    year: 2002,
    narrator: "Perfect",
    embed: "https://vsembed.com/e/wbo8l"
  },
  {
    title: "Venom: The Last Dance",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/vGXptEdgZIhPg3cGlc7e8sNPC2e.jpg",
    genre: "Action",
    year: 2024,
    narrator: "Sankara",
    embed: "https://vsembed.com/e/u2m98"
  },
  {
    title: "Jurassic World Rebirth",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/1RICxzeoNCAO5NpcRMIgg1XT6fm.jpg",
    genre: "Action",
    year: 2025,
    narrator: "Gaheza",
    embed: "https://hglink.to/e/jq1d6h5ex04z"
  },
  {
    title: "Coming to America",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/djRAvxyvvN2yqlJKDbT3uy4vOBw.jpg",
    genre: "Comedy",
    year: 1988,
    narrator: "Rocky",
    embed: "https://hglink.to/e/9g03z6wk22ls"
  },
  {
    title: "No Escape",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6WLnzTG4Hz3lFvfZGSsyB8NFGgM.jpg",
    genre: "Thriller",
    year: 2015,
    narrator: "Rocky",
    embed: "https://hglink.to/e/o86ao05z8dlw"
  },
  {
    title: "Constantine",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/vPYgvd2MwHlxTamAOjwVQp4qs1W.jpg",
    genre: "Fantasy",
    year: 2005,
    narrator: "Savimbi",
    embed: "https://vsembed.com/e/xkdo6"
  },
     // ==================== NEW MOVIES ====================

  // Enemy at the Gates
  {
    title: "Enemy at the Gates",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/cHRAbVdsCWFaQrswRsBP7Bn255W.jpg",
    genre: "Action",
    year: 2001,
    narrator: "YANGA THE ONE",
    parts: [
      { title: "Part A", embed: "https://vsembed.com/e/tfru7" },
      { title: "Part B", embed: "https://vsembed.com/e/i87h2" }
    ]
  },

  // Fast & Furious Series
  {
    title: "The Fast and the Furious",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/gqY0ITBgT7A82poL9jv851qdnIb.jpg",
    genre: "Action",
    year: 2001,
    narrator: "Didier",
    embed: "https://avcaption.com/watch/05ef61de16ae5c3bc3f19af13535687c"
  },
  {
    title: "2 Fast 2 Furious",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6nDZExrDKIXvSAghsFKVFRVJuSf.jpg",
    genre: "Action",
    year: 2003,
    narrator: "Didier",
    embed: "https://hgcloud.to/e/u9jw4u6ov7z3"
  },
  {
    title: "The Fast and the Furious: Tokyo Drift",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/46xqGOwHbh2TH2avWSw3SMXph4E.jpg",
    genre: "Action",
    year: 2006,
    narrator: "Didier",
    embed: "https://www.mediafire.com/file/jc3cznyap20m78b/The_Fast_And_The_Furious_Tokyo_Driftt_3_Hd.mp4/file"
  },
  {
    title: "Fast & Furious",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/lUtVoRukW7WNtUySwd8hWlByBds.jpg",
    genre: "Action",
    year: 2009,
    narrator: "Sankara",
    embed: "https://www.mediafire.com/file/a87qw77vppoe8jq/Fast_%2526_Furious_4_Hd.mp4/file"
  },
  {
    title: "Fast Five",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/gEfQjjQwY7fh5bI4GlG0RrBu7Pz.jpg",
    genre: "Action",
    year: 2011,
    narrator: "Sankara",
    embed: "https://hgcloud.to/e/u73p9knro1nu"
  },
  {
    title: "Fast & Furious 6",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/thSmnRdrzPBBospIOJjLZBReqzo.jpg",
    genre: "Action",
    year: 2013,
    narrator: "Pk",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/veaitqo6g0ps" },
      { title: "Part B", embed: "https://hgcloud.to/e/1cwdzvs7kfss" }
    ]
  },
  {
    title: "Furious 7",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wurKlC3VKUgcfsn0K51MJYEleS2.jpg",
    genre: "Action",
    year: 2015,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/2suj5jfgt8ff" },
      { title: "Part B", embed: "https://hgcloud.to/e/hxpzzdn1939u" }
    ]
  },
  {
    title: "The Fate of the Furious",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/dImWM7GJqryWJO9LHa3XQ8DD5NH.jpg",
    genre: "Action",
    year: 2017,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/olfdewydz7vs" },
      { title: "Part B", embed: "https://hgcloud.to/e/c8gpclalu012" }
    ]
  },
  {
    title: "Hobbs and Shaw",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qRyy2UmjC5ur9bDi3kpNNRCc5nc.jpg",
    genre: "Action",
    year: 2021,
    narrator: "Rocky",
    embed: "https://hgcloud.to/e/ethocs6a2ptz"
  },
  {
    title: "Fast X",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fiVW06jE7z9YnO4trhaMEdclSiC.jpg",
    genre: "Action",
    year: 2023,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hglink.to/e/qdu9qnwdxuyr" },
      { title: "Part B", embed: "https://hglink.to/e/z64v3tdccsgm" }
    ]
  },
   {
  title: "Lupin",
  type: "series",
  thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/h6Z2oogE4mJk2uffdtIlLhb0EHx.jpg",
  genre: "Action",
  year: 2021,
  narrator: "Rocky",
  seasons: [
    {
      season: 1,
      episodes: [
        { title: "Episode 1A", embed: "https://drive.google.com/file/d/1rMQ-t4Q763Dw4qCLWoQ0QmZiP5RNbIBf/preview?usp=sharing" },
        { title: "Episode 1B", embed: "https://drive.google.com/file/d/1kh_siXXDfuc-X_QWBenu0OoyKqsJhDeL/preview?usp=sharing" },
        { title: "Episode 2", embed: "https://drive.google.com/file/d/1MBb7pMlH0mq9ejQL9I1hUeDREJGUXlFQ/preview?usp=sharing" },
        { title: "Episode 3", embed: "https://drive.google.com/file/d/15qcD0csNxBlq7rUTAhH4M2upnGGkGYZB/preview?usp=sharing" },
        { title: "Episode 4", embed: "https://drive.google.com/file/d/1rImKGCMsquZpH3193RswSEx8Ma33CPiN/preview?usp=drive_link" },
        { title: "Episode 5", embed: "https://drive.google.com/file/d/10GSlswGPa3HY-cJhI8hIuF1VgpW7jxQn/preview?usp=sharing" }
      ]
    },
    {
      season: 2,
      episodes: [
        { title: "Episode 1", embed: "https://hgcloud.to/e/2mkdfrriod2w" },
        { title: "Episode 2", embed: "https://hgcloud.to/e/9u9sne1b7rzq" },
        { title: "Episode 3", embed: "https://hgcloud.to/e/l8942hx38mfb" },
        { title: "Episode 4", embed: "https://hgcloud.to/e/2ydxelonzysz" },
        { title: "Episode 5", embed: "https://hgcloud.to/e/pc1uejuw447f" }
      ]
    },
    {
      season: 3,
      episodes: [
        { title: "Episode 1", embed: "https://hgcloud.to/e/3od20tu91y7w" },
        { title: "Episode 2", embed: "https://hgcloud.to/e/vlnj6v5t8bph" },
        { title: "Episode 3", embed: "https://hgcloud.to/e/iu17hkvhn5tk" },
        { title: "Episode 4", embed: "https://hgcloud.to/e/6pur61579s7e" },
        { title: "Episode 5", embed: "https://hgcloud.to/e/5njkl6o49jv9" },
        { title: "Episode 6", embed: "https://hgcloud.to/e/vbx33mqvxpc2" },
        { title: "Episode 7", embed: "https://hgcloud.to/e/xwa7plkqmh70" }
      ]
    },
    {
      season: 4,
      episodes: [
        { title: "Episode 1", embed: "https://hgcloud.to/e/zqg8xmp0phsb" },
        { title: "Episode 2", embed: "https://hgcloud.to/e/qsw995hbl0rj" },
        { title: "Episode 3", embed: "https://hgcloud.to/e/ncz9kfyvnpkn" }
      ]
    }
  ]
},
  {
    title: "Friends sex and games",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zijeb3WqqTIYJm3mmp1sb0uNGUj.jpg",
    genre: "Drama",
    year: 2026,
    narrator: "Sankara",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/9nrx0dwk5mdw" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/ouqfhzti87jt" }
        ]
      }
    ]
  },
     {
    title: "Acrimony",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/raz4UTUI5FPkem2j57EXOL75o6I.jpg",
    genre: "Thriller",
    year: 2018,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/vvuxh5lb56np" },
      { title: "Part B", embed: "https://hgcloud.to/e/ph0oyeggdytl" }
    ]
  },
     {
    title: "Pihu",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zRsqo4iSRvUK8eFsmT4y16BbmnX.jpg",
    genre: "Thriller",
    year: 2017,
    narrator: "Mungeli",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/j7vhh46zj5wf" },
      { title: "Part B", embed: "https://hgcloud.to/e/fhm0p79732xb" }
    ]
  },
        {
    title: "Spiderman brand new day",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg",
    embed: "https://hgcloud.to/e/qxesodr912m5",
    genre: "Adventure",
    year: 2026,
    narrator: "Gaheza"
  },
  {
    title: "Hacksaw Ridge",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fnOMP6mjmOmZwmlC1n0K7ivrzt1.jpg",
    embed: "https://hgcloud.to/e/ekp0qqgyar8w",
    genre: "Action",
    year: 2016,
    narrator: "Rocky"
  },
  {
    title: "Hope",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6VY1ZKgpsc8CfGsQcCGiYEgHdH0.jpg",
    embed: "https://hgcloud.to/e/r6l5v0xx0zc8",
    genre: "Thriller",
    year: 2026,
    narrator: "Sankara"
  },
  {
    title: "Master plan",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5xmXVd7nCK3tAo34XkO58SxUCip.jpg",
    embed: "https://hgcloud.to/e/16d2po0fjojb",
    genre: "Action",
    year: 2026,
    narrator: "Rocky"
  },
  {
    title: "Kung-fu soccer",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/kTf9kJ3QMQqYs6wNdYJeVtwIZ2Z.jpg",
    embed: "https://hgcloud.to/e/gbjj0p3hdvcr",
    genre: "Adventure",
    year: 2026,
    narrator: "Perfect"
  },
  {
    title: "David",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bESlrLOrsQ9gKzaGQGHXKOyIUtX.jpg",
    embed: "https://hgcloud.to/e/u2z46e3qggs2",
    genre: "Cartoon",
    year: 2025,
    narrator: "Saga"
  },
  {
    title: "Doing life",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5nZVjsCk5tWyyhLGt5U2TxsR85w.jpg",
    embed: "https://hgcloud.to/e/z5hx9zqrl642",
    genre: "Drama",
    year: 2026,
    narrator: "Rocky"
  },
  {
    title: "Evil Dead Burn",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uRxrNXQWkHoENm3nwVOZDYSCx2F.jpg",
    embed: "https://hgcloud.to/e/hca6xcawb878",
    genre: "Horror",
    year: 2026,
    narrator: "Sankara"
  },
  {
    title: "Fall 1",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/spCAxD99U1A6jsiePFoqdEcY0dG.jpg",
    embed: "https://hgcloud.to/e/iv1itdfhwl8h",
    genre: "Thriller",
    year: 2022,
    narrator: "Rocky"
  },
  {
    title: "Fall 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fgSm5ylwiXbIHn8UbUXDjk9RRu4.jpg",
    embed: "https://hgcloud.to/e/fre1oydzlkj4",
    genre: "Thriller",
    year: 2026,
    narrator: "Rocky"
  },
  {
    title: "Michael",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/dueFqKLvjftnELZaGYwY7xinfaI.jpg",
    embed: "https://hgcloud.to/e/d1ad3d0ehnsb",
    genre: "Drama",
    year: 2026,
    narrator: "Rocky"
  },
  {
    title: "Mortal Kombat 1",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/nkayOAUBUu4mMvyNf9iHSUiPjF1.jpg",
    embed: "https://hgcloud.to/e/4l5tdlhvc5rr",
    genre: "Action",
    year: 2021,
    narrator: "Rocky"
  },
  {
    title: "Rango",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/A5MP1guV8pbruieG0tnpPIbaJtt.jpg",
    embed: "https://hgcloud.to/e/yljz6q7s3ean",
    genre: "Cartoon",
    year: 2011,
    narrator: "Pk"
  },
  {
    title: "Moana",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/gaet1xQ2nxrG0V1Ep9T20ZMNEIC.jpg",
    embed: "https://hgcloud.to/e/dial7h88anw8",
    genre: "Adventure",
    year: 2026,
    narrator: "Gaheza"
  },
  {
    title: "Maze Runner",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ode14q7WtDugFDp78fo9lCsmay9.jpg",
    embed: "https://hgcloud.to/e/5ud7jbzo1udl",
    genre: "Adventure",
    year: 2014,
    narrator: "Gaheza"
  },
  {
    title: "Thrash",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/adk8weka3O5648g3de4z3y4aE7G.jpg",
    embed: "https://hgcloud.to/e/o0aaskhjbgqh",
    genre: "Thriller",
    year: 2026,
    narrator: "Gaheza"
  },
  {
    title: "Mayday",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/u3OWTRIcjRLziLStbrrruLE2hDi.jpg",
    genre: "Action",
    year: 2026,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/5mxjt68exgtd" },
      { title: "Part B", embed: "https://hgcloud.to/e/b38p36s7a0gv" }
    ]
  },
  {
    title: "Matchbox",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/aHhHRz6nOpwkqJs5ASeRGAdK2dt.jpg",
    genre: "Action",
    year: 2026,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/8duyfbgp5pgb" },
      { title: "Part B", embed: "https://hgcloud.to/e/g7ke5wuz3l8k" }
    ]
  },
  {
    title: "Sinners",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fWPgbnt2LSqkQ6cdQc0SZN9CpLm.jpg",
    genre: "Horror",
    year: 2025,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://dhcplay.com/e/hgggyk6c9yg5" },
      { title: "Part B", embed: "https://dhcplay.com/e/eoghrubf19zo" }
    ]
  },
  {
    title: "47 Ronin",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/xDHnmcroujCRG0ysYQaiswjbyHd.jpg",
    genre: "Action",
    year: 2013,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/uagz58kdhcdu" },
      { title: "Part B", embed: "https://swishsrv.com/e/sx0kiirstg1o" }
    ]
  },
  {
    title: "Secret Superstar",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fkTeziNtc0uwE899uI1hlMOEdZL.jpg",
    genre: "Drama",
    year: 2017,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/l12cojos646q" },
      { title: "Part B", embed: "https://hgcloud.to/e/dfkpcsc0ibar" }
    ]
  },

  // ========== NEW TITLES FROM New.txt (thumbnails left empty) ==========

  // ----- NARRATOR: Rocky -----
  {
    title: "Let it shine",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/3qAExkQNXWGm4BP3bQuwXmGGb1c.jpg",
    embed: "https://hgcloud.to/e/vvy3gson944l",
    genre: "Drama",
    year: 2012,
    narrator: "Rocky"
  },
  {
    title: "13 Sins",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/x4tC1s6oFG9nEyxVSM0FiIsLea1.jpg",
    embed: "https://gradehgplus.com/e/8c6ixm2dyhd6",
    genre: "Horror",
    year: 2014,
    narrator: "Rocky"
  },
  {
    title: "Countdown",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qCDPKUMX5xrxxQY8XhGVCKO3fks.jpg",
    embed: "https://hgbazooka.com/e/qtza9vylenp3",
    genre: "Horror",
    year: 2019,
    narrator: "Rocky"
  },
  {
    title: "Blood Red Sky",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/v7aOJKI5vxCHotHvN8O7SR6SpP6.jpg",
    embed: "https://hgbazooka.com/e/76aym9272s9f",
    genre: "Horror",
    year: 2021,
    narrator: "Rocky"
  },
  {
    title: "Carrie",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/kloXz9qwO23z9Kbt3z3MgnjF4xO.jpg",
    embed: "https://iplayerhls.com/e/w6uzuyp9e0w0",
    genre: "Horror",
    year: 2013,
    narrator: "Rocky"
  },
  {
    title: "Night Teeth",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/1i8SJSdjAqd6PI5lPxhPaYKhUU3.jpg",
    embed: "https://playerwish.com/e/nb1v8uum7n3o",
    genre: "Horror",
    year: 2021,
    narrator: "Rocky"
  },
  {
    title: "Abigail",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5gKKSoD3iezjoL7YqZONjmyAiRA.jpg",
    embed: "https://drive.google.com/file/d/1QxzB_Ni0ST753ftb8gVGpxQY8J4BeGv8/preview?usp=drive_link",
    genre: "Horror",
    year: 2024,
    narrator: "Rocky"
  },
  {
    title: "Slaxx",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/2Ef5cStkpOlOawApzzgdpIr0r8M.jpg",
    embed: "https://drive.google.com/file/d/1DZ4uc6WMnNKzxzAe33ANN_pzrgNJdC6A/preview?usp=drive_link",
    genre: "Horror",
    year: 2020,
    narrator: "Rocky"
  },
  {
    title: "Immaculate",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zyopv7D5j7cfswG0NYiA14qAdPC.jpg",
    embed: "https://drive.google.com/file/d/1m0SLhvQOV4rOjlAOOmlDApKfin-5dwod/preview?usp=drive_link",
    genre: "Horror",
    year: 2024,
    narrator: "Rocky"
  },
  {
    title: "Black Panther",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uxzzxijgPIY7slzFvMotPv8wjKA.jpg",
    embed: "https://www.mediafire.com/file/jddz7n0utxpr2lo/BLACK_PANTHER.mp4/file",
    genre: "Action",
    year: 2018,
    narrator: "Rocky"
  },
  {
    title: "Don't Move",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uh0ZSdM8iOQgHwnUlhhanP8Dkl6.jpg",
    genre: "Thriller",
    year: 2024,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hlswish.com/e/eos9zvd2fu0k" },
      { title: "Part B", embed: "https://hlswish.com/e/8t2h09iuinfc" }
    ]
  },
  {
    title: "Knock Knock",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/cUC4rUb1Cs2KMaZ6RD4uYUEEwls.jpg",
    genre: "Thriller",
    year: 2015,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/5qix1khhii0h" },
      { title: "Part B", embed: "https://hgcloud.to/e/062tsr71ozbb" }
    ]
  },
  {
    title: "Dhadkan",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/icWt3AGrkXToqWyBviHEfG7auQV.jpg",
    genre: "Drama",
    year: 2000,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/a8m9eubkq0i1" },
      { title: "Part B", embed: "https://hgcloud.to/e/5rgnnmo7r2hs" },
      { title: "Part C", embed: "https://hgcloud.to/e/skenrmdvbi5a" }
    ]
  },
  {
    title: "Alpha",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bPtRt3ajQ0EkyeQ1O6iJwAIi9Py.jpg",
    genre: "Adventure",
    year: 2018,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/kp56qg1vfgwp" },
      { title: "Part B", embed: "https://hgcloud.to/e/5ryyqqyzes6n" }
    ]
  },
  {
    title: "The Contractor",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/rJPGPZ5soaG27MK90oKpioSiJE2.jpg",
    embed: "https://hgcloud.to/e/96e0dhzxiqms",
    genre: "Action",
    year: 2022,
    narrator: "Rocky"
  },
  {
    title: "Marry Me",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ko1JVbGj4bT8IhCWqjBQ6ZtF2t.jpg",
    embed: "https://hgcloud.to/e/8r2ndj69oecr",
    genre: "Romance",
    year: 2022,
    narrator: "Rocky"
  },
  {
    title: "Tanhaji",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fZhgcUVwV7ocglL5XDq4ygsfXqD.jpg",
    genre: "Action",
    year: 2020,
    narrator: "Rocky",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/ukpl9u0swfya" },
      { title: "Part B", embed: "https://hgcloud.to/e/efgbizi3hrmt" }
    ]
  },

  // ----- NARRATOR: Sankara -----
  {
    title: "No Good Deed",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wcDLqCS70LsPcovieuQrb311Qr1.jpg",
    embed: "https://hgcloud.to/e/j355wfvxxxxv",
    genre: "Thriller",
    year: 2014,
    narrator: "Sankara"
  },
  {
    title: "Uncle Drew",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/yO2qw2cX0oU1ZrPBKc0PPj1C1NL.jpg",
    embed: "https://drive.google.com/file/d/1uHtnzPAb3Vn_CkfvqhxYjv88uaezXJ1D/preview?usp=sharing",
    genre: "Comedy",
    year: 2018,
    narrator: "Sankara"
  },
  {
    title: "Ant-Man",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/rQRnQfUl3kfp78nCWq8Ks04vnq1.jpg",
    embed: "https://hgcloud.to/e/4kdaapkm8b4j",
    genre: "Action",
    year: 2015,
    narrator: "Sankara"
  },
  {
    title: "Doctor Strange",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uGBVj3bEbCoZbDjjl9wTxcygko1.jpg",
    embed: "https://cybervynx.com/e/82s03coszqgp",
    genre: "Action",
    year: 2016,
    narrator: "Sankara"
  },
  {
    title: "Captain America: The Winter Soldier",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/tVFRpFw3xTedgPGqxW0AOI8Qhh0.jpg",
    embed: "https://cybervynx.com/e/gncxnnr2m3re",
    genre: "Action",
    year: 2014,
    narrator: "Sankara"
  },
  {
    title: "Captain America: Brave New World",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/pzIddUEMWhWzfvLI3TwxUG2wGoi.jpg",
    embed: "https://cybervynx.com/e/krtqo2oinj82",
    genre: "Action",
    year: 2025,
    narrator: "Sankara"
  },
  {
    title: "Step Up Revolution",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/jMpwxmk3r7Aq36GcqMbCuP9DJYQ.jpg",
    genre: "Drama",
    year: 2012,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/178sowruz287" },
      { title: "Part B", embed: "https://hgcloud.to/e/e8ho8phbjuaj" }
    ]
  },
  {
    title: "Furious Attack",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hjGJ9vWT9taYxxSziFAA1ZZVODx.jpg",
    embed: "https://hgcloud.to/e/vsq6so0gzhrg",
    genre: "Action",
    year: 2010,
    narrator: "Sankara"
  },
  {
    title: "One Last Shot",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/niQ4NBh2jqAf1hDZP5m6ReWFAb7.jpg",
    embed: "https://hgcloud.to/e/b0i03pubbm3r",
    genre: "Drama",
    year: 2012,
    narrator: "Sankara"
  },
  {
    title: "Knights of the Zodiac",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qW4crfED8mpNDadSmMdi7ZDzhXF.jpg",
    embed: "https://oshakurfilms.strp2p.com/#jv3n8t",
    genre: "Action",
    year: 2023,
    narrator: "Sankara"
  },
  {
    title: "Kung Fu Killer",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/myZQ4WocOQQCXNGVJkHeeJ1jTEj.jpg",
    genre: "Action",
    year: 2014,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/mjajegxiwx6s" },
      { title: "Part B", embed: "https://hgcloud.to/e/7757v2eha2by" },
      { title: "Part C", embed: "https://hgcloud.to/e/j35szpe4922y" }
    ]
  },
  {
    title: "Step Up All In",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hgAjyJyEvj5S9CeztXs39iEUJKS.jpg",
    genre: "Drama",
    year: 2014,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/ayqzz0vgvkta" },
      { title: "Part B", embed: "https://hgcloud.to/e/wrywb7q7il2z" }
    ]
  },
  {
    title: "How High",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qWF784YqUZE8KhbBfuqhMSzmUPs.jpg",
    embed: "https://hgcloud.to/e/r7nr9lvuego3",
    genre: "Comedy",
    year: 2001,
    narrator: "Sankara"
  },
  {
    title: "Mutiny",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/pu2VxGlpGwffOx292w18b1tv96j.jpg",
    embed: "https://hgcloud.to/e/gadrpqc6gd8f",
    genre: "Action",
    year: 1999,
    narrator: "Sankara"
  },
  {
    title: "Skin Trade",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/dfXB4ZKQRINdrY3xXMyLUJrXQai.jpg",
    genre: "Action",
    year: 2014,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/ugbo2phi4sqb" },
      { title: "Part B", embed: "https://hgcloud.to/e/qbyj23katiqe" }
    ]
  },
  {
    title: "Addicted 18+",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fAERrD6vvmznDoL99wlgjhSfPcH.jpg",
    embed: "https://hgcloud.to/e/skln11osjf23",
    genre: "Drama",
    year: 2014,
    narrator: "Sankara"
  },
  {
    title: "Rise of the Legend",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/rQLhQytqw27NHUlmrArOIs4yQl.jpg",
    embed: "https://hgcloud.to/e/ipfm9hqzfra3",
    genre: "Action",
    year: 2014,
    narrator: "Sankara"
  },
  {
    title: "Daybreakers",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/xFZH2l9UOyIclk2ZFWNHQ38B2RP.jpg",
    embed: "https://hgcloud.to/e/z2nt98eo1lep",
    genre: "Horror",
    year: 2009,
    narrator: "Sankara"
  },
  {
    title: "Bad Sister",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hlJSkTnCZsotjOJjAA5jrdckH0o.jpg",
    embed: "https://hgcloud.to/e/no1v0ip154g4",
    genre: "Thriller",
    year: 2015,
    narrator: "Sankara"
  },
  {
    title: "Fighter",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/g3DR94ctK5AFjiiPOMvHkrVacI9.jpg",
    embed: "https://hgcloud.to/e/aw4iz9530a8i",
    genre: "Action",
    year: 2024,
    narrator: "Sankara"
  },
  {
    title: "The Myth",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/iBDFnLkTZZxQlbb6IIeYkufnPCY.jpg",
    embed: "https://hgcloud.to/e/gnncv9b7b4dp",
    genre: "Action",
    year: 2005,
    narrator: "Sankara"
  },
  {
    title: "Fuze",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/oMFdQE5hMJ9JjhNORegwTo0GKmh.jpg",
    embed: "https://hgcloud.to/e/c1b26fym4tu9",
    genre: "Action",
    year: 2025,
    narrator: "Sankara"
  },
  {
    title: "Jigsaw",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/7RwHxhdUNS996JPFNB9a7CJtlwR.jpg",
    embed: "https://hgcloud.to/e/wjyov7oz8yid",
    genre: "Horror",
    year: 2017,
    narrator: "Sankara"
  },
  {
    title: "Flight 666",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/3K52LBS5VW0tcgrZAMMJXvTOAkM.jpg",
    embed: "https://hglink.to/e/iyqoqpok0rxs",
    genre: "Horror",
    year: 2018,
    narrator: "Sankara"
  },
  {
    title: "Texas Chainsaw Massacre",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/7sKiGNWFM15WNyY7LYd5vmb3brO.jpg",
    embed: "https://hglink.to/e/nfh04xsqyc34",
    genre: "Horror",
    year: 2022,
    narrator: "Sankara"
  },
  {
    title: "Frankenstein",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/kzTvgsGFd7zpGbwDsA4p8Nkdzj9.jpg",
    embed: "https://hglink.to/e/buondmmrqben",
    genre: "Horror",
    year: 2015,
    narrator: "Sankara"
  },
  {
    title: "The Nun 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5gzzkR7y3hnY8AD1wXjCnVlHba5.jpg",
    embed: "https://hglink.to/e/k19w4oasq3ga",
    genre: "Horror",
    year: 2023,
    narrator: "Sankara"
  },
  {
    title: "Skinfold",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uKVCqDDQsViHocWr8lfGTOUEmJ5.jpg",
    embed: "https://hglink.to/e/d6qle1u4bndc",
    genre: "Horror",
    year: 2023,
    narrator: "Sankara"
  },
  {
    title: "The Midnight Meat Train",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/x5YbfyUA8huK0shr008xwzNVJ5Y.jpg",
    embed: "https://hglink.to/e/vwv9wxjv0sds",
    genre: "Horror",
    year: 2008,
    narrator: "Sankara"
  },
  {
    title: "Halloween Kills",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ir9eyz1mtgsohjvo7UYtqUfFuES.jpg",
    embed: "https://hglink.to/e/2y7n1e7jonti",
    genre: "Horror",
    year: 2021,
    narrator: "Sankara"
  },
  {
    title: "Legion",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ykocDqwg5PRUopnBVb1x1DWnEJF.jpg",
    embed: "https://hglink.to/e/uqhtv8g7eofm",
    genre: "Horror",
    year: 2010,
    narrator: "Sankara"
  },
  {
    title: "The Conjuring",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wVYREutTvI2tmxr6ujrHT704wGF.jpg",
    embed: "https://hglink.to/e/su4dollhfp74",
    genre: "Horror",
    year: 2013,
    narrator: "Sankara"
  },
  {
    title: "Buried in Barstow",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/jROLolTGKmAAeiPndRO0DpiUWNy.jpg",
    embed: "https://hglink.to/e/dyo3kjoadnda",
    genre: "Horror",
    year: 2022,
    narrator: "Sankara"
  },
  {
    title: "Ghost Rider",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/4quwR1VwZouD0YF9AaD72kQAjxH.jpg",
    embed: "https://dhcplay.com/e/p4erpjw53ypq",
    genre: "Action",
    year: 2007,
    narrator: "Sankara"
  },
  {
    title: "Mirrors",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bt5a4ThyLpLTsia2e2ZTLzQjXO0.jpg",
    embed: "https://dhcplay.com/e/oz6iny9wg7d9",
    genre: "Horror",
    year: 2008,
    narrator: "Sankara"
  },
  {
    title: "Rosario",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/beLZhuHT97849WkWgty2X1hkWUa.jpg",
    embed: "https://dhcplay.com/e/u1zey6snxd4p",
    genre: "Horror",
    year: 2025,
    narrator: "Sankara"
  },
  {
    title: "The Exorcism of God",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hangTmbxpSV4gpHG7MgSlCWSSFa.jpg",
    embed: "https://cybervynx.com/e/2fuvkv6qdp8j",
    genre: "Horror",
    year: 2021,
    narrator: "Sankara"
  },
  {
    title: "Abraham Lincoln: Vampire Hunter",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qv8deK0ZmutAuEpejruQKApIy6r.jpg",
    embed: "https://cybervynx.com/e/sza1y1oih5w8",
    genre: "Action",
    year: 2012,
    narrator: "Sankara"
  },
  {
    title: "Heart Eyes",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ebqttF1Vjgde6uSFBEw9mta7Hd3.jpg",
    embed: "https://cybervynx.com/e/7lhkhlzuj58b",
    genre: "Horror",
    year: 2025,
    narrator: "Sankara"
  },
  {
    title: "Smile 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ht8Uv9QPv9y7K0RvUyJIaXOZTfd.jpg",
    embed: "https://iplayerhls.com/e/4j6tlj56g6k7",
    genre: "Horror",
    year: 2024,
    narrator: "Sankara"
  },
  {
    title: "Resident Evil",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/i7UyjfPio0VFHB9rBUZSFyhOoM8.jpg",
    genre: "Horror",
    year: 2002,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hlswish.com/e/02ejz7uxq1s8" },
      { title: "Part B", embed: "https://hlswish.com/e/djb6i3a5uc66" }
    ]
  },
  {
    title: "Peninsula",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/eeqvAzCccAZOhU3RfbvHB3s44S6.jpg",
    genre: "Horror",
    year: 2020,
    narrator: "Sankara",
    parts: [
      { title: "Part A", embed: "https://hlswish.com/e/91v6omit5ia1" },
      { title: "Part B", embed: "https://hlswish.com/e/4fdr929ju61g" }
    ]
  },

  // ----- NARRATOR: Pk -----
  {
    title: "Kung Fu Panda",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wWt4JYXTg5Wr3xBW2phBrMKgp3x.jpg",
    genre: "Cartoon",
    year: 2008,
    narrator: "Pk",
    parts: [
      { title: "Part A", embed: "https://drive.google.com/file/d/1Lo5vX0DM3hMTtNVIXNLun-8JDdIUoFKm/preview?usp=sharing" },
      { title: "Part B", embed: "https://drive.google.com/file/d/1YZn2PhOm5lNmksrDdS5aygCNoq9ZMgDE/preview?usp=sharing" }
    ]
  },
  {
    title: "Kung Fu Panda 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/mtqqD00vB4PGRt20gWtGqFhrkd0.jpg",
    embed: "https://hgcloud.to/e/a1jm2kqjeskv",
    genre: "Cartoon",
    year: 2011,
    narrator: "Pk"
  },
  {
    title: "Kung Fu Panda 3",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/oajNi4Su39WAByHI6EONu8G8HYn.jpg",
    embed: "https://hgcloud.to/e/uu6y8ubsbysr",
    genre: "Cartoon",
    year: 2016,
    narrator: "Pk"
  },
  {
    title: "Fifty Shades Freed",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/jjPJ4s3DWZZvI4vw8Xfi4Vqa1Q8.jpg",
    embed: "https://hgcloud.to/e/kjtq8kes5jsf",
    genre: "Romance",
    year: 2018,
    narrator: "Pk"
  },
  {
    title: "Fifty Shades Darker",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/w3qa274gvca9t8pkUoG8nfQgTU3.jpg",
    embed: "https://hgcloud.to/e/eoa6yohtnzgv",
    genre: "Romance",
    year: 2017,
    narrator: "Pk"
  },
  {
    title: "Papillon",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ahF5c6vyP8HWMqIwlhecbRALkjq.jpg",
    genre: "Drama",
    year: 2017,
    narrator: "Pk",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/t4mnm6q1yx2r" },
      { title: "Part B", embed: "https://hgcloud.to/e/c5hk83b8emr9" }
    ]
  },
  {
    title: "A Frozen Flower",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/jvGmbNUh0eq9ShQmMSof0DXXHWY.jpg",
    embed: "https://hgcloud.to/e/fg2g9domr4pc",
    genre: "Drama",
    year: 2008,
    narrator: "Pk"
  },
  {
    title: "Fifty Shades of Grey",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/63kGofUkt1Mx0SIL4XI4Z5AoSgt.jpg",
    embed: "https://hgcloud.to/e/ivfxc0cta24w",
    genre: "Romance",
    year: 2015,
    narrator: "Pk"
  },
  {
    title: "Rise of the Planet of the Apes",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/oqA45qMyyo1TtrnVEBKxqmTPhbN.jpg",
    embed: "https://hgcloud.to/e/j8od38j28j8z",
    genre: "Action",
    year: 2011,
    narrator: "Pk"
  },
  {
    title: "Dawn of the Planet of the Apes",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/mSmAc9G25fhOHH45SLEeagR0qi7.jpg",
    embed: "https://hgcloud.to/e/5yt5r8nym3ab",
    genre: "Action",
    year: 2014,
    narrator: "Pk"
  },
  {
    title: "Unlocked",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fBDLdEraxCBKGmOPb6pJPYiDQh1.jpg",
    embed: "https://hgcloud.to/e/z0mfxxdr6w29",
    genre: "Thriller",
    year: 2017,
    narrator: "Pk"
  },
  {
    title: "The Croods",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/27zvjVOtOi5ped1HSlJKNsKXkFH.jpg",
    embed: "https://hgcloud.to/e/frdkg36og7co",
    genre: "Cartoon",
    year: 2013,
    narrator: "Pk"
  },
  {
    title: "Spectral",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5yprxs7ZyBr58RsTQJrKCVmqk8X.jpg",
    embed: "https://hgcloud.to/e/wi3uu7x58x37",
    genre: "Action",
    year: 2016,
    narrator: "Pk"
  },
  {
    title: "Red Tails",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/dXmhYTdeMiuQFW4VpiWbfjtxtl9.jpg",
    embed: "https://hgcloud.to/e/l4ukeja5p5li",
    genre: "Action",
    year: 2012,
    narrator: "Pk"
  },
  {
    title: "The Best of Me",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/gSr79jDrR073FmLjIrZWar1lFD2.jpg",
    embed: "https://hgcloud.to/e/lgduz94ork82",
    genre: "Romance",
    year: 2014,
    narrator: "Pk"
  },
  {
    title: "Sniper: Ghost Shooter",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/92YFviTZnjA6rj2jADoA2gmsjsz.jpg",
    embed: "https://hgcloud.to/e/2987xe6tpknx",
    genre: "Action",
    year: 2016,
    narrator: "Pk"
  },
  {
    title: "Tomb Raider",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/s4Qn5LF6OwK4rIifmthIDtbqDSs.jpg",
    embed: "https://hgcloud.to/e/391bship48tt",
    genre: "Action",
    year: 2018,
    narrator: "Pk"
  },
  {
    title: "The Huntsman: Winter's War",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ekHPrneEoa1EoDclWdillOKznqM.jpg",
    embed: "https://hgcloud.to/e/ra2q6d0jr3s6",
    genre: "Action",
    year: 2016,
    narrator: "Pk"
  },
  {
    title: "Triple Frontier",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/aBw8zYuAljVM1FeK5bZKITPH8ZD.jpg",
    embed: "https://hgcloud.to/e/2upondqi9mc8",
    genre: "Action",
    year: 2019,
    narrator: "Pk"
  },
  {
    title: "Avengers: Infinity War",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg",
    genre: "Action",
    year: 2018,
    narrator: "Pk",
    parts: [
      { title: "Part A", embed: "https://ghbrisk.com/e/ktyb0uvyu28t" },
      { title: "Part B", embed: "https://ghbrisk.com/e/y41wc2c7lza2" },
      { title: "Part C", embed: "https://ghbrisk.com/e/f8xu3r3y5eir" }
    ]
  },
  {
    title: "Avengers: Endgame",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bR8ISy1O9XQxqiy0fQFw2BX72RQ.jpg",
    genre: "Action",
    year: 2019,
    narrator: "Pk",
    parts: [
      { title: "Part A", embed: "https://ghbrisk.com/e/rctpyyj38xpl" },
      { title: "Part B", embed: "https://ghbrisk.com/e/9wylbe7864pd" },
      { title: "Part C", embed: "https://ghbrisk.com/e/qjc20lmx3z2j" },
      { title: "Part D", embed: "https://www.mediafire.com/file/flctjwn15tnq9k4/Avengers+Endgame+D(2).mp4/file" }
    ]
  },

  // ----- NARRATOR: Gaheza -----
  {
    title: "Runner",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/vJk2TW1QZAmBiD7oj9ZF9EPTYY1.jpg",
    embed: "https://hgcloud.to/e/efr13hhe6stt",
    genre: "Action",
    year: 2021,
    narrator: "Gaheza"
  },
  {
    title: "Predator: Badlands",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/pHpq9yNUIo6aDoCXEBzjSolywgz.jpg",
    embed: "https://hglink.to/e/fuihtrzdfa4x",
    genre: "Action",
    year: 2025,
    narrator: "Gaheza"
  },
  {
    title: "The Flash",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/rktDFPbfHfUbArZ6OOOKsXcv0Bm.jpg",
    genre: "Action",
    year: 2023,
    narrator: "Gaheza",
    parts: [
      { title: "Part A", embed: "https://hglink.to/e/zy7ig53ybss2" },
      { title: "Part B", embed: "https://hglink.to/e/ahx8aredtmkh" },
      { title: "Part C", embed: "https://hglink.to/e/4y5m1f3ertre" }
    ]
  },
  {
    title: "Jurassic World Rebirth",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/1RICxzeoNCAO5NpcRMIgg1XT6fm.jpg",
    embed: "https://hglink.to/e/jq1d6h5ex04z",
    genre: "Action",
    year: 2025,
    narrator: "Gaheza"
  },
  {
    title: "65",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/rzRb63TldOKdKydCvWJM8B6EkPM.jpg",
    embed: "https://swishsrv.com/e/ij3ozqtrb800",
    genre: "Action",
    year: 2023,
    narrator: "Gaheza"
  },
  {
    title: "The Terminator",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qvktm0BHcnmDpul4Hz01GIazWPr.jpg",
    embed: "https://drive.google.com/file/d/1RoQKdBVpVoOHVJYhZRlJO7RcLTjHfOBE/preview?usp=sharing",
    genre: "Action",
    year: 1984,
    narrator: "Gaheza"
  },
  {
    title: "The Mongoose",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/eSS5mvSG84UUuvtbHel5Yu3Wik4.jpg",
    embed: "https://hgcloud.to/e/qgmvzyxo8601",
    genre: "Action",
    year: 2021,
    narrator: "Gaheza"
  },
  {
    title: "The End of Oak Street",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/3SifFCwwFzXdU1Ew0nA4Z92Bs15.jpg",
    embed: "https://hgcloud.to/e/9h6nrr1ww5r7",
    genre: "Horror",
    year: 2020,
    narrator: "Gaheza"
  },
  {
    title: "Until Dawn",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bLY5yN4MKVynZ2HMZWElTOGBgBe.jpg",
    embed: "https://dhcplay.com/e/wzados0nw0de",
    genre: "Horror",
    year: 2024,
    narrator: "Gaheza"
  },
  {
    title: "It Feeds",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/rV4DQSJq0ESOv7NYUIZG0e0jCux.jpg",
    embed: "https://dhcplay.com/e/kyq4vkgix9dh",
    genre: "Horror",
    year: 2025,
    narrator: "Gaheza"
  },
  {
    title: "I Spit on Your Grave 1",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/sD5mBllYcBR5sQTyR2VGYhpHf6B.jpg",
    embed: "https://cybervynx.com/e/au5reyqv37zl",
    genre: "Horror",
    year: 2010,
    narrator: "Gaheza"
  },
  {
    title: "I Spit on Your Grave 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wit1VRI9sAbCstuwm3KPgxfYYqo.jpg",
    embed: "https://cybervynx.com/e/e6f3rpjisrfx",
    genre: "Horror",
    year: 2013,
    narrator: "Gaheza"
  },
  {
    title: "In the Tall Grass",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/1RxhzwFkAUqMt215Brb06u8P8pn.jpg",
    embed: "https://ghbrisk.com/e/1iuwslcqrxwv",
    genre: "Horror",
    year: 2019,
    narrator: "Gaheza"
  },
  {
    title: "Unborn",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/42H2aaD5UubsHyWt6zfrFMRP8y1.jpg",
    embed: "https://iplayerhls.com/e/dbgrqlhasqqv",
    genre: "Horror",
    year: 2009,
    narrator: "Gaheza"
  },
  {
    title: "Scary Stories to Tell in the Dark",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uy0dNFbhRhHBLwpOGpcTw9UEwdX.jpg",
    embed: "https://swishsrv.com/e/qd9oss03f452",
    genre: "Horror",
    year: 2019,
    narrator: "Gaheza"
  },
  {
    title: "Rat Disaster",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/oD51TucgNiQfNI35h5sWSCucH1I.jpg",
    embed: "https://playerwish.com/e/qm91s81s49qv",
    genre: "Horror",
    year: 2021,
    narrator: "Gaheza"
  },
  {
    title: "Angels Fallen: Warriors of Peace",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/dKdKUSGQ9E0G73WPr9xIHrofpkT.jpg",
    embed: "https://drive.google.com/file/d/1Jiep4ePqhIysfh6mUf9OSOgLupF7jidi/preview?usp=sharing",
    genre: "Action",
    year: 2019,
    narrator: "Gaheza"
  },
  {
    title: "Unholy",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bShgiEQoPnWdw4LBrYT5u18JF34.jpg",
    embed: "https://drive.google.com/file/d/1qqq2iCuxw3YA6RRQUFAe-Wu7fWl6Uvvb/preview?usp=drive_link",
    genre: "Horror",
    year: 2021,
    narrator: "Gaheza"
  },
  {
    title: "The Ruins",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6HpicbiT7xmlMjQXOSCeNoLZGpf.jpg",
    embed: "https://drive.google.com/file/d/1b5OAqN_Fqosz7VhulkAe0uGtRRLH8BTF/preview?usp=drive_link",
    genre: "Horror",
    year: 2008,
    narrator: "Gaheza"
  },
  {
    title: "Knights of the Zodiac",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qW4crfED8mpNDadSmMdi7ZDzhXF.jpg",
    genre: "Action",
    year: 2023,
    narrator: "Gaheza",
    parts: [
      { title: "Part A", embed: "https://filemoon.org/de/5pVzNnOJz7wv/embed" },
      { title: "Part B", embed: "https://filemoon.org/de/QN9mEkowz6dW/embed" }
    ]
  },
  {
    title: "Ready or Not",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/oJD9KQFoObZmxAS1je56SIFVNJt.jpg",
    genre: "Horror",
    year: 2019,
    narrator: "Gaheza",
    parts: [
      { title: "Part A", embed: "https://drive.google.com/file/d/198ERtnNG98Q9XdWsDVasRC5aNm-oaqlU/preview?usp=sharing" },
      { title: "Part B", embed: "https://drive.google.com/file/d/1hpUazaStn3ld4sqJwrD1b-uoo0ITZsqk/preview?usp=sharing" }
    ]
  },
  {
    title: "Ready or Not 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/13ZcJzSGEqVgDSqsS9U5EkQwPkV.jpg",
    embed: "https://hgcloud.to/e/2sz1spi1ommy",
    genre: "Horror",
    year: 2025,
    narrator: "Gaheza"
  },
  {
    title: "Send Help",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zbJWVHOtj3ljBzWgL1P8pxP03Up.jpg",
    embed: "https://hgcloud.to/e/nb69zafkk7z2",
    genre: "Horror",
    year: 2025,
    narrator: "Gaheza"
  },
  {
    title: "From Paris with Love",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/poVoLKLxUqsTLSntA40Po2F78dZ.jpg",
    embed: "https://hgcloud.to/e/d67be82jk6d6",
    genre: "Action",
    year: 2010,
    narrator: "Gaheza"
  },
  {
    title: "In the Grey",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/dQgIcW6Th08kMRf2HBoYWoFE6OD.jpg",
    embed: "https://hgcloud.to/e/hk8obr37pmgk",
    genre: "Action",
    year: 2023,
    narrator: "Gaheza"
  },
  {
    title: "xXx: Return of Xander Cage",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hba8zREJpP1AYhaXgb2oJLQeO0K.jpg",
    embed: "https://hgcloud.to/e/rcymgknylohx",
    genre: "Action",
    year: 2017,
    narrator: "Gaheza"
  },
  {
    title: "Hidden Strike",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zsbolOkw8RhTU4DKOrpf4M7KCmi.jpg",
    embed: "https://hgcloud.to/e/6qomdt9foziz",
    genre: "Action",
    year: 2023,
    narrator: "Gaheza"
  },
  {
    title: "Day Shift",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/tkl7n5r542S40hnYDI27lGNCACu.jpg",
    genre: "Action",
    year: 2022,
    narrator: "Gaheza",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/0ec9q09stksm" },
      { title: "Part B", embed: "https://hgcloud.to/e/qacutr8nr9cz" }
    ]
  },
  {
    title: "Deep Water",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ZWHxL2ETItcZzeVsVfs6gv3SZ7.jpg",
    embed: "https://hgcloud.to/e/k3k0vleqehhy",
    genre: "Thriller",
    year: 2022,
    narrator: "Gaheza"
  },
  {
    title: "Mortal Kombat II",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hwRdDFIhaEmpRgoki805YvyyjZf.jpg",
    embed: "https://hgcloud.to/e/fbg87n5v3zk9",
    genre: "Action",
    year: 2025,
    narrator: "Gaheza"
  },
  {
    title: "Seven Snipers",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/qvcq0thb9oPwv6JG2nsTgr9LlLb.jpg",
    embed: "https://hgcloud.to/e/dwc55ks99lgv",
    genre: "Action",
    year: 2022,
    narrator: "Gaheza"
  },
  {
    title: "Apex",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/eTp7gSPkSF3Aw79mNx1NkBP1PZT.jpg",
    embed: "https://hgcloud.to/e/dkteljvxyuib",
    genre: "Action",
    year: 2021,
    narrator: "Gaheza"
  },
  {
    title: "Beast",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/f18rGcLlawKjNC5KRh36S0mvRlY.jpg",
    embed: "https://hgcloud.to/e/l0yi9a2we3pz",
    genre: "Thriller",
    year: 2022,
    narrator: "Gaheza"
  },
  {
    title: "The Woman in the Yard",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/n0WS2TsNcS6dtaZKzxipyO7LuCJ.jpg",
    embed: "https://hglink.to/e/6dit50bcaqxd",
    genre: "Horror",
    year: 2025,
    narrator: "Gaheza"
  },

  // ----- NARRATOR: YANGA THE ONE -----
  {
    title: "Who Am I",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/9YDKLbBmWGpxG5bO3TBawtNNOAr.jpg",
    genre: "Action",
    year: 2014,
    narrator: "YANGA THE ONE",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/gbphk1any60y" },
      { title: "Part B", embed: "https://hgcloud.to/e/9klp1gnbhdac" }
    ]
  },
  {
    title: "Wrong Turn 1",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/12G5V0dTmljnv7RFMT144dJ2chh.jpg",
    embed: "https://hgcloud.to/e/akw50adw74wo",
    genre: "Horror",
    year: 2003,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Wrong Turn 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/iQ37ygxcpJNZp1XdHMantumylmw.jpg",
    embed: "https://hgcloud.to/e/6njm6842x4cf",
    genre: "Horror",
    year: 2007,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Wrong Turn 3",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/84s4LMWuGbm4xPWW5PSbHyQhh33.jpg",
    embed: "https://hgcloud.to/e/7lhspmdpjr1b",
    genre: "Horror",
    year: 2009,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Wrong Turn 4",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/l1vD4GY7tlT420KJ3xWTzyQ2Aa9.jpg",
    embed: "https://hgcloud.to/e/ijkicfnnfbsh",
    genre: "Horror",
    year: 2011,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Gallowwalkers",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/cGBmTiNomYCk6Lr4Gkhbssg0m82.jpg",
    genre: "Action",
    year: 2012,
    narrator: "YANGA THE ONE",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/12b44b2s0mhg" },
      { title: "Part B", embed: "https://hgcloud.to/e/0p7zfqab6s24" }
    ]
  },
  {
    title: "Ninja Assassin",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ipJ4mgqse6uoTRsDyU3TXmva1rt.jpg",
    embed: "https://hgcloud.to/e/z3h0wmnbkt73",
    genre: "Action",
    year: 2009,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Ip Man 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wMcyFfKcJneVgcHxWYiQNUNHUsq.jpg",
    embed: "https://hgcloud.to/e/mp66904mavs6",
    genre: "Action",
    year: 2010,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Iceman",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/juAYTbpP05NR8co9GhDTPwEKqde.jpg",
    embed: "https://hgcloud.to/e/dc8yis7xr2et",
    genre: "Action",
    year: 2014,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Wu Xia Dragon",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wnzIYs7NNJGC7AuQKfecEVStYAr.jpg",
    embed: "https://hgcloud.to/e/kj49r5ylstho",
    genre: "Action",
    year: 2011,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Ong Bak 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ohlebuI95t8lLc6ukIN06L1vZ89.jpg",
    embed: "https://hgcloud.to/e/hpyn0kcp1mxc",
    genre: "Action",
    year: 2008,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Savior",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/7qMfDjUTEvLg5640CUAddk2BNpG.jpg",
    embed: "https://hgcloud.to/e/xl62gh2c72yn",
    genre: "Action",
    year: 1998,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Tears of the Sun",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fUnSSQukwTwBSdCbufEE36petLq.jpg",
    embed: "https://hgcloud.to/e/o52p4rjs2wjx",
    genre: "Action",
    year: 2003,
    narrator: "YANGA THE ONE"
  },
  {
    title: "The Tournament",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zVkPQAIoCNDc8khNjmSAiTb3lV5.jpg",
    embed: "https://hglink.to/e/6a6jkbh7hkrc",
    genre: "Action",
    year: 2009,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Police Story 3",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/mUJOyCd4g0pNsU8thYI7UGrIpkl.jpg",
    embed: "https://dhcplay.com/e/52zlx6b1sf61",
    genre: "Action",
    year: 1992,
    narrator: "YANGA THE ONE"
  },
  {
    title: "The gods Must Be Crazy - Sagatwa 1",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wntGWN2mpeS3QaUm1PTKAcTM9K7.jpg",
    embed: "https://iplayerhls.com/e/jklrcsl1pygi",
    genre: "Comedy",
    year: 1980,
    narrator: "YANGA THE ONE"
  },
  {
    title: "The gods Must Be Crazy - Sagatwa 2",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/sxPpBTB2Rd5PHs97E2zn0t9GCSp.jpg",
    embed: "https://iplayerhls.com/e/x8l0uk3cro6r",
    genre: "Comedy",
    year: 1989,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Thor",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/prSfAi1xGrhLQNxVSUFh61xQ4Qy.jpg",
    embed: "https://iplayerhls.com/e/yzsn8rrrq2bk",
    genre: "Action",
    year: 2011,
    narrator: "YANGA THE ONE"
  },
  {
    title: "The Crazies",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ggtG9DZELyTtM2Y0DRJDOJa5iP8.jpg",
    embed: "https://hlswish.com/e/nfiaaj8dbrs4",
    genre: "Horror",
    year: 2010,
    narrator: "YANGA THE ONE"
  },
  {
    title: "The Evil Dead",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/4zqCKJVHUolGs6C5AZwAZqLWixW.jpg",
    genre: "Horror",
    year: 1987,
    narrator: "YANGA THE ONE",
    parts: [
      { title: "Part A", embed: "https://cybervynx.com/e/u6u7b243f4iy" },
      { title: "Part B", embed: "https://cybervynx.com/e/2r3u46v1vj0c" }
    ]
  },
  {
    title: "Sinners and Saints",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/UJxJhntlNmceBCxgbXDNi4gG5e.jpg",
    genre: "Action",
    year: 2010,
    narrator: "YANGA THE ONE",
    parts: [
      { title: "Part A", embed: "https://iplayerhls.com/e/niu4qj9hgeh4" },
      { title: "Part B", embed: "https://iplayerhls.com/e/uphhrjob356u" }
    ]
  },
  {
    title: "True Legend",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6UICxESwvJbvRHdgT0jenH1xPmW.jpg",
    genre: "Action",
    year: 2010,
    narrator: "YANGA THE ONE",
    parts: [
      { title: "Part A", embed: "https://drive.google.com/file/d/138b2faOKVhkBGE_iH3d-B0zMZJcNhCZa/preview?usp=sharing" },
      { title: "Part B", embed: "https://drive.google.com/file/d/1KjzPf_JC_9XUuJQpLo8yeLuwcAW-MFE0/preview?usp=sharing" },
      { title: "Part C", embed: "https://drive.google.com/file/d/1xJLOd987ZCjSYO6unALCxJjrCZbQ2Osa/preview?usp=sharing" }
    ]
  },
  {
    title: "Lone Survivor",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zaBIrloyhGK7iNTZMb3f9SARsl8.jpg",
    embed: "https://hgcloud.to/e/mq71jm7r2afx",
    genre: "Action",
    year: 2013,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Kung Fu Dunk",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/cNxnBgszvHzx2QrqCORhhzl6JcM.jpg",
    embed: "https://drive.google.com/file/d/14nzu-529Iw9JWo86BILVrpyYQ-L5SfzM/preview?usp=drive_link",
    genre: "Comedy",
    year: 2008,
    narrator: "YANGA THE ONE"
  },
  {
    title: "5 Days of War",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/iRH1VspiF7lyHj7P4mRP5tqmqxv.jpg",
    embed: "https://drive.google.com/file/d/1ocUzlJhP8RdmV-QpOZ2SRFR45VJwMFtC/preview?usp=drive_link",
    genre: "Action",
    year: 2011,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Wheels on Meals",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zCii0fXuI7xzroEEG1KBJDlqu0O.jpg",
    embed: "https://drive.google.com/file/d/1bioIdPpZZUzS4bQTdQudoRf1c10lPFRc/preview?usp=share_link",
    genre: "Action",
    year: 1984,
    narrator: "YANGA THE ONE"
  },
  {
    title: "Mirrors (Yanga)",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bt5a4ThyLpLTsia2e2ZTLzQjXO0.jpg",
    embed: "https://cybervynx.com/e/s1okspv6u4hd",
    genre: "Horror",
    year: 2008,
    narrator: "YANGA THE ONE"
  },
  {
    title: "The Breed",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/84wIp36RZ1zpVBoJTjwzGjZVRxD.jpg",
    embed: "https://hlswish.com/e/a0exuvldt15i",
    genre: "Horror",
    year: 2006,
    narrator: "YANGA THE ONE"
  },
  {
    title: "The Last House on the Left",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/2Y35XCUS8U8vC8vs0HDEVkPu1BM.jpg",
    embed: "https://hlswish.com/e/giuztuiuvncw",
    genre: "Horror",
    year: 2009,
    narrator: "YANGA THE ONE"
  },

  // ----- NARRATOR: Giti -----
  {
    title: "Escape and Evasion",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zeWShi7yEBs42lhn3Xf49HD9gnC.jpg",
    embed: "https://hgcloud.to/e/rr2hwommlte8",
    genre: "Action",
    year: 2019,
    narrator: "Giti"
  },
  {
    title: "The Three Stooges",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/b0nNQCL90RGTwjxLEFsFFLQZKNe.jpg",
    genre: "Comedy",
    year: 2012,
    narrator: "Giti",
    parts: [
      { title: "Part A", embed: "https://hlswish.com/e/q7pgs2wut0kf" },
      { title: "Part B", embed: "https://swishsrv.com/e/bsamk02iolav" },
      { title: "Part C", embed: "https://swishsrv.com/e/xs7u2oynf4a7" }
    ]
  },
  {
    title: "Kal Ho Naa Ho",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zhMI6I0kSLnewTMwE0A8Tz3Cj2f.jpg",
    genre: "Romance",
    year: 2003,
    narrator: "Giti",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/xckgisa7j0xx" },
      { title: "Part B", embed: "https://hgcloud.to/e/52z9sqhe313d" }
    ]
  },
  {
    title: "Kuch Kuch Hota Hai",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5FmtHHDGPofW5Zjns1EM1D8503c.jpg",
    genre: "Romance",
    year: 1998,
    narrator: "Giti",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/w1l77wematae" },
      { title: "Part B", embed: "https://www.mediafire.com/file/7jkgwmzmaoovsjm/Kuch+Kuch+Hota+Hai-720P.mp4/file" }
    ]
  },
  {
    title: "Indemnity",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/8y1rfKHot8DF0cQhGvKXtYsMjNx.jpg",
    embed: "https://hgcloud.to/e/g39s7v9jy7gw",
    genre: "Action",
    year: 2021,
    narrator: "Giti"
  },
  {
    title: "Ip Man 4",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/b5cz6BoyHrgBnhfDHOW5hXRWbln.jpg",
    embed: "https://hgcloud.to/e/8bl9l1jybt4j",
    genre: "Action",
    year: 2019,
    narrator: "Giti"
  },
  {
    title: "Ip Man 3",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/8PvinaGEqzf1rrfFAxiXujJnCtI.jpg",
    embed: "https://hgcloud.to/e/uv7xwph1epbm",
    genre: "Action",
    year: 2015,
    narrator: "Giti"
  },
  {
    title: "Chinese Zodiac",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zlC6cN9dYIT6FjQVx026s9pFLIu.jpg",
    embed: "https://hgcloud.to/e/cnwsqtj9uvn9",
    genre: "Action",
    year: 2012,
    narrator: "Giti"
  },
  {
    title: "Iceman: The Time Traveller",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/zknyyIN6mBXCmFKTkxMQkRGGfGT.jpg",
    embed: "https://hgcloud.to/e/cczp98n98cfr",
    genre: "Action",
    year: 2018,
    narrator: "Giti"
  },
  {
    title: "The Witch: Subversion",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/4i2wo2ja5g2PmUxWa1a2eYIboZf.jpg",
    embed: "https://hgcloud.to/e/aiypp3wkxj0y",
    genre: "Action",
    year: 2018,
    narrator: "Giti"
  },
  {
    title: "Peter Rabbit",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/lugOvdaNpbVGQK9TyMRDiUbLtY6.jpg",
    embed: "https://hgcloud.to/e/xcsm5wbnvtg0",
    genre: "Cartoon",
    year: 2018,
    narrator: "Giti"
  },
  {
    title: "Buffalo Boys",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/o1Bn2zlIDJSnM5aOljbOPTM6Kf9.jpg",
    embed: "https://hgcloud.to/e/vdzvmsvuesee",
    genre: "Action",
    year: 2018,
    narrator: "Giti"
  },
  {
    title: "Bad Genius",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/g1gW6DQ7QFocDn24QBOZqoYpd3O.jpg",
    genre: "Thriller",
    year: 2017,
    narrator: "Giti",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/ys9a1tgg9ljw" },
      { title: "Part B", embed: "https://hgcloud.to/e/zp7mo7mw22pc" }
    ]
  },
  {
    title: "Nobody",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/oBgWY00bEFeZ9N25wWVyuQddbAo.jpg",
    genre: "Action",
    year: 2021,
    narrator: "Giti",
    parts: [
      { title: "Part A", embed: "https://playerwish.com/e/a9gp3n5uyuvz" },
      { title: "Part B", embed: "https://playerwish.com/e/pr21281dimvb" }
    ]
  },

  // ----- NARRATOR: Perfect -----
  {
    title: "Spider-Man: Brand New Day",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg",
    genre: "Action",
    year: 2026,
    narrator: "Perfect",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/0el2i4zddi9w" },
      { title: "Part B", embed: "https://hgcloud.to/e/32dtcduaz4h8" }
    ]
  },
  {
    title: "Desire",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/3bEqHqeaQlFykaLQ7N4gDkIvL5w.jpg",
    embed: "https://hgcloud.to/e/9qso57igb2uv",
    genre: "Drama",
    year: 2025,
    narrator: "Perfect"
  },
  {
    title: "Supergirl",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uhzRnTW4DM13UQBvZP3eVNzQTuz.jpg",
    embed: "https://hgcloud.to/e/dg3911z33jih",
    genre: "Action",
    year: 2026,
    narrator: "Perfect"
  },
  {
    title: "Man of War",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/vt0RqHlqfUzeiBEVQvp43yY2076.jpg",
    embed: "https://hgcloud.to/e/027ifhgcugp0",
    genre: "Action",
    year: 2022,
    narrator: "Perfect"
  },
  {
    title: "Raja Shivaji",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hljQF3Ly6PzQe7iaNs9fmFuBYWj.jpg",
    genre: "Action",
    year: 2025,
    narrator: "Perfect",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/zluwbj7i6bsn" },
      { title: "Part B", embed: "https://hgcloud.to/e/hjui9rldpbf4" }
    ]
  },
  {
    title: "Little Brother",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/sngFkEHonitQnQPbJ3amItcQnfU.jpg",
    embed: "https://hgcloud.to/e/bxu4rzxcoq5j",
    genre: "Drama",
    year: 2025,
    narrator: "Perfect"
  },
  {
    title: "KD the Devil",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/nEuEMJrnLBneE9tJlmzbhCFLu95.jpg",
    genre: "Action",
    year: 2025,
    narrator: "Perfect",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/9d6mue8szgrq" },
      { title: "Part B", embed: "https://hgcloud.to/e/7ea8oidr0ioq" }
    ]
  },
  {
    title: "Office Romance",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/1HRUTqEVDmJC4L6tp6zd85MI6uH.jpg",
    embed: "https://hgcloud.to/e/3ce19gbyxdaq",
    genre: "Romance",
    year: 2025,
    narrator: "Perfect"
  },
  {
    title: "Blades of the Guardians",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/R84km7PJ0frFSNPmvIjG6LV1kg.jpg",
    embed: "https://hgcloud.to/e/yfi2q057xfd0",
    genre: "Action",
    year: 2025,
    narrator: "Perfect"
  },
  {
    title: "Biker",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/cKuFTk3qqrASg2nopJwDdeAroeF.jpg",
    embed: "https://hgcloud.to/e/8zdl0tx99kt9",
    genre: "Action",
    year: 2025,
    narrator: "Perfect"
  },
     {
    title: "Avatar fire and ash",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bRBeSHfGHwkEpImlhxPmOcUsaeg.jpg",
    genre: "Action",
    year: 2025,
    narrator: "Perfect",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/g81xwiojlrhd" },
      { title: "Part B", embed: "https://hgcloud.to/e/k2lx4acapfo9" },
      { title: "Part C", embed: "https://hgcloud.to/e/87wymel1fega" }
    ]
  },
     {
    title: "War room",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/unxQeVUi5DH01r7ZNvAHwpvX7UK.jpg",
    embed: "https://hgcloud.to/e/qe1jnrrdoxqw",
    genre: "Drama",
    year: 2015,
    narrator: "Perfect"
  },
     // ==================== SAVIMBI MOVIES ====================
  {
    title: "Can You See Us Mwambi?",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/yGxMFN4AArZ7PnB5plM90zcaF2i.jpg",
    genre: "Drama",
    year: 2020,
    narrator: "Savimbi",
    embed: "https://hgcloud.to/e/kn8jmgh2wijo"
  },
  {
    title: "Dracula Untold",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/m5h3NtZ2ZfryIHl1MvatmANvIqQ.jpg",
    genre: "Action",
    year: 2014,
    narrator: "Savimbi",
    embed: "https://hglink.to/e/n8d92j63wuzx"
  },
  {
    title: "Kindergarten Cop",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/nKnHWwkXyvhzCYWm3FyRAv3qBrl.jpg",
    genre: "Comedy",
    year: 1990,
    narrator: "Savimbi",
    embed: "https://drive.google.com/file/d/1ASBo051eRjWfcc4c7pQiBNlkc67f217P/preview?usp=drive_link"
  },
  {
    title: "Brotherhood",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/t1tRYdnDvv8wWB9gsFUV8pRqRFf.jpg",
    genre: "Action",
    year: 2019,
    narrator: "Savimbi",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/rikmxmrk4ujk" },
      { title: "Part B", embed: "https://hgcloud.to/e/jkeucyplx9ij" }
    ]
  },
  {
    title: "The Lone Ranger",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/yDuJGq8biNMW7zM3w95UaDJv0KG.jpg",
    genre: "Action",
    year: 2013,
    narrator: "Savimbi",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/rikmxmrk4ujk" },
      { title: "Part B", embed: "https://hgcloud.to/e/jkeucyplx9ij" }
    ]
  },
  {
    title: "Red Dawn",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/pwOcFK1hFZ5NJybBGfvzU6UHCPg.jpg",
    genre: "Action",
    year: 2012,
    narrator: "Savimbi",
    embed: "https://hgcloud.to/e/lbhbwp4l5zns"
  },
  {
    title: "Bilal: A New Breed of Hero",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ncWuEzxnXqssxRfHghZuUAIezCo.jpg",
    genre: "Cartoon",
    year: 2015,
    narrator: "Savimbi",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/hwugs7nr0ha3" },
      { title: "Part B", embed: "https://hgcloud.to/e/xnihoq8jxi27" }
    ]
  },
  {
    title: "Every Child is Special",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/puHRt6Raovm5ujGCdwLWvRv4NHU.jpg",
    genre: "Drama",
    year: 2007,
    narrator: "Savimbi",
    embed: "https://hgcloud.to/e/ds2m08wly6m4"
  },
  {
    title: "PK",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/z2x2Y4tncefsIU7h82gmUM5vnBJ.jpg",
    genre: "Comedy",
    year: 2014,
    narrator: "Savimbi",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/jerqv7yuh3ky" },
      { title: "Part B", embed: "https://hgcloud.to/e/45mzq96ez9c2" }
    ]
  },
  {
    title: "The Great Battle",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/gv5ByLHZfn7MUKpjJovRTr5URGg.jpg",
    genre: "Action",
    year: 2018,
    narrator: "Savimbi",
    embed: "https://hglink.to/e/2q8y6fvnqarf"
  },
  {
    title: "The Boy Who Harnessed the Wind",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/yOr7RxHw15MMXNxGMXSmngDqHyI.jpg",
    genre: "Drama",
    year: 2019,
    narrator: "Savimbi",
    embed: "https://hglink.to/e/6wg4l2cdzvl0"
  },
  {
    title: "Io Capitano",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/kGlZFwUQI5gAUdySNFfqGIkAF9n.jpg",
    genre: "Drama",
    year: 2023,
    narrator: "Savimbi",
    embed: "https://ghbrisk.com/e/11oo671p69ok"
  },
  {
    title: "Rebel Ridge",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/xEt2GSz9z5rSVpIHMiGdtf0czyf.jpg",
    genre: "Action",
    year: 2024,
    narrator: "Savimbi",
    parts: [
      { title: "Part A", embed: "https://iplayerhls.com/e/gnd4w9u1yrpw" },
      { title: "Part B", embed: "https://hgcloud.to/e/yrik3u1hwry7" }
    ]
  },
  {
    title: "Moonfall",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/odVv1sqVs0KxBXiA8bhIBlPgalx.jpg",
    genre: "Action",
    year: 2022,
    narrator: "Savimbi",
    embed: "https://playerwish.com/e/2w71zpb1403g"
  },
  {
    title: "Ballon d'Or",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bnQfwsiF5yCOMW5847dImT9yCwp.jpg",
    genre: "Drama",
    year: 2023,
    narrator: "Savimbi",
    embed: "https://drive.google.com/file/d/1pxUsLXbCK06BMtS1iY5MFU01QV2sUG-e/preview?usp=sharing"
  },
  {
    title: "The Tourist",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/vVmek9VTnsfpQTIFWtL9h4HhOIP.jpg",
    genre: "Thriller",
    year: 2010,
    narrator: "Savimbi",
    embed: "https://drive.google.com/file/d/1PdV3tqFIJiFt4O_RtlKBklsulJkXXoxg/preview?usp=sharing"
  },
  {
    title: "The Berlin File",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/bX8OXtPoxbJWcHszHmYQGhLtTmm.jpg",
    genre: "Action",
    year: 2013,
    narrator: "Savimbi",
    embed: "https://drive.google.com/file/d/1eSuP5QQAj2VrHyQSZtz_M3E20rxdXnRE/preview?usp=sharing"
  },

  // ==================== MASTER P MOVIES ====================
  {
    title: "Wrong Turn 5",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/8fABep8FSRpeo8Ea4j3rfnoVgkg.jpg",
    genre: "Horror",
    year: 2012,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/vuyuhrauamre"
  },
  {
    title: "Wrong Turn 6",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/cV1biK7jlHVXlQ7ErYe5MUSBGcx.jpg",
    genre: "Horror",
    year: 2014,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/rieac4f5t2fr"
  },
  {
    title: "Ip Man 1",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/9bUIrDKnesNbBL1nAl1nt7gtocE.jpg",
    genre: "Action",
    year: 2008,
    narrator: "Master p",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/fkvi80ju8aot" },
      { title: "Part B", embed: "https://hgcloud.to/e/tvm47did6j6f" }
    ]
  },
  {
    title: "Coco",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/6Ryitt95xrO8KXuqRGm1fUuNwqF.jpg",
    genre: "Cartoon",
    year: 2017,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/9kqxoodgblka"
  },
  {
    title: "Bigfoot Family",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/vn7sNO6CD8FBHBEVcOiNv08mjy1.jpg",
    genre: "Cartoon",
    year: 2020,
    narrator: "Master p",
    parts: [
      { title: "Part A", embed: "https://drive.google.com/file/d/1ov1Y2ZnNsUKkN7UUwGwCEAtmGA-dcrfB/preview?usp=sharing" },
      { title: "Part B", embed: "https://drive.google.com/file/d/1ietiWGz4_Vs3qUw3s97_uYSsRJy5PlR0/preview?usp=sharing" }
    ]
  },
  {
    title: "The Wild Blade of Strangers",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/9DZOU5qibB8WeXtzQ00Nl6tiqfw.jpg",
    genre: "Action",
    year: 2020,
    narrator: "Master p",
    parts: [
      { title: "Part A", embed: "https://drive.google.com/file/d/1QAMaAJ7pg3RFSGEtCsKi2_tNvsw8Bgn3/preview?usp=sharing" },
      { title: "Part B", embed: "https://drive.google.com/file/d/1kaMOAMHBi1P_sbsJgVMVk9ukZW0qa8ug/preview?usp=drive_link" }
    ]
  },
  {
    title: "Zootopia",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hlK0e0wAQ3VLuJcsfIYPvb4JVud.jpg",
    genre: "Cartoon",
    year: 2016,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/zajmvjrut6qh"
  },
  {
    title: "Luca",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/9x4i9uKGXt8IiiIF5Ey0DIoY738.jpg",
    genre: "Cartoon",
    year: 2021,
    narrator: "Master p",
    embed: "https://hglink.to/e/cojjbr4ne924"
  },
  {
    title: "The Incredibles",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/2LqaLgk4Z226KkgPJuiOQ58wvrm.jpg",
    genre: "Cartoon",
    year: 2004,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/xsb9dj6lxu66"
  },
  {
    title: "The Sea Beast",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/9Zfv4Ap1e8eKOYnZPtYaWhLkk0d.jpg",
    genre: "Cartoon",
    year: 2022,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/tjml8rd5f33p"
  },
  {
    title: "GOAT",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wfuqMlaExcoYiUEvKfVpUTt1v4u.jpg",
    genre: "Cartoon",
    year: 2016,
    narrator: "Master p",
    parts: [
      { title: "Part A", embed: "https://hgcloud.to/e/ebyrfwlunpfv" },
      { title: "Part B", embed: "https://hgcloud.to/e/cbcjbylkhdt1" }
    ]
  },
  {
    title: "Kirikou and the Sorceress",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/9RNrozaagFmpm6m0CP7q4XDcIXj.jpg",
    genre: "Cartoon",
    year: 1998,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/jj1qd519l9ft"
  },
  {
    title: "Kirikou and the Wild Beasts",
    type: "movie",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/yPWBxCxwMbwdvwcXagHNOPWrCig.jpg",
    genre: "Cartoon",
    year: 2005,
    narrator: "Master p",
    embed: "https://hgcloud.to/e/976pvwqqi0cn"
  },

  // ==================== SERIES ====================
  {
    title: "The Vampire Diaries",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/gbp4zM0FE0n23X4UFY5EBlacrog.jpg",
    genre: "Drama",
    year: 2009,
    narrator: "Sankara",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/g8tsb67m08hi" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/y3yjyg24gwj7" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/3rpdfkkft1x6" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/6fw0u5h0ua2i" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/ckwrpifks1fg" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/0v4qbh41lagi" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/02jqkxscsf5i" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/5xju8bi25gkn" },
          { title: "Episode 9", embed: "https://hgcloud.to/e/xa66m2bkxm0i" },
          { title: "Episode 10", embed: "https://hgcloud.to/e/92tpv2t0fjiw" },
          { title: "Episode 11", embed: "https://hgcloud.to/e/vb9esyrzeu9c" },
          { title: "Episode 12", embed: "https://hgcloud.to/e/yi6mn7ehzk5y" },
          { title: "Episode 13", embed: "https://hgcloud.to/e/dhpbseqk6bhf" },
          { title: "Episode 14", embed: "https://hgcloud.to/e/1tve01fw02ow" },
          { title: "Episode 15", embed: "https://hgcloud.to/e/quw94z494cqn" },
          { title: "Episode 16", embed: "https://hgcloud.to/e/x3021uyhumtv" },
          { title: "Episode 17", embed: "https://hgcloud.to/e/l6nmcvhh6uev" },
          { title: "Episode 18", embed: "https://hgcloud.to/e/fwqr1g9h14tf" },
          { title: "Episode 19", embed: "https://hgcloud.to/e/ebvqco48iabod" },
          { title: "Episode 20", embed: "https://hgcloud.to/e/6ggjj57e75cj" },
          { title: "Episode 21", embed: "https://hgcloud.to/e/po4u47z97fl7" },
          { title: "Episode 22 Final", embed: "https://hgcloud.to/e/ikxmqz40hgvd" }
        ]
      }
    ]
  },
  {
    title: "Prison Break",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/wnmNPaLvhnMeOqnWlhNkYCZxtda.jpg",
    genre: "Action",
    year: 2005,
    narrator: "Giti",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/t9dd5b30rhyu" },
          { title: "Episode 2", embed: "https://hglink.to/e/zg1xnyyz1w1m" },
          { title: "Episode 3", embed: "https://hglink.to/e/af01nwbssyuz" },
          { title: "Episode 4", embed: "https://hglink.to/e/ips7d7l8jcbx" },
          { title: "Episode 5", embed: "https://hglink.to/e/gikiv4rz5ea9" },
          { title: "Episode 6", embed: "https://hglink.to/e/b1u3dkwwmttb" },
          { title: "Episode 7", embed: "https://hglink.to/e/5bjnjlouv66k" },
          { title: "Episode 8", embed: "https://hglink.to/e/1k2rubbdkr9q" },
          { title: "Episode 9", embed: "https://hglink.to/e/9dyr0gndr4ck" },
          { title: "Episode 10", embed: "https://hglink.to/e/gs2b6lpuqwsi" },
          { title: "Episode 11", embed: "https://hglink.to/e/5vx1vjp7ebqm" },
          { title: "Episode 12", embed: "https://hglink.to/e/4f13gqvzv0u2" },
          { title: "Episode 13", embed: "https://hglink.to/e/pqk62935t3g3" },
          { title: "Episode 14", embed: "https://hglink.to/e/s76317l1twow" },
          { title: "Episode 15", embed: "https://hglink.to/e/z3g47s8e3ucg" },
          { title: "Episode 16", embed: "https://hglink.to/e/l4mhxln1pk7g" },
          { title: "Episode 17", embed: "https://hglink.to/e/nhj8ujpdt6nn" },
          { title: "Episode 18", embed: "https://hglink.to/e/aeyraxteg84t" },
          { title: "Episode 19", embed: "https://hglink.to/e/3o4m8f5hv2pl" },
          { title: "Episode 20", embed: "https://hglink.to/e/uqrd1naqe3d7" },
          { title: "Episode 21", embed: "https://hglink.to/e/m8rbcqzcwlkn" },
          { title: "Episode 22", embed: "https://hglink.to/e/anw6qwdx322v" }
        ]
      },
      {
        season: 2,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/n8hprqopz0up" },
          { title: "Episode 2", embed: "https://hglink.to/e/clyqbplizusm" },
          { title: "Episode 3", embed: "https://hglink.to/e/skfb7ypjxtnb" },
          { title: "Episode 4", embed: "https://hglink.to/e/6x5s52qeqvb0" },
          { title: "Episode 5", embed: "https://hglink.to/e/mmrv4e3b8m7v" },
          { title: "Episode 6", embed: "https://hglink.to/e/rsvds6buq6nz" },
          { title: "Episode 7", embed: "https://hglink.to/e/fe685x778zks" },
          { title: "Episode 8", embed: "https://hglink.to/e/cyw75sg8rpny" },
          { title: "Episode 9", embed: "https://hglink.to/e/76a501xcf182" },
          { title: "Episode 10", embed: "https://hglink.to/e/nm1s8ouvw229" },
          { title: "Episode 11", embed: "https://hglink.to/e/9h92fm30qi1i" },
          { title: "Episode 12", embed: "https://hglink.to/e/setug60hs03p" },
          { title: "Episode 13", embed: "https://hglink.to/e/4nyi4une5z95" },
          { title: "Episode 14", embed: "https://hglink.to/e/5enjcc00pkla" },
          { title: "Episode 15", embed: "https://hglink.to/e/i4bk8jcsnyak" },
          { title: "Episode 16", embed: "https://www.mediafire.com/file/1ob9lnuxaocbj7w/Prion+Break+S02+Ep16+Mp4.mp4/file" },
          { title: "Episode 17", embed: "https://hglink.to/e/gkmj7g4x535b" },
          { title: "Episode 18", embed: "https://hglink.to/e/7jgaywdqxtyg" },
          { title: "Episode 19", embed: "https://hglink.to/e/8ff3z3n23lug" },
          { title: "Episode 20", embed: "https://hglink.to/e/wuyfmt6u7ed5" },
          { title: "Episode 21", embed: "https://hglink.to/e/bq4c2vcb2949" },
          { title: "Episode 22", embed: "https://hglink.to/e/xs1ycvj9m6vt" }
        ]
      },
      {
        season: 3,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/688vh3a16ddo" },
          { title: "Episode 2", embed: "https://hglink.to/e/arxhgopxl9l6" },
          { title: "Episode 3", embed: "https://hglink.to/e/59tzms6m53d4" },
          { title: "Episode 4", embed: "https://hglink.to/e/ri1sq83ll222" },
          { title: "Episode 5", embed: "https://hglink.to/e/wf8bw4mphxb6" },
          { title: "Episode 6", embed: "https://hglink.to/e/90c1phu93d4k" },
          { title: "Episode 7", embed: "https://hglink.to/e/36y2p1jbug37" },
          { title: "Episode 8", embed: "https://hglink.to/e/xzlgcr37745p" },
          { title: "Episode 9", embed: "https://hglink.to/e/nzlgni4tlnkw" },
          { title: "Episode 10", embed: "https://hglink.to/e/by8djm0tpxa6" },
          { title: "Episode 11", embed: "https://hglink.to/e/iwzv9v4sg68p" },
          { title: "Episode 12", embed: "https://hglink.to/e/q2f3mg88monm" },
          { title: "Episode 13", embed: "https://hglink.to/e/hz1vu9o633vs" }
        ]
      },
      {
        season: 4,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/2igqc3j8bm9e" },
          { title: "Episode 2", embed: "https://hglink.to/e/qfaysikkl1il" },
          { title: "Episode 3", embed: "https://hglink.to/e/9o1wgwiw2zjb" },
          { title: "Episode 4", embed: "https://hglink.to/e/khjdcddduvhy" },
          { title: "Episode 5", embed: "https://hglink.to/e/v99ktfy3ne1o" },
          { title: "Episode 6", embed: "https://dhcplay.com/e/nzys4d0z7w1p" },
          { title: "Episode 7", embed: "https://dhcplay.com/e/85bdxvdbru6n" },
          { title: "Episode 8", embed: "https://dhcplay.com/e/eoggjx91uf9x" },
          { title: "Episode 9", embed: "https://dhcplay.com/e/wxycyqod1vr1" },
          { title: "Episode 10", embed: "https://dhcplay.com/e/cg5g0z5dn2rg" },
          { title: "Episode 11", embed: "https://hgcloud.to/e/8odi1kp0lpa1" },
          { title: "Episode 12", embed: "https://hgcloud.to/e/1x8sq8g29aac" },
          { title: "Episode 13", embed: "https://hgcloud.to/e/v395dscixlr8" },
          { title: "Episode 14", embed: "https://hgcloud.to/e/120rfhpltlu5" },
          { title: "Episode 15", embed: "https://hgcloud.to/e/ef26fdxkyny9" },
          { title: "Episode 16", embed: "https://hgcloud.to/e/of05wj3hjyki" },
          { title: "Episode 17", embed: "https://hgcloud.to/e/es2wqe9eq3sa" },
          { title: "Episode 18", embed: "https://hgcloud.to/e/uccibyhystil" },
          { title: "Episode 19", embed: "https://hgcloud.to/e/spzbav7uisbo" },
          { title: "Episode 20", embed: "https://hgcloud.to/e/8vgymwtwdovf" },
          { title: "Episode 21", embed: "https://hgcloud.to/e/yqzrirwec3x3" },
          { title: "Episode 22", embed: "https://hgcloud.to/e/f64eu15xkge4" }
        ]
      },
      {
        season: 5,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/xsbhauwx422l" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/z60c2u3qd8au" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/zdyl0061clad" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/56d1prcdw5t5" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/2dc3bwvm69zb" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/484zpufe4ki0" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/paun92fy5yfr" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/jqzi30ociv19" },
          { title: "Episode 9", embed: "https://hgcloud.to/e/nybxlmde8qf8" }
        ]
      }
    ]
  },
  {
    title: "Teach You a Lesson",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/fMECSPrTmRClSViMsXFYmiYIcWP.jpg",
    genre: "Drama",
    year: 2023,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/rkcsuqn0s1ro" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/6xtfga0k44qs" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/6ri4zyinxxnv" },
          { title: "Episode 4", embed: "https://www.mediafire.com/file/edpszlfh3dc5muo/TEACH_A_LESSON_EP_04_.mp4/file" }
        ]
      }
    ]
  },
  {
    title: "The Polygamist",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/vamznpYBCI9n7VhrI3mxuzff7XP.jpg",
    genre: "Drama",
    year: 2022,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/1c2vxaw1bzcs" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/hhc9ls0jixvz" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/30yjixprztr7" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/xi4zcwtlduig" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/bbx7zs6jlfjt" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/47lzg0mbb8uo" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/5e8kua3wafkq" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/unxj8zkby20t" },
          { title: "Episode 9", embed: "https://hgcloud.to/e/1m90wgisuab7" },
          { title: "Episode 10", embed: "https://hgcloud.to/e/ltz3pzdflkjp" },
          { title: "Episode 11", embed: "https://hgcloud.to/e/8jri107mf9nv" },
          { title: "Episode 12", embed: "https://hgcloud.to/e/ysf1y2ulrv9o" },
          { title: "Episode 13", embed: "https://hgcloud.to/e/e5lqxuru75fw" },
          { title: "Episode 14", embed: "https://hgcloud.to/e/iferw1cqcx8t" },
          { title: "Episode 15", embed: "https://hgcloud.to/e/pguluhbcbmti" },
          { title: "Episode 16", embed: "https://hgcloud.to/e/ncw80bzlxnk8" },
          { title: "Episode 17", embed: "https://hgcloud.to/e/h564vm5oaii8" },
          { title: "Episode 18", embed: "https://hgcloud.to/e/uoz18p4phmkh" },
          { title: "Episode 19", embed: "https://hgcloud.to/e/ed9zrh6v995b" },
          { title: "Episode 20", embed: "https://hgcloud.to/e/j7d9euegjy2i" },
          { title: "Episode 21", embed: "https://hgcloud.to/e/y9wigkvmtgef" },
          { title: "Episode 22 Final", embed: "https://hgcloud.to/e/7mz0xhbubmqh" }
        ]
      }
    ]
  },
  {
    title: "Smallville",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/pUhJGETy2sec4vEkiqJ9eGeIywc.jpg",
    genre: "Action",
    year: 2001,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/baaze3gxsg9e" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/umysrnz7s084" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/740sifhu7fvn" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/qpba6h30bb70" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/cg0q6iaoivl9" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/4jcf7sq3mtpi" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/qwubsroho1o9" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/5zni6jq5rhai" },
          { title: "Episode 9", embed: "https://hgcloud.to/e/bnkt2kdamgb9" },
          { title: "Episode 10", embed: "https://hgcloud.to/e/yqdl9xemr281" },
          { title: "Episode 11", embed: "https://hgcloud.to/e/fuctrzl0hbvl" },
          { title: "Episode 12", embed: "https://hgcloud.to/e/4j85hy1jlkji" },
          { title: "Episode 13", embed: "https://hgcloud.to/e/ii7be38k3z7q" },
          { title: "Episode 14", embed: "https://hgcloud.to/e/cvt3odjxki6b" },
          { title: "Episode 15", embed: "https://hgcloud.to/e/xst2t7zzfuzx" },
          { title: "Episode 16", embed: "https://hgcloud.to/e/y9mu1s36p6n3" },
          { title: "Episode 17", embed: "https://hgcloud.to/e/kp2hhm6zbmj6" },
          { title: "Episode 18", embed: "https://hgcloud.to/e/d1xhpzt4eyg3" }
        ]
      }
    ]
  },

  // ========== SERIES FROM THE DOCUMENT ==========

  // See (Rocky)
  {
    title: "See",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/lKDIhc9FQibDiBQ57n3ELfZCyZg.jpg",
    genre: "Action",
    year: 2019,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/556p4i8mvqwi" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/vn9wr9xgjql1" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/5rry8iyj1sii" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/zk602n928x1j" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/zk602n928x1j" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/75mxt99xw1d4" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/7m5j8typ2zcb" },
          { title: "Episode 8 Final", embed: "https://hgcloud.to/e/xu59lj2dkc5g" }
        ]
      }
    ]
  },

  // Billionaire's Bunker (Rocky)
  {
    title: "Billionaire's Bunker",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/hNVb60dPG34wYjazGgFolJhqfxp.jpg",
    genre: "Drama",
    year: 2025,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/ls80fximeppv" },
          { title: "Episode 2", embed: "https://hglink.to/e/hwip4aulf9nu" },
          { title: "Episode 3", embed: "https://hglink.to/e/j2tyoevo81tz" },
          { title: "Episode 4", embed: "https://hglink.to/e/xrv2yod5myrl" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/lsaxac0ljpd1" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/323m2ebi8ycw" },
          { title: "Episode 7", embed: "https://hgcloud.to/e/kiiflf78vczd" },
          { title: "Episode 8 Final", embed: "https://hgcloud.to/e/hhbsgt0s0wvk" }
        ]
      }
    ]
  },

  // Siempre Bruja (Rocky)
  {
    title: "Siempre Bruja",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/uzabhHPInLMsIozkW0IBVeXFRrY.jpg",
    genre: "Fantasy",
    year: 2019,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/ygex3qae1lxm" },
          { title: "Episode 2", embed: "https://hglink.to/e/xpdxhk2gjli0" },
          { title: "Episode 3", embed: "https://hglink.to/e/jk8j8nyq10wk" },
          { title: "Episode 4", embed: "https://hglink.to/e/3n5vi3vymoic" },
          { title: "Episode 5", embed: "https://hglink.to/e/reu03av8mmr9" },
          { title: "Episode 6", embed: "https://hglink.to/e/dc24c2ghe22w" },
          { title: "Episode 7", embed: "https://hglink.to/e/hkhlmc7g3n89" },
          { title: "Episode 8", embed: "https://hglink.to/e/afa3hba7myr8" },
          { title: "Episode 9", embed: "https://hglink.to/e/752tbc621age" },
          { title: "Episode 10 Final", embed: "https://hglink.to/e/5fmdi4o2db7r" }
        ]
      }
    ]
  },

  // La Casa de Papel (Money Heist) - Rocky
  {
    title: "La Casa de Papel",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/reEMJA1uzscCbkpeRJeTT2bjqUp.jpg",
    genre: "Crime",
    year: 2017,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://drive.google.com/file/d/16yOaYzzGBUptqub3rNYDDry3lSkZnQnC/preview?usp=drive_link" },
          { title: "Episode 2", embed: "https://drive.google.com/file/d/1zmVgxoK5zwE8uM326HDCGmdn8-BblzsX/preview?usp=drive_link" },
          { title: "Episode 3", embed: "https://drive.google.com/file/d/1Dulpj6mgLD4iv5MT-KwbdjkhPm_37ZIT/preview?usp=drive_link" },
          { title: "Episode 4A", embed: "https://drive.google.com/file/d/1hhxHomIm9GkXT8S9vmtRcQtupdUR4cm7/preview?usp=drive_link" },
          { title: "Episode 4B", embed: "https://drive.google.com/file/d/1jJWX_uq7-55udRXKzN-VdN4G3HJdB_ST/preview?usp=drive_link" },
          { title: "Episode 5", embed: "https://drive.google.com/file/d/1KdYmvwCldNnBCPwSVU9PMffNdPtdim0E/preview?usp=drive_link" },
          { title: "Episode 6", embed: "https://drive.google.com/file/d/1xw1aMPXcIID8LArbTewMu63kRr41Hsxt/preview?usp=drive_link" },
          { title: "Episode 7", embed: "https://drive.google.com/file/d/167OiMq-ru6FihMe1fWtT-RqSt7MTslVW/preview?usp=drive_link" },
          { title: "Episode 8", embed: "https://drive.google.com/file/d/1COXTiDtq-DvqBKnEPJOyu_cEwiqTMBd-/preview?usp=drive_link" },
          { title: "Episode 9", embed: "https://drive.google.com/file/d/1Y8jSqdb0pYrsRu5rD9XNXG3wwpCt9zQX/preview?usp=drive_link" },
          { title: "Episode 10", embed: "https://drive.google.com/file/d/1_Xykjf4ujoE3K8TsP0vjQ_UEqm-VF0vo/preview?usp=drive_link" },
          { title: "Episode 11", embed: "https://drive.google.com/file/d/1mHETvdzQcS5XeyyV2M6XNDI4mIrn5R05/preview?usp=drive_link" },
          { title: "Episode 12", embed: "https://drive.google.com/file/d/1WSDLxEG2hUUKHPdieZLPJvBzSm1wp8x9/preview?usp=drive_link" },
          { title: "Episode 13", embed: "https://drive.google.com/file/d/1O3tAYfRAMu_PL8JmWh9Ind73qjTlxjAj/preview?usp=drive_link" }
        ]
      },
      {
        season: 2,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/qmz9v478n20b" },
          { title: "Episode 2", embed: "https://hglink.to/e/wo9yc42kz132" },
          { title: "Episode 3", embed: "https://hglink.to/e/i7r51z20gakq" },
          { title: "Episode 4", embed: "https://hglink.to/e/mta8tm3bp3t3" },
          { title: "Episode 5", embed: "https://hglink.to/e/460bwmsm4h6n" },
          { title: "Episode 6", embed: "https://hglink.to/e/k5mapg91q5ci" },
          { title: "Episode 7", embed: "https://hglink.to/e/56arxft6c4bi" },
          { title: "Episode 8", embed: "https://hglink.to/e/3dswy4u4ukme" },
          { title: "Episode 9", embed: "https://hglink.to/e/36rbc54xiv90" }
        ]
      },
      {
        season: 3,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/ki3g4177c49c" },
          { title: "Episode 2", embed: "https://hglink.to/e/djaeh1gn9c9d" },
          { title: "Episode 3", embed: "https://hglink.to/e/kr14ftztw3xm" },
          { title: "Episode 4", embed: "https://hglink.to/e/aebwhm314mf6" },
          { title: "Episode 5", embed: "https://hglink.to/e/cy9bpuh8f4f0" },
          { title: "Episode 6", embed: "https://hglink.to/e/xdkbujdsmu72" },
          { title: "Episode 7", embed: "https://hglink.to/e/tci46nz19w7u" },
          { title: "Episode 8", embed: "https://hglink.to/e/yd15vq6ngkof" }
        ]
      },
      {
        season: 4,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/mqlp9f3kazuf" },
          { title: "Episode 2", embed: "https://hglink.to/e/bmug21o5q8wi" },
          { title: "Episode 3", embed: "https://hglink.to/e/q4lfdqzo5lrs" },
          { title: "Episode 4", embed: "https://hglink.to/e/vdhx7qbmad9p" },
          { title: "Episode 5", embed: "https://hglink.to/e/x1rxnrd9ytcz" },
          { title: "Episode 6", embed: "https://hglink.to/e/d8xihf49a6w2" },
          { title: "Episode 7", embed: "https://hglink.to/e/fo56unyb1846" },
          { title: "Episode 8", embed: "https://hglink.to/e/edi2o25vawka" }
        ]
      },
      {
        season: 5,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/bd7blzsvej91" },
          { title: "Episode 2", embed: "https://hglink.to/e/sg4kyzqfk7g8" },
          { title: "Episode 3", embed: "https://hglink.to/e/lkz7228267ma" },
          { title: "Episode 4", embed: "https://hglink.to/e/ma8o8z75xfbt" },
          { title: "Episode 5", embed: "https://hglink.to/e/uz1o4m8z33jj" },
          { title: "Episode 6", embed: "https://hglink.to/e/yeyw9b7sry19" },
          { title: "Episode 7", embed: "https://hglink.to/e/mdfwqvwxycpl" },
          { title: "Episode 8", embed: "https://hglink.to/e/emzj3p32jg85" },
          { title: "Episode 9", embed: "https://hglink.to/e/m6gax4n64ykk" },
          { title: "Episode 10", embed: "https://hglink.to/e/gozjzkac9tvr" }
        ]
      }
    ]
  },

  // Squid Game (Rocky)
  {
    title: "Squid Game",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/1QdXdRYfktUSONkl1oD5gc6Be0s.jpg",
    genre: "Thriller",
    year: 2021,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://drive.google.com/file/d/1GKLpK8LyWZ0WFnrJf4ykRFeLhTsFBMR9/preview?usp=drive_link" },
          { title: "Episode 2", embed: "https://drive.google.com/file/d/1tuFbzclIZBNzglO7PIdMXM560Ip20xWb/preview?usp=sharing" },
          { title: "Episode 3", embed: "https://drive.google.com/file/d/1Lae2aILaJGriKH1upLlbbt2orQIQIxjJ/preview?usp=sharing" },
          { title: "Episode 4", embed: "https://drive.google.com/file/d/1xGT7mg600Lm12OItommQQEMBbw-Y1pJ6/preview?usp=sharing" },
          { title: "Episode 5A", embed: "https://drive.google.com/file/d/1it1W32sEn5SohAG2KP4R65cQqN3LiK_5/preview?usp=sharing" },
          { title: "Episode 5B", embed: "https://drive.google.com/file/d/1n-LSfm329q_TsknCAT7ySxQsXmtwrq-W/preview?usp=sharing" },
          { title: "Episode 6", embed: "https://drive.google.com/file/d/1mfNXexsXKUh9DuGj1bcyBDwLlZecZyzO/preview?usp=sharing" },
          { title: "Episode 7", embed: "https://drive.google.com/file/d/1x0P_uRxrMdMYYqLtpEKQKAvHfDbRvdFu/preview?usp=sharing" },
          { title: "Episode 8", embed: "https://drive.google.com/file/d/1XVD7rBRmDq0whkYDRfRvzzPLCf0uVKeH/preview?usp=sharing" },
          { title: "Episode 9", embed: "https://drive.google.com/file/d/1OVS0--aNGaXC1B9VUYCbmbeklVp3Wjxr/preview?usp=sharing" }
        ]
      },
      {
        season: 2,
        episodes: [
          { title: "Episode 1", embed: "https://dhcplay.com/e/opwnhf75eb8l" },
          { title: "Episode 2", embed: "https://iplayerhls.com/e/2lii982d4508" },
          { title: "Episode 3", embed: "https://iplayerhls.com/e/jmfvdse4ubgz" },
          { title: "Episode 4", embed: "https://iplayerhls.com/e/81bgygx7w0g4" },
          { title: "Episode 5", embed: "https://iplayerhls.com/e/dnvuw5knyaq5" },
          { title: "Episode 6", embed: "https://iplayerhls.com/e/zv4sa8czmuky" },
          { title: "Episode 7", embed: "https://iplayerhls.com/e/rprlp4mdtbmz" }
        ]
      },
      {
        season: 3,
        episodes: [
          { title: "Episode 1", embed: "https://gradehgplus.com/e/eqnyg6zqj5xu" },
          { title: "Episode 2", embed: "https://gradehgplus.com/e/dj9tp46byvsv" },
          { title: "Episode 3", embed: "https://gradehgplus.com/e/7ghlqojvtwap" },
          { title: "Episode 4", embed: "https://gradehgplus.com/e/84zmj3jp9p7s" },
          { title: "Episode 5", embed: "https://gradehgplus.com/e/mnkut2wdnbj4" },
          { title: "Episode 6", embed: "https://gradehgplus.com/e/20i3rhhyemej" }
        ]
      }
    ]
  },

  // Triada (Giti)
  {
    title: "Triada",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/cuV5GizaYLjGB3yikqJ5EH2rLus.jpg",
    genre: "Crime",
    year: 2023,
    narrator: "Giti",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://dhcplay.com/e/qy8aryd1nchl" },
          { title: "Episode 2", embed: "https://dhcplay.com/e/i67sa0y607pm" },
          { title: "Episode 3", embed: "https://dhcplay.com/e/isyadln9z6h2" },
          { title: "Episode 4", embed: "https://dhcplay.com/e/6mn07g07xemi" },
          { title: "Episode 5", embed: "https://dhcplay.com/e/nft2m00u7tun" },
          { title: "Episode 6", embed: "https://dhcplay.com/e/itd2eba2wvhg" },
          { title: "Episode 7", embed: "https://dhcplay.com/e/vfnwtf9gbg7o" },
          { title: "Episode 8", embed: "https://dhcplay.com/e/3wuvuomj2ni2" }
        ]
      }
    ]
  },

  // Alex Rider (Rocky)
  {
    title: "Alex Rider",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/7VkzkvA0XckUClWrlkt4fnmTrkL.jpg",
    genre: "Action",
    year: 2020,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://drive.google.com/file/d/1oufkJQ8-qCdfFEpbFZQUsuVoFSQ4rKQn/preview?usp=drive_link" },
          { title: "Episode 2", embed: "https://drive.google.com/file/d/1uKFILh_GXYsFnDxmaMVOWX3nMXRdgUZm/preview?usp=drive_link" },
          { title: "Episode 3", embed: "https://drive.google.com/file/d/1TDNlMOlPkC4zUJ8R--Pu0LXeIMyqnIc3/preview?usp=drive_link" },
          { title: "Episode 4", embed: "https://drive.google.com/file/d/1luU3sAmnvm-dbOBQgA8Z1z7SvZoGomyc/preview?usp=drive_link" },
          { title: "Episode 5", embed: "https://drive.google.com/file/d/1JePEYRh-zeln2BTbpCjAx71pEJzHWfJS/preview?usp=drive_link" },
          { title: "Episode 6", embed: "https://drive.google.com/file/d/1VgwBmUdCtqfkUPUYs1hpeRqZ1DLOCwZ-/preview?usp=drive_link" },
          { title: "Episode 7", embed: "https://ghbrisk.com/e/gs98gob5rklx" },
          { title: "Episode 8", embed: "https://drive.google.com/file/d/1zR_nlgn0yzJUntn-NsIYzO44L2182xt3/preview?usp=drive_link" }
        ]
      }
    ]
  },

  // Shop for Killers (Rocky)
  {
    title: "Shop for Killers",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/7yUY1HUyQuybbvkAAhLzQ7x1l9g.jpg",
    genre: "Action",
    year: 2024,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://playerwish.com/e/lyxjb4wmcmik" },
          { title: "Episode 2", embed: "https://playerwish.com/e/cdsc1onv1oev" },
          { title: "Episode 3", embed: "https://playerwish.com/e/g1zkagiomt3l" },
          { title: "Episode 4", embed: "https://playerwish.com/e/syp0i9ymjcv9" },
          { title: "Episode 5", embed: "https://playerwish.com/e/ot25pk1942cf" },
          { title: "Episode 6", embed: "https://playerwish.com/e/xwk1qauwnr0b" },
          { title: "Episode 7", embed: "https://playerwish.com/e/wle5501g2dxb" },
          { title: "Episode 8", embed: "https://playerwish.com/e/zbyl9ghph0ht" }
        ]
      }
    ]
  },

  // Bridal Mask (Sankara)
  {
    title: "Bridal Mask",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/5EW5VUeTicxFKy4ZL8ugkRV1cxq.jpg",
    genre: "Drama",
    year: 2012,
    narrator: "Sankara",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://drive.google.com/file/d/1qdg4iv-GqvTH8LMeyhlLdejdgrLOawFk/preview?usp=sharing" },
          { title: "Episode 2", embed: "https://drive.google.com/file/d/16PZY1AhWkLWsspo3kC6TKhEGqnkUuh2g/preview?usp=sharing" },
          { title: "Episode 3", embed: "https://drive.google.com/file/d/1t4CZGSOvt1J1FLEVCoYVCeZIK0MgFbe_/preview?usp=sharing" },
          { title: "Episode 4", embed: "https://drive.google.com/file/d/1ml2yyEuEK6Nxcyf-nkr1bJfbnsQ2LuqZ/preview?usp=sharing" },
          { title: "Episode 5", embed: "https://drive.google.com/file/d/1rbQh-fXg5APBohkbHW3s0SyYzpU4v47D/preview?usp=sharing" },
          { title: "Episode 6", embed: "https://drive.google.com/file/d/1f83lZG9JfMlerwDHra6j3eDWFgzzMxJR/preview?usp=sharing" },
          { title: "Episode 7", embed: "https://drive.google.com/file/d/1Dl0BNyend-RY05dQRfyWJGZ98X-WYTcr/preview?usp=sharing" },
          { title: "Episode 8", embed: "https://drive.google.com/file/d/1KCKWXM3t3EyUeURcsQjnpz8B4V2AmDFz/preview?usp=sharing" },
          { title: "Episode 9", embed: "https://drive.google.com/file/d/1q-iNQZpnY7EECSsDXFo-0FSecVAuWhoh/preview?usp=sharing" },
          { title: "Episode 10", embed: "https://drive.google.com/file/d/1wrYq2FQTc0SefxO8ZEN6Z1yLowZTE9Yn/preview?usp=sharing" },
          { title: "Episode 11", embed: "https://drive.google.com/file/d/13Ca6vdikQtH-q3RAAnEOTV4uLGtnNVnG/preview?usp=sharing" },
          { title: "Episode 12", embed: "https://drive.google.com/file/d/1g1LsqvkLTsOTtwr9cpfScXEWPS8JwcjM/preview?usp=sharing" },
          { title: "Episode 13", embed: "https://drive.google.com/file/d/1ExECRDuNjktD9wuIYeT5LnaOyhUoEuq3/preview?usp=sharing" },
          { title: "Episode 14", embed: "https://www.mediafire.com/file/1zcvggrlaft2tk0/Bridal_Mask_Ep14.mp4/file" },
          { title: "Episode 15", embed: "https://drive.google.com/file/d/1h5z6tPRqYeACWRni77virC1GbDXcO5-9/preview?usp=sharing" },
          { title: "Episode 16", embed: "https://drive.google.com/file/d/116rC4M9t72XMP2CNMEwW37KfTboGzx4T/preview?usp=sharing" },
          { title: "Episode 17", embed: "https://drive.google.com/file/d/1mHzh4P6dv5lYuKM-fzUeXJ61Ye9XC62_/preview?usp=sharing" },
          { title: "Episode 18", embed: "https://drive.google.com/file/d/1AIvbRYis8Y3ug4C2gt4t16nMlJrM8akv/preview?usp=sharing" },
          { title: "Episode 19", embed: "https://drive.google.com/file/d/1uTwhfSRo5NzUmRFqV4w1v2C3b5_1stOe/preview?usp=sharing" },
          { title: "Episode 20", embed: "https://drive.google.com/file/d/16SMDy-xCJ4FNCxIGq_3B-kivQdA2zp80/preview?usp=sharing" },
          { title: "Episode 21", embed: "https://playerwish.com/e/f1eaxzmczbds" },
          { title: "Episode 22", embed: "https://playerwish.com/e/esee33j9n5rx" },
          { title: "Episode 23", embed: "https://playerwish.com/e/boa5b9ipt3b7" },
          { title: "Episode 24", embed: "https://playerwish.com/e/6pdu0ga8mp19" },
          { title: "Episode 25", embed: "https://playerwish.com/e/j8k3mfunujai" },
          { title: "Episode 26", embed: "https://playerwish.com/e/8mdhfqtfe95b" },
          { title: "Episode 27", embed: "https://playerwish.com/e/a8lzwc556y4f" },
          { title: "Episode 28 Final", embed: "https://playerwish.com/e/kzt71gb7dd9i" }
        ]
      }
    ]
  },

  // Outer Banks (Rocky)
  {
    title: "Outer Banks",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/ovDgO2LPfwdVRfvScAqo9aMiIW.jpg",
    genre: "Adventure",
    year: 2020,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://drive.google.com/file/d/1b_ky48OERKk8FuXBR5wBljMyTMg9nGcK/preview?usp=sharing" },
          { title: "Episode 2", embed: "https://drive.google.com/file/d/1oA1JYK3DgCtbK6sYW-OoxeWx09DAeZpZ/preview?usp=sharing" },
          { title: "Episode 3", embed: "https://drive.google.com/file/d/13nI6RtubPgBrdBWC_rZdBpF6vlYhpsMp/preview?usp=sharing" },
          { title: "Episode 4", embed: "https://drive.google.com/file/d/1m16NeR23KWw3mhxlzXexg8UL6Q5x-3dg/preview?usp=sharing" },
          { title: "Episode 5", embed: "https://drive.google.com/file/d/1xOFSklmZD3abRK9PSxUbcUYTC-21wexL/preview?usp=sharing" },
          { title: "Episode 6", embed: "https://drive.google.com/file/d/1T6zCuHsrUysq84IKBDzUP3BTIm7KrUdd/preview?usp=sharing" },
          { title: "Episode 7", embed: "https://drive.google.com/file/d/1ijW9Ww-PFO58Pz83Om7Bv3WNvMVsi6Ld/preview?usp=sharing" },
          { title: "Episode 8", embed: "https://www.mediafire.com/file/1o9xa1xdfh3p9a3/Outer_Banks_S01E08.mp4/file" },
          { title: "Episode 9", embed: "https://drive.google.com/file/d/1i_TOKnknMwkP4eoj-NE-8xEZz-1su4Uh/preview?usp=sharing" },
          { title: "Episode 10", embed: "https://drive.google.com/file/d/1ycGb8iL8BFwbrYdwSvF209fSJWNgdTGd/preview?usp=sharing" }
        ]
      },
      {
        season: 2,
        episodes: [
          { title: "Episode 1", embed: "https://hlswish.com/e/r8pg2tgx4fuj" },
          { title: "Episode 2", embed: "https://hlswish.com/e/f8b95nwvghfs" },
          { title: "Episode 3", embed: "https://hlswish.com/e/374hwu08qkm4" },
          { title: "Episode 4", embed: "https://hlswish.com/e/j5a0xyt9dz0n" },
          { title: "Episode 5", embed: "https://hlswish.com/e/i2yunynxv262" },
          { title: "Episode 6", embed: "https://hlswish.com/e/8numk3x50i56" },
          { title: "Episode 7", embed: "https://hlswish.com/e/ns4ifwkrp3dc" },
          { title: "Episode 8", embed: "https://hlswish.com/e/5dn2c2fcaoi5" },
          { title: "Episode 9", embed: "https://hlswish.com/e/fcapseqlzsfz" },
          { title: "Episode 10", embed: "https://hlswish.com/e/g2a1ru0cqoka" }
        ]
      },
      {
        season: 3,
        episodes: [
          { title: "Episode 1", embed: "https://hlswish.com/e/i02h158cjo7b" },
          { title: "Episode 2", embed: "https://hlswish.com/e/puefgnlmjxpx" },
          { title: "Episode 3", embed: "https://hlswish.com/e/jben9ralfwrh" },
          { title: "Episode 4", embed: "https://hlswish.com/e/j8i5we0r5ytx" },
          { title: "Episode 5", embed: "https://hlswish.com/e/ai0tbzn6e57j" },
          { title: "Episode 6", embed: "https://hlswish.com/e/6h6sqxxevyyk" },
          { title: "Episode 7", embed: "https://hlswish.com/e/53l2hwe5z7qs" },
          { title: "Episode 8", embed: "https://hlswish.com/e/w2gyrgjfx85n" },
          { title: "Episode 9", embed: "https://hlswish.com/e/bm2i6oh0zxus" },
          { title: "Episode 10", embed: "https://hlswish.com/e/8v98dwypspeb" }
        ]
      },
      {
        season: 4,
        episodes: [
          { title: "Episode 1", embed: "https://hlswish.com/e/f10rmbg9bm0z" },
          { title: "Episode 2", embed: "https://hlswish.com/e/ux4xamdsdkc8" },
          { title: "Episode 3", embed: "https://hlswish.com/e/ysr5u051d1w1" },
          { title: "Episode 4", embed: "https://hlswish.com/e/92rroo7wc7i0" },
          { title: "Episode 5", embed: "https://hlswish.com/e/q8d6xl00g2j0" },
          { title: "Episode 6", embed: "https://swishsrv.com/e/98wxhtgght8f" },
          { title: "Episode 7", embed: "https://swishsrv.com/e/5troa3ib6s7m" },
          { title: "Episode 8", embed: "https://swishsrv.com/e/65uivdxj87lo" },
          { title: "Episode 9", embed: "https://swishsrv.com/e/znelr6mg2inm" },
          { title: "Episode 10", embed: "https://swishsrv.com/e/lrzvna7awcei" }
        ]
      },
      {
        season: 5,
        episodes: [
          { title: "Episode 1", embed: "https://hgcloud.to/e/z2neincsteei" },
          { title: "Episode 2", embed: "https://hgcloud.to/e/ev9emhffcmmi" },
          { title: "Episode 3", embed: "https://hgcloud.to/e/4rkokmlbx3mq" },
          { title: "Episode 4", embed: "https://hgcloud.to/e/sdxaiyrij14v" },
          { title: "Episode 5", embed: "https://hgcloud.to/e/dgoyqwsnklck" },
          { title: "Episode 6", embed: "https://hgcloud.to/e/ywfiwgcu0g17" },
          { title: "Episode 7", embed: "https://filemoon.org/de/qw1zeDv43Xyn/embed" },
          { title: "Episode 8", embed: "https://hgcloud.to/e/prff5kcq942m" },
          { title: "Episode 9", embed: "https://hgcloud.to/e/dv9qxqwkatm5" },
          { title: "Episode 10", embed: "https://filemoon.org/en/jar3Xn4gG2dD/embed" }
        ]
      }
    ]
  },

  // Betaal (Rocky)
  {
    title: "Betaal",
    type: "series",
    thumbnail: "https://media.themoviedb.org/t/p/w300_and_h450_face/mhHzaSZVrltLOwCSCeKC3nXGMV1.jpg",
    genre: "Horror",
    year: 2020,
    narrator: "Rocky",
    seasons: [
      {
        season: 1,
        episodes: [
          { title: "Episode 1", embed: "https://hglink.to/e/rxaanxdf8mer" },
          { title: "Episode 2", embed: "https://hglink.to/e/4yvioodtvr4l" },
          { title: "Episode 3", embed: "https://hglink.to/e/r01g1pjw366q" },
          { title: "Episode 4 Final", embed: "https://hglink.to/e/nkpcb8tachek" }
        ]
      }
    ]
  }

];


setHero();
buildFilters();
renderMovies();