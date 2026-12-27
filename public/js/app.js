(() => {
  const IMG = 'https://image.tmdb.org/t/p';

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function poster(path, size = 'w342') {
    return path ? `${IMG}/${size}${path}` : '/placeholder-poster.svg';
  }

  function backdrop(path, size = 'w1280') {
    return path ? `${IMG}/${size}${path}` : '/placeholder-backdrop.svg';
  }

  function profile(path, size = 'w185') {
    return path ? `${IMG}/${size}${path}` : '/placeholder-person.svg';
  }

  async function api(path, params = {}) {
    const url = new URL(`/api/tmdb/${path.replace(/^\/+/, '')}`, window.location.origin);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`API ${res.status}`);
    return res.json();
  }

  function cardHtml(item, fallbackType = 'movie', showType = false) {
    const type = item.media_type === 'tv' || item.media_type === 'movie' ? item.media_type : fallbackType;
    const title = item.title || item.name || 'Untitled';
    const year = (item.release_date || item.first_air_date || '').slice(0, 4) || 'TBA';
    const score = item.vote_average > 0 ? Number(item.vote_average).toFixed(1) : 'NR';
    const href = `/${type}/${item.id}`;
    return `
      <a href="${href}" class="media-card">
        <div class="poster-wrap">
          <img src="${esc(poster(item.poster_path))}" alt="${esc(title)}" width="342" height="513" loading="lazy" decoding="async" class="poster-img" />
          ${showType ? `<span class="card-type">${type === 'tv' ? 'TV' : 'Movie'}</span>` : ''}
          <span class="card-badge">★ ${esc(score)}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(title)}</h3>
          <span class="card-sub">${esc(year)}</span>
        </div>
      </a>`;
  }

  function formatRuntime(mins) {
    if (!mins) return '';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h ? `${h}h ${m}m` : `${m}m`;
  }

  function formatMoney(n) {
    if (!n || n <= 0) return '—';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
  }

  function skeletonCards(n = 12) {
    return Array.from(
      { length: n },
      () => `
      <div class="skel-card" aria-hidden="true">
        <div class="skel skel-poster"></div>
        <div class="skel-body">
          <div class="skel skel-line"></div>
          <div class="skel skel-line-sm"></div>
        </div>
      </div>`
    ).join('');
  }

  function skeletonRanks(n = 8) {
    return Array.from({ length: n }, () => '<div class="skel skel-rank-row" aria-hidden="true"></div>').join('');
  }

  // Shared Cinema Wrapped LocalStorage Store (connects Detail pages <-> /wrapped)
  const WRAPPED_KEY = 'mdb-custom-wrapped-v2';
  const wrappedStore = {
    load() {
      try {
        const s = JSON.parse(localStorage.getItem(WRAPPED_KEY) || 'null');
        if (s && Array.isArray(s.items)) return s;
      } catch {}
      return { owner: 'You', period: '2026 Wrapped', items: [] };
    },
    save(data) {
      try {
        localStorage.setItem(WRAPPED_KEY, JSON.stringify(data));
      } catch {}
      this.syncNavBadge();
    },
    has(type, id) {
      return this.load().items.some((x) => x.media_type === type && Number(x.id) === Number(id));
    },
    toggle(item) {
      const data = this.load();
      const idx = data.items.findIndex((x) => x.media_type === item.media_type && Number(x.id) === Number(item.id));
      let added = false;
      if (idx >= 0) {
        data.items.splice(idx, 1);
      } else {
        data.items.push(item);
        added = true;
      }
      this.save(data);
      return { added, count: data.items.length };
    },
    syncNavBadge() {
      const link = document.querySelector('.nav-links a[href="/wrapped"]');
      if (!link) return;
      const count = this.load().items.length;
      let badge = link.querySelector('.nav-count-badge');
      if (count > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'nav-count-badge';
          link.appendChild(badge);
        }
        badge.textContent = String(count);
      } else if (badge) {
        badge.remove();
      }
    },
  };
  wrappedStore.syncNavBadge();

  // Theme toggle
  const themeBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');
  const syncThemeIcon = () => {
    const isLight = document.documentElement.dataset.theme === 'light';
    if (themeIcon) themeIcon.textContent = isLight ? '🌙' : '☀️';
  };
  syncThemeIcon();
  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('mdb-theme', next);
    } catch {}
    syncThemeIcon();
  });

  // Mobile nav toggle
  const menuBtn = document.getElementById('mobile-menu-btn');
  const nav = document.getElementById('primary-nav');
  menuBtn?.addEventListener('click', () => {
    const open = nav?.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(Boolean(open)));
  });

  // Trailer modal
  const trailerModal = document.getElementById('trailer-modal');
  const trailerContainer = document.getElementById('trailer-container');
  const trailerTitle = document.getElementById('trailer-title');
  const closeTrailer = () => {
    if (trailerModal) trailerModal.hidden = true;
    if (trailerContainer) trailerContainer.innerHTML = '';
  };
  document.getElementById('close-trailer-btn')?.addEventListener('click', closeTrailer);
  trailerModal?.addEventListener('click', (e) => {
    if (e.target === trailerModal) closeTrailer();
  });
  function openTrailer(key, title) {
    if (!trailerModal || !trailerContainer || !key) return;
    if (trailerTitle) trailerTitle.textContent = title || 'Official Trailer';
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}?autoplay=1&rel=0`;
    iframe.title = title || 'Official Trailer';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    trailerContainer.innerHTML = '';
    trailerContainer.appendChild(iframe);
    trailerModal.hidden = false;
  }

  // Instant Search Modal
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('modal-search-input');
  const searchResults = document.getElementById('modal-search-results');
  const openSearch = () => {
    if (!searchModal) return;
    searchModal.hidden = false;
    searchInput?.focus();
  };
  const closeSearch = () => {
    if (searchModal) searchModal.hidden = true;
  };
  document.getElementById('open-search-btn')?.addEventListener('click', openSearch);
  document.getElementById('close-search-btn')?.addEventListener('click', closeSearch);
  searchModal?.addEventListener('click', (e) => {
    if (e.target === searchModal) closeSearch();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSearch();
      closeTrailer();
      return;
    }
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openSearch();
    }
  });

  let searchTimer;
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = searchInput.value.trim();
      if (q.length >= 1) {
        e.preventDefault();
        window.location.href = `/search?q=${encodeURIComponent(q)}`;
      }
    }
  });

  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const q = searchInput.value.trim();
    if (q.length < 2) {
      if (searchResults) searchResults.innerHTML = '<div class="status-box">Type at least 2 characters to search TMDB...</div>';
      return;
    }
    searchTimer = setTimeout(async () => {
      if (!searchResults) return;
      searchResults.innerHTML = '<div class="status-box">Searching...</div>';
      try {
        const data = await api('search/multi', { query: q, page: 1 });
        const rows = (data.results || []).slice(0, 10);
        if (!rows.length) {
          searchResults.innerHTML = `<div class="status-box">No results for "${esc(q)}".</div>`;
          return;
        }
        searchResults.innerHTML =
          rows
            .map((item) => {
              const type = item.media_type;
              const name = item.title || item.name || 'Untitled';
              const href = type === 'person' ? `/person/${item.id}` : `/${type}/${item.id}`;
              const img = type === 'person' ? profile(item.profile_path) : poster(item.poster_path);
              const meta =
                type === 'person'
                  ? item.known_for_department || 'Person'
                  : `${type === 'tv' ? 'TV Series' : 'Movie'} · ${(item.release_date || item.first_air_date || '').slice(0, 4) || 'TBA'}${item.vote_average ? ` · ★ ${item.vote_average.toFixed(1)}` : ''}`;
              return `
                <a class="search-row" href="${href}">
                  <img class="search-thumb" src="${esc(img)}" alt="" width="42" height="62" loading="lazy" />
                  <div>
                    <div class="fw-700">${esc(name)}</div>
                    <div class="card-sub">${esc(meta)}</div>
                  </div>
                </a>`;
            })
            .join('') +
          `<a class="search-row search-all-link" href="/search?q=${encodeURIComponent(q)}">See all results for "${esc(q)}" →</a>`;
      } catch {
        searchResults.innerHTML = '<div class="status-box">Search failed. Please try again.</div>';
      }
    }, 260);
  });

  // Expose tiny helper namespace for page scripts
  window.MDB = {
    esc,
    poster,
    backdrop,
    profile,
    api,
    cardHtml,
    formatRuntime,
    formatMoney,
    openTrailer,
    skeletonCards,
    skeletonRanks,
    wrapped: wrappedStore,
  };
})();
