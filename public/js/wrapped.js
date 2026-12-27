(() => {
  const M = window.MDB;
  if (!M || !document.querySelector('[data-page="wrapped"]')) return;

  const STORAGE_KEY = 'mdb-custom-wrapped-v2';
  const LEGACY_KEY = 'mdb-custom-wrapped-v1';
  const defaultRaw = document.getElementById('farkhan-wrapped-data')?.textContent || '{}';
  const farkhanData = JSON.parse(defaultRaw);

  const ARCHETYPES = {
    petualang: {
      key: 'petualang',
      code: 'ARCHETYPE #01',
      name: 'THE ADVENTURER',
      subtitle: 'Epic World Explorer',
      img: '/images/archetypes/petualang.webp',
      traits: ['World-Builder', 'Epic Scale', 'Thrill Explorer'],
      vibe: 'You are drawn to grand journeys, sprawling worlds, and high-stakes expeditions that pull you straight off the map.',
      palette: ['#1a1109', '#3b1d0c', '#f59e0b', '#fb923c'],
    },
    visioner: {
      key: 'visioner',
      code: 'ARCHETYPE #02',
      name: 'THE VISIONARY',
      subtitle: 'Future Architect',
      img: '/images/archetypes/visioner.webp',
      traits: ['Futuristic', 'Layered Plots', 'Out-of-the-Box'],
      vibe: 'Your mind lights up over time paradoxes, bold sci-fi ideas, and cinema that leaves you thinking days later.',
      palette: ['#090f24', '#1d1642', '#38bdf8', '#a78bfa'],
    },
    adrenalin: {
      key: 'adrenalin',
      code: 'ARCHETYPE #03',
      name: 'ADRENALINE CHASER',
      subtitle: 'Relentless Tactician',
      img: '/images/archetypes/adrenalin.webp',
      traits: ['Fast Paced', 'Sharp Precision', 'Maximum Action'],
      vibe: 'Impossible missions, razor-sharp stunts, and relentless momentum are your favorite fuel on screen.',
      palette: ['#1c0912', '#3b0e20', '#f43f5e', '#fb7185'],
    },
    penyelam: {
      key: 'penyelam',
      code: 'ARCHETYPE #04',
      name: 'SOUL DIVER',
      subtitle: 'Deep Cinema Connoisseur',
      img: '/images/archetypes/penyelam.webp',
      traits: ['High Emotion', 'Prestige Taste', 'Timeless Craft'],
      vibe: 'You seek stories that linger long after the credits roll — rich character arcs, sharp writing, and lasting meaning.',
      palette: ['#071915', '#10342b', '#10b981', '#fbbf24'],
    },
    penghibur: {
      key: 'penghibur',
      code: 'ARCHETYPE #05',
      name: 'THE ENTERTAINER',
      subtitle: 'Imagination & Joy Seeker',
      img: '/images/archetypes/penghibur.webp',
      traits: ['Vibrant Worlds', 'Feel-Good', 'Boundless Wit'],
      vibe: 'To you, cinema is a playground of color, humor, warmth, and pure visual imagination.',
      palette: ['#1d0c24', '#3b1140', '#ec4899', '#facc15'],
    },
    misteri: {
      key: 'misteri',
      code: 'ARCHETYPE #06',
      name: 'MYSTERY HUNTER',
      subtitle: 'Plot Twist Detective',
      img: '/images/archetypes/misteri.webp',
      traits: ['Clue Spotter', 'Noir Mood', 'Twist Lover'],
      vibe: 'The darker the clues and the sharper the final twist, the harder you lock in until the very last frame.',
      palette: ['#09121e', '#17203d', '#2dd4bf', '#818cf8'],
    },
  };

  let mode = 'farkhan';
  let sharedState = null;
  let previewArchKey = null;
  let watchScope = 'all'; // 'all' | '2026'

  function loadCustom() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY) || 'null');
      if (saved && Array.isArray(saved.items)) return saved;
    } catch {}
    return { owner: 'You', period: '2026 Wrapped', items: [] };
  }

  let customData = loadCustom();
  if (customData.owner === 'Kamu') customData.owner = 'You';
  const saveCustom = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customData));
    } catch {}
    M.wrapped?.syncNavBadge?.();
  };

  function currentState() {
    const base = mode === 'shared' && sharedState ? sharedState : mode === 'custom' ? customData : farkhanData;
    if (mode === 'custom' && watchScope === '2026') {
      return { ...base, period: '2026 Wrapped', items: (base.items || []).filter((x) => x.watched2026) };
    }
    return base;
  }

  function computeHotTake(items) {
    const rated = (items || []).filter((x) => Number(x.myRating) > 0 && Number(x.rating) > 0);
    if (!rated.length) return null;
    let best = null;
    for (const it of rated) {
      const diff = Number((Number(it.myRating) - Number(it.rating)).toFixed(1));
      if (!best || Math.abs(diff) > Math.abs(best.diff)) {
        best = { title: it.title, myRating: Number(it.myRating), tmdb: Number(it.rating), diff };
      }
    }
    if (!best) return null;
    if (best.diff >= 0.8) {
      return `Hot Take: You rated ${best.title} ★${best.myRating} vs TMDB ★${best.tmdb} (+${best.diff})`;
    }
    if (best.diff <= -0.8) {
      return `🎯 Tough Critic: You rated ${best.title} ★${best.myRating} vs TMDB ★${best.tmdb} (${best.diff})`;
    }
    return `🤝 Crowd Sync: Your ★${best.myRating} on ${best.title} matches TMDB's ★${best.tmdb} closely!`;
  }

  function detectArchetype(topGenres) {
    if (!topGenres.length) return ARCHETYPES.petualang;
    const score = { petualang: 0, visioner: 0, adrenalin: 0, penyelam: 0, penghibur: 0, misteri: 0 };
    topGenres.forEach((g, idx) => {
      const w = g.count * (idx === 0 ? 1.35 : 1);
      const name = g.name.toLowerCase();
      if (name.includes('adventure') || name.includes('fantasy')) score.petualang += w * 1.15;
      if (name.includes('science fiction') || name.includes('sci-fi')) {
        score.visioner += w * 1.1;
        score.petualang += w * 0.25;
      }
      if (name.includes('action') || name.includes('war')) score.adrenalin += w * 1.15;
      if (name.includes('drama') || name.includes('romance') || name.includes('history')) score.penyelam += w * 1.15;
      if (name.includes('animation') || name.includes('comedy') || name.includes('family') || name.includes('music')) score.penghibur += w * 1.25;
      if (name.includes('mystery') || name.includes('horror') || name.includes('thriller') || name.includes('crime')) score.misteri += w * 1.15;
    });
    const winner = Object.entries(score).sort((a, b) => b[1] - a[1])[0]?.[0] || 'petualang';
    return ARCHETYPES[winner] || ARCHETYPES.petualang;
  }

  function computeStats(items) {
    const count = items.length;
    if (!count) {
      const a = ARCHETYPES.petualang;
      return {
        count: 0,
        hours: 0,
        avgRating: 0,
        avgYear: 0,
        topGenres: [],
        decades: [],
        topDecade: '2020s',
        archetype: a,
        persona: 'READY TO FIND YOURS?',
        tagline: 'Paste 3–10 favorite titles above or tap a 1-click starter pack to unlock your Collectible Archetype Card!',
        analysis: 'Your list is empty. Paste a few favorites (e.g. "dune 1 2, interstellar, toy story") and hit Sort & Add with AI!',
      };
    }

    const totalMins = items.reduce((s, x) => s + (Number(x.runtime) || 115), 0);
    const hours = Number((totalMins / 60).toFixed(1));
    const rated = items.filter((x) => Number(x.rating) > 0);
    const avgRating = rated.length
      ? Number((rated.reduce((s, x) => s + Number(x.rating), 0) / rated.length).toFixed(2))
      : 0;
    const validYears = items.filter((x) => Number(x.year) > 1900);
    const avgYear = validYears.length
      ? Math.round(validYears.reduce((s, x) => s + Number(x.year), 0) / validYears.length)
      : 2020;

    const genreMap = new Map();
    const decadeMap = new Map();
    for (const item of items) {
      for (const g of item.genres || []) genreMap.set(g, (genreMap.get(g) || 0) + 1);
      if (item.year) {
        const dec = `${Math.floor(item.year / 10) * 10}s`;
        decadeMap.set(dec, (decadeMap.get(dec) || 0) + 1);
      }
    }

    const topGenres = [...genreMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, n]) => ({ name, count: n, pct: Math.round((n / count) * 100) }));

    const decades = [...decadeMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, n]) => ({ name, count: n, pct: Math.round((n / count) * 100) }));

    const archetype = detectArchetype(topGenres);
    const g1 = topGenres[0]?.name || 'Cinema';
    const g2 = topGenres[1]?.name || '';
    const topDecade = [...decades].sort((a, b) => b.count - a.count)[0]?.name || '2010s';

    const tagline = archetype.vibe;
    const analysis = `Across ${count} titles (~${hours} hours watched), your Cinema DNA leans heavily toward ${g1}${g2 ? ` and ${g2}` : ''} with a strong ★ ${avgRating} TMDB quality bar. Your sweet spot is the ${topDecade} era (average release ${avgYear}), making you a true ${archetype.name}.`;

    return { count, hours, avgRating, avgYear, topGenres, decades, topDecade, archetype, persona: archetype.name, tagline, analysis };
  }

  function encodeShareUrl(state, archKey = 'petualang') {
    const codes = state.items
      .slice(0, 25)
      .map((x) => `${x.media_type === 'tv' ? 't' : 'm'}${Number(x.id).toString(36)}`)
      .join('.');
    const u = new URL('/wrapped/', window.location.origin);
    u.searchParams.set('u', state.owner || 'Cinephile');
    if (state.period && state.period !== 'All-Time') u.searchParams.set('p', state.period);
    u.searchParams.set('a', archKey || 'petualang');
    if (codes) u.searchParams.set('m', codes);
    return u.toString();
  }

  function applyArchetypeVisuals(arch, matchedKey) {
    const root = document.getElementById('wrapped-root');
    if (root) root.setAttribute('data-archetype', arch.key);
    const artImg = document.getElementById('w-art-img');
    if (artImg) {
      artImg.src = arch.img;
      artImg.alt = `${arch.name} Archetype Artwork`;
    }
    const artCode = document.getElementById('w-art-code');
    if (artCode) artCode.textContent = arch.code;
    const artSub = document.getElementById('w-art-sub');
    if (artSub) artSub.textContent = arch.subtitle;

    const traitsEl = document.getElementById('w-traits');
    if (traitsEl) {
      traitsEl.innerHTML = arch.traits.map((t) => `<span class="trait-chip">${M.esc(t)}</span>`).join('');
    }

    document.querySelectorAll('[data-preview-arch]').forEach((card) => {
      const k = card.dataset.previewArch;
      card.classList.toggle('is-active', k === arch.key);
      const tag = card.querySelector('[data-match-for]');
      if (tag) tag.hidden = k !== matchedKey;
    });
  }

  function renderAddedPills() {
    const wrap = document.getElementById('added-pills-wrap');
    const list = document.getElementById('added-pills');
    const countEl = document.getElementById('added-pills-count');
    if (!wrap || !list || !countEl) return;
    if (!customData.items.length) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    countEl.textContent = `Your list (${customData.items.length} titles):`;
    list.innerHTML = customData.items
      .map(
        (it, idx) => `
        <span class="added-pill">
          <span>${M.esc(it.title)}</span>
          <button type="button" class="added-pill-x" data-rm-pill="${idx}" aria-label="Remove ${M.esc(it.title)}">×</button>
        </span>`
      )
      .join('');
    list.querySelectorAll('[data-rm-pill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        customData.items.splice(Number(btn.dataset.rmPill), 1);
        saveCustom();
        render();
      });
    });
  }

  function render() {
    const st = currentState();
    const s = computeStats(st.items || []);
    const activeArch = previewArchKey ? ARCHETYPES[previewArchKey] : s.archetype;

    applyArchetypeVisuals(activeArch, s.count ? s.archetype.key : '');

    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };

    const isPreviewingOther = Boolean(previewArchKey && previewArchKey !== s.archetype.key);
    set('w-badge', isPreviewingOther ? `Theme Preview · ${activeArch.subtitle}` : `${st.period || 'All-Time'} · ${st.owner || 'You'}`);
    set('w-top-genre-pill', s.topGenres[0] ? `Top: ${s.topGenres[0].name}` : 'Ready to Start');
    set('w-persona', isPreviewingOther ? activeArch.name : s.persona);
    set('w-tagline', isPreviewingOther ? activeArch.vibe : s.tagline);
    set('w-count', `${s.count} titles`);
    set('w-hours', `${s.hours} hrs`);
    set('w-rating', s.avgRating ? `★ ${s.avgRating}` : '—');
    set('w-year', s.avgYear ? `${s.avgYear}` : '—');
    set('w-analysis-text', s.analysis);
    set('ai-analysis-badge', 'Auto Analysis · Click "AI Taste Review" for tailored recommendations');

    const hotTake = computeHotTake(st.items || []);
    const hotTakeEl = document.getElementById('w-hot-take');
    if (hotTakeEl) {
      hotTakeEl.hidden = !hotTake;
      if (hotTake) hotTakeEl.textContent = hotTake;
    }

    const scopeTabs = document.getElementById('w-year-filter-tabs');
    if (scopeTabs) scopeTabs.hidden = mode !== 'custom' || !customData.items.length;

    const heroTry = document.getElementById('hero-try-btn');
    if (heroTry) {
      heroTry.textContent = mode === 'custom' ? '+ Add More Titles' : 'Find Your Archetype';
    }

    const recsGrid = document.getElementById('w-recs-grid');
    if (recsGrid) recsGrid.innerHTML = '';

    const genreBars = document.getElementById('w-genre-bars');
    if (genreBars) {
      genreBars.innerHTML = s.topGenres.length
        ? s.topGenres
            .map(
              (g) => `
              <div class="bar-row">
                <div class="bar-meta">
                  <span>${M.esc(g.name)}</span>
                  <span class="bar-pct">${g.pct}% <small class="muted">(${g.count})</small></span>
                </div>
                <progress class="bar-progress" value="${g.pct}" max="100"></progress>
              </div>`
            )
            .join('')
        : '<div class="muted">Add titles to reveal your Genre DNA.</div>';
    }

    const decBars = document.getElementById('w-decade-bars');
    if (decBars) {
      decBars.innerHTML = s.decades.length
        ? s.decades
            .map(
              (d) => `
              <div class="bar-row">
                <div class="bar-meta">
                  <span>${M.esc(d.name)} Era</span>
                  <span class="bar-pct">${d.pct}% <small class="muted">(${d.count})</small></span>
                </div>
                <progress class="bar-progress alt" value="${d.pct}" max="100"></progress>
              </div>`
            )
            .join('')
        : '<div class="muted">Add titles to see your favorite release decades.</div>';
    }

    set('w-grid-heading', `${st.owner || 'Watched'}'s Collection`);
    set('w-grid-sub', `${s.count} titles · click any poster for full details`);

    const grid = document.getElementById('w-media-grid');
    if (grid) {
      if (!st.items.length) {
        grid.innerHTML = '<div class="status-box">No titles yet. Try a 1-click starter pack above or paste your favorites!</div>';
      } else {
        grid.innerHTML = st.items
          .map((item) => {
            const href = `/${item.media_type === 'tv' ? 'tv' : 'movie'}/${item.id}`;
            const rawIdx = customData.items.findIndex((x) => x.id === item.id && x.media_type === item.media_type);
            const rm =
              mode === 'custom'
                ? `<button type="button" class="remove-item-btn" data-remove-idx="${rawIdx}" title="Remove" aria-label="Remove ${M.esc(item.title)}">×</button>`
                : '';
            const myControls =
              mode === 'custom'
                ? `<div class="watched-meta-bar">
                    <button type="button" class="tag-2026-btn ${item.watched2026 ? 'is-2026' : ''}" data-toggle-2026="${rawIdx}">${item.watched2026 ? '✓ 2026' : '+ 2026'}</button>
                    <select class="my-rating-select" data-my-rating="${rawIdx}" aria-label="Your rating for ${M.esc(item.title)}">
                      <option value="">My ★</option>
                      ${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => `<option value="${n}" ${Number(item.myRating) === n ? 'selected' : ''}>★ ${n}</option>`).join('')}
                    </select>
                  </div>`
                : '';
            return `
              <div class="watched-card-wrap">
                ${rm}
                <div class="media-card">
                  <a href="${href}">
                    <div class="poster-wrap">
                      <img src="${M.esc(M.poster(item.poster_path))}" alt="${M.esc(item.title)}" width="342" height="513" loading="lazy" class="poster-img" />
                      <span class="card-badge">★ ${M.esc(item.rating || 'NR')}</span>
                    </div>
                    <div class="card-body">
                      <h3 class="card-title">${M.esc(item.title)}</h3>
                      <span class="card-sub">${M.esc(item.year)} · ${M.esc((item.genres || []).slice(0, 2).join(', '))}</span>
                    </div>
                  </a>
                  ${myControls}
                </div>
              </div>`;
          })
          .join('');

        if (mode === 'custom') {
          grid.querySelectorAll('[data-remove-idx]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              const idx = Number(btn.dataset.removeIdx);
              if (idx >= 0) {
                customData.items.splice(idx, 1);
                saveCustom();
                render();
              }
            });
          });
          grid.querySelectorAll('[data-toggle-2026]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const idx = Number(btn.dataset.toggle2026);
              if (customData.items[idx]) {
                customData.items[idx].watched2026 = !customData.items[idx].watched2026;
                saveCustom();
                render();
              }
            });
          });
          grid.querySelectorAll('[data-my-rating]').forEach((sel) => {
            sel.addEventListener('change', () => {
              const idx = Number(sel.dataset.myRating);
              if (customData.items[idx]) {
                customData.items[idx].myRating = sel.value ? Number(sel.value) : null;
                saveCustom();
                render();
              }
            });
          });
        }
      }
    }

    if (mode === 'custom') renderAddedPills();

    const shareUrl = encodeShareUrl(st, activeArch.key);
    const shareX = document.getElementById('share-x-btn');
    if (shareX) {
      const tweet = `🎬 Cinema Wrapped · ${st.owner} (${st.period}):\n✨ Archetype: ${s.archetype.name} (${s.archetype.subtitle})\n🔥 Top Genre: ${s.topGenres.slice(0, 2).map((g) => g.name).join(' & ') || 'Cinema'}\n⏱ ${s.count} titles (~${s.hours} hrs) · ★ ${s.avgRating} · ${s.avgYear} era\n\nWhich movie archetype are you? Free, zero login:`;
      shareX.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`;
    }
  }

  async function loadArtDrawable(src) {
    try {
      const resp = await fetch(src, { cache: 'force-cache' });
      if (resp.ok && typeof createImageBitmap === 'function') {
        return await createImageBitmap(await resp.blob());
      }
    } catch {}
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        const domImg = document.getElementById('w-art-img');
        resolve(domImg && domImg.complete && domImg.naturalWidth ? domImg : null);
      };
      img.src = src;
    });
  }

  async function ensureStoryFonts() {
    if (!document.fonts) return;
    try {
      await Promise.all([
        document.fonts.load('400 116px "Bebas Neue"'),
        document.fonts.load('600 28px "Plus Jakarta Sans"'),
        document.fonts.load('800 36px "Plus Jakarta Sans"'),
      ]);
      await document.fonts.ready;
    } catch {}
  }

  async function downloadStoryPng() {
    const st = currentState();
    const s = computeStats(st.items || []);
    if (!s.count) {
      setTab('custom', true);
      return;
    }

    const dlBtn = document.getElementById('download-story-btn');
    if (dlBtn) {
      dlBtn.disabled = true;
      dlBtn.textContent = 'Rendering 9:16 Card...';
    }

    try {
      const arch = previewArchKey ? ARCHETYPES[previewArchKey] : s.archetype;
      const [bg1, bg2, acc1, acc2] = arch.palette;
      const [art] = await Promise.all([loadArtDrawable(arch.img), ensureStoryFonts()]);

      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const DISPLAY = '"Bebas Neue", "Impact", sans-serif';
      const SANS = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

      const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
      bg.addColorStop(0, bg1);
      bg.addColorStop(0.55, bg2);
      bg.addColorStop(1, '#070a11');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      const glowTop = ctx.createRadialGradient(880, 220, 40, 880, 220, 680);
      glowTop.addColorStop(0, `${acc1}55`);
      glowTop.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowTop;
      ctx.fillRect(0, 0, 1080, 1200);

      const glowBot = ctx.createRadialGradient(180, 1650, 30, 180, 1650, 560);
      glowBot.addColorStop(0, `${acc2}33`);
      glowBot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowBot;
      ctx.fillRect(0, 1000, 1080, 920);

      const artX = 64;
      const artY = 74;
      const artW = 952;
      const artH = 920;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(artX, artY, artW, artH, 40);
      ctx.clip();
      if (art) {
        const aw = art.width || art.naturalWidth || 600;
        const ah = art.height || art.naturalHeight || 800;
        const scale = Math.max(artW / aw, artH / ah);
        const dw = aw * scale;
        const dh = ah * scale;
        ctx.drawImage(art, artX + (artW - dw) / 2, artY + (artH - dh) * 0.2, dw, dh);
      } else {
        ctx.fillStyle = bg2;
        ctx.fillRect(artX, artY, artW, artH);
      }

      const topFade = ctx.createLinearGradient(0, artY, 0, artY + 180);
      topFade.addColorStop(0, 'rgba(7,10,17,0.72)');
      topFade.addColorStop(1, 'rgba(7,10,17,0)');
      ctx.fillStyle = topFade;
      ctx.fillRect(artX, artY, artW, 180);

      const botFade = ctx.createLinearGradient(0, artY + 460, 0, artY + artH);
      botFade.addColorStop(0, 'rgba(7,10,17,0)');
      botFade.addColorStop(0.52, 'rgba(7,10,17,0.74)');
      botFade.addColorStop(1, 'rgba(7,10,17,0.97)');
      ctx.fillStyle = botFade;
      ctx.fillRect(artX, artY + 460, artW, artH - 460);
      ctx.restore();

      const borderGrad = ctx.createLinearGradient(artX, artY, artX + artW, artY + artH);
      borderGrad.addColorStop(0, acc1);
      borderGrad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
      borderGrad.addColorStop(1, acc2);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(artX, artY, artW, artH, 40);
      ctx.stroke();

      const periodText = `CINEMA WRAPPED · ${(st.period || 'ALL-TIME').toUpperCase()}`;
      ctx.font = `800 22px ${SANS}`;
      const periodW = Math.min(540, ctx.measureText(periodText).width + 48);
      ctx.fillStyle = 'rgba(7,10,17,0.78)';
      ctx.beginPath();
      ctx.roundRect(artX + 32, artY + 32, periodW, 50, 25);
      ctx.fill();
      ctx.strokeStyle = `${acc1}99`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = acc1;
      ctx.fillText(periodText, artX + 56, artY + 65, periodW - 40);

      ctx.font = `800 22px ${SANS}`;
      const codeW = ctx.measureText(arch.code).width + 40;
      ctx.fillStyle = acc1;
      ctx.beginPath();
      ctx.roundRect(artX + artW - codeW - 32, artY + 32, codeW, 50, 25);
      ctx.fill();
      ctx.fillStyle = '#070a11';
      ctx.fillText(arch.code, artX + artW - codeW - 12, artY + 65);

      ctx.fillStyle = '#e5e7eb';
      ctx.font = `800 26px ${SANS}`;
      ctx.fillText(`${(st.owner || 'MOVIE LOVER').toUpperCase()}  ·  ${arch.subtitle.toUpperCase()}`, artX + 40, artY + 716, artW - 80);

      ctx.save();
      ctx.font = `400 116px ${DISPLAY}`;
      ctx.shadowColor = `${acc1}88`;
      ctx.shadowBlur = 28;
      const titleGrad = ctx.createLinearGradient(artX + 40, artY + 730, artX + 760, artY + 840);
      titleGrad.addColorStop(0, '#ffffff');
      titleGrad.addColorStop(0.65, '#ffffff');
      titleGrad.addColorStop(1, acc1);
      ctx.fillStyle = titleGrad;
      ctx.fillText(arch.name, artX + 38, artY + 826, artW - 76);
      ctx.restore();

      let pillX = artX + 40;
      const pillY = artY + 848;
      ctx.font = `600 23px ${SANS}`;
      for (const trait of arch.traits.slice(0, 3)) {
        const tw = ctx.measureText(trait).width + 36;
        if (pillX + tw > artX + artW - 24) break;
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, tw, 44, 22);
        ctx.fill();
        ctx.strokeStyle = `${acc1}66`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f9fafb';
        ctx.fillText(trait, pillX + 18, pillY + 30);
        pillX += tw + 12;
      }

      const kpis = [
        ['TITLES WATCHED', `${s.count} TITLES`],
        ['EST. WATCH TIME', `${s.hours} HRS`],
        ['AVG TMDB SCORE', `★ ${s.avgRating}`],
        ['FAVORITE ERA', `${s.avgYear} · ${s.topDecade.toUpperCase()}`],
      ];
      kpis.forEach(([lbl, val], i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 64 + col * 488;
        const y = 1030 + row * 144;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(x, y, 464, 124, 24);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#9ca3af';
        ctx.font = `800 19px ${SANS}`;
        ctx.fillText(lbl, x + 28, y + 42);
        ctx.fillStyle = i === 2 ? '#fbbf24' : '#ffffff';
        ctx.font = `400 56px ${DISPLAY}`;
        ctx.fillText(val, x + 28, y + 104, 410);
      });

      ctx.fillStyle = '#ffffff';
      ctx.font = `400 40px ${DISPLAY}`;
      ctx.fillText('TOP GENRE DNA', 64, 1368);

      const barGrad = ctx.createLinearGradient(64, 0, 1016, 0);
      barGrad.addColorStop(0, acc1);
      barGrad.addColorStop(1, acc2);

      s.topGenres.slice(0, 3).forEach((g, i) => {
        const y = 1396 + i * 74;
        ctx.fillStyle = '#f3f4f6';
        ctx.font = `600 24px ${SANS}`;
        ctx.fillText(g.name, 64, y + 22);
        ctx.fillStyle = acc1;
        ctx.textAlign = 'right';
        ctx.font = `800 24px ${SANS}`;
        ctx.fillText(`${g.pct}%`, 1016, y + 22);
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.roundRect(64, y + 34, 952, 18, 9);
        ctx.fill();
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(64, y + 34, Math.max(54, Math.round((952 * g.pct) / 100)), 18, 9);
        ctx.fill();
      });

      const hotTakeLine = computeHotTake(st.items || []);
      ctx.fillStyle = '#ffffff';
      ctx.font = `400 40px ${DISPLAY}`;
      ctx.fillText(hotTakeLine ? 'TOP HIGHLIGHTS & HOT TAKE' : 'TOP HIGHLIGHTS', 64, 1666);

      st.items.slice(0, hotTakeLine ? 2 : 3).forEach((item, i) => {
        const y = 1712 + i * 42;
        ctx.fillStyle = acc1;
        ctx.font = `400 32px ${DISPLAY}`;
        ctx.fillText(`0${i + 1}`, 64, y);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = `600 24px ${SANS}`;
        const myTag = item.myRating ? ` · My ★${item.myRating}` : '';
        ctx.fillText(`${item.title} (${item.year}) · ★${item.rating}${myTag}`, 114, y - 2, 896);
      });
      if (hotTakeLine) {
        ctx.fillStyle = acc2;
        ctx.font = `800 23px ${SANS}`;
        ctx.fillText(hotTakeLine, 64, 1798, 952);
      }

      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(64, 1824, 952, 60, 20);
      ctx.fill();
      ctx.strokeStyle = `${acc1}55`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f9fafb';
      ctx.font = `800 23px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText('Build yours free with zero login  →  movie.farkhanmaul.id/wrapped/', 540, 1862);
      ctx.textAlign = 'left';

      const dataUrl = canvas.toDataURL('image/png');
      const fileName = `cinema-wrapped-${arch.key}-${(st.owner || 'me').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;

      const modal = document.getElementById('story-modal');
      const prevImg = document.getElementById('story-preview-img');
      const dlLink = document.getElementById('story-download-link');
      if (prevImg) prevImg.src = dataUrl;
      if (dlLink) {
        dlLink.href = dataUrl;
        dlLink.download = fileName;
      }
      if (modal) {
        modal.hidden = false;
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = fileName;
        a.click();
      }
    } finally {
      if (dlBtn) {
        dlBtn.disabled = false;
        dlBtn.textContent = 'Export IG Story Card (9:16)';
      }
    }
  }

  const storyModal = document.getElementById('story-modal');
  document.getElementById('close-story-btn')?.addEventListener('click', () => {
    if (storyModal) storyModal.hidden = true;
  });
  storyModal?.addEventListener('click', (e) => {
    if (e.target === storyModal) storyModal.hidden = true;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && storyModal && !storyModal.hidden) storyModal.hidden = true;
  });

  const tabF = document.getElementById('tab-farkhan');
  const tabC = document.getElementById('tab-custom');
  const tabW = document.getElementById('tab-watchlist');
  const builderBox = document.getElementById('builder-box');
  const watchlistPanel = document.getElementById('watchlist-panel');
  const nameInput = document.getElementById('custom-name');
  const periodSel = document.getElementById('custom-period');
  const bulkInput = document.getElementById('ai-bulk-text');
  const aiParseBtn = document.getElementById('ai-parse-btn');
  const aiStatus = document.getElementById('ai-parse-status');

  if (nameInput) nameInput.value = customData.owner || 'You';
  if (periodSel) periodSel.value = customData.period || 'All-Time Recap';

  function renderWatchlist() {
    const grid = document.getElementById('wl-grid');
    const head = document.getElementById('wl-heading');
    if (!grid || !M.watchlist) return;
    const list = M.watchlist.load();
    if (head) head.textContent = `Your Watchlist (${list.length})`;
    if (!list.length) {
      grid.innerHTML =
        '<div class="status-box">Your watchlist is empty. Open any movie or TV show and click <strong>🔖 Watchlist</strong> to bookmark it!</div>';
      return;
    }
    grid.innerHTML = list
      .map(
        (item, idx) => `
        <div class="watched-card-wrap">
          <button type="button" class="remove-item-btn" data-wl-rm="${idx}" title="Remove" aria-label="Remove ${M.esc(item.title)}">×</button>
          <div class="media-card">
            <a href="/${item.media_type === 'tv' ? 'tv' : 'movie'}/${item.id}">
              <div class="poster-wrap">
                <img src="${M.esc(M.poster(item.poster_path))}" alt="${M.esc(item.title)}" width="342" height="513" loading="lazy" class="poster-img" />
                <span class="card-badge">★ ${M.esc(item.rating || 'NR')}</span>
              </div>
              <div class="card-body">
                <h3 class="card-title">${M.esc(item.title)}</h3>
                <span class="card-sub">${M.esc(item.year)}</span>
              </div>
            </a>
            <button type="button" class="wl-move-btn" data-wl-move="${idx}">✓ Watched → Add to Wrapped</button>
          </div>
        </div>`
      )
      .join('');

    grid.querySelectorAll('[data-wl-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = M.watchlist.load();
        cur.splice(Number(btn.dataset.wlRm), 1);
        M.watchlist.save(cur);
        renderWatchlist();
      });
    });

    grid.querySelectorAll('[data-wl-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = M.watchlist.load();
        const [moved] = cur.splice(Number(btn.dataset.wlMove), 1);
        M.watchlist.save(cur);
        if (moved && !customData.items.some((x) => x.id === moved.id && x.media_type === moved.media_type)) {
          customData.items.push({ ...moved, watched2026: true });
          saveCustom();
        }
        renderWatchlist();
        render();
      });
    });
  }

  document.getElementById('clear-watchlist-btn')?.addEventListener('click', () => {
    M.watchlist?.save([]);
    renderWatchlist();
  });

  function setTab(next, scrollToBuilder = false) {
    const showWatchlist = next === 'watchlist';
    if (!showWatchlist) mode = next;
    previewArchKey = null;
    tabF?.classList.toggle('active', next === 'farkhan');
    tabF?.setAttribute('aria-selected', String(next === 'farkhan'));
    tabC?.classList.toggle('active', next === 'custom');
    tabC?.setAttribute('aria-selected', String(next === 'custom'));
    tabW?.classList.toggle('active', showWatchlist);
    tabW?.setAttribute('aria-selected', String(showWatchlist));
    if (builderBox) builderBox.hidden = next !== 'custom';
    if (watchlistPanel) watchlistPanel.hidden = !showWatchlist;
    if (showWatchlist) renderWatchlist();
    else render();
    if (scrollToBuilder && builderBox) {
      builderBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => bulkInput?.focus(), 350);
    }
  }

  tabF?.addEventListener('click', () => setTab('farkhan'));
  tabC?.addEventListener('click', () => setTab('custom'));
  tabW?.addEventListener('click', () => setTab('watchlist'));
  document.getElementById('hero-try-btn')?.addEventListener('click', () => setTab('custom', true));
  document.getElementById('gallery-try-btn')?.addEventListener('click', () => setTab('custom', true));

  document.querySelectorAll('[data-w-scope]').forEach((btn) => {
    btn.addEventListener('click', () => {
      watchScope = btn.dataset.wScope || 'all';
      document.querySelectorAll('[data-w-scope]').forEach((b) => b.classList.toggle('active', b === btn));
      render();
    });
  });

  document.querySelectorAll('[data-preview-arch]').forEach((card) => {
    card.addEventListener('click', () => {
      const k = card.dataset.previewArch;
      previewArchKey = previewArchKey === k ? null : k;
      render();
      document.getElementById('wrapped-stage')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  nameInput?.addEventListener('input', () => {
    customData.owner = nameInput.value.trim() || 'You';
    saveCustom();
    render();
  });
  periodSel?.addEventListener('change', () => {
    customData.period = periodSel.value;
    saveCustom();
    render();
  });

  document.getElementById('remix-farkhan-btn')?.addEventListener('click', () => {
    customData.items = JSON.parse(JSON.stringify(farkhanData.items || []));
    previewArchKey = null;
    saveCustom();
    render();
  });

  document.getElementById('clear-custom-btn')?.addEventListener('click', () => {
    customData.items = [];
    previewArchKey = null;
    saveCustom();
    render();
  });

  async function runAiParse(rawText, replaceMode = false) {
    const text = rawText.trim();
    if (text.length < 2) return;
    if (aiParseBtn) aiParseBtn.disabled = true;
    if (aiStatus) aiStatus.textContent = 'AI is sorting & matching posters on TMDB...';
    try {
      const res = await fetch('/api/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'parse', text }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Parse failed');
      if (replaceMode) customData.items = [];
      const existingKeys = new Set(customData.items.map((x) => `${x.media_type}:${x.id}`));
      let added = 0;
      for (const it of data.items || []) {
        const k = `${it.media_type}:${it.id}`;
        if (!existingKeys.has(k)) {
          customData.items.push(it);
          existingKeys.add(k);
          added++;
        }
      }
      previewArchKey = null;
      saveCustom();
      render();
      if (aiStatus) aiStatus.textContent = `✅ Added ${added} titles (${data.usedAi ? 'AI Auto-Sort' : 'TMDB Match'}).`;
      if (bulkInput && !replaceMode) bulkInput.value = '';
    } catch (err) {
      if (aiStatus) aiStatus.textContent = `Error: ${err.message}`;
    } finally {
      if (aiParseBtn) aiParseBtn.disabled = false;
    }
  }

  aiParseBtn?.addEventListener('click', () => runAiParse(bulkInput?.value || '', false));

  document.querySelectorAll('[data-sample]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sample = btn.dataset.sample || '';
      if (bulkInput) bulkInput.value = sample;
      runAiParse(sample, true);
    });
  });

  const qsInput = document.getElementById('quick-search-input');
  const qsList = document.getElementById('quick-search-list');
  let qsTimer;
  qsInput?.addEventListener('input', () => {
    clearTimeout(qsTimer);
    const q = qsInput.value.trim();
    if (q.length < 2) {
      if (qsList) qsList.innerHTML = '';
      return;
    }
    qsTimer = setTimeout(async () => {
      try {
        const d = await M.api('search/multi', { query: q, page: 1 });
        const hits = (d.results || []).filter((x) => x.media_type === 'movie' || x.media_type === 'tv').slice(0, 6);
        if (!qsList) return;
        qsList.innerHTML = hits
          .map(
            (h) => `
            <button type="button" class="quick-search-btn" data-add-id="${h.id}" data-add-type="${h.media_type}">
              <span class="qs-left">
                <img src="${M.esc(M.poster(h.poster_path, 'w92'))}" alt="" width="30" height="45" class="qs-thumb" />
                <span><strong>${M.esc(h.title || h.name)}</strong><br><small class="muted">${M.esc((h.release_date || h.first_air_date || '').slice(0, 4) || 'TBA')} · ${h.media_type.toUpperCase()}</small></span>
              </span>
              <span class="qs-add">+ Add</span>
            </button>`
          )
          .join('');
        qsList.querySelectorAll('[data-add-id]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = Number(btn.dataset.addId);
            const mtype = btn.dataset.addType;
            if (customData.items.some((x) => x.id === id && x.media_type === mtype)) return;
            btn.disabled = true;
            const det = await M.api(`${mtype}/${id}`);
            const epRun = (det.episode_run_time && det.episode_run_time[0]) || 48;
            customData.items.push({
              id: det.id,
              media_type: mtype,
              title: det.title || det.name,
              year: parseInt((det.release_date || det.first_air_date || '2020').slice(0, 4), 10) || 2020,
              rating: Number(Number(det.vote_average || 0).toFixed(1)),
              runtime: Math.round(det.runtime || (mtype === 'tv' ? epRun * Math.min(det.number_of_episodes || 8, 16) : 115)),
              genres: (det.genres || []).map((g) => g.name),
              poster_path: det.poster_path || null,
            });
            previewArchKey = null;
            saveCustom();
            render();
            if (qsInput) qsInput.value = '';
            if (qsList) qsList.innerHTML = '';
          });
        });
      } catch {}
    }, 260);
  });

  const aiAnalyzeBtn = document.getElementById('ai-analyze-btn');
  aiAnalyzeBtn?.addEventListener('click', async () => {
    const st = currentState();
    const s = computeStats(st.items || []);
    if (!s.count) {
      setTab('custom', true);
      return;
    }
    aiAnalyzeBtn.disabled = true;
    const badge = document.getElementById('ai-analysis-badge');
    if (badge) badge.textContent = 'AI is analyzing your watch profile...';
    try {
      const res = await fetch('/api/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'analyze',
          owner: st.owner,
          period: st.period,
          stats: {
            archetype: s.archetype.name,
            count: s.count,
            hours: s.hours,
            avgRating: s.avgRating,
            avgYear: s.avgYear,
            topGenres: s.topGenres,
          },
          titles: st.items.map((x) => `${x.title} (${x.year})`),
        }),
      });
      const data = await res.json();
      if (!data.ok || !data.ai) throw new Error(data.error || 'AI analysis failed');
      const ai = data.ai;
      if (ai.tagline) document.getElementById('w-tagline').textContent = ai.tagline;
      if (ai.analysis) document.getElementById('w-analysis-text').textContent = ai.analysis;
      if (badge) badge.textContent = `Reviewed by AI (${data.model || 'Groq'}) · +3 Personal Picks`;
      const recsGrid = document.getElementById('w-recs-grid');
      if (recsGrid && Array.isArray(ai.recommendations)) {
        recsGrid.innerHTML = ai.recommendations
          .map(
            (r) => `
            <a href="/search/?q=${encodeURIComponent(r.title || '')}" class="rec-card">
              <div class="rec-title">${M.esc(r.title)} <span class="muted">(${M.esc(r.year || '')})</span></div>
              <div class="card-sub mt-12">${M.esc(r.reason || '')}</div>
            </a>`
          )
          .join('');
      }
      document.getElementById('ai-analysis-box')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      if (badge) badge.textContent = `AI analysis failed: ${err.message}`;
    } finally {
      aiAnalyzeBtn.disabled = false;
    }
  });

  document.getElementById('download-story-btn')?.addEventListener('click', downloadStoryPng);
  const copyBtn = document.getElementById('copy-link-btn');
  copyBtn?.addEventListener('click', async () => {
    const st = currentState();
    const s = computeStats(st.items || []);
    const archKey = previewArchKey || s.archetype.key;
    const url = encodeShareUrl(st, archKey);
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = 'Link Copied';
      setTimeout(() => { copyBtn.textContent = 'Copy Link'; }, 2000);
    } catch {
      prompt('Copy your Wrapped link:', url);
    }
  });

  const params = new URLSearchParams(window.location.search);
  const mParam = params.get('m');
  if (mParam) {
    const owner = params.get('u') || 'Guest';
    const period = params.get('p') || 'All-Time';
    const isCompact = mParam.includes('.') || (!mParam.includes(',') && /[a-z]/i.test(mParam.slice(1)));
    const codes = mParam.split(isCompact ? '.' : ',').filter(Boolean).slice(0, 25);
    (async () => {
      const items = (
        await Promise.all(
          codes.map(async (c) => {
            const mtype = c.startsWith('t') ? 'tv' : 'movie';
            const rawId = c.slice(1);
            const id = isCompact ? String(parseInt(rawId, 36)) : rawId;
            if (!/^\d+$/.test(id) || Number(id) <= 0) return null;
            try {
              const det = await M.api(`${mtype}/${id}`);
              const epRun = (det.episode_run_time && det.episode_run_time[0]) || 48;
              return {
                id: det.id,
                media_type: mtype,
                title: det.title || det.name,
                year: parseInt((det.release_date || det.first_air_date || '2020').slice(0, 4), 10) || 2020,
                rating: Number(Number(det.vote_average || 0).toFixed(1)),
                runtime: Math.round(det.runtime || (mtype === 'tv' ? epRun * Math.min(det.number_of_episodes || 8, 16) : 115)),
                genres: (det.genres || []).map((g) => g.name),
                poster_path: det.poster_path || null,
              };
            } catch {
              return null;
            }
          })
        )
      ).filter(Boolean);
      if (items.length) {
        sharedState = { owner, period, items };
        mode = 'shared';
        render();
      }
    })();
  } else {
    render();
  }
})();
