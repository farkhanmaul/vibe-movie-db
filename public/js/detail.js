(() => {
  const M = window.MDB;
  const root = document.getElementById('detail-root');
  if (!M || !root) return;

  const kind = root.dataset.detailKind;

  function readInitial() {
    const el = document.getElementById('tmdb-initial');
    if (!el) return null;
    try {
      return JSON.parse(el.textContent || '{}');
    } catch {
      return null;
    }
  }

  function extractId() {
    const match = window.location.pathname.match(/\/([A-Za-z0-9]+)\/?$/);
    return match ? match[1] : null;
  }

  function pickTrailer(videos) {
    const list = (videos?.results || []).filter((v) => v.site === 'YouTube');
    return (
      list.find((v) => v.type === 'Trailer' && v.official) ||
      list.find((v) => v.type === 'Trailer') ||
      list.find((v) => v.type === 'Teaser') ||
      list[0] ||
      null
    );
  }

  function movieCert(releaseDates) {
    const results = releaseDates?.results || [];
    for (const region of ['ID', 'US']) {
      const entry = results.find((r) => r.iso_3166_1 === region);
      const cert = entry?.release_dates?.find((x) => x.certification)?.certification;
      if (cert) return `${region}: ${cert}`;
    }
    return '';
  }

  function tvCert(contentRatings) {
    const results = contentRatings?.results || [];
    for (const region of ['ID', 'US']) {
      const entry = results.find((r) => r.iso_3166_1 === region);
      if (entry?.rating) return `${region}: ${entry.rating}`;
    }
    return '';
  }

  const SVG_ICONS = {
    imdb: '<svg width="26" height="14" viewBox="0 0 38 18" fill="none" aria-hidden="true"><rect x="0.75" y="0.75" width="36.5" height="16.5" rx="3" stroke="currentColor" stroke-width="1.5"/><text x="19" y="13" text-anchor="middle" font-size="11" font-weight="800" font-family="system-ui,sans-serif" fill="currentColor">IMDb</text></svg>',
    instagram: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
    x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    facebook: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.5V21h3.3z"/></svg>',
    tiktok: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.28 8.28 0 0 0 4.77 1.5V6.92a4.8 4.8 0 0 1-1.01-.23z"/></svg>',
    youtube: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
    wikidata: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 5h2v14H2V5zm3.5 0h1v14h-1V5zm2.5 0h2.5v14H8V5zm4 0h1v14h-1V5zm2.5 0h2.5v14h-2.5V5zm4 0h1v14h-1V5zm2.5 0H22v14h-1V5z"/></svg>',
    heart: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  };

  let fxCachePromise = null;
  function getFxData() {
    if (!fxCachePromise) {
      fxCachePromise = fetch('/api/fx')
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    }
    return fxCachePromise;
  }

  function getSavedCurrency() {
    try {
      return localStorage.getItem('mdb_currency') === 'IDR' ? 'IDR' : 'USD';
    } catch {
      return 'USD';
    }
  }

  function saveCurrency(curr) {
    try {
      localStorage.setItem('mdb_currency', curr);
    } catch {}
  }

  function formatCompactIdr(usd, rate) {
    const idr = usd * rate;
    if (idr >= 1e12) return `Rp ${(idr / 1e12).toFixed(2).replace('.', ',')} T`;
    if (idr >= 1e9) return `Rp ${(idr / 1e9).toFixed(1).replace('.', ',')} M`;
    if (idr >= 1e6) return `Rp ${Math.round(idr / 1e6).toLocaleString('id-ID')} Jt`;
    return `Rp ${Math.round(idr).toLocaleString('id-ID')}`;
  }

  function formatFullIdr(usd, rate) {
    return `Rp ${Math.round(usd * rate).toLocaleString('id-ID')}`;
  }

  function formatCompactUsd(usd) {
    if (usd >= 1e9) return `$${(usd / 1e9).toFixed(2)}B`;
    if (usd >= 1e6) return `$${(usd / 1e6).toFixed(1)}M`;
    return `$${Number(usd).toLocaleString('en-US')}`;
  }

  function interpolateCpi(cpiMap, year) {
    if (!cpiMap || !year) return null;
    if (cpiMap[year]) return cpiMap[year];
    const yrs = Object.keys(cpiMap)
      .map(Number)
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    if (!yrs.length) return null;
    if (year <= yrs[0]) return cpiMap[yrs[0]];
    if (year >= yrs[yrs.length - 1]) return cpiMap[yrs[yrs.length - 1]];
    let lo = yrs[0];
    let hi = yrs[yrs.length - 1];
    for (const y of yrs) {
      if (y <= year) lo = y;
      if (y >= year) {
        hi = y;
        break;
      }
    }
    if (lo === hi) return cpiMap[lo];
    const ratio = (year - lo) / (hi - lo);
    return cpiMap[lo] + (cpiMap[hi] - cpiMap[lo]) * ratio;
  }

  function formatReviewHtml(raw) {
    const clean = String(raw || '').replace(/\r\n/g, '\n').trim();
    if (!clean) return '<p>No review content.</p>';
    const blocks = clean.split(/\n{2,}/);
    return blocks
      .map((para) => {
        let s = M.esc(para.trim());
        s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        s = s.replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
        s = s.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
        s = s.replace(/\n/g, '<br>');
        return `<p>${s}</p>`;
      })
      .join('');
  }

  function stripReviewMarkdown(raw) {
    return String(raw || '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/(^|[\s(])[_*]([^_*]+)[_*](?=[\s).,!?:;]|$)/g, '$1$2')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function renderLangSeg(attrs = '') {
    return `<span class="lang-seg" role="group" aria-label="Language" ${attrs}>
      <button type="button" class="lang-seg-btn active" data-lang-choice="en" aria-pressed="true">EN</button>
      <button type="button" class="lang-seg-btn" data-lang-choice="id" aria-pressed="false">ID</button>
    </span>`;
  }

  function ensureDetailModal() {
    let backdrop = document.getElementById('detail-overlay-modal');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.id = 'detail-overlay-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML = `
      <div class="modal-panel wide detail-modal-panel">
        <div class="detail-modal-head">
          <div>
            <h2 class="detail-modal-title" id="detail-modal-title"></h2>
            <p class="card-sub" id="detail-modal-sub"></p>
          </div>
          <button type="button" class="icon-btn" id="detail-modal-close" aria-label="Close modal">${SVG_ICONS.close}</button>
        </div>
        <div class="detail-modal-body" id="detail-modal-body"></div>
      </div>`;
    document.body.appendChild(backdrop);
    const close = () => {
      backdrop.hidden = true;
      document.body.classList.remove('modal-open');
    };
    backdrop.querySelector('#detail-modal-close')?.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !backdrop.hidden) close();
    });
    return backdrop;
  }

  function openDetailModal(title, subtitle, bodyHtml) {
    const backdrop = ensureDetailModal();
    const titleEl = backdrop.querySelector('#detail-modal-title');
    const subEl = backdrop.querySelector('#detail-modal-sub');
    const bodyEl = backdrop.querySelector('#detail-modal-body');
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.textContent = subtitle || '';
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    backdrop.hidden = false;
    document.body.classList.add('modal-open');
    return bodyEl;
  }

  function renderExternalLinks(ext, isPerson = false) {
    if (!ext) return '';
    const links = [];
    if (ext.imdb_id) {
      links.push([`https://www.imdb.com/${isPerson ? 'name' : 'title'}/${encodeURIComponent(ext.imdb_id)}/`, 'IMDb', 'imdb', true]);
    }
    if (ext.instagram_id) {
      links.push([`https://www.instagram.com/${encodeURIComponent(ext.instagram_id)}/`, 'Instagram', 'instagram', false]);
    }
    if (ext.twitter_id) {
      links.push([`https://x.com/${encodeURIComponent(ext.twitter_id)}`, 'X', 'x', false]);
    }
    if (ext.facebook_id) {
      links.push([`https://www.facebook.com/${encodeURIComponent(ext.facebook_id)}`, 'Facebook', 'facebook', false]);
    }
    if (ext.tiktok_id) {
      links.push([`https://www.tiktok.com/@${encodeURIComponent(ext.tiktok_id)}`, 'TikTok', 'tiktok', false]);
    }
    if (ext.youtube_id) {
      links.push([`https://www.youtube.com/${encodeURIComponent(ext.youtube_id)}`, 'YouTube', 'youtube', false]);
    }
    if (ext.wikidata_id) {
      links.push([`https://www.wikidata.org/wiki/${encodeURIComponent(ext.wikidata_id)}`, 'Wikidata', 'wikidata', false]);
    }
    if (!links.length) return '';
    return `<div class="ext-links" aria-label="External links">${links
      .map(
        ([href, label, iconKey, iconOnly]) =>
          `<a href="${href}" target="_blank" rel="noopener noreferrer" class="ext-pill ext-pill-${iconKey}" title="${label}" aria-label="${label}">${SVG_ICONS[iconKey]}${iconOnly ? '' : `<span>${label}</span>`}</a>`
      )
      .join('')}</div>`;
  }

  function renderKeywordsHtml(keywordsObj, isTv = false) {
    const list = (isTv ? keywordsObj?.results : keywordsObj?.keywords) || [];
    if (!list.length) return '';
    return `
      <div class="kw-row">
        <span class="stat-label">Topics</span>
        <div class="chip-list">
          ${list
            .slice(0, 14)
            .map((k) => `<a href="/keyword/${k.id}" class="kw-chip">#${M.esc(k.name)}</a>`)
            .join('')}
        </div>
      </div>`;
  }

  function renderBreadcrumb(crumbs) {
    return `<nav class="breadcrumb" aria-label="Breadcrumb">${crumbs
      .map(([label, href], i) =>
        href && i < crumbs.length - 1
          ? `<a href="${M.esc(href)}">${M.esc(label)}</a><span class="bc-sep" aria-hidden="true">/</span>`
          : `<span class="bc-curr" aria-current="page">${M.esc(label)}</span>`
      )
      .join('')}</nav>`;
  }

  function refreshJumpBar() {
    const bar = document.getElementById('detail-jump-bar');
    if (!bar) return;
    const candidates = [
      ['sec-overview', 'Overview'],
      ['sec-utility', 'Watch'],
      ['sec-seasons', 'Seasons'],
      ['cast-section', 'Cast'],
      ['sec-videos', 'Videos'],
      ['sec-gallery', 'Gallery'],
      ['sec-reviews', 'Reviews'],
      ['sec-metadata', 'Crew & Info'],
      ['sec-discover', 'Similar'],
    ];
    const present = candidates.filter(([id]) => document.getElementById(id));
    if (present.length < 3) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    bar.innerHTML = `<div class="container jump-bar-inner">${present
      .map(
        ([id, label], idx) =>
          `<a href="#${id}" class="jump-pill ${idx === 0 ? 'active' : ''}" data-jump-target="${id}">${M.esc(label)}</a>`
      )
      .join('')}</div>`;

    const links = [...bar.querySelectorAll('[data-jump-target]')];
    links.forEach((a) => {
      a.addEventListener('click', (e) => {
        const el = document.getElementById(a.dataset.jumpTarget);
        if (!el) return;
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        links.forEach((x) => x.classList.toggle('active', x === a));
      });
    });

    if (window.__mdbJumpObserver) {
      window.__mdbJumpObserver.disconnect();
    }
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (!vis.length) return;
          const id = vis[0].target.id;
          links.forEach((x) => x.classList.toggle('active', x.dataset.jumpTarget === id));
        },
        { rootMargin: '-110px 0px -60% 0px', threshold: 0.01 }
      );
      present.forEach(([id]) => {
        const el = document.getElementById(id);
        if (el) obs.observe(el);
      });
      window.__mdbJumpObserver = obs;
    }
  }

  function ensureLightbox() {
    let lb = document.getElementById('mdb-lightbox');
    if (lb) return lb;
    lb = document.createElement('div');
    lb.id = 'mdb-lightbox';
    lb.className = 'modal-backdrop lb-backdrop';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML = `
      <div class="lb-shell">
        <div class="lb-top">
          <span class="lb-meta" id="lb-meta"></span>
          <div class="lb-top-actions">
            <a id="lb-orig-link" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Open Original HD ↗</a>
            <button type="button" class="icon-btn" id="lb-close" aria-label="Close image viewer">${SVG_ICONS.close}</button>
          </div>
        </div>
        <div class="lb-stage">
          <button type="button" class="lb-nav lb-prev" id="lb-prev" aria-label="Previous image">←</button>
          <img id="lb-img" src="" alt="" class="lb-img" />
          <button type="button" class="lb-nav lb-next" id="lb-next" aria-label="Next image">→</button>
        </div>
      </div>`;
    document.body.appendChild(lb);
    return lb;
  }

  let lbItems = [];
  let lbIdx = 0;
  let lbKeyBound = false;

  function renderLightboxFrame() {
    const lb = ensureLightbox();
    const item = lbItems[lbIdx];
    if (!item) return;
    const img = lb.querySelector('#lb-img');
    const meta = lb.querySelector('#lb-meta');
    const orig = lb.querySelector('#lb-orig-link');
    const prev = lb.querySelector('#lb-prev');
    const next = lb.querySelector('#lb-next');
    if (img) {
      img.src = item.preview;
      img.alt = item.caption || 'Gallery image';
    }
    if (meta) {
      meta.textContent = `${lbIdx + 1} / ${lbItems.length}${item.caption ? ` · ${item.caption}` : ''}`;
    }
    if (orig) orig.href = item.original;
    if (prev) prev.hidden = lbItems.length <= 1;
    if (next) next.hidden = lbItems.length <= 1;
  }

  function openLightbox(items, startIdx = 0) {
    if (!items.length) return;
    lbItems = items;
    lbIdx = Math.max(0, Math.min(startIdx, items.length - 1));
    const lb = ensureLightbox();
    if (!lbKeyBound) {
      lbKeyBound = true;
      const close = () => {
        lb.hidden = true;
        document.body.classList.remove('modal-open');
      };
      lb.querySelector('#lb-close')?.addEventListener('click', close);
      lb.querySelector('#lb-prev')?.addEventListener('click', () => {
        lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length;
        renderLightboxFrame();
      });
      lb.querySelector('#lb-next')?.addEventListener('click', () => {
        lbIdx = (lbIdx + 1) % lbItems.length;
        renderLightboxFrame();
      });
      lb.addEventListener('click', (e) => {
        if (e.target === lb || e.target.classList.contains('lb-stage')) close();
      });
      let touchStartX = 0;
      lb.addEventListener(
        'touchstart',
        (e) => {
          touchStartX = e.changedTouches?.[0]?.clientX || 0;
        },
        { passive: true }
      );
      lb.addEventListener(
        'touchend',
        (e) => {
          if (lbItems.length <= 1) return;
          const dx = (e.changedTouches?.[0]?.clientX || 0) - touchStartX;
          if (Math.abs(dx) < 42) return;
          lbIdx = dx < 0 ? (lbIdx + 1) % lbItems.length : (lbIdx - 1 + lbItems.length) % lbItems.length;
          renderLightboxFrame();
        },
        { passive: true }
      );
      document.addEventListener('keydown', (e) => {
        if (lb.hidden) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft' && lbItems.length > 1) {
          lbIdx = (lbIdx - 1 + lbItems.length) % lbItems.length;
          renderLightboxFrame();
        } else if (e.key === 'ArrowRight' && lbItems.length > 1) {
          lbIdx = (lbIdx + 1) % lbItems.length;
          renderLightboxFrame();
        }
      });
    }
    renderLightboxFrame();
    lb.hidden = false;
    document.body.classList.add('modal-open');
  }

  function bindGalleryLightbox(scopeEl = root) {
    scopeEl.querySelectorAll('.gallery-grid').forEach((grid) => {
      const anchors = [...grid.querySelectorAll('a.gallery-item')];
      if (!anchors.length) return;
      const items = anchors.map((a) => {
        const img = a.querySelector('img');
        const orig = a.getAttribute('href') || '';
        const preview = a.dataset.lbSrc || (orig.includes('/t/p/original') ? orig.replace('/t/p/original', '/t/p/w1280') : img?.src || orig);
        const cap = a.dataset.lbCaption || a.querySelector('.gallery-dl')?.textContent?.replace('↗', '').trim() || img?.alt || '';
        return { preview, original: orig, caption: cap };
      });
      anchors.forEach((a, idx) => {
        if (a.dataset.lbBound === '1') return;
        a.dataset.lbBound = '1';
        a.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          openLightbox(items, idx);
        });
      });
    });
  }

  function renderVideosSection(videos) {
    const list = (videos?.results || []).filter((v) => v.site === 'YouTube').slice(0, 10);
    if (list.length <= 1) return '';
    return `
      <section class="section" id="sec-videos">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Videos, Trailers &amp; Clips (${list.length})</h2>
          </div>
          <div class="video-rail">
            ${list
              .map(
                (v) => `
              <button type="button" class="video-card" data-yt-key="${M.esc(v.key)}" data-yt-title="${M.esc(v.name)}">
                <div class="video-thumb-wrap">
                  <img src="https://i.ytimg.com/vi/${encodeURIComponent(v.key)}/mqdefault.jpg" alt="${M.esc(v.name)}" width="320" height="180" loading="lazy" class="video-thumb" />
                  <span class="video-play-icon">▶</span>
                  <span class="card-type">${M.esc(v.type || 'Clip')}</span>
                </div>
                <div class="video-card-title">${M.esc(v.name)}</div>
              </button>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderGallerySection(images) {
    const backdrops = (images?.backdrops || []).slice(0, 12);
    const posters = (images?.posters || []).slice(0, 12);
    const logos = (images?.logos || []).slice(0, 8);
    if (!backdrops.length && !posters.length && !logos.length) return '';

    return `
      <section class="section" id="sec-gallery">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Images &amp; HD Wallpapers</h2>
            <div class="tabs" role="group" aria-label="Gallery category">
              ${backdrops.length ? `<button type="button" class="tab-btn active" data-gal-tab="backdrops">Backdrops (${backdrops.length})</button>` : ''}
              ${posters.length ? `<button type="button" class="tab-btn ${!backdrops.length ? 'active' : ''}" data-gal-tab="posters">Posters (${posters.length})</button>` : ''}
              ${logos.length ? `<button type="button" class="tab-btn" data-gal-tab="logos">Logos (${logos.length})</button>` : ''}
            </div>
          </div>

          <div class="gallery-grid" id="gal-backdrops" ${!backdrops.length ? 'hidden' : ''}>
            ${backdrops
              .map(
                (img) => `
              <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" data-lb-src="https://image.tmdb.org/t/p/w1280${M.esc(img.file_path)}" data-lb-caption="Backdrop · ${img.width || ''}×${img.height || ''}" target="_blank" rel="noopener noreferrer" class="gallery-item">
                <img src="https://image.tmdb.org/t/p/w780${M.esc(img.file_path)}" alt="Backdrop wallpaper" width="780" height="439" loading="lazy" class="gallery-img" />
                <span class="gallery-dl">HD ${img.width || ''}×${img.height || ''}</span>
              </a>`
              )
              .join('')}
          </div>

          <div class="gallery-grid gallery-posters" id="gal-posters" ${backdrops.length ? 'hidden' : ''}>
            ${posters
              .map(
                (img) => `
              <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" data-lb-src="https://image.tmdb.org/t/p/w780${M.esc(img.file_path)}" data-lb-caption="Poster · ${img.width || ''}×${img.height || ''}" target="_blank" rel="noopener noreferrer" class="gallery-item">
                <img src="https://image.tmdb.org/t/p/w342${M.esc(img.file_path)}" alt="Alternative poster" width="342" height="513" loading="lazy" class="gallery-img" />
                <span class="gallery-dl">View HD</span>
              </a>`
              )
              .join('')}
          </div>

          <div class="gallery-grid gallery-logos" id="gal-logos" hidden>
            ${logos
              .map(
                (img) => `
              <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" data-lb-src="https://image.tmdb.org/t/p/w500${M.esc(img.file_path)}" data-lb-caption="Official Title Logo" target="_blank" rel="noopener noreferrer" class="gallery-item gallery-logo-box">
                <img src="https://image.tmdb.org/t/p/w500${M.esc(img.file_path)}" alt="Official title logo" loading="lazy" class="gallery-logo-img" />
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderReviewsSection(reviewsObj, title, mediaType, mediaId) {
    const all = reviewsObj?.results || [];
    const total = reviewsObj?.total_results || all.length;
    if (!all.length) return '';
    const preview = all.slice(0, 4);
    return `
      <section class="section" id="sec-reviews">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Community Reviews <span class="muted">(${total})</span></h2>
            <button type="button" class="btn btn-secondary btn-sm" id="open-all-reviews-btn" data-rev-total="${total}">Read All Reviews (${total}) →</button>
          </div>
          <div class="review-list">
            ${preview
              .map((r, idx) => {
                const rating = r.author_details?.rating;
                const clean = stripReviewMarkdown(r.content || '');
                const excerpt = clean.length > 260 ? `${clean.slice(0, 260)}...` : clean;
                return `
                <article class="review-card review-card-clickable" data-open-review-idx="${idx}" tabindex="0" role="button" aria-label="Read review by ${M.esc(r.author || 'TMDB User')}">
                  <div class="review-head">
                    <div class="review-author-wrap">
                      <span class="review-avatar" aria-hidden="true">${M.esc((r.author || 'U').slice(0, 1).toUpperCase())}</span>
                      <div>
                        <strong>${M.esc(r.author || 'TMDB User')}</strong>
                        <div class="card-sub">${M.esc((r.created_at || '').slice(0, 10))}</div>
                      </div>
                    </div>
                    ${rating ? `<span class="rating-inline">★ ${rating}/10</span>` : ''}
                  </div>
                  <p class="review-text review-excerpt">${M.esc(excerpt)}</p>
                  <span class="rev-toggle-btn">Read full review →</span>
                </article>`;
              })
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderCuratedListsSection(listsObj) {
    const list = (listsObj?.results || []).filter((x) => (x.item_count || 0) >= 3).slice(0, 6);
    if (!list.length) return '';
    return `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Featured in Community Lists</h2>
          </div>
          <div class="curated-lists-grid">
            ${list
              .map(
                (l) => `
              <a href="/list/${l.id}" class="curated-list-card">
                <strong>${M.esc(l.name)}</strong>
                <span class="card-sub inline-icon-row">${l.item_count || 0} titles · ${SVG_ICONS.heart} ${l.favorite_count || 0}</span>
                ${l.description ? `<p class="rank-overview">${M.esc(l.description)}</p>` : ''}
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderCrewAccordion(crew) {
    if (!Array.isArray(crew) || !crew.length) return '';
    const byDept = new Map();
    for (const c of crew) {
      const dept = c.department || 'Other';
      if (!byDept.has(dept)) byDept.set(dept, []);
      const arr = byDept.get(dept);
      if (arr.length < 10 && !arr.some((x) => x.id === c.id && x.job === c.job)) {
        arr.push(c);
      }
    }
    const ordered = ['Directing', 'Writing', 'Camera', 'Sound', 'Editing', 'Production', 'Art']
      .filter((k) => byDept.has(k))
      .map((k) => [k, byDept.get(k)]);
    if (!ordered.length) return '';
    return `
      <details class="season-item">
        <summary class="season-summary">
          <span>Full Crew Breakdown <span class="muted">(${crew.length} credits across ${ordered.length} departments)</span></span>
          <span class="muted">Expand ▾</span>
        </summary>
        <div class="season-body">
          <div class="crew-dept-grid mt-12">
            ${ordered
              .map(
                ([dept, members]) => `
              <div class="crew-dept-box">
                <div class="stat-label mb-16">${M.esc(dept)}</div>
                ${members
                  .map(
                    (m) => `
                  <div class="crew-line">
                    <a href="/person/${m.id}" class="section-link">${M.esc(m.name)}</a>
                    <span class="muted"> · ${m.credit_id ? `<a href="/credit/${M.esc(m.credit_id)}">${M.esc(m.job)}</a>` : M.esc(m.job)}</span>
                  </div>`
                  )
                  .join('')}
              </div>`
              )
              .join('')}
          </div>
        </div>
      </details>`;
  }

  function renderDeepMetadataAccordion(d, isTv = false) {
    const blocks = [];

    // 1. Release Dates by Country (#11)
    if (!isTv && d.release_dates?.results?.length) {
      const types = { 1: 'Premiere', 2: 'Limited', 3: 'Theatrical', 4: 'Digital', 5: 'Physical', 6: 'TV' };
      const picks = ['ID', 'US', 'GB', 'JP', 'KR']
        .map((cc) => d.release_dates.results.find((r) => r.iso_3166_1 === cc))
        .filter(Boolean);
      if (picks.length) {
        blocks.push(`
          <details class="season-item">
            <summary class="season-summary">
              <span>Release Dates by Country <span class="muted">(Indonesia, US, Digital &amp; Theatrical)</span></span>
              <span class="muted">Expand ▾</span>
            </summary>
            <div class="season-body">
              <div class="meta-table mt-12">
                ${picks
                  .map((r) =>
                    (r.release_dates || [])
                      .slice(0, 3)
                      .map(
                        (rd) => `
                      <div class="meta-row">
                        <strong>${M.esc(r.iso_3166_1)}</strong>
                        <span>${M.esc((rd.release_date || '').slice(0, 10))}</span>
                        <span class="pill">${M.esc(types[rd.type] || 'Release')}</span>
                        ${rd.certification ? `<span class="cert-badge">${M.esc(rd.certification)}</span>` : ''}
                      </div>`
                      )
                      .join('')
                  )
                  .join('')}
              </div>
            </div>
          </details>`);
      }
    }

    // 2. TV Episode Groups (#20) & Screened Theatrically
    if (isTv && d.screened_theatrically?.results?.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Episodes Screened Theatrically <span class="muted">(${d.screened_theatrically.results.length} episodes)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="chip-list mt-12">
              ${d.screened_theatrically.results
                .slice(0, 20)
                .map((e) => `<span class="chip">Season ${e.season_number} · Ep ${e.episode_number}</span>`)
                .join('')}
            </div>
          </div>
        </details>`);
    }

    if (isTv && d.episode_groups?.results?.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Alternative Episode Orders <span class="muted">(${d.episode_groups.results.length} episode groups)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="meta-table mt-12">
              ${d.episode_groups.results
                .slice(0, 8)
                .map(
                  (g) => `
                <div class="meta-row">
                  <strong>${M.esc(g.name)}</strong>
                  <span class="muted">${g.group_count || 0} groups · ${g.episode_count || 0} episodes</span>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </details>`);
    }

    // 3. Alternative Titles (#17)
    const alts = (isTv ? d.alternative_titles?.results : d.alternative_titles?.titles) || [];
    if (alts.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Alternative &amp; Regional Titles <span class="muted">(${alts.length} titles)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="chip-list mt-12">
              ${alts
                .slice(0, 20)
                .map((a) => `<span class="chip">${M.esc(a.iso_3166_1)}: ${M.esc(a.title)}</span>`)
                .join('')}
            </div>
          </div>
        </details>`);
    }

    // 4. Available Translations (#21)
    const trans = d.translations?.translations || [];
    if (trans.length) {
      blocks.push(`
        <details class="season-item">
          <summary class="season-summary">
            <span>Available TMDB Translations <span class="muted">(${trans.length} languages)</span></span>
            <span class="muted">Expand ▾</span>
          </summary>
          <div class="season-body">
            <div class="chip-list mt-12">
              ${trans
                .slice(0, 36)
                .map((t) => `<span class="chip">${M.esc(t.english_name || t.name)} (${M.esc(t.iso_639_1)})</span>`)
                .join('')}
            </div>
          </div>
        </details>`);
    }

    const crewBlock = renderCrewAccordion(d.credits?.crew);
    if (crewBlock) blocks.unshift(crewBlock);

    if (!blocks.length) return '';
    return `
      <section class="section" id="sec-metadata">
        <div class="container">
          <div class="section-head"><h2 class="section-title">Deep Metadata, Crew &amp; Releases</h2></div>
          <div class="season-list">${blocks.join('')}</div>
        </div>
      </section>`;
  }

  function renderProvidersHtml(providersObj, region) {
    const allResults = providersObj?.results || {};
    const data = allResults[region];
    const sections = data
      ? [
          ['Stream', data.flatrate],
          ['Free / Ads', data.free || data.ads],
          ['Rent', data.rent],
          ['Buy', data.buy],
        ].filter(([, list]) => Array.isArray(list) && list.length > 0)
      : [];

    if (!sections.length) {
      const preferred = ['US', 'SG', 'MY', 'GB', 'JP', 'KR', 'AU'];
      const avail = Object.keys(allResults).filter((cc) => {
        const x = allResults[cc];
        return x && (x.flatrate?.length || x.free?.length || x.ads?.length || x.rent?.length || x.buy?.length);
      });
      const quick = [...new Set([...preferred.filter((c) => avail.includes(c)), ...avail])].slice(0, 5);
      return `
        <div class="provider-empty-row">
          <span class="muted">No streaming listings in ${M.esc(region)}.</span>
          ${
            quick.length
              ? `<span class="provider-quick-wrap"><span class="stat-label">Available in:</span>${quick
                  .map((c) => `<button type="button" class="quick-region-btn" data-quick-region="${M.esc(c)}">${M.esc(c)}</button>`)
                  .join('')}</span>`
              : ''
          }
        </div>`;
    }

    return sections
      .map(
        ([label, list]) => `
        <div class="provider-tier">
          <span class="stat-label provider-tier-label">${M.esc(label)}</span>
          <div class="provider-list">
            ${list
              .slice(0, 8)
              .map(
                (p) => `
              <a href="/movies/?provider=${p.provider_id}" class="provider-chip">
                ${p.logo_path ? `<img src="https://image.tmdb.org/t/p/w92${M.esc(p.logo_path)}" alt="" width="24" height="24" loading="lazy" />` : ''}
                <span>${M.esc(p.provider_name)}</span>
              </a>`
              )
              .join('')}
          </div>
        </div>`
      )
      .join('');
  }

  function bindWatchlistToggle(item) {
    const btn = document.getElementById('toggle-watchlist-btn');
    if (!btn || !M.watchlist) return;
    const sync = () => {
      const active = M.watchlist.has(item.media_type, item.id);
      btn.textContent = active ? '✓ On Watchlist' : '+ Watchlist';
      btn.classList.toggle('btn-wrapped-added', active);
    };
    sync();
    btn.addEventListener('click', () => {
      M.watchlist.toggle(item);
      sync();
    });
  }

  function bindLangToggle(container, onSwitch) {
    if (!container) return;
    const btns = [...container.querySelectorAll('[data-lang-choice]')];
    const setActive = (lang) => {
      btns.forEach((b) => {
        const on = b.dataset.langChoice === lang;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
    const setDisabled = (flag) => {
      btns.forEach((b) => {
        b.disabled = flag;
      });
    };
    btns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = btn.dataset.langChoice;
        if (btn.classList.contains('active') || btn.disabled) return;
        setDisabled(true);
        try {
          const ok = await onSwitch(target);
          if (ok !== false) setActive(target);
        } finally {
          setDisabled(false);
        }
      });
    });
  }

  function bindSynopsisTranslate(mediaType, id, title, originalOverview) {
    const seg = document.getElementById('synopsis-lang-toggle');
    const p = document.getElementById('detail-overview');
    const note = document.getElementById('synopsis-lang-status');
    if (!seg || !p || !originalOverview) return;
    let cachedId = null;

    bindLangToggle(seg, async (lang) => {
      if (lang === 'en') {
        p.textContent = originalOverview;
        if (note) note.textContent = '';
        return true;
      }
      if (cachedId) {
        p.textContent = cachedId;
        if (note) note.textContent = '';
        return true;
      }
      if (note) note.textContent = 'Translating...';
      try {
        const idData = await M.api(`${mediaType}/${id}`, { language: 'id-ID' }).catch(() => null);
        let translated = (idData?.overview || '').trim();
        if (!translated || translated === originalOverview.trim()) {
          const res = await fetch('/api/ai-parse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'translate', title, text: originalOverview }),
          });
          const data = await res.json();
          if (data.ok && data.translation) translated = data.translation;
        }
        if (translated) {
          cachedId = translated;
          p.textContent = cachedId;
          if (note) note.textContent = '';
          return true;
        }
        if (note) note.textContent = 'Translation unavailable';
        return false;
      } catch {
        if (note) note.textContent = 'Translation failed';
        return false;
      }
    });
  }

  function bindWrappedToggle(item) {
    const btn = document.getElementById('toggle-wrapped-btn');
    if (!btn || !M.wrapped) return;
    const sync = () => {
      const active = M.wrapped.has(item.media_type, item.id);
      btn.textContent = active ? '✓ In My Wrapped' : '+ Add to Wrapped';
      btn.classList.toggle('btn-wrapped-added', active);
    };
    sync();
    btn.addEventListener('click', () => {
      M.wrapped.toggle(item);
      sync();
    });
  }

  function openCastCrewModal(title, castList, crewList, isAggregate = false) {
    const cast = Array.isArray(castList) ? castList : [];
    const crew = Array.isArray(crewList) ? crewList : [];
    const body = openDetailModal(
      `Full Cast & Crew`,
      `${title} · ${cast.length} Cast · ${crew.length} Crew`,
      `
      <div class="modal-toolbar">
        <div class="tabs" role="group" aria-label="Credits category">
          <button type="button" class="tab-btn active" data-cc-tab="cast">Cast (${cast.length})</button>
          <button type="button" class="tab-btn" data-cc-tab="crew">Crew (${crew.length})</button>
        </div>
        <input type="search" id="cc-search" class="input modal-search-sm" placeholder="Filter actor, character, or role..." autocomplete="off" />
      </div>
      <div id="cc-list-wrap" class="cc-list-wrap"></div>
      `
    );
    if (!body) return;

    let activeTab = 'cast';
    let q = '';
    const listWrap = body.querySelector('#cc-list-wrap');
    const searchEl = body.querySelector('#cc-search');

    const renderList = () => {
      const needle = q.trim().toLowerCase();
      if (activeTab === 'cast') {
        const filtered = cast.filter((p) => {
          if (!needle) return true;
          const role = isAggregate ? p.roles?.[0]?.character || '' : p.character || '';
          return (p.name || '').toLowerCase().includes(needle) || role.toLowerCase().includes(needle);
        });
        if (!filtered.length) {
          listWrap.innerHTML = '<div class="status-box">No matching cast members.</div>';
          return;
        }
        listWrap.innerHTML = `<div class="cc-grid">${filtered
          .map((p) => {
            const role = isAggregate
              ? `${p.roles?.[0]?.character || ''}${p.total_episode_count ? ` (${p.total_episode_count} eps)` : ''}`
              : p.character || '';
            return `
            <a href="/person/${p.id}" class="cc-row-card">
              <img src="${M.esc(M.profile(p.profile_path, 'w185'))}" alt="${M.esc(p.name)}" width="52" height="78" loading="lazy" class="cc-thumb" />
              <div class="cc-info">
                <div class="cc-name">${M.esc(p.name)}</div>
                ${role ? `<div class="cast-role"><span class="cast-as">as</span> ${M.esc(role)}</div>` : '<div class="card-sub">Cast</div>'}
              </div>
            </a>`;
          })
          .join('')}</div>`;
      } else {
        const filtered = crew.filter((c) => {
          if (!needle) return true;
          return (
            (c.name || '').toLowerCase().includes(needle) ||
            (c.job || '').toLowerCase().includes(needle) ||
            (c.department || '').toLowerCase().includes(needle)
          );
        });
        if (!filtered.length) {
          listWrap.innerHTML = '<div class="status-box">No matching crew members.</div>';
          return;
        }
        const byDept = new Map();
        for (const c of filtered) {
          const dept = c.department || 'Other';
          if (!byDept.has(dept)) byDept.set(dept, []);
          const arr = byDept.get(dept);
          if (!arr.some((x) => x.id === c.id && x.job === c.job)) arr.push(c);
        }
        const deptOrder = ['Directing', 'Writing', 'Production', 'Camera', 'Editing', 'Sound', 'Art', 'Visual Effects', 'Costume & Make-Up'];
        const entries = [...byDept.entries()].sort((a, b) => {
          const ia = deptOrder.indexOf(a[0]);
          const ib = deptOrder.indexOf(b[0]);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        listWrap.innerHTML = entries
          .map(
            ([dept, members]) => `
            <div class="cc-dept-group">
              <div class="stat-label mb-12">${M.esc(dept)} (${members.length})</div>
              <div class="cc-grid">
                ${members
                  .map(
                    (m) => `
                  <div class="cc-row-card">
                    <a href="/person/${m.id}" class="cc-thumb-link">
                      <img src="${M.esc(M.profile(m.profile_path, 'w185'))}" alt="${M.esc(m.name)}" width="52" height="78" loading="lazy" class="cc-thumb" />
                    </a>
                    <div class="cc-info">
                      <a href="/person/${m.id}" class="cc-name">${M.esc(m.name)}</a>
                      <div class="card-sub">${m.credit_id ? `<a href="/credit/${M.esc(m.credit_id)}" class="section-link">${M.esc(m.job || m.jobs?.[0]?.job || dept)}</a>` : M.esc(m.job || m.jobs?.[0]?.job || dept)}</div>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>
            </div>`
          )
          .join('');
      }
    };

    body.querySelectorAll('[data-cc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.ccTab;
        body.querySelectorAll('[data-cc-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderList();
      });
    });
    searchEl?.addEventListener('input', () => {
      q = searchEl.value || '';
      renderList();
    });
    renderList();
  }

  function openReviewsModal(title, mediaType, mediaId, reviewsObj, focusIdx = -1) {
    let items = (reviewsObj?.results || []).slice();
    let page = reviewsObj?.page || 1;
    const totalPages = reviewsObj?.total_pages || 1;
    const totalResults = reviewsObj?.total_results || items.length;

    const renderReviewItemsHtml = (list, startIdx = 0) =>
      list
        .map((r, offset) => {
          const i = startIdx + offset;
          const rating = r.author_details?.rating;
          return `
          <article class="review-modal-card" id="modal-rev-${i}">
            <div class="review-head">
              <div class="review-author-wrap">
                <span class="review-avatar" aria-hidden="true">${M.esc((r.author || 'U').slice(0, 1).toUpperCase())}</span>
                <div>
                  <strong>${M.esc(r.author || 'TMDB User')}</strong>
                  <div class="card-sub">${M.esc((r.created_at || '').slice(0, 10))}</div>
                </div>
              </div>
              <div class="review-head-right">
                ${rating ? `<span class="rating-inline">★ ${rating}/10</span>` : ''}
                <span class="lang-status muted" data-mrev-status="${i}"></span>
                ${renderLangSeg(`data-mrev-seg="${i}"`)}
              </div>
            </div>
            <div class="review-formatted" id="modal-rev-body-${i}">${formatReviewHtml(r.content || '')}</div>
          </article>`;
        })
        .join('');

    const body = openDetailModal(
      `Community Reviews (${totalResults})`,
      title,
      `
      <div class="review-modal-list" id="review-modal-list">
        ${renderReviewItemsHtml(items, 0)}
      </div>
      ${page < totalPages ? `<div class="review-modal-more"><button type="button" class="btn btn-secondary" id="load-more-reviews-btn">Load More Reviews (Page ${page + 1} of ${totalPages})</button></div>` : ''}
      `
    );
    if (!body) return;

    const bindSegs = (scopeEl, startIdx, list) => {
      list.forEach((r, offset) => {
        const i = startIdx + offset;
        const seg = scopeEl.querySelector(`[data-mrev-seg="${i}"]`);
        const contentEl = scopeEl.querySelector(`#modal-rev-body-${i}`);
        const statusEl = scopeEl.querySelector(`[data-mrev-status="${i}"]`);
        if (!seg || !contentEl) return;
        const origRaw = r.content || '';
        let cachedIdHtml = null;

        bindLangToggle(seg, async (lang) => {
          if (lang === 'en') {
            contentEl.innerHTML = formatReviewHtml(origRaw);
            if (statusEl) statusEl.textContent = '';
            return true;
          }
          if (cachedIdHtml) {
            contentEl.innerHTML = cachedIdHtml;
            if (statusEl) statusEl.textContent = '';
            return true;
          }
          if (statusEl) statusEl.textContent = 'Translating...';
          try {
            const res = await fetch('/api/ai-parse', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'translate', title, text: stripReviewMarkdown(origRaw).slice(0, 2200) }),
            });
            const data = await res.json();
            if (data.ok && data.translation) {
              cachedIdHtml = formatReviewHtml(data.translation);
              contentEl.innerHTML = cachedIdHtml;
              if (statusEl) statusEl.textContent = '';
              return true;
            }
            if (statusEl) statusEl.textContent = 'Unavailable';
            return false;
          } catch {
            if (statusEl) statusEl.textContent = 'Failed';
            return false;
          }
        });
      });
    };

    const listEl = body.querySelector('#review-modal-list');
    bindSegs(body, 0, items);

    if (focusIdx >= 0) {
      const target = body.querySelector(`#modal-rev-${focusIdx}`);
      if (target) {
        target.classList.add('is-focused');
        requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    }

    const moreBtn = body.querySelector('#load-more-reviews-btn');
    moreBtn?.addEventListener('click', async () => {
      if (page >= totalPages) return;
      moreBtn.disabled = true;
      moreBtn.textContent = 'Loading...';
      try {
        const next = await M.api(`${mediaType}/${mediaId}/reviews`, { page: page + 1 });
        const added = next?.results || [];
        if (added.length) {
          const startIdx = items.length;
          items = items.concat(added);
          page += 1;
          const wrap = document.createElement('div');
          wrap.innerHTML = renderReviewItemsHtml(added, startIdx);
          while (wrap.firstChild) listEl.appendChild(wrap.firstChild);
          bindSegs(listEl, startIdx, added);
        }
        if (page >= totalPages || !added.length) {
          moreBtn.remove();
        } else {
          moreBtn.disabled = false;
          moreBtn.textContent = `Load More Reviews (Page ${page + 1} of ${totalPages})`;
        }
      } catch {
        moreBtn.disabled = false;
        moreBtn.textContent = 'Retry Loading Reviews';
      }
    });
  }

  function bindInteractiveMediaSections(ctx = {}) {
    // Video clip cards -> open YouTube lightbox
    root.querySelectorAll('[data-yt-key]').forEach((btn) => {
      if (btn.dataset.ytBound === '1') return;
      btn.dataset.ytBound = '1';
      btn.addEventListener('click', () => {
        M.openTrailer(btn.dataset.ytKey, btn.dataset.ytTitle || 'Video Clip');
      });
    });

    // Gallery category tabs
    root.querySelectorAll('[data-gal-tab]').forEach((btn) => {
      if (btn.dataset.galBound === '1') return;
      btn.dataset.galBound = '1';
      btn.addEventListener('click', () => {
        const t = btn.dataset.galTab;
        root.querySelectorAll('[data-gal-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        ['backdrops', 'posters', 'logos'].forEach((k) => {
          const el = document.getElementById(`gal-${k}`);
          if (el) el.hidden = k !== t;
        });
      });
    });

    // Lightbox for all gallery images
    bindGalleryLightbox(root);

    // Full Reviews Modal triggers
    if (ctx.reviews) {
      const openAllBtn = document.getElementById('open-all-reviews-btn');
      if (openAllBtn && openAllBtn.dataset.bound !== '1') {
        openAllBtn.dataset.bound = '1';
        openAllBtn.addEventListener('click', () => {
          openReviewsModal(ctx.title || 'Title', ctx.mediaType || 'movie', ctx.mediaId, ctx.reviews, -1);
        });
      }
      root.querySelectorAll('[data-open-review-idx]').forEach((card) => {
        if (card.dataset.bound === '1') return;
        card.dataset.bound = '1';
        const openIt = () => {
          const idx = parseInt(card.dataset.openReviewIdx || '0', 10) || 0;
          openReviewsModal(ctx.title || 'Title', ctx.mediaType || 'movie', ctx.mediaId, ctx.reviews, idx);
        };
        card.addEventListener('click', openIt);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openIt();
          }
        });
      });
    }
  }

  function bindProviders(providersObj, mediaType = 'movie') {
    const box = document.getElementById('providers-box');
    const sel = document.getElementById('prov-region-picker');
    if (!box) return;
    const avail = Object.keys(providersObj?.results || {});
    let region = avail.includes('ID') ? 'ID' : avail.includes('US') ? 'US' : avail[0] || 'ID';
    const preferred = ['ID', 'US', 'SG', 'MY', 'JP', 'KR', 'GB', 'AU'];
    const sorted = [...new Set([...preferred.filter((c) => avail.includes(c)), ...avail.sort()])];
    if (sel) {
      sel.innerHTML = (sorted.length ? sorted : ['ID', 'US'])
        .map((c) => `<option value="${M.esc(c)}" ${c === region ? 'selected' : ''}>${M.esc(c)}</option>`)
        .join('');
      sel.addEventListener('change', () => {
        region = sel.value;
        render();
      });
    }
    const render = () => {
      box.innerHTML = renderProvidersHtml(providersObj, region).replaceAll(
        '/movies/?provider=',
        `/${mediaType === 'tv' ? 'tv' : 'movies'}/?region=${encodeURIComponent(region)}&provider=`
      );
      box.querySelectorAll('[data-quick-region]').forEach((btn) => {
        btn.addEventListener('click', () => {
          region = btn.dataset.quickRegion;
          if (sel) sel.value = region;
          render();
        });
      });
    };
    render();
  }

  function bindCurrencyStats(budgetUsd, revenueUsd, releaseYear) {
    const seg = document.getElementById('currency-seg-toggle');
    const budgetEl = document.getElementById('stat-budget-val');
    const budgetSub = document.getElementById('stat-budget-sub');
    const revEl = document.getElementById('stat-revenue-val');
    const revSub = document.getElementById('stat-revenue-sub');
    const fxNote = document.getElementById('fx-rate-note');
    if (!seg || (!budgetUsd && !revenueUsd)) return;

    const btns = [...seg.querySelectorAll('[data-curr]')];
    let curr = getSavedCurrency();
    let fx = null;

    const syncButtons = () => {
      btns.forEach((b) => {
        const on = b.dataset.curr === curr;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };

    const renderMoney = () => {
      const rate = fx?.rate || 16500;
      const cpiYear = releaseYear && releaseYear < 2023 ? interpolateCpi(fx?.cpi, releaseYear) : null;
      const inflFactor = cpiYear && fx?.cpiLatest ? fx.cpiLatest / cpiYear : null;

      if (budgetEl) {
        if (!budgetUsd) {
          budgetEl.textContent = '—';
          budgetEl.removeAttribute('title');
          if (budgetSub) budgetSub.textContent = '';
        } else if (curr === 'IDR') {
          budgetEl.textContent = formatCompactIdr(budgetUsd, rate);
          budgetEl.title = `${formatFullIdr(budgetUsd, rate)} ($${Number(budgetUsd).toLocaleString('en-US')})`;
          if (budgetSub) {
            budgetSub.textContent =
              inflFactor && inflFactor > 1.15
                ? `≈ ${formatCompactIdr(budgetUsd * inflFactor, rate)} (${fx.cpiLatestYear} adj.)`
                : formatCompactUsd(budgetUsd);
          }
        } else {
          budgetEl.textContent = M.formatMoney(budgetUsd);
          budgetEl.title = fx ? formatFullIdr(budgetUsd, rate) : '';
          if (budgetSub) {
            budgetSub.textContent =
              inflFactor && inflFactor > 1.15 ? `≈ ${formatCompactUsd(budgetUsd * inflFactor)} (${fx.cpiLatestYear} adj.)` : '';
          }
        }
      }

      if (revEl) {
        if (!revenueUsd) {
          revEl.textContent = '—';
          revEl.removeAttribute('title');
          if (revSub) revSub.textContent = '';
        } else {
          const roi = budgetUsd > 0 ? `${(revenueUsd / budgetUsd).toFixed(1)}× budget` : '';
          if (curr === 'IDR') {
            revEl.textContent = formatCompactIdr(revenueUsd, rate);
            revEl.title = `${formatFullIdr(revenueUsd, rate)} ($${Number(revenueUsd).toLocaleString('en-US')})`;
            const adj = inflFactor && inflFactor > 1.15 ? `≈ ${formatCompactIdr(revenueUsd * inflFactor, rate)} (${fx.cpiLatestYear} adj.)` : '';
            if (revSub) revSub.textContent = [roi, adj].filter(Boolean).join(' · ');
          } else {
            revEl.textContent = M.formatMoney(revenueUsd);
            revEl.title = fx ? formatFullIdr(revenueUsd, rate) : '';
            const adj = inflFactor && inflFactor > 1.15 ? `≈ ${formatCompactUsd(revenueUsd * inflFactor)} (${fx.cpiLatestYear} adj.)` : '';
            if (revSub) revSub.textContent = [roi, adj].filter(Boolean).join(' · ');
          }
        }
      }

      if (fxNote) {
        fxNote.textContent =
          curr === 'IDR' && fx
            ? `1 USD ≈ Rp ${Number(fx.rate).toLocaleString('id-ID')} (${fx.date})`
            : '';
      }
    };

    syncButtons();
    renderMoney();

    // Non-blocking FX fetch so initial paint is never delayed
    getFxData().then((data) => {
      if (data?.ok) {
        fx = data;
        renderMoney();
      }
    });

    btns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const next = btn.dataset.curr;
        if (next === curr) return;
        curr = next;
        saveCurrency(curr);
        syncButtons();
        if (!fx) {
          fx = await getFxData();
        }
        renderMoney();
      });
    });
  }

  function renderCastSection(cast, isAggregate = false, totalCastCount = null) {
    const list = cast || [];
    const top = list.slice(0, 12);
    if (!top.length) return '';
    const countLabel = totalCastCount || list.length;
    return `
      <section class="section" id="cast-section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Top Cast <span class="muted">(${countLabel})</span></h2>
            <button type="button" class="btn btn-secondary btn-sm" id="open-full-cast-btn">Full Cast &amp; Crew →</button>
          </div>
          <div class="cast-grid">
            ${top
              .map((p) => {
                const role = isAggregate
                  ? p.roles?.[0]?.character || ''
                  : p.character || '';
                const eps = isAggregate && p.total_episode_count ? `${p.total_episode_count} eps` : '';
                return `
              <a href="/person/${p.id}" class="person-card">
                <div class="poster-wrap">
                  <img src="${M.esc(M.profile(p.profile_path, 'w185'))}" alt="${M.esc(p.name)}" width="185" height="278" loading="lazy" class="poster-img" />
                </div>
                <div class="card-body">
                  <div class="card-title">${M.esc(p.name)}</div>
                  ${
                    role
                      ? `<div class="cast-role" title="as ${M.esc(role)}"><span class="cast-as">as</span> ${M.esc(role)}</div>`
                      : '<div class="card-sub">Cast</div>'
                  }
                  ${eps ? `<div class="cast-eps">${M.esc(eps)}</div>` : ''}
                </div>
              </a>`;
              })
              .join('')}
          </div>
        </div>
      </section>`;
  }

  function renderRelated(title, list, type) {
    const items = (list || []).slice(0, 12);
    if (!items.length) return '';
    return `
      <section class="section section-discovery">
        <div class="container">
          <div class="section-head"><h2 class="section-title">${M.esc(title)}</h2></div>
          <div class="media-grid">
            ${items.map((x) => M.cardHtml(x, type, false)).join('')}
          </div>
        </div>
      </section>`;
  }

  async function hydrateSecondaryMedia(mediaType, id, d) {
    const extraEl = document.getElementById('detail-extra');
    const kwSlot = document.getElementById('detail-keywords-slot');
    if (!extraEl) return;
    try {
      const extraAppend =
        mediaType === 'tv'
          ? 'aggregate_credits,credits,keywords,reviews,images,alternative_titles,translations,lists,episode_groups,screened_theatrically,recommendations,similar'
          : 'credits,keywords,reviews,images,alternative_titles,translations,lists,recommendations,similar';
      const ex = await M.api(`${mediaType}/${id}`, {
        include_image_language: 'en,null',
        append_to_response: extraAppend,
      });
      const merged = { ...d, ...ex };
      if (kwSlot) kwSlot.innerHTML = renderKeywordsHtml(merged.keywords, mediaType === 'tv');
      const title = mediaType === 'tv' ? d.name : d.title;

      // Update Full Cast & Crew count + modal binding with complete TMDB credits
      const isAgg = mediaType === 'tv' && Boolean(merged.aggregate_credits?.cast?.length);
      const fullCast = isAgg ? merged.aggregate_credits.cast : merged.credits?.cast || d.credits?.cast || [];
      const fullCrew = isAgg ? merged.aggregate_credits.crew || merged.credits?.crew || [] : merged.credits?.crew || d.credits?.crew || [];
      const castTitleSpan = document.querySelector('#cast-section .section-title .muted');
      if (castTitleSpan) castTitleSpan.textContent = `(${fullCast.length})`;
      const castBtn = document.getElementById('open-full-cast-btn');
      if (castBtn) {
        castBtn.textContent = `Full Cast & Crew (${fullCast.length + fullCrew.length}) →`;
        const freshBtn = castBtn.cloneNode(true);
        castBtn.replaceWith(freshBtn);
        freshBtn.addEventListener('click', () => openCastCrewModal(title, fullCast, fullCrew, isAgg));
      }

      const recHtml = renderRelated(mediaType === 'tv' ? 'Recommended Series' : 'Recommended For You', merged.recommendations?.results, mediaType);
      const simHtml = renderRelated(mediaType === 'tv' ? 'Similar TV Shows' : 'Similar Movies', merged.similar?.results, mediaType);
      const discoveryBand =
        recHtml || simHtml
          ? `<div class="detail-discovery-band" id="sec-discover">
              <div class="container discovery-band-head">
                <span class="discovery-eyebrow">Discover More</span>
                <p class="card-sub">Curated recommendations &amp; titles with similar DNA</p>
              </div>
              ${recHtml}
              ${simHtml}
            </div>`
          : '';

      extraEl.innerHTML = `
        ${renderGallerySection(merged.images)}
        ${renderReviewsSection(merged.reviews, title, mediaType, id)}
        ${renderCuratedListsSection(merged.lists)}
        ${renderDeepMetadataAccordion(merged, mediaType === 'tv')}
        ${discoveryBand}
      `;
      bindInteractiveMediaSections({ reviews: merged.reviews, title, mediaType, mediaId: id });
      refreshJumpBar();
    } catch {}
  }

  async function renderMovie(id, initialData) {
    const d =
      initialData ||
      (await M.api(`movie/${id}`, {
        append_to_response: 'credits,videos,watch/providers,release_dates,external_ids',
      }));

    const trailer = pickTrailer(d.videos);
    const cert = movieCert(d.release_dates);
    const directors = (d.credits?.crew || []).filter((c) => c.job === 'Director');
    const providers = d['watch/providers'];
    const releaseYear = parseInt((d.release_date || '').slice(0, 4), 10) || 0;
    const hasMoney = Boolean(d.budget || d.revenue);

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero" id="sec-overview">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w780'))}" alt="" width="780" height="439" decoding="async" class="hero-bg" />
        <div class="container detail-hero-wrap">
          ${renderBreadcrumb([['Home', '/'], ['Movies', '/movies/'], [d.title, null]])}
          <div class="detail-grid">
          <img src="${M.esc(M.poster(d.poster_path, 'w342'))}" alt="${M.esc(d.title)}" width="342" height="513" fetchpriority="high" class="detail-poster" />
          <div>
            <h1 class="detail-title">${M.esc(d.title)}</h1>
            ${d.tagline ? `<p class="tagline">"${M.esc(d.tagline)}"</p>` : ''}
            <div class="facts">
              ${cert ? `<span class="cert-badge">${M.esc(cert)}</span>` : ''}
              <span class="rating-inline">★ ${(d.vote_average || 0).toFixed(1)} (${Number(d.vote_count || 0).toLocaleString()} votes)</span>
              ${d.release_date ? `<span>${M.esc(d.release_date)}</span>` : ''}
              ${d.runtime ? `<span>${M.esc(M.formatRuntime(d.runtime))}</span>` : ''}
            </div>
            <div class="chip-list mb-16">
              ${(d.genres || []).map((g) => `<a href="/genre/${g.id}?type=movie" class="chip">${M.esc(g.name)}</a>`).join('')}
            </div>
            <div class="synopsis-head">
              <span class="stat-label">Synopsis</span>
              ${
                d.overview
                  ? `<div class="lang-ctrl-wrap"><span class="lang-status muted" id="synopsis-lang-status"></span>${renderLangSeg('id="synopsis-lang-toggle"')}</div>`
                  : ''
              }
            </div>
            <p class="overview" id="detail-overview">${M.esc(d.overview || 'No synopsis available.')}</p>
            <div class="btn-row">
              ${trailer ? `<button type="button" class="btn btn-primary" id="play-trailer-btn">▶ Watch Trailer</button>` : ''}
              ${d.homepage ? `<a href="${M.esc(d.homepage)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Official Site ↗</a>` : ''}
            </div>
            <div class="personal-actions-row" aria-label="Personal local tools">
              <span class="personal-label">Saved locally</span>
              <button type="button" class="btn-personal" id="toggle-watchlist-btn">+ Watchlist</button>
              <button type="button" class="btn-personal" id="toggle-wrapped-btn">+ Add to Wrapped</button>
            </div>
            ${renderExternalLinks(d.external_ids, false)}
            ${
              hasMoney
                ? `<div class="stat-bar-head">
                    <span class="stat-label">Box Office &amp; Facts</span>
                    <div class="lang-ctrl-wrap">
                      <span class="lang-status muted" id="fx-rate-note"></span>
                      <span class="lang-seg" role="group" aria-label="Currency" id="currency-seg-toggle">
                        <button type="button" class="lang-seg-btn active" data-curr="USD" aria-pressed="true">USD</button>
                        <button type="button" class="lang-seg-btn" data-curr="IDR" aria-pressed="false">IDR</button>
                      </span>
                    </div>
                  </div>`
                : ''
            }
            <div class="stat-grid ${hasMoney ? 'stat-grid-tight' : ''}">
              <div class="stat-box"><div class="stat-label">Status</div><div class="stat-val">${M.esc(d.status || '—')}</div></div>
              <div class="stat-box">
                <div class="stat-label">Budget</div>
                <div class="stat-val" id="stat-budget-val">${M.esc(M.formatMoney(d.budget))}</div>
                <div class="stat-sub" id="stat-budget-sub"></div>
              </div>
              <div class="stat-box">
                <div class="stat-label">Revenue</div>
                <div class="stat-val" id="stat-revenue-val">${M.esc(M.formatMoney(d.revenue))}</div>
                <div class="stat-sub" id="stat-revenue-sub"></div>
              </div>
              ${
                directors.length
                  ? `<div class="stat-box"><div class="stat-label">Director</div><div class="stat-val">${directors
                      .map((dir) => `<a href="/person/${dir.id}" class="section-link">${M.esc(dir.name)}</a>`)
                      .join(', ')}</div></div>`
                  : ''
              }
            </div>
            <div id="detail-keywords-slot"></div>
          </div>
          </div>
        </div>
      </section>

      <nav class="detail-jump-bar" id="detail-jump-bar" aria-label="Jump to section" hidden></nav>

      <section class="detail-utility-section" id="sec-utility">
        <div class="container">
          <div class="detail-utility-grid ${d.belongs_to_collection ? 'has-collection' : ''}">
            <div class="utility-card">
              <div class="utility-card-head">
                <h2 class="utility-title">Where to Watch</h2>
                <select id="prov-region-picker" class="select region-select-xs" aria-label="Streaming country"></select>
              </div>
              <div id="providers-box"></div>
            </div>
            ${
              d.belongs_to_collection
                ? `<a href="/collection/${d.belongs_to_collection.id}" class="utility-card utility-collection-card">
                    ${
                      d.belongs_to_collection.poster_path
                        ? `<img src="https://image.tmdb.org/t/p/w185${M.esc(d.belongs_to_collection.poster_path)}" alt="" width="52" height="78" loading="lazy" class="utility-col-poster" />`
                        : ''
                    }
                    <div class="utility-col-body">
                      <span class="stat-label">Franchise Collection</span>
                      <strong class="utility-col-name">${M.esc(d.belongs_to_collection.name)}</strong>
                      <span class="utility-col-cta">Explore Collection →</span>
                    </div>
                  </a>`
                : ''
            }
          </div>
          ${
            (d.production_companies || []).length
              ? `<div class="studios-inline-strip">
                  <span class="stat-label">Studios</span>
                  <div class="chip-list">
                    ${d.production_companies
                      .slice(0, 8)
                      .map((c) => `<a href="/company/${c.id}" class="chip chip-sm">${M.esc(c.name)}</a>`)
                      .join('')}
                  </div>
                </div>`
              : ''
          }
        </div>
      </section>

      ${renderCastSection(d.credits?.cast)}
      ${renderVideosSection(d.videos)}

      <div id="detail-extra"></div>
      </div>
    `;

    if (trailer) {
      document.getElementById('play-trailer-btn')?.addEventListener('click', () => {
        M.openTrailer(trailer.key, `${d.title} — ${trailer.name}`);
      });
    }
    const itemMeta = {
      id: d.id,
      media_type: 'movie',
      title: d.title,
      year: releaseYear || 2020,
      rating: Number(Number(d.vote_average || 0).toFixed(1)),
      runtime: Math.round(d.runtime || 115),
      genres: (d.genres || []).map((g) => g.name),
      poster_path: d.poster_path || null,
      watched2026: true,
    };
    bindWrappedToggle(itemMeta);
    bindWatchlistToggle(itemMeta);
    bindSynopsisTranslate('movie', d.id, d.title, d.overview || '');
    if (hasMoney) bindCurrencyStats(d.budget || 0, d.revenue || 0, releaseYear);
    document.getElementById('open-full-cast-btn')?.addEventListener('click', () => {
      openCastCrewModal(d.title, d.credits?.cast || [], d.credits?.crew || [], false);
    });
    bindInteractiveMediaSections();
    refreshJumpBar();
    bindProviders(providers, 'movie');
    hydrateSecondaryMedia('movie', id, d);
  }

  async function renderTV(id, initialData) {
    const d =
      initialData ||
      (await M.api(`tv/${id}`, {
        append_to_response: 'credits,aggregate_credits,videos,watch/providers,content_ratings,external_ids',
      }));

    const trailer = pickTrailer(d.videos);
    const cert = tvCert(d.content_ratings);
    const providers = d['watch/providers'];
    const seasons = (d.seasons || []).filter((s) => s.season_number >= 0);

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero" id="sec-overview">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w780'))}" alt="" width="780" height="439" decoding="async" class="hero-bg" />
        <div class="container detail-hero-wrap">
          ${renderBreadcrumb([['Home', '/'], ['TV Shows', '/tv/'], [d.name, null]])}
          <div class="detail-grid">
          <img src="${M.esc(M.poster(d.poster_path, 'w342'))}" alt="${M.esc(d.name)}" width="342" height="513" fetchpriority="high" class="detail-poster" />
          <div>
            <h1 class="detail-title">${M.esc(d.name)}</h1>
            ${d.tagline ? `<p class="tagline">"${M.esc(d.tagline)}"</p>` : ''}
            <div class="facts">
              ${cert ? `<span class="cert-badge">${M.esc(cert)}</span>` : ''}
              <span class="rating-inline">★ ${(d.vote_average || 0).toFixed(1)} (${Number(d.vote_count || 0).toLocaleString()} votes)</span>
              ${d.first_air_date ? `<span>First aired ${M.esc(d.first_air_date)}</span>` : ''}
              <span>${M.esc(d.number_of_seasons || 0)} Seasons · ${M.esc(d.number_of_episodes || 0)} Episodes</span>
            </div>
            <div class="chip-list mb-16">
              ${(d.genres || []).map((g) => `<a href="/genre/${g.id}?type=tv" class="chip">${M.esc(g.name)}</a>`).join('')}
            </div>
            <div class="synopsis-head">
              <span class="stat-label">Synopsis</span>
              ${
                d.overview
                  ? `<div class="lang-ctrl-wrap"><span class="lang-status muted" id="synopsis-lang-status"></span>${renderLangSeg('id="synopsis-lang-toggle"')}</div>`
                  : ''
              }
            </div>
            <p class="overview" id="detail-overview">${M.esc(d.overview || 'No synopsis available.')}</p>
            <div class="btn-row">
              ${trailer ? `<button type="button" class="btn btn-primary" id="play-trailer-btn">▶ Watch Trailer</button>` : ''}
              ${d.homepage ? `<a href="${M.esc(d.homepage)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Official Site ↗</a>` : ''}
            </div>
            <div class="personal-actions-row" aria-label="Personal local tools">
              <span class="personal-label">Saved locally</span>
              <button type="button" class="btn-personal" id="toggle-watchlist-btn">+ Watchlist</button>
              <button type="button" class="btn-personal" id="toggle-wrapped-btn">+ Add to Wrapped</button>
            </div>
            ${renderExternalLinks(d.external_ids, false)}
            <div class="stat-grid">
              <div class="stat-box"><div class="stat-label">Status</div><div class="stat-val">${M.esc(d.status || '—')}</div></div>
              <div class="stat-box"><div class="stat-label">Type</div><div class="stat-val">${M.esc(d.type || 'Series')}</div></div>
              <div class="stat-box"><div class="stat-label">Networks</div><div class="stat-val">${
                (d.networks || []).length
                  ? d.networks.map((n) => `<a href="/network/${n.id}" class="section-link">${M.esc(n.name)}</a>`).join(', ')
                  : '—'
              }</div></div>
              ${
                (d.created_by || []).length
                  ? `<div class="stat-box"><div class="stat-label">Created By</div><div class="stat-val">${d.created_by
                      .map((c) => `<a href="/person/${c.id}" class="section-link">${M.esc(c.name)}</a>`)
                      .join(', ')}</div></div>`
                  : ''
              }
            </div>
            <div id="detail-keywords-slot"></div>
          </div>
          </div>
        </div>
      </section>

      <nav class="detail-jump-bar" id="detail-jump-bar" aria-label="Jump to section" hidden></nav>

      <section class="detail-utility-section" id="sec-utility">
        <div class="container">
          <div class="detail-utility-grid">
            <div class="utility-card">
              <div class="utility-card-head">
                <h2 class="utility-title">Where to Watch</h2>
                <select id="prov-region-picker" class="select region-select-xs" aria-label="Streaming country"></select>
              </div>
              <div id="providers-box"></div>
            </div>
          </div>
        </div>
      </section>

      ${
        seasons.length
          ? `<section class="section" id="sec-seasons">
              <div class="container">
                <div class="section-head"><h2 class="section-title">Seasons &amp; Episodes</h2></div>
                <div class="season-list">
                  ${seasons
                    .map(
                      (s) => `
                    <details class="season-item" data-season-num="${s.season_number}">
                      <summary class="season-summary">
                        <span>${M.esc(s.name)} <span class="muted">(${s.episode_count || 0} episodes${s.air_date ? ` · ${s.air_date.slice(0, 4)}` : ''})</span></span>
                        <span class="muted">Expand ▾</span>
                      </summary>
                      <div class="season-body"><p class="muted mt-12">Loading episodes...</p></div>
                    </details>`
                    )
                    .join('')}
                </div>
              </div>
            </section>`
          : ''
      }

      ${renderCastSection(d.aggregate_credits?.cast?.length ? d.aggregate_credits.cast : d.credits?.cast, Boolean(d.aggregate_credits?.cast?.length))}
      ${renderVideosSection(d.videos)}
      <div id="detail-extra"></div>
      </div>
    `;

    if (trailer) {
      document.getElementById('play-trailer-btn')?.addEventListener('click', () => {
        M.openTrailer(trailer.key, `${d.name} — ${trailer.name}`);
      });
    }
    const epRun = (d.episode_run_time && d.episode_run_time[0]) || 48;
    const tvMeta = {
      id: d.id,
      media_type: 'tv',
      title: d.name,
      year: parseInt((d.first_air_date || '2020').slice(0, 4), 10) || 2020,
      rating: Number(Number(d.vote_average || 0).toFixed(1)),
      runtime: Math.round(epRun * Math.min(d.number_of_episodes || 8, 16)),
      genres: (d.genres || []).map((g) => g.name),
      poster_path: d.poster_path || null,
      watched2026: true,
    };
    bindWrappedToggle(tvMeta);
    bindWatchlistToggle(tvMeta);
    bindSynopsisTranslate('tv', d.id, d.name, d.overview || '');
    const tvIsAgg = Boolean(d.aggregate_credits?.cast?.length);
    document.getElementById('open-full-cast-btn')?.addEventListener('click', () => {
      openCastCrewModal(
        d.name,
        tvIsAgg ? d.aggregate_credits.cast : d.credits?.cast || [],
        tvIsAgg ? d.aggregate_credits.crew || d.credits?.crew || [] : d.credits?.crew || [],
        tvIsAgg
      );
    });
    bindInteractiveMediaSections();
    refreshJumpBar();
    bindProviders(providers, 'tv');
    hydrateSecondaryMedia('tv', id, d);

    root.querySelectorAll('details[data-season-num]').forEach((details) => {
      details.addEventListener('toggle', async () => {
        if (!details.open || details.dataset.loaded === '1') return;
        const num = details.dataset.seasonNum;
        const body = details.querySelector('.season-body');
        try {
          const sd = await M.api(`tv/${id}/season/${num}`, { append_to_response: 'videos,images' });
          details.dataset.loaded = '1';
          const eps = sd.episodes || [];
          const sVids = (sd.videos?.results || []).filter((v) => v.site === 'YouTube').slice(0, 3);
          const sHeader = sVids.length
            ? `<div class="btn-row mt-12 mb-16">${sVids
                .map((v) => `<button type="button" class="btn btn-secondary btn-sm" data-yt-key="${M.esc(v.key)}" data-yt-title="${M.esc(v.name)}">▶ ${M.esc(v.type || 'Season Trailer')}: ${M.esc(v.name.slice(0, 36))}</button>`)
                .join('')}</div>`
            : '';
          if (!eps.length) {
            body.innerHTML = `${sHeader}<p class="muted mt-12">No episodes listed for this season.</p>`;
            return;
          }
          body.innerHTML =
            sHeader +
            eps
              .map(
                (ep) => `
              <div class="episode-row">
                <img src="${M.esc(ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : '/placeholder-backdrop.svg')}" alt="" width="300" height="169" loading="lazy" class="episode-still" />
                <div>
                  <div class="fw-700">E${ep.episode_number} · ${M.esc(ep.name)}</div>
                  <div class="card-sub">${M.esc(ep.air_date || 'TBA')}${ep.runtime ? ` · ${ep.runtime}m` : ''}${ep.vote_average ? ` · ★ ${ep.vote_average.toFixed(1)}` : ''}</div>
                  <p class="muted mt-12">${M.esc(ep.overview || 'No episode description.')}</p>
                  <details class="ep-extra" data-ep-season="${num}" data-ep-num="${ep.episode_number}">
                    <summary class="ep-extra-sum">Guest Stars, Stills &amp; Clips ▾</summary>
                    <div class="ep-extra-body muted">Loading episode details...</div>
                  </details>
                </div>
              </div>`
              )
              .join('');

          body.querySelectorAll('[data-yt-key]').forEach((b) => {
            b.addEventListener('click', () => M.openTrailer(b.dataset.ytKey, b.dataset.ytTitle));
          });

          body.querySelectorAll('details[data-ep-num]').forEach((epDet) => {
            epDet.addEventListener('toggle', async () => {
              if (!epDet.open || epDet.dataset.loaded === '1') return;
              const sNum = epDet.dataset.epSeason;
              const eNum = epDet.dataset.epNum;
              const target = epDet.querySelector('.ep-extra-body');
              try {
                const ed = await M.api(`tv/${id}/season/${sNum}/episode/${eNum}`, { append_to_response: 'credits,videos,images' });
                epDet.dataset.loaded = '1';
                const guests = (ed.guest_stars || ed.credits?.guest_stars || []).slice(0, 8);
                const dirs = (ed.crew || ed.credits?.crew || []).filter((c) => c.job === 'Director');
                const clip = (ed.videos?.results || []).find((v) => v.site === 'YouTube');
                const stills = (ed.images?.stills || []).slice(0, 4);
                target.innerHTML = `
                  ${dirs.length ? `<div class="mt-12"><strong>Directed by:</strong> ${dirs.map((x) => `<a href="/person/${x.id}" class="section-link">${M.esc(x.name)}</a>`).join(', ')}</div>` : ''}
                  ${guests.length ? `<div class="mt-12"><strong>Guest Stars:</strong> ${guests.map((g) => `<a href="/person/${g.id}" class="section-link">${M.esc(g.name)}</a>`).join(', ')}</div>` : '<div class="mt-12 muted">No guest stars listed.</div>'}
                  ${clip ? `<div class="mt-12"><button type="button" class="btn btn-secondary btn-sm" data-yt-key="${M.esc(clip.key)}" data-yt-title="${M.esc(clip.name)}">▶ Play Episode Clip</button></div>` : ''}
                  ${stills.length ? `<div class="gallery-grid mt-12">${stills.map((st) => `<a href="https://image.tmdb.org/t/p/original${M.esc(st.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item"><img src="https://image.tmdb.org/t/p/w300${M.esc(st.file_path)}" alt="Episode still" loading="lazy" class="gallery-img" /></a>`).join('')}</div>` : ''}`;
                target.querySelectorAll('[data-yt-key]').forEach((b) => {
                  b.addEventListener('click', () => M.openTrailer(b.dataset.ytKey, b.dataset.ytTitle));
                });
                bindGalleryLightbox(target);
              } catch {
                target.textContent = 'Could not load episode credits.';
              }
            });
          });
        } catch {
          body.innerHTML = '<p class="muted mt-12">Could not load season episodes.</p>';
        }
      });
    });
  }

  async function renderPerson(id, initialData) {
    const d =
      initialData ||
      (await M.api(`person/${id}`, { append_to_response: 'combined_credits,images,tagged_images,external_ids' }));

    const dedup = (arr) => {
      const seen = new Set();
      return (arr || [])
        .filter((x) => x.media_type === 'movie' || x.media_type === 'tv')
        .filter((x) => {
          const key = `${x.media_type}-${x.id}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    };
    const castList = dedup(d.combined_credits?.cast);
    const crewList = dedup(d.combined_credits?.crew);
    const portraits = (d.images?.profiles || []).slice(0, 10);
    const tagged = (d.tagged_images?.results || []).slice(0, 8);
    const bioTrans = d.translations?.translations || [];

    let activeTab = castList.length ? 'cast' : 'crew';
    let activeSort = 'newest';

    function sortCredits(arr, mode) {
      const copy = arr.slice();
      if (mode === 'popular') return copy.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
      if (mode === 'rating') return copy.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      // Default: Newest release date first (items without a date go last)
      return copy.sort((a, b) => {
        const da = a.release_date || a.first_air_date || '';
        const db = b.release_date || b.first_air_date || '';
        if (!da && !db) return (b.popularity || 0) - (a.popularity || 0);
        if (!da) return 1;
        if (!db) return -1;
        return db.localeCompare(da);
      });
    }

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <div class="container detail-hero-wrap">
          ${renderBreadcrumb([['Home', '/'], ['People', '/people/'], [d.name, null]])}
          <div class="detail-grid">
          <img src="${M.esc(M.profile(d.profile_path, 'w342'))}" alt="${M.esc(d.name)}" width="342" height="513" fetchpriority="high" class="detail-poster" />
          <div>
            <span class="pill">${M.esc(d.known_for_department || 'Talent')}</span>
            <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
            <div class="facts">
              ${d.birthday ? `<span>Born: ${M.esc(d.birthday)}</span>` : ''}
              ${d.deathday ? `<span>Died: ${M.esc(d.deathday)}</span>` : ''}
              ${d.place_of_birth ? `<span>${M.esc(d.place_of_birth)}</span>` : ''}
            </div>
            ${renderExternalLinks(d.external_ids, true)}
            <div class="synopsis-head mt-16">
              <span class="stat-label">Biography</span>
              ${
                d.biography
                  ? `<div class="lang-ctrl-wrap"><span class="lang-status muted" id="bio-lang-status"></span>${renderLangSeg('id="bio-lang-toggle"')}</div>`
                  : ''
              }
            </div>
            <p class="overview person-bio-text" id="person-bio">${M.esc(d.biography || 'No biography available on TMDB.')}</p>
            <button type="button" class="rev-toggle-btn mb-16" id="person-bio-toggle" hidden>Read full biography ▾</button>
          </div>
          </div>
        </div>
      </section>

      ${
        portraits.length || tagged.length
          ? `<section class="section">
              <div class="container">
                <div class="section-head">
                  <h2 class="section-title">Photos &amp; Scene Stills</h2>
                  ${
                    portraits.length && tagged.length
                      ? `<div class="tabs" role="group" aria-label="Person photo category">
                          <button type="button" class="tab-btn active" data-pgal-tab="portraits">Portraits (${portraits.length})</button>
                          <button type="button" class="tab-btn" data-pgal-tab="stills">Scene Stills (${tagged.length})</button>
                        </div>`
                      : ''
                  }
                </div>
                ${
                  portraits.length
                    ? `<div class="gallery-grid gallery-posters" id="pgal-portraits">
                        ${portraits
                          .map(
                            (img) => `
                          <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" data-lb-src="https://image.tmdb.org/t/p/w780${M.esc(img.file_path)}" data-lb-caption="${M.esc(d.name)} · Portrait" target="_blank" rel="noopener noreferrer" class="gallery-item">
                            <img src="https://image.tmdb.org/t/p/w342${M.esc(img.file_path)}" alt="${M.esc(d.name)} portrait" width="342" height="513" loading="lazy" class="gallery-img" />
                          </a>`
                          )
                          .join('')}
                      </div>`
                    : ''
                }
                ${
                  tagged.length
                    ? `<div class="gallery-grid" id="pgal-stills" ${portraits.length ? 'hidden' : ''}>
                        ${tagged
                          .map(
                            (img) => `
                          <a href="https://image.tmdb.org/t/p/original${M.esc(img.file_path)}" data-lb-src="https://image.tmdb.org/t/p/w1280${M.esc(img.file_path)}" data-lb-caption="${M.esc(img.media?.title || img.media?.name || d.name)}" target="_blank" rel="noopener noreferrer" class="gallery-item">
                            <img src="https://image.tmdb.org/t/p/w780${M.esc(img.file_path)}" alt="${M.esc(img.media?.title || img.media?.name || d.name)}" width="780" height="439" loading="lazy" class="gallery-img" />
                          </a>`
                          )
                          .join('')}
                      </div>`
                    : ''
                }
              </div>
            </section>`
          : ''
      }

      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Filmography</h2>
            <div class="person-controls">
              <div class="tabs" role="group" aria-label="Credit department">
                <button type="button" class="tab-btn ${activeTab === 'cast' ? 'active' : ''}" data-p-tab="cast">Acting (${castList.length})</button>
                <button type="button" class="tab-btn ${activeTab === 'crew' ? 'active' : ''}" data-p-tab="crew">Crew (${crewList.length})</button>
              </div>
              <select id="person-sort" class="select region-select-sm" aria-label="Sort filmography">
                <option value="newest" selected>Newest First</option>
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
          <div class="media-grid" id="person-credits-grid"></div>
        </div>
      </section>

      ${
        bioTrans.length
          ? `<section class="section">
              <div class="container">
                <details class="season-item">
                  <summary class="season-summary">
                    <span>Available Biography Translations <span class="muted">(${bioTrans.length} languages)</span></span>
                    <span class="muted">Expand ▾</span>
                  </summary>
                  <div class="season-body">
                    <div class="chip-list mt-12">
                      ${bioTrans
                        .slice(0, 40)
                        .map((t) => `<span class="chip">${M.esc(t.english_name || t.name)} (${M.esc(t.iso_639_1)})</span>`)
                        .join('')}
                    </div>
                  </div>
                </details>
              </div>
            </section>`
          : ''
      }
      </div>
    `;

    const grid = document.getElementById('person-credits-grid');
    const sortSel = document.getElementById('person-sort');
    bindGalleryLightbox(root);
    root.querySelectorAll('[data-pgal-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.pgalTab;
        root.querySelectorAll('[data-pgal-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        const pEl = document.getElementById('pgal-portraits');
        const sEl = document.getElementById('pgal-stills');
        if (pEl) pEl.hidden = t !== 'portraits';
        if (sEl) sEl.hidden = t !== 'stills';
      });
    });
    const renderCredits = () => {
      const list = sortCredits(activeTab === 'crew' ? crewList : castList, activeSort);
      grid.innerHTML = list.length
        ? list.slice(0, 40).map((x) => M.cardHtml(x, x.media_type, true)).join('')
        : '<div class="status-box">No credits in this category.</div>';
    };
    renderCredits();

    root.querySelectorAll('[data-p-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.pTab;
        root.querySelectorAll('[data-p-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderCredits();
      });
    });
    sortSel?.addEventListener('change', () => {
      activeSort = sortSel.value;
      renderCredits();
    });

    const bioEl = document.getElementById('person-bio');
    const bioToggle = document.getElementById('person-bio-toggle');
    let bioExpanded = false;

    function syncBioClamp() {
      if (!bioEl || !bioToggle) return;
      bioEl.classList.remove('bio-clamped');
      const fullH = bioEl.scrollHeight;
      const needsClamp = fullH > 145;
      if (!needsClamp) {
        bioToggle.hidden = true;
        bioExpanded = false;
        return;
      }
      bioToggle.hidden = false;
      bioEl.classList.toggle('bio-clamped', !bioExpanded);
      bioToggle.textContent = bioExpanded ? 'Show less ▴' : 'Read full biography ▾';
    }

    if (bioEl && bioToggle) {
      requestAnimationFrame(syncBioClamp);
      bioToggle.addEventListener('click', () => {
        bioExpanded = !bioExpanded;
        bioEl.classList.toggle('bio-clamped', !bioExpanded);
        bioToggle.textContent = bioExpanded ? 'Show less ▴' : 'Read full biography ▾';
      });
    }
    if (d.biography && bioEl) {
      const bioSeg = document.getElementById('bio-lang-toggle');
      const bioStatus = document.getElementById('bio-lang-status');
      let cachedBioId = null;
      bindLangToggle(bioSeg, async (lang) => {
        if (lang === 'en') {
          bioEl.textContent = d.biography;
          if (bioStatus) bioStatus.textContent = '';
          requestAnimationFrame(syncBioClamp);
          return true;
        }
        if (cachedBioId) {
          bioEl.textContent = cachedBioId;
          if (bioStatus) bioStatus.textContent = '';
          requestAnimationFrame(syncBioClamp);
          return true;
        }
        if (bioStatus) bioStatus.textContent = 'Translating...';
        try {
          const idRes = await M.api(`person/${id}`, { language: 'id-ID' }).catch(() => null);
          let translated = (idRes?.biography || '').trim();
          if (!translated || translated === d.biography.trim()) {
            const res = await fetch('/api/ai-parse', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'translate', title: d.name, text: d.biography.slice(0, 2200) }),
            });
            const data = await res.json();
            if (data.ok && data.translation) translated = data.translation;
          }
          if (translated) {
            cachedBioId = translated;
            bioEl.textContent = cachedBioId;
            if (bioStatus) bioStatus.textContent = '';
            requestAnimationFrame(syncBioClamp);
            return true;
          }
          if (bioStatus) bioStatus.textContent = 'Unavailable';
          return false;
        } catch {
          if (bioStatus) bioStatus.textContent = 'Failed';
          return false;
        }
      });
    }
  }

  async function renderCollection(id, initialData) {
    const d = initialData || (await M.api(`collection/${id}`, { include_image_language: 'en,null', append_to_response: 'images' }));
    const parts = (d.parts || []).slice().sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'));
    const rated = parts.filter((x) => (x.vote_count || 0) > 20 && x.vote_average > 0);
    const avgScore = rated.length ? (rated.reduce((s, x) => s + x.vote_average, 0) / rated.length).toFixed(1) : '—';
    const years = parts.map((x) => parseInt((x.release_date || '').slice(0, 4), 10)).filter(Number.isFinite);
    const span = years.length ? (Math.min(...years) === Math.max(...years) ? String(years[0]) : `${Math.min(...years)}–${Math.max(...years)}`) : '—';

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <img src="${M.esc(M.backdrop(d.backdrop_path, 'w1280'))}" alt="" width="1280" height="720" class="hero-bg" />
        <div class="container detail-hero-wrap">
          ${renderBreadcrumb([['Home', '/'], ['Movies', '/movies/'], [d.name, null]])}
          <div class="detail-grid">
            <img src="${M.esc(M.poster(d.poster_path, 'w342'))}" alt="${M.esc(d.name)}" width="342" height="513" class="detail-poster" />
            <div>
              <span class="pill">Franchise Collection · ${parts.length} Movies</span>
              <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
              <p class="overview">${M.esc(d.overview || 'Explore all films in this collection in chronological order.')}</p>
              <div class="stat-bar-head">
                <span class="stat-label">Franchise Marathon &amp; Box Office</span>
                <div class="lang-ctrl-wrap">
                  <span class="lang-status muted" id="col-fx-note"></span>
                  <span class="lang-seg" role="group" aria-label="Currency" id="col-curr-toggle">
                    <button type="button" class="lang-seg-btn active" data-curr="USD" aria-pressed="true">USD</button>
                    <button type="button" class="lang-seg-btn" data-curr="IDR" aria-pressed="false">IDR</button>
                  </span>
                </div>
              </div>
              <div class="stat-grid stat-grid-tight">
                <div class="stat-box">
                  <div class="stat-label">Marathon Runtime</div>
                  <div class="stat-val" id="col-marathon-val">Calculating...</div>
                  <div class="stat-sub" id="col-marathon-sub">${parts.length} films · ${M.esc(span)}</div>
                </div>
                <div class="stat-box">
                  <div class="stat-label">Avg TMDB Rating</div>
                  <div class="stat-val">★ ${M.esc(avgScore)}</div>
                  <div class="stat-sub">${rated.length} rated entries</div>
                </div>
                <div class="stat-box">
                  <div class="stat-label">Total Box Office</div>
                  <div class="stat-val" id="col-rev-val">Calculating...</div>
                  <div class="stat-sub" id="col-rev-sub"></div>
                </div>
                <div class="stat-box">
                  <div class="stat-label">Combined Budget</div>
                  <div class="stat-val" id="col-bud-val">Calculating...</div>
                  <div class="stat-sub" id="col-bud-sub"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h2 class="section-title">Chronological Watch Order</h2>
            <div class="tabs" role="group" aria-label="Collection layout">
              <button type="button" class="tab-btn active" data-col-view="list">Marathon Guide</button>
              <button type="button" class="tab-btn" data-col-view="grid">Poster Grid</button>
            </div>
          </div>
          <div class="col-watch-list" id="col-watch-list">
            ${parts
              .map(
                (x, i) => `
              <a href="/movie/${x.id}" class="col-watch-row" data-col-movie-id="${x.id}">
                <span class="col-order-num">#${i + 1}</span>
                <img src="${M.esc(M.poster(x.poster_path, 'w185'))}" alt="${M.esc(x.title)}" width="54" height="81" loading="lazy" class="cc-thumb" />
                <div class="col-watch-main">
                  <div class="fw-700">${M.esc(x.title)}</div>
                  <div class="card-sub">${M.esc((x.release_date || 'TBA').slice(0, 10))} · ★ ${(x.vote_average || 0).toFixed(1)}<span class="col-row-runtime" data-rt-for="${x.id}"></span></div>
                  ${x.overview ? `<p class="rank-overview">${M.esc(x.overview)}</p>` : ''}
                </div>
                <div class="col-watch-right">
                  <span class="col-row-rev" data-rev-for="${x.id}">—</span>
                </div>
              </a>`
              )
              .join('')}
          </div>
          <div class="media-grid" id="col-poster-grid" hidden>
            ${parts.map((x) => M.cardHtml(x, 'movie', false)).join('')}
          </div>
        </div>
      </section>
      ${renderGallerySection(d.images)}
      </div>
    `;
    bindInteractiveMediaSections();

    const listEl = document.getElementById('col-watch-list');
    const gridEl = document.getElementById('col-poster-grid');
    root.querySelectorAll('[data-col-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.colView;
        root.querySelectorAll('[data-col-view]').forEach((b) => b.classList.toggle('active', b === btn));
        if (listEl) listEl.hidden = v !== 'list';
        if (gridEl) gridEl.hidden = v !== 'grid';
      });
    });

    // Lazy-enrich marathon runtime & box office totals (non-blocking)
    (async () => {
      const [details, fx] = await Promise.all([
        Promise.all(parts.slice(0, 15).map((p) => M.api(`movie/${p.id}`).catch(() => null))),
        getFxData(),
      ]);
      const valid = details.filter(Boolean);
      const totalMins = valid.reduce((s, x) => s + (x.runtime || 0), 0);
      const totalRev = valid.reduce((s, x) => s + (x.revenue || 0), 0);
      const totalBud = valid.reduce((s, x) => s + (x.budget || 0), 0);
      const byId = new Map(valid.map((x) => [x.id, x]));

      const mVal = document.getElementById('col-marathon-val');
      if (mVal) {
        const hrs = Math.floor(totalMins / 60);
        const mins = totalMins % 60;
        mVal.textContent = totalMins > 0 ? `${hrs}h ${mins}m` : '—';
      }

      valid.forEach((m) => {
        const rtEl = root.querySelector(`[data-rt-for="${m.id}"]`);
        if (rtEl && m.runtime) rtEl.textContent = ` · ${M.formatRuntime(m.runtime)}`;
      });

      const currSeg = document.getElementById('col-curr-toggle');
      const btns = currSeg ? [...currSeg.querySelectorAll('[data-curr]')] : [];
      let curr = getSavedCurrency();
      const rate = fx?.rate || 16500;

      const renderColMoney = () => {
        btns.forEach((b) => {
          const on = b.dataset.curr === curr;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const revEl = document.getElementById('col-rev-val');
        const revSub = document.getElementById('col-rev-sub');
        const budEl = document.getElementById('col-bud-val');
        const noteEl = document.getElementById('col-fx-note');
        const fmt = (usd) => (usd > 0 ? (curr === 'IDR' ? formatCompactIdr(usd, rate) : formatCompactUsd(usd)) : '—');
        if (revEl) revEl.textContent = fmt(totalRev);
        if (budEl) budEl.textContent = fmt(totalBud);
        if (revSub && totalBud > 0 && totalRev > 0) {
          revSub.textContent = `${(totalRev / totalBud).toFixed(1)}× combined budget`;
        }
        if (noteEl) {
          noteEl.textContent = curr === 'IDR' && fx ? `1 USD ≈ Rp ${Number(fx.rate).toLocaleString('id-ID')}` : '';
        }
        parts.forEach((p) => {
          const m = byId.get(p.id);
          const el = root.querySelector(`[data-rev-for="${p.id}"]`);
          if (el) el.textContent = m?.revenue ? fmt(m.revenue) : '—';
        });
      };

      btns.forEach((b) => {
        b.addEventListener('click', () => {
          curr = b.dataset.curr;
          saveCurrency(curr);
          renderColMoney();
        });
      });
      renderColMoney();
    })();
  }

  async function renderCompany(id, initialData) {
    const [d, moviesRes] = await Promise.all([
      initialData ? Promise.resolve(initialData) : M.api(`company/${id}`, { append_to_response: 'images,alternative_names' }),
      M.api('discover/movie', { with_companies: id, sort_by: 'popularity.desc', page: 1 }),
    ]);
    const altNames = (d.alternative_names?.results || []).map((a) => a.name).filter(Boolean);
    const logos = (d.images?.logos || []).slice(0, 6);

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="section">
        <div class="container">
          <div class="collection-banner mb-16">
            <div>
              <span class="pill">Production Studio</span>
              <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
              <div class="facts">
                ${d.headquarters ? `<span>HQ: ${M.esc(d.headquarters)}</span>` : ''}
                ${d.origin_country ? `<span>Country: ${M.esc(d.origin_country)}</span>` : ''}
              </div>
              ${d.description ? `<p class="overview">${M.esc(d.description)}</p>` : ''}
              ${altNames.length ? `<div class="card-sub">Also known as: ${M.esc(altNames.slice(0, 6).join(', '))}</div>` : ''}
            </div>
            ${d.logo_path ? `<img src="https://image.tmdb.org/t/p/w300${M.esc(d.logo_path)}" alt="${M.esc(d.name)}" class="company-logo" />` : ''}
          </div>
          ${
            logos.length > 1
              ? `<div class="gallery-grid gallery-logos mb-16">${logos
                  .map(
                    (l) =>
                      `<a href="https://image.tmdb.org/t/p/original${M.esc(l.file_path)}" target="_blank" rel="noopener noreferrer" class="gallery-item gallery-logo-box"><img src="https://image.tmdb.org/t/p/w300${M.esc(l.file_path)}" alt="${M.esc(d.name)} logo" loading="lazy" class="gallery-logo-img" /></a>`
                  )
                  .join('')}</div>`
              : ''
          }
          <div class="section-head"><h2 class="section-title">Popular Movies by ${M.esc(d.name)}</h2></div>
          <div class="media-grid">
            ${(moviesRes.results || []).map((x) => M.cardHtml(x, 'movie', false)).join('')}
          </div>
        </div>
      </section>
      </div>
    `;
  }

  async function renderCredit(id, initialData) {
    const d = initialData || (await M.api(`credit/${id}`));
    const person = d.person || {};
    const media = d.media || {};
    const mtype = d.media_type === 'tv' ? 'tv' : 'movie';
    root.innerHTML = `
      <div class="detail-reveal">
      <section class="detail-hero">
        <div class="container detail-grid">
          <img src="${M.esc(M.profile(person.profile_path, 'w500'))}" alt="${M.esc(person.name || 'Credit')}" width="500" height="750" class="detail-poster" />
          <div>
            <span class="pill">${M.esc(d.credit_type || 'Credit')} · ${M.esc(d.department || 'Film')}</span>
            <h1 class="detail-title mt-12">${M.esc(person.name || 'Talent')}</h1>
            <p class="tagline">${M.esc(d.job || media.character || 'Contributor')} in ${M.esc(media.title || media.name || 'Title')}</p>
            <div class="btn-row mt-16">
              ${person.id ? `<a href="/person/${person.id}" class="btn btn-primary">View Person Profile →</a>` : ''}
              ${media.id ? `<a href="/${mtype}/${media.id}" class="btn btn-secondary">Open ${mtype === 'tv' ? 'TV Series' : 'Movie'} →</a>` : ''}
            </div>
          </div>
        </div>
      </section>
      </div>
    `;
  }

  async function renderList(id, initialData) {
    const d = initialData || (await M.api(`list/${id}`));
    const items = d.items || [];
    root.innerHTML = `
      <div class="detail-reveal">
      <section class="section">
        <div class="container">
          <div class="collection-banner mb-16">
            <div>
              <span class="pill">Community Curated List · ${items.length} Titles</span>
              <h1 class="detail-title mt-12">${M.esc(d.name || `List #${id}`)}</h1>
              <div class="facts">
                ${d.created_by ? `<span>Curated by ${M.esc(d.created_by)}</span>` : ''}
                <span class="inline-icon-row">${SVG_ICONS.heart} ${Number(d.favorite_count || 0).toLocaleString()} favorites</span>
              </div>
              ${d.description ? `<p class="overview">${M.esc(d.description)}</p>` : ''}
            </div>
          </div>
          <div class="media-grid">
            ${items.length ? items.map((x) => M.cardHtml(x, x.media_type || 'movie', true)).join('') : '<div class="status-box">No items in this list.</div>'}
          </div>
        </div>
      </section>
      </div>
    `;
  }

  function syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, rawTotal, count) {
    const total = count === 0 ? page : Math.min(Math.max(rawTotal || 1, 1), 500);
    const hasMore = count > 0 && page < total && count >= 18;
    if (pager) pager.hidden = (count === 0 && page === 1) || (page === 1 && !hasMore);
    if (pageInfo) pageInfo.textContent = count === 0 ? `Page ${page}` : `Page ${page} of ${total}`;
    if (prevBtn) prevBtn.disabled = page <= 1;
    if (nextBtn) nextBtn.disabled = !hasMore;
    return total;
  }

  async function renderNetwork(id, initialData) {
    const d = initialData || (await M.api(`network/${id}`, { append_to_response: 'images,alternative_names' }));
    const altNames = (d.alternative_names?.results || []).map((a) => a.name).filter(Boolean);
    let sort = 'popularity.desc';
    let page = 1;
    let totalPages = 500;

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="section">
        <div class="container">
          <div class="collection-banner mb-16">
            <div>
              <span class="pill">TV Network</span>
              <h1 class="detail-title mt-12">${M.esc(d.name)}</h1>
              <div class="facts">
                ${d.headquarters ? `<span>HQ: ${M.esc(d.headquarters)}</span>` : ''}
                ${d.origin_country ? `<span>Country: ${M.esc(d.origin_country)}</span>` : ''}
              </div>
              ${altNames.length ? `<div class="card-sub">Also known as: ${M.esc(altNames.slice(0, 6).join(', '))}</div>` : ''}
            </div>
            ${d.logo_path ? `<img src="https://image.tmdb.org/t/p/w300${M.esc(d.logo_path)}" alt="${M.esc(d.name)}" class="company-logo" />` : ''}
          </div>

          <div class="catalog-layout">
            <div class="catalog-main">
              <div class="media-grid" id="net-grid">${M.skeletonCards(10)}</div>
              <div class="pagination" id="net-pager">
                <button type="button" class="btn btn-secondary" id="net-prev" disabled>← Previous</button>
                <span class="page-info" id="net-page-info">Page 1</span>
                <button type="button" class="btn btn-secondary" id="net-next">Next →</button>
              </div>
            </div>
            <aside class="filter-sidebar">
              <div class="sidebar-card">
                <div class="sidebar-head"><strong class="sidebar-title">Network Filters</strong></div>
                <div class="field">
                  <label for="net-sort">Sort By</label>
                  <select id="net-sort" class="select">
                    <option value="popularity.desc">Most Popular</option>
                    <option value="vote_average.desc">Highest Rated (500+ votes)</option>
                    <option value="first_air_date.desc">Newest Air Date</option>
                  </select>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
      </div>
    `;

    const grid = document.getElementById('net-grid');
    const pager = document.getElementById('net-pager');
    const sortEl = document.getElementById('net-sort');
    const prevBtn = document.getElementById('net-prev');
    const nextBtn = document.getElementById('net-next');
    const pageInfo = document.getElementById('net-page-info');

    async function load() {
      grid.innerHTML = M.skeletonCards(10);
      const params = { with_networks: id, sort_by: sort, page };
      if (sort === 'vote_average.desc') params['vote_count.gte'] = 500;
      const res = await M.api('discover/tv', params);
      const items = res.results || [];
      grid.innerHTML = items.length ? items.map((x) => M.cardHtml(x, 'tv', false)).join('') : '<div class="status-box">No shows found.</div>';
      totalPages = syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, res.total_pages, items.length);
    }

    sortEl?.addEventListener('change', () => { sort = sortEl.value; page = 1; load(); });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    await load();
  }

  async function renderKeyword(id, initialData) {
    const d = initialData || (await M.api(`keyword/${id}`));
    let type = 'movie';
    let sort = 'popularity.desc';
    let page = 1;
    let totalPages = 500;

    root.innerHTML = `
      <div class="detail-reveal">
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="pill">Topic Keyword</span>
              <h1 class="section-title mt-12">#${M.esc(d.name || `Topic #${id}`)}</h1>
            </div>
            <div class="tabs" role="group" aria-label="Keyword media type">
              <button type="button" class="tab-btn active" data-kw-type="movie">Movies</button>
              <button type="button" class="tab-btn" data-kw-type="tv">TV Shows</button>
            </div>
          </div>

          <div class="catalog-layout">
            <div class="catalog-main">
              <div class="media-grid" id="kw-grid">${M.skeletonCards(10)}</div>
              <div class="pagination" id="kw-pager">
                <button type="button" class="btn btn-secondary" id="kw-prev" disabled>← Previous</button>
                <span class="page-info" id="kw-page-info">Page 1</span>
                <button type="button" class="btn btn-secondary" id="kw-next">Next →</button>
              </div>
            </div>
            <aside class="filter-sidebar">
              <div class="sidebar-card">
                <div class="sidebar-head"><strong class="sidebar-title">Topic Filters</strong></div>
                <div class="field">
                  <label for="kw-sort">Sort By</label>
                  <select id="kw-sort" class="select">
                    <option value="popularity.desc">Most Popular</option>
                    <option value="vote_average.desc">Highest Rated</option>
                  </select>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
      </div>
    `;

    const grid = document.getElementById('kw-grid');
    const pager = document.getElementById('kw-pager');
    const sortEl = document.getElementById('kw-sort');
    const prevBtn = document.getElementById('kw-prev');
    const nextBtn = document.getElementById('kw-next');
    const pageInfo = document.getElementById('kw-page-info');

    async function load() {
      grid.innerHTML = M.skeletonCards(10);
      const params = { with_keywords: id, sort_by: sort, page };
      if (sort === 'vote_average.desc') params['vote_count.gte'] = type === 'tv' ? 200 : 500;
      const res = await M.api(`discover/${type}`, params);
      const items = res.results || [];
      grid.innerHTML = items.length ? items.map((x) => M.cardHtml(x, type, false)).join('') : '<div class="status-box">No titles tagged with this keyword.</div>';
      totalPages = syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, res.total_pages, items.length);
    }

    root.querySelectorAll('[data-kw-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        type = btn.dataset.kwType;
        page = 1;
        root.querySelectorAll('[data-kw-type]').forEach((b) => b.classList.toggle('active', b === btn));
        load();
      });
    });
    sortEl?.addEventListener('change', () => { sort = sortEl.value; page = 1; load(); });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    await load();
  }

  async function renderGenre(id, initialData) {
    const urlType = new URLSearchParams(window.location.search).get('type');
    let type = urlType === 'tv' ? 'tv' : 'movie';
    let sort = 'popularity.desc';
    let page = 1;
    let totalPages = 500;

    const genres = initialData?.genres || (await M.api('genre/movie/list')).genres || [];
    const tvGenres = (await M.api('genre/tv/list').catch(() => ({ genres: [] }))).genres || [];
    const found = [...genres, ...tvGenres].find((g) => String(g.id) === String(id));
    const genreName = found?.name || `Genre #${id}`;

    root.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <h1 class="section-title">${M.esc(genreName)}</h1>
            <div class="tabs" role="group" aria-label="Genre media type">
              <button type="button" class="tab-btn ${type === 'movie' ? 'active' : ''}" data-g-type="movie">Movies</button>
              <button type="button" class="tab-btn ${type === 'tv' ? 'active' : ''}" data-g-type="tv">TV Shows</button>
            </div>
          </div>
          <div class="catalog-layout">
            <div class="catalog-main">
              <div class="media-grid" id="genre-grid"><div class="status-box">Loading titles...</div></div>
              <div class="pagination" id="g-pager">
                <button type="button" class="btn btn-secondary" id="g-prev" disabled>← Previous</button>
                <span class="page-info" id="g-page-info">Page 1</span>
                <button type="button" class="btn btn-secondary" id="g-next">Next →</button>
              </div>
            </div>
            <aside class="filter-sidebar" aria-label="Genre filters">
              <div class="sidebar-card">
                <div class="sidebar-head"><strong class="sidebar-title">Filters</strong></div>
                <div class="field">
                  <label for="genre-sort">Sort By</label>
                  <select id="genre-sort" class="select">
                    <option value="popularity.desc">Most Popular</option>
                    <option value="vote_average.desc">Highest Rated (1,000+ votes)</option>
                  </select>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    `;

    const grid = document.getElementById('genre-grid');
    const pager = document.getElementById('g-pager');
    const sortEl = document.getElementById('genre-sort');
    const prevBtn = document.getElementById('g-prev');
    const nextBtn = document.getElementById('g-next');
    const pageInfo = document.getElementById('g-page-info');

    async function load() {
      grid.innerHTML = M.skeletonCards(10);
      const params = { with_genres: id, sort_by: sort, page };
      if (sort === 'vote_average.desc') params['vote_count.gte'] = type === 'tv' ? 500 : 1000;
      const data = await M.api(`discover/${type}`, params);
      const items = data.results || [];
      grid.innerHTML = items.length
        ? items.map((x) => M.cardHtml(x, type, false)).join('')
        : '<div class="status-box">No titles found for this genre.</div>';
      totalPages = syncDetailPager(pager, prevBtn, nextBtn, pageInfo, page, data.total_pages, items.length);
    }

    root.querySelectorAll('[data-g-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        type = btn.dataset.gType;
        page = 1;
        root.querySelectorAll('[data-g-type]').forEach((b) => b.classList.toggle('active', b === btn));
        load();
      });
    });
    sortEl?.addEventListener('change', () => { sort = sortEl.value; page = 1; load(); });
    prevBtn?.addEventListener('click', () => { if (page > 1) { page--; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    nextBtn?.addEventListener('click', () => { if (page < totalPages) { page++; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    await load();
  }

  (async () => {
    const initial = readInitial();
    const id = initial?.id || extractId();
    if (!id) {
      root.innerHTML = '<section class="section"><div class="container"><div class="status-box">Invalid ID. <a href="/" class="section-link">Return home</a></div></div></section>';
      return;
    }
    try {
      if (kind === 'movie') await renderMovie(id, initial?.data);
      else if (kind === 'tv') await renderTV(id, initial?.data);
      else if (kind === 'person') await renderPerson(id, initial?.data);
      else if (kind === 'collection') await renderCollection(id, initial?.data);
      else if (kind === 'company') await renderCompany(id, initial?.data);
      else if (kind === 'network') await renderNetwork(id, initial?.data);
      else if (kind === 'keyword') await renderKeyword(id, initial?.data);
      else if (kind === 'list') await renderList(id, initial?.data);
      else if (kind === 'credit') await renderCredit(id, initial?.data);
      else if (kind === 'genre') await renderGenre(id, initial?.data);
      M.initMobileFilterDrawers?.();
    } catch {
      root.innerHTML =
        '<section class="section"><div class="container"><div class="status-box"><p>Failed to load details from TMDB.</p><div class="btn-row mt-12 center-row"><button type="button" class="btn btn-primary btn-sm" id="detail-retry-btn">Retry</button><a href="/" class="btn btn-secondary btn-sm">Back to Home</a></div></div></div></section>';
      document.getElementById('detail-retry-btn')?.addEventListener('click', () => window.location.reload());
    }
  })();
})();
