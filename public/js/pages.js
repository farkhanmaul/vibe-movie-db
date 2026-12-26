(() => {
  const M = window.MDB;
  if (!M) return;

  // 1. HOME: Trending Today / This Week toggle
  const homeSec = document.querySelector('[data-page="home"]');
  if (homeSec) {
    const grid = document.getElementById('trending-grid');
    homeSec.querySelectorAll('[data-trending-window]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const win = btn.dataset.trendingWindow;
        homeSec.querySelectorAll('[data-trending-window]').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        if (!grid) return;
        grid.innerHTML = '<div class="status-box">Loading trending titles...</div>';
        try {
          const data = await M.api(`trending/all/${win}`);
          const list = (data.results || []).filter((x) => x.media_type !== 'person').slice(0, 12);
          grid.innerHTML = list.map((item) => M.cardHtml(item, 'movie', true)).join('');
        } catch {
          grid.innerHTML = '<div class="status-box">Failed to load trending titles.</div>';
        }
      });
    });
  }

  // 2. DISCOVER: /movies & /tv
  const discoverSec = document.querySelector('[data-page="discover"]');
  if (discoverSec) {
    const mediaType = discoverSec.dataset.mediaType || 'movie';
    const grid = document.getElementById('discover-grid');
    const genreEl = document.getElementById('filter-genre');
    const yearEl = document.getElementById('filter-year');
    const ratingEl = document.getElementById('filter-rating');
    const sortEl = document.getElementById('filter-sort');
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');

    const urlParams = new URLSearchParams(window.location.search);
    let activeCat = urlParams.get('tab') || 'popular';
    let page = 1;
    let totalPages = 500;

    const hasFilters = () => Boolean(genreEl?.value || yearEl?.value || ratingEl?.value || (sortEl?.value && sortEl.value !== 'popularity.desc'));

    async function loadDiscover() {
      if (!grid) return;
      grid.innerHTML = '<div class="status-box">Loading catalog...</div>';
      try {
        let data;
        if (hasFilters()) {
          const params = {
            page,
            sort_by: sortEl?.value || 'popularity.desc',
            with_genres: genreEl?.value || '',
            'vote_average.gte': ratingEl?.value || '',
            'vote_count.gte': sortEl?.value === 'vote_average.desc' ? 200 : '',
          };
          if (yearEl?.value) {
            params[mediaType === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = yearEl.value;
          }
          data = await M.api(`discover/${mediaType}`, params);
        } else {
          data = await M.api(`${mediaType}/${activeCat}`, { page });
        }
        const items = data.results || [];
        totalPages = Math.min(data.total_pages || 1, 500);
        grid.innerHTML = items.length
          ? items.map((x) => M.cardHtml(x, mediaType, false)).join('')
          : '<div class="status-box">No titles match your filters.</div>';
        if (pageInfo) pageInfo.textContent = `Page ${page} of ${totalPages}`;
        if (prevBtn) prevBtn.disabled = page <= 1;
        if (nextBtn) nextBtn.disabled = page >= totalPages;
      } catch {
        grid.innerHTML = '<div class="status-box">Could not load results. Please retry.</div>';
      }
    }

    discoverSec.querySelectorAll('[data-cat]').forEach((btn) => {
      if (btn.dataset.cat === activeCat) {
        discoverSec.querySelectorAll('[data-cat]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      }
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        page = 1;
        if (genreEl) genreEl.value = '';
        if (yearEl) yearEl.value = '';
        if (ratingEl) ratingEl.value = '';
        if (sortEl) sortEl.value = 'popularity.desc';
        discoverSec.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('active', b === btn));
        loadDiscover();
      });
    });

    [genreEl, yearEl, ratingEl, sortEl].forEach((el) => {
      el?.addEventListener('change', () => {
        page = 1;
        loadDiscover();
      });
    });

    prevBtn?.addEventListener('click', () => {
      if (page > 1) {
        page--;
        loadDiscover();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    nextBtn?.addEventListener('click', () => {
      if (page < totalPages) {
        page++;
        loadDiscover();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    if (urlParams.get('tab') && urlParams.get('tab') !== 'popular') {
      loadDiscover();
    }
  }

  // 3. TOP RATED: /top-rated
  const trSec = document.querySelector('[data-page="top-rated"]');
  if (trSec) {
    const grid = document.getElementById('tr-grid');
    const yearEl = document.getElementById('tr-year');
    const prevBtn = document.getElementById('tr-prev');
    const nextBtn = document.getElementById('tr-next');
    const pageInfo = document.getElementById('tr-page-info');
    let type = 'movie';
    let page = 1;
    let totalPages = 500;

    async function loadTopRated() {
      if (!grid) return;
      grid.innerHTML = '<div class="status-box">Loading top rated...</div>';
      try {
        let data;
        if (yearEl?.value) {
          const params = {
            page,
            sort_by: 'vote_average.desc',
            'vote_count.gte': 150,
          };
          params[type === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = yearEl.value;
          data = await M.api(`discover/${type}`, params);
        } else {
          data = await M.api(`${type}/top_rated`, { page });
        }
        const items = data.results || [];
        totalPages = Math.min(data.total_pages || 1, 500);
        grid.innerHTML = items.length
          ? items.map((x) => M.cardHtml(x, type, false)).join('')
          : '<div class="status-box">No titles found for this year.</div>';
        if (pageInfo) pageInfo.textContent = `Page ${page} of ${totalPages}`;
        if (prevBtn) prevBtn.disabled = page <= 1;
        if (nextBtn) nextBtn.disabled = page >= totalPages;
      } catch {
        grid.innerHTML = '<div class="status-box">Failed to load top rated titles.</div>';
      }
    }

    trSec.querySelectorAll('[data-tr-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        type = btn.dataset.trType;
        page = 1;
        trSec.querySelectorAll('[data-tr-type]').forEach((b) => b.classList.toggle('active', b === btn));
        loadTopRated();
      });
    });

    yearEl?.addEventListener('change', () => {
      page = 1;
      loadTopRated();
    });
    prevBtn?.addEventListener('click', () => {
      if (page > 1) {
        page--;
        loadTopRated();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    nextBtn?.addEventListener('click', () => {
      if (page < totalPages) {
        page++;
        loadTopRated();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  // 4. DEDICATED SEARCH PAGE: /search
  const searchSec = document.querySelector('[data-page="search"]');
  if (searchSec) {
    const form = document.getElementById('search-page-form');
    const input = document.getElementById('search-page-input');
    const resultsEl = document.getElementById('search-page-results');
    const pager = document.getElementById('search-pagination');
    const prevBtn = document.getElementById('sp-prev');
    const nextBtn = document.getElementById('sp-next');
    const pageInfo = document.getElementById('sp-page-info');

    let scope = 'multi';
    let page = 1;
    let totalPages = 1;

    async function runSearch() {
      const q = input?.value.trim() || '';
      if (q.length < 2) {
        if (resultsEl) resultsEl.innerHTML = '<div class="status-box">Enter at least 2 characters to search.</div>';
        if (pager) pager.hidden = true;
        return;
      }
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('q', q);
      window.history.replaceState({}, '', nextUrl);

      if (resultsEl) resultsEl.innerHTML = '<div class="status-box">Searching TMDB...</div>';
      try {
        const data = await M.api(`search/${scope}`, { query: q, page });
        const items = data.results || [];
        totalPages = Math.min(data.total_pages || 1, 500);
        if (!items.length) {
          resultsEl.innerHTML = `<div class="status-box">No results found for "${M.esc(q)}".</div>`;
          if (pager) pager.hidden = true;
          return;
        }
        const cards = items
          .map((item) => {
            const type = scope === 'multi' ? item.media_type : scope;
            if (type === 'person') {
              return `
                <a href="/person/${item.id}" class="person-card">
                  <div class="poster-wrap">
                    <img src="${M.esc(M.profile(item.profile_path, 'w300'))}" alt="${M.esc(item.name)}" width="300" height="450" loading="lazy" class="poster-img" />
                    <span class="card-type">Person</span>
                  </div>
                  <div class="card-body">
                    <h3 class="card-title">${M.esc(item.name)}</h3>
                    <span class="card-sub">${M.esc(item.known_for_department || 'Talent')}</span>
                  </div>
                </a>`;
            }
            return M.cardHtml(item, type === 'tv' ? 'tv' : 'movie', scope === 'multi');
          })
          .join('');
        resultsEl.innerHTML = `<div class="media-grid">${cards}</div>`;
        if (pager) pager.hidden = totalPages <= 1;
        if (pageInfo) pageInfo.textContent = `Page ${page} of ${totalPages}`;
        if (prevBtn) prevBtn.disabled = page <= 1;
        if (nextBtn) nextBtn.disabled = page >= totalPages;
      } catch {
        resultsEl.innerHTML = '<div class="status-box">Search failed. Please try again.</div>';
      }
    }

    searchSec.querySelectorAll('[data-search-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        scope = btn.dataset.searchType;
        page = 1;
        searchSec.querySelectorAll('[data-search-type]').forEach((b) => b.classList.toggle('active', b === btn));
        runSearch();
      });
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      page = 1;
      runSearch();
    });

    let debounce;
    input?.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        page = 1;
        runSearch();
      }, 300);
    });

    prevBtn?.addEventListener('click', () => {
      if (page > 1) {
        page--;
        runSearch();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    nextBtn?.addEventListener('click', () => {
      if (page < totalPages) {
        page++;
        runSearch();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    const initQ = new URLSearchParams(window.location.search).get('q');
    if (initQ && input) {
      input.value = initQ;
      runSearch();
    }
  }
})();
