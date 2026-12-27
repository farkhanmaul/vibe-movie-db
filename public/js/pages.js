(() => {
  const M = window.MDB;
  if (!M) return;

  // 1. HOME: Trending Today / This Week toggle + Horizontal Poster Rail arrows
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
        grid.innerHTML = M.skeletonCards(12);
        try {
          const data = await M.api(`trending/all/${win}`);
          const list = (data.results || []).filter((x) => x.media_type !== 'person').slice(0, 12);
          grid.innerHTML = list.map((item) => M.cardHtml(item, 'movie', true)).join('');
        } catch {
          grid.innerHTML = '<div class="status-box">Failed to load trending titles.</div>';
        }
      });
    });

    document.querySelectorAll('[data-rail-prev], [data-rail-next]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.railPrev || btn.dataset.railNext;
        const rail = document.getElementById(id);
        if (!rail) return;
        const dir = btn.dataset.railPrev ? -1 : 1;
        rail.scrollBy({ left: dir * Math.max(320, Math.round(rail.clientWidth * 0.78)), behavior: 'smooth' });
      });
    });
  }

  // 2. DISCOVER: /movies & /tv (Right-hand sticky filter sidebar + Search)
  const discoverSec = document.querySelector('[data-page="discover"]');
  if (discoverSec) {
    const mediaType = discoverSec.dataset.mediaType || 'movie';
    const grid = document.getElementById('discover-grid');
    const formEl = document.getElementById('discover-form');
    const searchEl = document.getElementById('filter-search');
    const langEl = document.getElementById('filter-lang');
    const runtimeEl = document.getElementById('filter-runtime');
    const providerEl = document.getElementById('filter-provider');
    const monetizeEl = document.getElementById('filter-monetize');
    const certEl = document.getElementById('filter-cert');
    const genreEl = document.getElementById('filter-genre');
    const yearEl = document.getElementById('filter-year');
    const ratingEl = document.getElementById('filter-rating');
    const sortEl = document.getElementById('filter-sort');
    const resetBtn = document.getElementById('filter-reset');
    const countEl = document.getElementById('discover-count');
    const chipsEl = document.getElementById('discover-chips');
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');

    const urlParams = new URLSearchParams(window.location.search);
    let activeCat = urlParams.get('tab') || 'popular';
    let urlProvider = urlParams.get('provider') || '';
    if (urlProvider && providerEl) {
      if (![...providerEl.options].some((o) => o.value === urlProvider)) {
        const opt = document.createElement('option');
        opt.value = urlProvider;
        opt.textContent = `Provider #${urlProvider}`;
        providerEl.appendChild(opt);
      }
      providerEl.value = urlProvider;
    }
    let page = 1;
    let totalPages = 500;

    const hasFilters = () =>
      Boolean(
        langEl?.value ||
          runtimeEl?.value ||
          providerEl?.value ||
          monetizeEl?.value ||
          certEl?.value ||
          genreEl?.value ||
          yearEl?.value ||
          ratingEl?.value ||
          (sortEl?.value && sortEl.value !== 'popularity.desc')
      );

    function renderDiscoverChips() {
      if (!chipsEl) return;
      const chips = [];
      if (searchEl?.value.trim()) chips.push(['search', `Search: "${searchEl.value.trim()}"`]);
      if (langEl?.value) chips.push(['lang', `Lang: ${langEl.options[langEl.selectedIndex]?.text || ''}`]);
      if (runtimeEl?.value) chips.push(['runtime', `Duration: ${runtimeEl.options[runtimeEl.selectedIndex]?.text || ''}`]);
      if (providerEl?.value) chips.push(['provider', `Streaming ID: ${providerEl.options[providerEl.selectedIndex]?.text || ''}`]);
      if (monetizeEl?.value) chips.push(['monetize', `Access: ${monetizeEl.options[monetizeEl.selectedIndex]?.text || ''}`]);
      if (certEl?.value) chips.push(['cert', `Age: ≤ ${certEl.value}`]);
      if (genreEl?.value) chips.push(['genre', `Genre: ${genreEl.options[genreEl.selectedIndex]?.text || ''}`]);
      if (yearEl?.value) chips.push(['year', `Year: ${yearEl.value}`]);
      if (ratingEl?.value) chips.push(['rating', `Rating: ★ ${ratingEl.value}+`]);
      if (sortEl?.value && sortEl.value !== 'popularity.desc') {
        chips.push(['sort', `Sort: ${sortEl.options[sortEl.selectedIndex]?.text || ''}`]);
      }
      chipsEl.innerHTML = chips
        .map(([k, lbl]) => `<button type="button" class="active-chip" data-clear-filter="${k}">${M.esc(lbl)} ×</button>`)
        .join('');
      chipsEl.querySelectorAll('[data-clear-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.clearFilter;
          if (k === 'search' && searchEl) searchEl.value = '';
          if (k === 'lang' && langEl) langEl.value = '';
          if (k === 'runtime' && runtimeEl) runtimeEl.value = '';
          if (k === 'provider' && providerEl) providerEl.value = '';
          if (k === 'monetize' && monetizeEl) monetizeEl.value = '';
          if (k === 'cert' && certEl) certEl.value = '';
          if (k === 'genre' && genreEl) genreEl.value = '';
          if (k === 'year' && yearEl) yearEl.value = '';
          if (k === 'rating' && ratingEl) ratingEl.value = '';
          if (k === 'sort' && sortEl) sortEl.value = 'popularity.desc';
          page = 1;
          loadDiscover();
        });
      });
    }

    async function loadDiscover() {
      if (!grid) return;
      renderDiscoverChips();
      grid.innerHTML = M.skeletonCards(12);
      try {
        let data;
        const q = searchEl?.value.trim() || '';
        if (q.length >= 2) {
          const params = { query: q, page };
          if (yearEl?.value) {
            params[mediaType === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = yearEl.value;
          }
          data = await M.api(`search/${mediaType}`, params);
        } else if (hasFilters()) {
          const minVotes = mediaType === 'tv' ? 500 : 1000;
          const params = {
            page,
            sort_by: sortEl?.value || 'popularity.desc',
            with_genres: genreEl?.value || '',
            with_original_language: langEl?.value || '',
            'vote_average.gte': ratingEl?.value || '',
            'vote_count.gte': sortEl?.value === 'vote_average.desc' ? minVotes : '',
          };
          if (runtimeEl?.value === 'short') params['with_runtime.lte'] = 90;
          if (runtimeEl?.value === 'medium') {
            params['with_runtime.gte'] = 90;
            params['with_runtime.lte'] = 130;
          }
          if (runtimeEl?.value === 'long') params['with_runtime.gte'] = 150;
          if (providerEl?.value) {
            params.with_watch_providers = providerEl.value;
            params.watch_region = 'ID';
          }
          if (monetizeEl?.value) {
            params.with_watch_monetization_types = monetizeEl.value;
            params.watch_region = 'ID';
          }
          if (certEl?.value && mediaType === 'movie') {
            params.certification_country = 'US';
            params['certification.lte'] = certEl.value;
          }
          if (yearEl?.value) {
            params[mediaType === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = yearEl.value;
          }
          data = await M.api(`discover/${mediaType}`, params);
        } else if (activeCat === 'top_rated') {
          data = await M.api(`discover/${mediaType}`, {
            page,
            sort_by: 'vote_average.desc',
            'vote_count.gte': mediaType === 'tv' ? 2000 : 5000,
          });
        } else {
          data = await M.api(`${mediaType}/${activeCat}`, { page });
        }

        let items = data.results || [];
        if (q.length >= 2 && ratingEl?.value) {
          items = items.filter((x) => Number(x.vote_average || 0) >= Number(ratingEl.value));
        }
        if (q.length >= 2 && genreEl?.value) {
          const gid = Number(genreEl.value);
          items = items.filter((x) => Array.isArray(x.genre_ids) && x.genre_ids.includes(gid));
        }

        totalPages = Math.min(data.total_pages || 1, 500);
        const totalRes = Number(data.total_results || items.length).toLocaleString();
        if (countEl) {
          countEl.textContent = `Showing ${items.length} of ${totalRes} ${mediaType === 'tv' ? 'TV shows' : 'movies'}`;
        }
        grid.innerHTML = items.length
          ? items.map((x) => M.cardHtml(x, mediaType, false)).join('')
          : '<div class="status-box">No titles match your search or filters.</div>';
        if (pageInfo) pageInfo.textContent = `Page ${page} of ${totalPages}`;
        if (prevBtn) prevBtn.disabled = page <= 1;
        if (nextBtn) nextBtn.disabled = page >= totalPages;
      } catch {
        grid.innerHTML = '<div class="status-box">Could not load results. Please retry.</div>';
      }
    }

    formEl?.addEventListener('submit', (e) => {
      e.preventDefault();
      page = 1;
      loadDiscover();
    });

    let searchDebounce;
    searchEl?.addEventListener('input', () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        page = 1;
        loadDiscover();
      }, 280);
    });

    discoverSec.querySelectorAll('[data-cat]').forEach((btn) => {
      if (btn.dataset.cat === activeCat) {
        discoverSec.querySelectorAll('[data-cat]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      }
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        page = 1;
        if (searchEl) searchEl.value = '';
        if (langEl) langEl.value = '';
        if (runtimeEl) runtimeEl.value = '';
        if (providerEl) providerEl.value = '';
        if (monetizeEl) monetizeEl.value = '';
        if (certEl) certEl.value = '';
        if (genreEl) genreEl.value = '';
        if (yearEl) yearEl.value = '';
        if (ratingEl) ratingEl.value = '';
        if (sortEl) sortEl.value = 'popularity.desc';
        discoverSec.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('active', b === btn));
        loadDiscover();
      });
    });

    [langEl, runtimeEl, providerEl, monetizeEl, certEl, genreEl, yearEl, ratingEl, sortEl].forEach((el) => {
      el?.addEventListener('change', () => {
        page = 1;
        loadDiscover();
      });
    });

    resetBtn?.addEventListener('click', () => {
      if (searchEl) searchEl.value = '';
      if (langEl) langEl.value = '';
      if (runtimeEl) runtimeEl.value = '';
      if (providerEl) providerEl.value = '';
      if (monetizeEl) monetizeEl.value = '';
      if (certEl) certEl.value = '';
      if (genreEl) genreEl.value = '';
      if (yearEl) yearEl.value = '';
      if (ratingEl) ratingEl.value = '';
      if (sortEl) sortEl.value = 'popularity.desc';
      page = 1;
      loadDiscover();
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

    if ((urlParams.get('tab') && urlParams.get('tab') !== 'popular') || urlProvider) {
      loadDiscover();
    }
  }

  // 3. TOP RATED LEADERBOARD: /top-rated (Ranked List + Credibility Vote Threshold)
  const trSec = document.querySelector('[data-page="top-rated"]');
  if (trSec) {
    const listEl = document.getElementById('tr-list');
    const minVotesEl = document.getElementById('tr-min-votes');
    const genreEl = document.getElementById('tr-genre');
    const yearEl = document.getElementById('tr-year');
    const resetBtn = document.getElementById('tr-reset');
    const countEl = document.getElementById('tr-count');
    const chipsEl = document.getElementById('tr-chips');
    const prevBtn = document.getElementById('tr-prev');
    const nextBtn = document.getElementById('tr-next');
    const pageInfo = document.getElementById('tr-page-info');
    let type = 'movie';
    let page = 1;
    let totalPages = 500;
    let genreCache = {};

    function renderTrChips() {
      if (!chipsEl) return;
      const defVotes = type === 'tv' ? '2000' : '5000';
      const chips = [];
      if (minVotesEl?.value && minVotesEl.value !== defVotes) {
        chips.push(['votes', `Min Votes: ${Number(minVotesEl.value).toLocaleString()}+`]);
      }
      if (genreEl?.value) chips.push(['genre', `Genre: ${genreEl.options[genreEl.selectedIndex]?.text || ''}`]);
      if (yearEl?.value) chips.push(['year', `Year: ${yearEl.value}`]);
      chipsEl.innerHTML = chips
        .map(([k, lbl]) => `<button type="button" class="active-chip" data-clear-tr="${k}">${M.esc(lbl)} ×</button>`)
        .join('');
      chipsEl.querySelectorAll('[data-clear-tr]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.clearTr;
          if (k === 'votes' && minVotesEl) minVotesEl.value = defVotes;
          if (k === 'genre' && genreEl) genreEl.value = '';
          if (k === 'year' && yearEl) yearEl.value = '';
          page = 1;
          loadTopRated();
        });
      });
    }

    async function getGenreMap(t) {
      if (genreCache[t]) return genreCache[t];
      try {
        const d = await M.api(`genre/${t}/list`);
        genreCache[t] = new Map((d.genres || []).map((g) => [g.id, g.name]));
      } catch {
        genreCache[t] = new Map();
      }
      return genreCache[t];
    }

    function renderRankRow(item, rank, t, gMap) {
      const title = item.title || item.name || 'Untitled';
      const year = (item.release_date || item.first_air_date || '').slice(0, 4) || 'TBA';
      const score = Number(item.vote_average || 0);
      const pct = Math.min(100, Math.round(score * 10));
      const votes = Number(item.vote_count || 0).toLocaleString();
      const genres = (item.genre_ids || [])
        .slice(0, 3)
        .map((id) => gMap.get(id))
        .filter(Boolean)
        .join(' · ');
      const topCls = rank <= 3 ? ` rank-top-${rank}` : '';
      return `
        <a href="/${t}/${item.id}" class="rank-row">
          <div class="rank-num${topCls}">#${rank}</div>
          <img src="${M.esc(M.poster(item.poster_path, 'w154'))}" alt="${M.esc(title)}" width="54" height="81" loading="lazy" decoding="async" class="rank-thumb" />
          <div class="rank-info">
            <div class="rank-title">${M.esc(title)}</div>
            <div class="rank-meta">
              <span>${M.esc(year)}</span>
              ${genres ? `<span>· ${M.esc(genres)}</span>` : ''}
            </div>
            ${item.overview ? `<p class="rank-overview">${M.esc(item.overview)}</p>` : ''}
          </div>
          <div class="rank-score-col">
            <div class="rank-score">★ ${score.toFixed(2)}</div>
            <div class="rank-votes">${votes} votes</div>
            <progress class="rank-bar" value="${pct}" max="100"></progress>
          </div>
        </a>`;
    }

    async function loadTopRated() {
      if (!listEl) return;
      renderTrChips();
      listEl.innerHTML = M.skeletonRanks(8);
      try {
        const minVotes = Number(minVotesEl?.value || (type === 'tv' ? 2000 : 5000));
        const params = {
          page,
          sort_by: 'vote_average.desc',
          'vote_count.gte': minVotes,
          with_genres: genreEl?.value || '',
        };
        if (yearEl?.value) {
          params[type === 'tv' ? 'first_air_date_year' : 'primary_release_year'] = yearEl.value;
        }
        const [data, gMap] = await Promise.all([M.api(`discover/${type}`, params), getGenreMap(type)]);
        const items = data.results || [];
        totalPages = Math.min(data.total_pages || 1, 500);
        const offset = (page - 1) * 20;
        const totalRes = Number(data.total_results || items.length).toLocaleString();
        if (countEl) {
          countEl.textContent = `Ranked #${offset + 1}–${offset + items.length} of ${totalRes} (${minVotes.toLocaleString()}+ votes)`;
        }
        listEl.innerHTML = items.length
          ? items.map((x, idx) => renderRankRow(x, offset + idx + 1, type, gMap)).join('')
          : '<div class="status-box">No titles match these criteria. Try lowering the minimum votes threshold.</div>';
        if (pageInfo) pageInfo.textContent = `Page ${page} of ${totalPages}`;
        if (prevBtn) prevBtn.disabled = page <= 1;
        if (nextBtn) nextBtn.disabled = page >= totalPages;
      } catch {
        listEl.innerHTML = '<div class="status-box">Failed to load top rated titles.</div>';
      }
    }

    trSec.querySelectorAll('[data-tr-type]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        type = btn.dataset.trType;
        page = 1;
        trSec.querySelectorAll('[data-tr-type]').forEach((b) => b.classList.toggle('active', b === btn));
        if (minVotesEl) minVotesEl.value = type === 'tv' ? '2000' : '5000';
        if (genreEl) {
          const gMap = await getGenreMap(type);
          genreEl.innerHTML =
            '<option value="">All Genres</option>' +
            [...gMap.entries()].map(([id, name]) => `<option value="${id}">${M.esc(name)}</option>`).join('');
        }
        loadTopRated();
      });
    });

    [minVotesEl, genreEl, yearEl].forEach((el) => {
      el?.addEventListener('change', () => {
        page = 1;
        loadTopRated();
      });
    });

    resetBtn?.addEventListener('click', () => {
      if (minVotesEl) minVotesEl.value = type === 'tv' ? '2000' : '5000';
      if (genreEl) genreEl.value = '';
      if (yearEl) yearEl.value = '';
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

      if (resultsEl) resultsEl.innerHTML = `<div class="media-grid">${M.skeletonCards(10)}</div>`;
      try {
        if (/^tt\d{6,}$/i.test(q)) {
          const found = await M.api(`find/${q.toLowerCase()}`, { external_source: 'imdb_id' });
          const hits = [
            ...(found.movie_results || []).map((x) => ({ ...x, media_type: 'movie' })),
            ...(found.tv_results || []).map((x) => ({ ...x, media_type: 'tv' })),
            ...(found.person_results || []).map((x) => ({ ...x, media_type: 'person' })),
          ];
          if (hits.length) {
            resultsEl.innerHTML = `<div class="media-grid">${hits
              .map((item) =>
                item.media_type === 'person'
                  ? `<a href="/person/${item.id}" class="person-card"><div class="poster-wrap"><img src="${M.esc(M.profile(item.profile_path, 'w300'))}" alt="${M.esc(item.name)}" width="300" height="450" class="poster-img" /><span class="card-type">IMDb Match</span></div><div class="card-body"><h3 class="card-title">${M.esc(item.name)}</h3></div></a>`
                  : M.cardHtml(item, item.media_type, true)
              )
              .join('')}</div>`;
            if (pager) pager.hidden = true;
            return;
          }
        }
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
            if (type === 'collection') {
              return `
                <a href="/collection/${item.id}" class="media-card">
                  <div class="poster-wrap">
                    <img src="${M.esc(M.poster(item.poster_path))}" alt="${M.esc(item.name)}" width="342" height="513" loading="lazy" class="poster-img" />
                    <span class="card-type">Franchise</span>
                  </div>
                  <div class="card-body">
                    <h3 class="card-title">${M.esc(item.name)}</h3>
                    <span class="card-sub">Movie Collection</span>
                  </div>
                </a>`;
            }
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

  // 5. GENRES HUB: /genres (Movie/TV switcher + live quick filter)
  const genresSec = document.querySelector('[data-page="genres"]');
  if (genresSec) {
    const movieGrid = document.getElementById('genre-grid-movie');
    const tvGrid = document.getElementById('genre-grid-tv');
    const filterInput = document.getElementById('genre-filter-input');

    genresSec.querySelectorAll('[data-genre-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isTv = btn.dataset.genreTab === 'tv';
        genresSec.querySelectorAll('[data-genre-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        if (movieGrid) movieGrid.hidden = isTv;
        if (tvGrid) tvGrid.hidden = !isTv;
      });
    });

    filterInput?.addEventListener('input', () => {
      const q = filterInput.value.trim().toLowerCase();
      genresSec.querySelectorAll('[data-genre-name]').forEach((card) => {
        const name = card.dataset.genreName || '';
        card.hidden = Boolean(q && !name.includes(q));
      });
    });
  }

  // 6. PEOPLE HUB: /people (Trending / Popular + Search + Department filter)
  const pplSec = document.querySelector('[data-page="people"]');
  if (pplSec) {
    const grid = document.getElementById('people-grid');
    const countEl = document.getElementById('people-count');
    const searchEl = document.getElementById('ppl-search');
    const deptEl = document.getElementById('ppl-dept');
    const resetBtn = document.getElementById('ppl-reset');
    const prevBtn = document.getElementById('ppl-prev');
    const nextBtn = document.getElementById('ppl-next');
    const pageInfo = document.getElementById('ppl-page-info');
    let tab = 'trending';
    let page = 1;
    let totalPages = 500;

    async function loadPeople() {
      if (!grid) return;
      grid.innerHTML = M.skeletonCards(10);
      try {
        const q = searchEl?.value.trim() || '';
        const data =
          q.length >= 2
            ? await M.api('search/person', { query: q, page })
            : await M.api(tab === 'popular' ? 'person/popular' : 'trending/person/week', { page });
        let list = data.results || [];
        if (deptEl?.value) list = list.filter((p) => p.known_for_department === deptEl.value);
        totalPages = Math.min(data.total_pages || 1, 500);
        if (countEl) countEl.textContent = `Showing ${list.length} people (page ${page} of ${totalPages})`;
        grid.innerHTML = list.length
          ? list
              .map((p) => {
                const kf = (p.known_for || []).map((x) => x.title || x.name).filter(Boolean).slice(0, 2).join(', ');
                return `
                  <a href="/person/${p.id}" class="person-card">
                    <div class="poster-wrap">
                      <img src="${M.esc(M.profile(p.profile_path, 'w300'))}" alt="${M.esc(p.name)}" width="300" height="450" loading="lazy" class="poster-img" />
                      ${p.known_for_department ? `<span class="card-type">${M.esc(p.known_for_department)}</span>` : ''}
                    </div>
                    <div class="card-body">
                      <h3 class="card-title">${M.esc(p.name)}</h3>
                      <span class="card-sub">${M.esc(kf || p.known_for_department || 'Talent')}</span>
                    </div>
                  </a>`;
              })
              .join('')
          : '<div class="status-box">No people matched your filter.</div>';
        if (pageInfo) pageInfo.textContent = `Page ${page} of ${totalPages}`;
        if (prevBtn) prevBtn.disabled = page <= 1;
        if (nextBtn) nextBtn.disabled = page >= totalPages;
      } catch {
        grid.innerHTML = '<div class="status-box">Failed to load people.</div>';
      }
    }

    pplSec.querySelectorAll('[data-people-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tab = btn.dataset.peopleTab;
        page = 1;
        pplSec.querySelectorAll('[data-people-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        loadPeople();
      });
    });

    let pplTimer;
    searchEl?.addEventListener('input', () => {
      clearTimeout(pplTimer);
      pplTimer = setTimeout(() => { page = 1; loadPeople(); }, 280);
    });
    deptEl?.addEventListener('change', () => { page = 1; loadPeople(); });
    resetBtn?.addEventListener('click', () => {
      if (searchEl) searchEl.value = '';
      if (deptEl) deptEl.value = '';
      page = 1;
      loadPeople();
    });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; loadPeople(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; loadPeople(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  }

  // 7. PROVIDERS DIRECTORY & TMDB LIVE METADATA: /providers
  const provSec = document.querySelector('[data-page="providers"]');
  if (provSec) {
    const mGrid = document.getElementById('prov-grid-movie');
    const tGrid = document.getElementById('prov-grid-tv');
    const metaBox = document.getElementById('tmdb-meta-box');

    provSec.querySelectorAll('[data-prov-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isTv = btn.dataset.provTab === 'tv';
        provSec.querySelectorAll('[data-prov-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        if (mGrid) mGrid.hidden = isTv;
        if (tGrid) tGrid.hidden = !isTv;
      });
    });

    async function loadMeta(tab) {
      if (!metaBox) return;
      metaBox.innerHTML = '<div class="muted">Loading live TMDB metadata...</div>';
      try {
        if (tab === 'changes') {
          const [mc, tc] = await Promise.all([M.api('movie/changes', { page: 1 }), M.api('tv/changes', { page: 1 })]);
          const mIds = (mc.results || []).filter((x) => !x.adult).slice(0, 20);
          const tIds = (tc.results || []).filter((x) => !x.adult).slice(0, 20);
          metaBox.innerHTML = `
            <div class="stat-label mb-16">Recently Updated Movies (24h · ${(mc.total_results || 0).toLocaleString()} total)</div>
            <div class="chip-list mb-16">${mIds.map((x) => `<a href="/movie/${x.id}" class="chip">Movie #${x.id}</a>`).join('')}</div>
            <div class="stat-label mb-16">Recently Updated TV Shows (24h · ${(tc.total_results || 0).toLocaleString()} total)</div>
            <div class="chip-list">${tIds.map((x) => `<a href="/tv/${x.id}" class="chip">TV #${x.id}</a>`).join('')}</div>`;
        } else if (tab === 'countries') {
          const list = await M.api('configuration/countries');
          metaBox.innerHTML = `<div class="chip-list">${(list || []).slice(0, 80).map((c) => `<span class="chip">${M.esc(c.iso_3166_1)} · ${M.esc(c.english_name)}</span>`).join('')}</div>`;
        } else if (tab === 'languages') {
          const list = await M.api('configuration/languages');
          metaBox.innerHTML = `<div class="chip-list">${(list || []).slice(0, 80).map((l) => `<span class="chip">${M.esc(l.iso_639_1)} · ${M.esc(l.english_name)}</span>`).join('')}</div>`;
        } else if (tab === 'jobs') {
          const list = await M.api('configuration/jobs');
          metaBox.innerHTML = `<div class="crew-dept-grid">${(list || [])
            .map(
              (d) => `
            <div class="crew-dept-box">
              <div class="stat-label mb-16">${M.esc(d.department)} (${(d.jobs || []).length})</div>
              <div class="card-sub">${M.esc((d.jobs || []).slice(0, 8).join(', '))}</div>
            </div>`
            )
            .join('')}</div>`;
        }
      } catch {
        metaBox.innerHTML = '<div class="muted">Could not load metadata right now.</div>';
      }
    }

    provSec.querySelectorAll('[data-meta-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        provSec.querySelectorAll('[data-meta-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        loadMeta(btn.dataset.metaTab);
      });
    });
    loadMeta('changes');
  }
})();
