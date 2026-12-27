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
    const inWrapped = wrappedStore.has(type, item.id);
    const payload = esc(
      JSON.stringify({
        id: item.id,
        media_type: type,
        title,
        year: parseInt(year, 10) || 2020,
        rating: item.vote_average > 0 ? Number(Number(item.vote_average).toFixed(1)) : 0,
        runtime: type === 'tv' ? 380 : 115,
        poster_path: item.poster_path || null,
      })
    );
    return `
      <div class="media-card">
        <a href="${href}" class="card-link">
          <div class="poster-wrap">
            <img src="${esc(poster(item.poster_path))}" alt="${esc(title)}" width="342" height="513" loading="lazy" decoding="async" class="poster-img" />
            ${showType ? `<span class="card-type">${type === 'tv' ? 'TV' : 'Movie'}</span>` : ''}
            <span class="card-badge">★ ${esc(score)}</span>
            <button type="button" class="card-quick-add${inWrapped ? ' is-added' : ''}" data-quick-wrap="${payload}" title="${inWrapped ? 'In My Wrapped' : 'Add to My Wrapped'}" aria-label="${inWrapped ? 'Remove from' : 'Add'} ${esc(title)} to My Wrapped">${inWrapped ? '✓' : '+'}</button>
          </div>
          <div class="card-body">
            <h3 class="card-title">${esc(title)}</h3>
            <span class="card-sub">${esc(year)}</span>
          </div>
        </a>
      </div>`;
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
      const link = document.querySelector('.nav-links a[href^="/wrapped"]');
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

  // Separate "Want to Watch" Watchlist Store
  const WATCHLIST_KEY = 'mdb-watchlist-v1';
  const watchlistStore = {
    load() {
      try {
        const s = JSON.parse(localStorage.getItem(WATCHLIST_KEY) || '[]');
        if (Array.isArray(s)) return s;
      } catch {}
      return [];
    },
    save(arr) {
      try {
        localStorage.setItem(WATCHLIST_KEY, JSON.stringify(arr));
      } catch {}
    },
    has(type, id) {
      return this.load().some((x) => x.media_type === type && Number(x.id) === Number(id));
    },
    toggle(item) {
      const list = this.load();
      const idx = list.findIndex((x) => x.media_type === item.media_type && Number(x.id) === Number(item.id));
      let added = false;
      if (idx >= 0) list.splice(idx, 1);
      else {
        list.unshift(item);
        added = true;
      }
      this.save(list);
      return { added, count: list.length };
    },
  };

  function updateQuickWrapBtn(btn, active) {
    const isIcon = btn.classList.contains('card-quick-add');
    if (isIcon) {
      btn.classList.toggle('is-added', active);
      btn.textContent = active ? '✓' : '+';
    } else {
      btn.classList.toggle('btn-wrapped-added', active);
      btn.textContent = active ? '✓ In My Wrapped' : '+ Add to Wrapped';
    }
    btn.title = active ? 'In My Wrapped (click to remove)' : 'Add to My Wrapped';
  }

  // Sync static SSR MediaCard quick-add buttons on initial load
  function syncQuickAddButtons() {
    document.querySelectorAll('[data-quick-wrap]').forEach((btn) => {
      try {
        const item = JSON.parse(btn.dataset.quickWrap || '{}');
        updateQuickWrapBtn(btn, wrappedStore.has(item.media_type, item.id));
      } catch {}
    });
  }
  syncQuickAddButtons();

  // Delegated Quick-Add "+" click handler across all cards
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest?.('[data-quick-wrap]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      const base = JSON.parse(btn.dataset.quickWrap || '{}');
      if (!base.id) return;
      const { added } = wrappedStore.toggle({ ...base, genres: base.genres || [], watched2026: true });
      updateQuickWrapBtn(btn, added);
      // Lazily enrich genres & runtime in background so Wrapped stats stay exact
      if (added) {
        api(`${base.media_type}/${base.id}`)
          .then((det) => {
            const store = wrappedStore.load();
            const found = store.items.find((x) => x.media_type === base.media_type && Number(x.id) === Number(base.id));
            if (found) {
              const epRun = (det.episode_run_time && det.episode_run_time[0]) || 48;
              found.genres = (det.genres || []).map((g) => g.name);
              found.runtime = Math.round(det.runtime || (base.media_type === 'tv' ? epRun * Math.min(det.number_of_episodes || 8, 16) : 115));
              wrappedStore.save(store);
            }
          })
          .catch(() => {});
      }
    } catch {}
  });

  // Smart Hover/Touch Prefetch for instant Detail Page opens + Lightweight Top Progress Bar
  const prefetched = new Set();
  let hoverTimer;
  function maybePrefetch(target) {
    const a = target?.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!/^\/(?:movie|tv|person|collection)\/\d+/.test(href) || prefetched.has(href)) return;
    prefetched.add(href);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    document.head.appendChild(link);
  }
  document.addEventListener('pointerover', (e) => {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => maybePrefetch(e.target), 65);
  });
  document.addEventListener('touchstart', (e) => maybePrefetch(e.target), { passive: true });

  const navProgress = document.getElementById('nav-progress');
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const href = a.getAttribute('href') || '';
    if (href.startsWith('/') && !href.startsWith('//') && href !== window.location.pathname) {
      navProgress?.classList.add('is-loading');
    }
  });
  window.addEventListener('pageshow', () => navProgress?.classList.remove('is-loading'));

  // Theme toggle (crisp SVG Sun / Moon icons — zero emojis)
  const themeBtn = document.getElementById('theme-toggle-btn');
  const iconSun = document.getElementById('theme-icon-sun');
  const iconMoon = document.getElementById('theme-icon-moon');
  const syncThemeIcon = () => {
    const isLight = document.documentElement.dataset.theme === 'light';
    if (iconSun) iconSun.hidden = isLight;
    if (iconMoon) iconMoon.hidden = !isLight;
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

  // Explore Glassmorphic Dropdown Menu
  const exploreBtn = document.getElementById('explore-btn');
  const exploreMenu = document.getElementById('explore-menu');
  const closeExplore = () => {
    if (exploreMenu) exploreMenu.hidden = true;
    exploreBtn?.setAttribute('aria-expanded', 'false');
  };
  exploreBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = Boolean(exploreMenu?.hidden);
    if (exploreMenu) exploreMenu.hidden = !willOpen;
    exploreBtn.setAttribute('aria-expanded', String(willOpen));
  });
  document.addEventListener('click', (e) => {
    if (exploreMenu && !exploreMenu.hidden && !e.target.closest?.('#explore-dropdown')) {
      closeExplore();
    }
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
  let activeSearchIdx = -1;

  const QUICK_LINKS = [
    ['/movies/', 'Discover Movies', 'Filter by genre, decade, runtime, rating & streaming'],
    ['/tv/', 'Discover TV Shows', 'Browse series, seasons, networks & top picks'],
    ['/top-rated/', 'Top Rated Leaderboard', 'All-time classics ranked with 5,000+ votes'],
    ['/wrapped/', 'Cinema Wrapped', 'Build your movie archetype card & IG Story'],
    ['/genres/', 'Browse Genres', 'Explore 27+ official movie & TV categories'],
    ['/providers/', 'Streaming Platforms', 'See what is streaming in Indonesia & globally'],
  ];

  function renderQuickCommands() {
    if (!searchResults) return;
    activeSearchIdx = -1;
    searchResults.innerHTML =
      `<div class="cmd-section-label">Quick Navigation · Type to search movies, TV, people, or IMDb ID (tt...)</div>` +
      QUICK_LINKS.map(
        ([href, title, desc]) => `
        <a class="search-row cmd-row" href="${href}">
          <span class="cmd-arrow" aria-hidden="true">→</span>
          <div>
            <div class="fw-700">${title}</div>
            <div class="card-sub">${desc}</div>
          </div>
        </a>`
      ).join('') +
      `<div class="cmd-footer-hint"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>`;
  }

  function syncActiveSearchRow(nextIdx) {
    if (!searchResults) return;
    const rows = [...searchResults.querySelectorAll('a.search-row')];
    if (!rows.length) {
      activeSearchIdx = -1;
      return;
    }
    activeSearchIdx = ((nextIdx % rows.length) + rows.length) % rows.length;
    rows.forEach((row, i) => {
      const on = i === activeSearchIdx;
      row.classList.toggle('is-active', on);
      row.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) row.scrollIntoView({ block: 'nearest' });
    });
  }

  const openSearch = () => {
    if (!searchModal) return;
    searchModal.hidden = false;
    if (searchInput && searchInput.value.trim().length < 2) {
      renderQuickCommands();
    }
    searchInput?.focus();
    searchInput?.select();
  };
  const closeSearch = () => {
    if (searchModal) searchModal.hidden = true;
    activeSearchIdx = -1;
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
      closeExplore();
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
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      syncActiveSearchRow(activeSearchIdx + 1);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      syncActiveSearchRow(activeSearchIdx <= 0 ? -1 : activeSearchIdx - 1);
      return;
    }
    if (e.key === 'Enter') {
      const rows = searchResults ? [...searchResults.querySelectorAll('a.search-row')] : [];
      if (activeSearchIdx >= 0 && rows[activeSearchIdx]) {
        e.preventDefault();
        window.location.href = rows[activeSearchIdx].getAttribute('href') || '/';
        return;
      }
      const q = searchInput.value.trim();
      if (q.length >= 1) {
        e.preventDefault();
        window.location.href = `/search/?q=${encodeURIComponent(q)}`;
      }
    }
  });

  searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    activeSearchIdx = -1;
    const q = searchInput.value.trim();
    if (q.length < 2) {
      renderQuickCommands();
      return;
    }
    searchTimer = setTimeout(async () => {
      if (!searchResults) return;
      searchResults.innerHTML = '<div class="status-box">Searching...</div>';
      try {
        if (/^tt\d{6,}$/i.test(q)) {
          const found = await api(`find/${q.toLowerCase()}`, { external_source: 'imdb_id' });
          const hits = [
            ...(found.movie_results || []).map((x) => ({ ...x, media_type: 'movie' })),
            ...(found.tv_results || []).map((x) => ({ ...x, media_type: 'tv' })),
            ...(found.person_results || []).map((x) => ({ ...x, media_type: 'person' })),
          ];
          if (hits.length) {
            searchResults.innerHTML = hits
              .map((item) => {
                const type = item.media_type;
                const name = item.title || item.name || 'Untitled';
                const href = type === 'person' ? `/person/${item.id}` : `/${type}/${item.id}`;
                const img = type === 'person' ? profile(item.profile_path) : poster(item.poster_path);
                return `<a class="search-row" href="${href}"><img class="search-thumb" src="${esc(img)}" alt="" width="42" height="62" /><div><div class="fw-700">${esc(name)}</div><div class="card-sub">IMDb Match (${esc(q.toUpperCase())}) · ${type.toUpperCase()}</div></div></a>`;
              })
              .join('');
            syncActiveSearchRow(0);
            return;
          }
        }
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
          `<a class="search-row search-all-link" href="/search/?q=${encodeURIComponent(q)}">See all results for "${esc(q)}" →</a>`;
        syncActiveSearchRow(0);
      } catch {
        searchResults.innerHTML = '<div class="status-box">Search failed. Please try again.</div>';
      }
    }, 260);
  });

  // Floating Scroll-to-Top button
  const scrollBtn = document.createElement('button');
  scrollBtn.type = 'button';
  scrollBtn.className = 'scroll-top-btn';
  scrollBtn.setAttribute('aria-label', 'Scroll back to top');
  scrollBtn.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
  scrollBtn.hidden = true;
  document.body.appendChild(scrollBtn);
  const syncScrollTop = () => {
    scrollBtn.hidden = window.scrollY < 600;
  };
  window.addEventListener('scroll', syncScrollTop, { passive: true });
  scrollBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Mobile Collapsible Filter Drawer for any .catalog-layout page
  function initMobileFilterDrawers() {
    document.querySelectorAll('.catalog-layout').forEach((layout) => {
      const sidebar = layout.querySelector('.filter-sidebar');
      if (!sidebar || layout.dataset.mobileDrawerInit === '1') return;
      layout.dataset.mobileDrawerInit = '1';
      sidebar.classList.add('is-mobile-collapsed');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mobile-filter-toggle';
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML =
        '<span class="inline-icon-row"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg><span>Filters &amp; Sort</span></span><span class="mft-caret">Show ▾</span>';
      layout.insertBefore(btn, layout.firstChild);

      btn.addEventListener('click', () => {
        const collapsed = sidebar.classList.toggle('is-mobile-collapsed');
        btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        const caret = btn.querySelector('.mft-caret');
        if (caret) caret.textContent = collapsed ? 'Show ▾' : 'Hide ▴';
      });
    });
  }
  initMobileFilterDrawers();

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-retry-reload]')) {
      window.location.reload();
    }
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
    initMobileFilterDrawers,
    wrapped: wrappedStore,
    watchlist: watchlistStore,
  };
})();
