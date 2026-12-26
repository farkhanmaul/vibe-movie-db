(() => {
  const M = window.MDB;
  if (!M || !document.querySelector('[data-page="wrapped"]')) return;

  const STORAGE_KEY = 'mdb-custom-wrapped-v1';
  const defaultRaw = document.getElementById('farkhan-wrapped-data')?.textContent || '{}';
  const farkhanData = JSON.parse(defaultRaw);

  let mode = 'farkhan'; // 'farkhan' | 'custom' | 'shared'
  let sharedState = null;

  function loadCustom() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && Array.isArray(saved.items)) return saved;
    } catch {}
    return { owner: 'Kamu', period: '2026 Wrapped', items: [] };
  }

  let customData = loadCustom();
  const saveCustom = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customData));
    } catch {}
  };

  function currentState() {
    if (mode === 'shared' && sharedState) return sharedState;
    if (mode === 'custom') return customData;
    return farkhanData;
  }

  function computeStats(items) {
    const count = items.length;
    if (!count) {
      return {
        count: 0,
        hours: 0,
        avgRating: 0,
        avgYear: 0,
        topGenres: [],
        decades: [],
        persona: 'Belum Ada Tontonan',
        tagline: 'Tambahkan minimal 1 film atau series di atas (ketik teks bebas atau cari manual) untuk melihat DNA sinemamu!',
        analysis: 'Daftar masih kosong. Coba tempel beberapa judul favoritmu dan klik tombol AI Auto-Sortir.',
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
      for (const g of item.genres || []) {
        genreMap.set(g, (genreMap.get(g) || 0) + 1);
      }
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

    const g1 = topGenres[0]?.name || 'Cinema';
    const g2 = topGenres[1]?.name || '';
    let persona = 'All-Round Cinephile';
    if (g1.includes('Science Fiction') || g2.includes('Science Fiction')) persona = 'Sci-Fi & Action Tactician';
    else if (g1.includes('Action') || g1.includes('Adventure')) persona = 'High-Octane Adrenaline Seeker';
    else if (g1.includes('Drama') || g1.includes('Crime')) persona = 'Prestige Storytelling Connoisseur';
    else if (g1.includes('Animation') || g1.includes('Comedy')) persona = 'Feel-Good Story Explorer';
    else if (g1.includes('Thriller') || g1.includes('Mystery')) persona = 'Mind-Bending Plot Hunter';

    const topDecade = [...decades].sort((a, b) => b.count - a.count)[0]?.name || '2010s';
    const tagline = `Dominan ${g1}${g2 ? ` & ${g2}` : ''} · Rata-rata era ${avgYear} (dekade favorit ${topDecade}) · Standar rating ★ ${avgRating}.`;
    const analysis = `Dari ${count} judul (~${hours} jam tontonan), seleramu kuat di genre ${g1}${g2 ? ` dan ${g2}` : ''} dengan standar kualitas tinggi (rata-rata TMDB ★ ${avgRating}). Kamu paling nyaman dengan ritme cerita era ${topDecade} (rata-rata rilis ${avgYear}), memadukan ketegangan strategi, skala visual besar, dan karakter utama yang taktis.`;

    return { count, hours, avgRating, avgYear, topGenres, decades, topDecade, persona, tagline, analysis };
  }

  function encodeShareUrl(state) {
    const codes = state.items
      .slice(0, 25)
      .map((x) => `${x.media_type === 'tv' ? 't' : 'm'}${x.id}`)
      .join(',');
    const u = new URL('/wrapped', window.location.origin);
    u.searchParams.set('u', state.owner || 'Cinephile');
    u.searchParams.set('p', state.period || 'All-Time');
    if (codes) u.searchParams.set('m', codes);
    return u.toString();
  }

  function render() {
    const st = currentState();
    const s = computeStats(st.items || []);

    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };

    set('w-badge', `${st.period || 'All-Time'} · ${st.owner || 'Kamu'}`);
    set('w-persona', s.persona);
    set('w-tagline', s.tagline);
    set('w-count', `${s.count} judul`);
    set('w-hours', `${s.hours} jam`);
    set('w-rating', s.avgRating ? `★ ${s.avgRating}` : '—');
    set('w-year', s.avgYear ? String(s.avgYear) : '—');
    set('w-top-genre', s.topGenres[0]?.name || '—');
    set('w-analysis-text', s.analysis);
    set('ai-analysis-badge', 'Analisa Otomatis');

    const recsGrid = document.getElementById('w-recs-grid');
    if (recsGrid) recsGrid.innerHTML = '';

    const genreBars = document.getElementById('w-genre-bars');
    if (genreBars) {
      genreBars.innerHTML = s.topGenres.length
        ? s.topGenres
            .map(
              (g) => `
              <div class="bar-row">
                <div class="bar-meta"><span>${M.esc(g.name)}</span><span class="muted">${g.count} judul (${g.pct}%)</span></div>
                <progress class="bar-progress" value="${g.pct}" max="100"></progress>
              </div>`
            )
            .join('')
        : '<div class="muted">Belum ada data genre.</div>';
    }

    const decBars = document.getElementById('w-decade-bars');
    if (decBars) {
      decBars.innerHTML = s.decades.length
        ? s.decades
            .map(
              (d) => `
              <div class="bar-row">
                <div class="bar-meta"><span>Era ${M.esc(d.name)}</span><span class="muted">${d.count} judul (${d.pct}%)</span></div>
                <progress class="bar-progress gold" value="${d.pct}" max="100"></progress>
              </div>`
            )
            .join('')
        : '<div class="muted">Belum ada data dekade.</div>';
    }

    set('w-grid-heading', `Daftar Tontonan ${st.owner || ''}`.trim());
    set('w-grid-sub', `${s.count} judul · klik poster untuk lihat detail lengkap`);

    const grid = document.getElementById('w-media-grid');
    if (grid) {
      if (!st.items.length) {
        grid.innerHTML = '<div class="status-box">Belum ada film/series di daftar ini. Tambahkan lewat kotak AI atau pencarian di atas!</div>';
      } else {
        grid.innerHTML = st.items
          .map((item, idx) => {
            const href = `/${item.media_type === 'tv' ? 'tv' : 'movie'}/${item.id}`;
            const rm =
              mode === 'custom'
                ? `<button type="button" class="remove-item-btn" data-remove-idx="${idx}" title="Hapus dari daftar" aria-label="Hapus ${M.esc(item.title)}">×</button>`
                : '';
            return `
              <div class="watched-card-wrap">
                ${rm}
                <a href="${href}" class="media-card">
                  <div class="poster-wrap">
                    <img src="${M.esc(M.poster(item.poster_path))}" alt="${M.esc(item.title)}" width="342" height="513" loading="lazy" class="poster-img" />
                    <span class="card-badge">★ ${M.esc(item.rating || 'NR')}</span>
                  </div>
                  <div class="card-body">
                    <h3 class="card-title">${M.esc(item.title)}</h3>
                    <span class="card-sub">${M.esc(item.year)} · ${M.esc((item.genres || []).slice(0, 2).join(', '))}</span>
                  </div>
                </a>
              </div>`;
          })
          .join('');

        if (mode === 'custom') {
          grid.querySelectorAll('[data-remove-idx]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              const idx = Number(btn.dataset.removeIdx);
              customData.items.splice(idx, 1);
              saveCustom();
              render();
            });
          });
        }
      }
    }

    // Update X / Twitter share link
    const shareUrl = encodeShareUrl(st);
    const shareX = document.getElementById('share-x-btn');
    if (shareX) {
      const tweet = `🎬 Cinema Wrapped ${st.owner} (${st.period}):\n✨ Persona: ${s.persona}\n🔥 Top Genre: ${s.topGenres.slice(0, 2).map((g) => g.name).join(' & ') || 'Cinema'}\n⏱ ${s.count} judul (~${s.hours} jam) · Rata-rata ★ ${s.avgRating} · Era ${s.avgYear}\n\nBuat Movie Wrapped-mu gratis tanpa login di:`;
      shareX.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`;
    }
  }

  // Generate 1080x1920 Vertical IG Story PNG Card on Canvas
  function downloadStoryPng() {
    const st = currentState();
    const s = computeStats(st.items || []);
    if (!s.count) {
      alert('Tambahkan minimal 1 film/series dulu sebelum mengunduh kartu IG Story.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background mesh gradient
    const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, '#090d14');
    bg.addColorStop(0.45, '#191326');
    bg.addColorStop(1, '#090d14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1920);

    // Accent glow circle
    const glow = ctx.createRadialGradient(880, 280, 30, 880, 280, 560);
    glow.addColorStop(0, 'rgba(244, 63, 94, 0.38)');
    glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1000);

    // Top pill
    ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
    ctx.beginPath();
    ctx.roundRect(72, 110, 440, 56, 28);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(`CINEMA WRAPPED · ${(st.period || 'ALL-TIME').toUpperCase()}`, 102, 147);

    // Owner & Persona
    ctx.fillStyle = '#9ca3af';
    ctx.font = '600 34px system-ui, sans-serif';
    ctx.fillText(st.owner || 'Movie Lover', 72, 235);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 72px system-ui, sans-serif';
    const words = s.persona.split(' ');
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 18) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    ctx.fillText(line1, 72, 330);
    if (line2) ctx.fillText(line2, 72, 415);

    // 4 Stat boxes
    const kpis = [
      ['TOTAL TONTONAN', `${s.count} Judul`],
      ['JAM NONTON', `${s.hours} Jam`],
      ['RATA-RATA TMDB', `★ ${s.avgRating}`],
      ['ERA FAVORIT', `${s.avgYear} (${s.topDecade})`],
    ];
    kpis.forEach(([lbl, val], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 72 + col * 484;
      const y = 480 + row * 185;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(x, y, 452, 155, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#9ca3af';
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(lbl, x + 28, y + 52);
      ctx.fillStyle = i === 2 ? '#fbbf24' : '#ffffff';
      ctx.font = '800 46px system-ui, sans-serif';
      ctx.fillText(val, x + 28, y + 118);
    });

    // Genre DNA Bars
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText('DNA GENRE FAVORIT', 72, 920);
    s.topGenres.slice(0, 4).forEach((g, i) => {
      const y = 965 + i * 94;
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '600 28px system-ui, sans-serif';
      ctx.fillText(g.name, 72, y + 26);
      ctx.fillStyle = '#9ca3af';
      ctx.textAlign = 'right';
      ctx.fillText(`${g.pct}%`, 1008, y + 26);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.beginPath();
      ctx.roundRect(72, y + 42, 936, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.roundRect(72, y + 42, Math.max(60, Math.round((936 * g.pct) / 100)), 22, 11);
      ctx.fill();
    });

    // Top Watched Titles
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText('TOP WATCHED HIGHLIGHTS', 72, 1410);
    st.items.slice(0, 6).forEach((item, i) => {
      const y = 1465 + i * 54;
      ctx.fillStyle = '#f43f5e';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillText(`0${i + 1}`, 72, y);
      ctx.fillStyle = '#f3f4f6';
      ctx.font = '600 28px system-ui, sans-serif';
      const label = `${item.title} (${item.year}) · ★${item.rating}`;
      ctx.fillText(label.slice(0, 46), 130, y);
    });

    // Footer watermark
    ctx.fillStyle = '#6b7280';
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText('movie.farkhanmaul.id/wrapped · Buat punyamu gratis tanpa login', 72, 1850);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `cinema-wrapped-${(st.owner || 'me').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  }

  // Tabs & Controls
  const tabF = document.getElementById('tab-farkhan');
  const tabC = document.getElementById('tab-custom');
  const builderBox = document.getElementById('builder-box');
  const nameInput = document.getElementById('custom-name');
  const periodSel = document.getElementById('custom-period');

  if (nameInput) nameInput.value = customData.owner || 'Kamu';
  if (periodSel) periodSel.value = customData.period || 'All-Time Recap';

  function setTab(next) {
    mode = next;
    tabF?.classList.toggle('active', next === 'farkhan');
    tabC?.classList.toggle('active', next === 'custom');
    if (builderBox) builderBox.hidden = next !== 'custom';
    render();
  }

  tabF?.addEventListener('click', () => setTab('farkhan'));
  tabC?.addEventListener('click', () => setTab('custom'));

  nameInput?.addEventListener('input', () => {
    customData.owner = nameInput.value.trim() || 'Kamu';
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
    saveCustom();
    render();
  });

  document.getElementById('clear-custom-btn')?.addEventListener('click', () => {
    customData.items = [];
    saveCustom();
    render();
  });

  // AI Bulk Text Parse (Groq + TMDB server-side)
  const aiParseBtn = document.getElementById('ai-parse-btn');
  const aiStatus = document.getElementById('ai-parse-status');
  const bulkInput = document.getElementById('ai-bulk-text');
  aiParseBtn?.addEventListener('click', async () => {
    const text = bulkInput?.value.trim() || '';
    if (text.length < 2) return;
    aiParseBtn.disabled = true;
    if (aiStatus) aiStatus.textContent = 'AI Groq sedang menyortir & mencocokkan ke TMDB...';
    try {
      const res = await fetch('/api/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'parse', text }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Gagal parse');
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
      saveCustom();
      render();
      if (aiStatus) aiStatus.textContent = `Berhasil menambahkan ${added} judul (${data.usedAi ? 'via AI Groq' : 'fallback'}).`;
      if (bulkInput) bulkInput.value = '';
    } catch (err) {
      if (aiStatus) aiStatus.textContent = `Error: ${err.message}`;
    } finally {
      aiParseBtn.disabled = false;
    }
  });

  // 1-by-1 Quick Search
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
              <span><strong>${M.esc(h.title || h.name)}</strong> <span class="muted">(${M.esc((h.release_date || h.first_air_date || '').slice(0, 4) || 'TBA')} · ${h.media_type.toUpperCase()})</span></span>
              <span class="pill">+ Tambah</span>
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
            saveCustom();
            render();
            if (qsInput) qsInput.value = '';
            if (qsList) qsList.innerHTML = '';
          });
        });
      } catch {}
    }, 260);
  });

  // AI Taste Analysis & Recommendations (Groq)
  const aiAnalyzeBtn = document.getElementById('ai-analyze-btn');
  aiAnalyzeBtn?.addEventListener('click', async () => {
    const st = currentState();
    const s = computeStats(st.items || []);
    if (!s.count) return;
    aiAnalyzeBtn.disabled = true;
    const badge = document.getElementById('ai-analysis-badge');
    if (badge) badge.textContent = 'AI Groq sedang menganalisa...';
    try {
      const res = await fetch('/api/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'analyze',
          owner: st.owner,
          period: st.period,
          stats: { count: s.count, hours: s.hours, avgRating: s.avgRating, avgYear: s.avgYear, topGenres: s.topGenres },
          titles: st.items.map((x) => `${x.title} (${x.year})`),
        }),
      });
      const data = await res.json();
      if (!data.ok || !data.ai) throw new Error(data.error || 'Gagal analisa AI');
      const ai = data.ai;
      if (ai.persona) document.getElementById('w-persona').textContent = ai.persona;
      if (ai.tagline) document.getElementById('w-tagline').textContent = ai.tagline;
      if (ai.analysis) document.getElementById('w-analysis-text').textContent = ai.analysis;
      if (badge) badge.textContent = '✨ Dianalisa oleh AI Groq (Llama 3.3 70B)';
      const recsGrid = document.getElementById('w-recs-grid');
      if (recsGrid && Array.isArray(ai.recommendations)) {
        recsGrid.innerHTML = ai.recommendations
          .map(
            (r) => `
            <div class="rec-card">
              <div class="fw-700">${M.esc(r.title)} (${M.esc(r.year || '')})</div>
              <div class="card-sub mt-12">${M.esc(r.reason || '')}</div>
            </div>`
          )
          .join('');
      }
    } catch (err) {
      if (badge) badge.textContent = `Analisa AI gagal: ${err.message}`;
    } finally {
      aiAnalyzeBtn.disabled = false;
    }
  });

  // Download Story PNG & Copy Shareable Link
  document.getElementById('download-story-btn')?.addEventListener('click', downloadStoryPng);
  const copyBtn = document.getElementById('copy-link-btn');
  copyBtn?.addEventListener('click', async () => {
    const url = encodeShareUrl(currentState());
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = '✅ Link Disalin!';
      setTimeout(() => { copyBtn.textContent = '🔗 Salin Link Wrapped'; }, 2000);
    } catch {
      prompt('Salin link Wrapped ini:', url);
    }
  });

  // Check if opened via shared link (?m=m438631,t108978,...)
  const params = new URLSearchParams(window.location.search);
  const mParam = params.get('m');
  if (mParam) {
    const owner = params.get('u') || 'Guest';
    const period = params.get('p') || 'All-Time';
    const codes = mParam.split(',').filter(Boolean).slice(0, 20);
    (async () => {
      const items = (
        await Promise.all(
          codes.map(async (c) => {
            const mtype = c.startsWith('t') ? 'tv' : 'movie';
            const id = c.slice(1);
            if (!/^\d+$/.test(id)) return null;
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
