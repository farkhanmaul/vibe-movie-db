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
      name: 'SANG PETUALANG',
      subtitle: 'Pengelana Dunia Epik',
      img: '/images/archetypes/petualang.webp',
      traits: ['🧭 World-Builder', '🌋 Skala Epik', '🚀 Haus Eksplorasi'],
      vibe: 'Kamu selalu terpikat oleh perjalanan besar, semesta baru, dan taruhan epik yang bikin lupa waktu.',
      palette: ['#1a1109', '#3b1d0c', '#f59e0b', '#fb923c'],
    },
    visioner: {
      key: 'visioner',
      code: 'ARCHETYPE #02',
      name: 'SANG VISIONER',
      subtitle: 'Arsitek Masa Depan',
      img: '/images/archetypes/visioner.webp',
      traits: ['🌌 Futuristik', '🧠 Plot Berlapis', '⚡ Out-of-the-Box'],
      vibe: 'Otakmu menyala saat menonton konsep masa depan, paradoks waktu, dan ide-ide liar yang memicu diskusi.',
      palette: ['#090f24', '#1d1642', '#38bdf8', '#a78bfa'],
    },
    adrenalin: {
      key: 'adrenalin',
      code: 'ARCHETYPE #03',
      name: 'PENGEJAR ADRENALIN',
      subtitle: 'Eksekutor Tanpa Rem',
      img: '/images/archetypes/adrenalin.webp',
      traits: ['🔥 Tempo Cepat', '🎯 Taktis & Presisi', '💥 Aksi Maksimal'],
      vibe: 'Misi mustahil, koreografi aksi tajam, dan ritme intens adalah bahan bakar favoritmu di depan layar.',
      palette: ['#1c0912', '#3b0e20', '#f43f5e', '#fb7185'],
    },
    penyelam: {
      key: 'penyelam',
      code: 'ARCHETYPE #04',
      name: 'SANG PENYELAM JIWA',
      subtitle: 'Penikmat Cerita Dalam',
      img: '/images/archetypes/penyelam.webp',
      traits: ['🎭 Emosi Kuat', '🏆 Standar Tinggi', '🎞️ Sinema Klasik'],
      vibe: 'Kamu mencari cerita yang membekas lama setelah kredit bergulir — karakter kuat, dialog tajam, dan makna dalam.',
      palette: ['#071915', '#10342b', '#10b981', '#fbbf24'],
    },
    penghibur: {
      key: 'penghibur',
      code: 'ARCHETYPE #05',
      name: 'SANG PENGHIBUR',
      subtitle: 'Pencari Imajinasi & Tawa',
      img: '/images/archetypes/penghibur.webp',
      traits: ['✨ Penuh Warna', '😄 Feel-Good', '🎈 Imajinatif'],
      vibe: 'Bagimu sinema adalah taman bermain imajinasi — hangat, cerdas, penuh warna, dan selalu menghidupkan suasana.',
      palette: ['#1d0c24', '#3b1140', '#ec4899', '#facc15'],
    },
    misteri: {
      key: 'misteri',
      code: 'ARCHETYPE #06',
      name: 'PEMBURU MISTERI',
      subtitle: 'Pemecah Teka-Teki Gelap',
      img: '/images/archetypes/misteri.webp',
      traits: ['🔍 Detektif Plot', '🌙 Atmosfer Gelap', '🧩 Suka Twist'],
      vibe: 'Semakin gelap petunjuknya dan semakin tak terduga akhir ceritanya, semakin kamu betah menebak sampai menit terakhir.',
      palette: ['#09121e', '#17203d', '#2dd4bf', '#818cf8'],
    },
  };

  let mode = 'farkhan'; // 'farkhan' | 'custom' | 'shared'
  let sharedState = null;
  let previewArchKey = null;

  function loadCustom() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY) || 'null');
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
        persona: 'SIAP CEK TIPEMU?',
        tagline: 'Tulis 3–10 film favoritmu di atas atau klik salah satu paket contoh 1-klik untuk langsung melihat kartu Archetype-mu!',
        analysis: 'Daftar tontonanmu masih kosong. Coba tempel beberapa film favorit (contoh: "dune 1 2, interstellar, toy story") lalu klik Sortir Pakai AI!',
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

    const archetype = detectArchetype(topGenres);
    const g1 = topGenres[0]?.name || 'Cinema';
    const g2 = topGenres[1]?.name || '';
    const topDecade = [...decades].sort((a, b) => b.count - a.count)[0]?.name || '2010s';

    const tagline = `${archetype.vibe}`;
    const analysis = `Dari ${count} judul (~${hours} jam tontonan), DNA sinemamu paling kental di ${g1}${g2 ? ` & ${g2}` : ''} dengan standar kualitas ★ ${avgRating}. Era favoritmu ada di dekade ${topDecade} (rata-rata tahun rilis ${avgYear}), menjadikanmu sosok ${archetype.name} sejati.`;

    return {
      count,
      hours,
      avgRating,
      avgYear,
      topGenres,
      decades,
      topDecade,
      archetype,
      persona: archetype.name,
      tagline,
      analysis,
    };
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

  function applyArchetypeVisuals(arch, matchedKey) {
    const root = document.getElementById('wrapped-root');
    if (root) root.setAttribute('data-archetype', arch.key);

    const artImg = document.getElementById('w-art-img');
    if (artImg) {
      artImg.src = arch.img;
      artImg.alt = `Ilustrasi Archetype ${arch.name}`;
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
    countEl.textContent = `Daftar kamu (${customData.items.length} judul):`;
    list.innerHTML = customData.items
      .map(
        (it, idx) => `
        <span class="added-pill">
          <span>${M.esc(it.title)}</span>
          <button type="button" class="added-pill-x" data-rm-pill="${idx}" aria-label="Hapus ${M.esc(it.title)}">×</button>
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
    set(
      'w-badge',
      isPreviewingOther ? `Preview Tema · ${activeArch.subtitle}` : `${st.period || 'All-Time'} · ${st.owner || 'Kamu'}`
    );
    set('w-top-genre-pill', s.topGenres[0] ? `Top: ${s.topGenres[0].name}` : 'Siap Mulai');
    set('w-persona', isPreviewingOther ? activeArch.name : s.persona);
    set('w-tagline', isPreviewingOther ? activeArch.vibe : s.tagline);
    set('w-count', `${s.count} judul`);
    set('w-hours', `${s.hours} jam`);
    set('w-rating', s.avgRating ? `★ ${s.avgRating}` : '—');
    set('w-year', s.avgYear ? `${s.avgYear}` : '—');
    set('w-analysis-text', s.analysis);
    set('ai-analysis-badge', 'Analisa Otomatis · Klik "Bedah Selera AI" untuk rekomendasi personal');

    const heroTry = document.getElementById('hero-try-btn');
    if (heroTry) {
      heroTry.textContent = mode === 'custom' ? '➕ Tambah Film Lagi' : '✨ Cek Tipe Penontonmu';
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
        : '<div class="muted">Tambahkan film untuk melihat DNA genremu.</div>';
    }

    const decBars = document.getElementById('w-decade-bars');
    if (decBars) {
      decBars.innerHTML = s.decades.length
        ? s.decades
            .map(
              (d) => `
              <div class="bar-row">
                <div class="bar-meta">
                  <span>Era ${M.esc(d.name)}</span>
                  <span class="bar-pct">${d.pct}% <small class="muted">(${d.count})</small></span>
                </div>
                <progress class="bar-progress alt" value="${d.pct}" max="100"></progress>
              </div>`
            )
            .join('')
        : '<div class="muted">Tambahkan film untuk melihat peta era tontonanmu.</div>';
    }

    set('w-grid-heading', `Koleksi Tontonan ${st.owner || ''}`.trim());
    set('w-grid-sub', `${s.count} judul · ketuk poster untuk detail lengkap`);

    const grid = document.getElementById('w-media-grid');
    if (grid) {
      if (!st.items.length) {
        grid.innerHTML =
          '<div class="status-box">Belum ada film/series di daftar ini. Klik salah satu paket 1-klik di atas atau ketik film favoritmu!</div>';
      } else {
        grid.innerHTML = st.items
          .map((item, idx) => {
            const href = `/${item.media_type === 'tv' ? 'tv' : 'movie'}/${item.id}`;
            const rm =
              mode === 'custom'
                ? `<button type="button" class="remove-item-btn" data-remove-idx="${idx}" title="Hapus" aria-label="Hapus ${M.esc(item.title)}">×</button>`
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
              customData.items.splice(Number(btn.dataset.removeIdx), 1);
              saveCustom();
              render();
            });
          });
        }
      }
    }

    if (mode === 'custom') renderAddedPills();

    const shareUrl = encodeShareUrl(st);
    const shareX = document.getElementById('share-x-btn');
    if (shareX) {
      const tweet = `🎬 Cinema Wrapped ${st.owner} (${st.period}):\n✨ Archetype: ${s.archetype.name} (${s.archetype.subtitle})\n🔥 Top Genre: ${s.topGenres.slice(0, 2).map((g) => g.name).join(' & ') || 'Cinema'}\n⏱ ${s.count} judul (~${s.hours} jam) · ★ ${s.avgRating} · Era ${s.avgYear}\n\nKamu tipe penonton yang mana? Cek gratis tanpa login:`;
      shareX.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(shareUrl)}`;
    }
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  // Generate Illustrated 1080x1920 Vertical IG Story PNG Card (includes bespoke Archetype Artwork!)
  async function downloadStoryPng() {
    const st = currentState();
    const s = computeStats(st.items || []);
    if (!s.count) {
      setTab('custom', true);
      return;
    }

    const arch = s.archetype;
    const [bg1, bg2, acc1, acc2] = arch.palette;
    const art = await loadImage(arch.img);

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Rich themed background
    const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, bg1);
    bg.addColorStop(0.52, bg2);
    bg.addColorStop(1, '#080b12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1920);

    // Top-right accent aura
    const glow = ctx.createRadialGradient(900, 260, 40, 900, 260, 620);
    glow.addColorStop(0, `${acc1}55`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1100);

    // Top Artwork Hero Frame (Rounded Collectible Poster)
    const artX = 72;
    const artY = 86;
    const artW = 936;
    const artH = 760;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(artX, artY, artW, artH, 36);
    ctx.clip();
    if (art) {
      const scale = Math.max(artW / art.width, artH / art.height);
      const dw = art.width * scale;
      const dh = art.height * scale;
      ctx.drawImage(art, artX + (artW - dw) / 2, artY + (artH - dh) * 0.22, dw, dh);
    } else {
      ctx.fillStyle = bg2;
      ctx.fillRect(artX, artY, artW, artH);
    }
    // Bottom cinematic fade on artwork
    const scrim = ctx.createLinearGradient(0, artY + 340, 0, artY + artH);
    scrim.addColorStop(0, 'rgba(8,11,18,0)');
    scrim.addColorStop(0.65, 'rgba(8,11,18,0.72)');
    scrim.addColorStop(1, 'rgba(8,11,18,0.96)');
    ctx.fillStyle = scrim;
    ctx.fillRect(artX, artY, artW, artH);
    ctx.restore();

    // Glowing border around artwork
    ctx.strokeStyle = `${acc1}88`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(artX, artY, artW, artH, 36);
    ctx.stroke();

    // Top-left pill on artwork
    ctx.fillStyle = 'rgba(8,11,18,0.76)';
    ctx.beginPath();
    ctx.roundRect(108, 122, 470, 52, 26);
    ctx.fill();
    ctx.fillStyle = acc1;
    ctx.font = '800 23px system-ui, sans-serif';
    ctx.fillText(`CINEMA WRAPPED · ${(st.period || 'ALL-TIME').toUpperCase()}`, 134, 156);

    // Owner + Big Archetype Title inside bottom of artwork frame
    ctx.fillStyle = '#d1d5db';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText(`${st.owner || 'Movie Lover'} · ${arch.code}`, 112, 692, 850);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 68px system-ui, sans-serif';
    ctx.fillText(arch.name, 112, 772, 850);

    ctx.fillStyle = acc2;
    ctx.font = '700 28px system-ui, sans-serif';
    ctx.fillText(arch.traits.join('  ·  '), 112, 818, 850);

    // 4 Stat boxes
    const kpis = [
      ['TOTAL TONTONAN', `${s.count} Judul`],
      ['JAM TAYANG', `${s.hours} Jam`],
      ['RATA-RATA TMDB', `★ ${s.avgRating}`],
      ['ERA FAVORIT', `${s.avgYear} (${s.topDecade})`],
    ];
    kpis.forEach(([lbl, val], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 72 + col * 484;
      const y = 890 + row * 164;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(x, y, 452, 140, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#9ca3af';
      ctx.font = '700 21px system-ui, sans-serif';
      ctx.fillText(lbl, x + 28, y + 48);
      ctx.fillStyle = i === 2 ? '#fbbf24' : '#ffffff';
      ctx.font = '800 44px system-ui, sans-serif';
      ctx.fillText(val, x + 28, y + 108);
    });

    // Genre DNA Bars (Top 3)
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('DNA GENRE FAVORIT', 72, 1272);
    const barGrad = ctx.createLinearGradient(72, 0, 1008, 0);
    barGrad.addColorStop(0, acc1);
    barGrad.addColorStop(1, acc2);

    s.topGenres.slice(0, 3).forEach((g, i) => {
      const y = 1308 + i * 82;
      ctx.fillStyle = '#f3f4f6';
      ctx.font = '600 26px system-ui, sans-serif';
      ctx.fillText(g.name, 72, y + 24);
      ctx.fillStyle = acc1;
      ctx.textAlign = 'right';
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillText(`${g.pct}%`, 1008, y + 24);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.roundRect(72, y + 38, 936, 20, 10);
      ctx.fill();
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(72, y + 38, Math.max(54, Math.round((936 * g.pct) / 100)), 20, 10);
      ctx.fill();
    });

    // Top 4 Highlights
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('TOP HIGHLIGHTS', 72, 1605);
    st.items.slice(0, 4).forEach((item, i) => {
      const y = 1656 + i * 48;
      ctx.fillStyle = acc1;
      ctx.font = '800 25px system-ui, sans-serif';
      ctx.fillText(`0${i + 1}`, 72, y);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '600 26px system-ui, sans-serif';
      ctx.fillText(`${item.title} (${item.year}) · ★${item.rating}`.slice(0, 44), 126, y);
    });

    // Footer CTA Watermark
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(72, 1812, 936, 62, 18);
    ctx.fill();
    ctx.fillStyle = '#f3f4f6';
    ctx.font = '700 25px system-ui, sans-serif';
    ctx.fillText('🎬 Cek tipemu gratis tanpa login → movie.farkhanmaul.id/wrapped', 112, 1852);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `cinema-wrapped-${arch.key}-${(st.owner || 'me').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  }

  // Tabs & Controls
  const tabF = document.getElementById('tab-farkhan');
  const tabC = document.getElementById('tab-custom');
  const builderBox = document.getElementById('builder-box');
  const nameInput = document.getElementById('custom-name');
  const periodSel = document.getElementById('custom-period');
  const bulkInput = document.getElementById('ai-bulk-text');
  const aiParseBtn = document.getElementById('ai-parse-btn');
  const aiStatus = document.getElementById('ai-parse-status');

  if (nameInput) nameInput.value = customData.owner || 'Kamu';
  if (periodSel) periodSel.value = customData.period || 'All-Time Recap';

  function setTab(next, scrollToBuilder = false) {
    mode = next;
    previewArchKey = null;
    tabF?.classList.toggle('active', next === 'farkhan');
    tabF?.setAttribute('aria-selected', String(next === 'farkhan'));
    tabC?.classList.toggle('active', next === 'custom');
    tabC?.setAttribute('aria-selected', String(next === 'custom'));
    if (builderBox) builderBox.hidden = next !== 'custom';
    render();
    if (scrollToBuilder && builderBox) {
      builderBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => bulkInput?.focus(), 350);
    }
  }

  tabF?.addEventListener('click', () => setTab('farkhan'));
  tabC?.addEventListener('click', () => setTab('custom'));
  document.getElementById('hero-try-btn')?.addEventListener('click', () => setTab('custom', true));
  document.getElementById('gallery-try-btn')?.addEventListener('click', () => setTab('custom', true));

  // Archetype Gallery preview clicks
  document.querySelectorAll('[data-preview-arch]').forEach((card) => {
    card.addEventListener('click', () => {
      const k = card.dataset.previewArch;
      previewArchKey = previewArchKey === k ? null : k;
      render();
      document.getElementById('wrapped-stage')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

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
    if (aiStatus) aiStatus.textContent = '✨ AI sedang menyortir & mencari poster ke TMDB...';
    try {
      const res = await fetch('/api/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'parse', text }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Gagal parse');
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
      if (aiStatus) aiStatus.textContent = `✅ ${added} judul ditambahkan (${data.usedAi ? 'AI Auto-Sort' : 'TMDB Search'}).`;
      if (bulkInput && !replaceMode) bulkInput.value = '';
    } catch (err) {
      if (aiStatus) aiStatus.textContent = `Gagal: ${err.message}`;
    } finally {
      if (aiParseBtn) aiParseBtn.disabled = false;
    }
  }

  aiParseBtn?.addEventListener('click', () => runAiParse(bulkInput?.value || '', false));

  // 1-Tap Sample Chips
  document.querySelectorAll('[data-sample]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sample = btn.dataset.sample || '';
      if (bulkInput) bulkInput.value = sample;
      runAiParse(sample, true);
    });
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
              <span class="qs-left">
                <img src="${M.esc(M.poster(h.poster_path, 'w92'))}" alt="" width="30" height="45" class="qs-thumb" />
                <span><strong>${M.esc(h.title || h.name)}</strong><br><small class="muted">${M.esc((h.release_date || h.first_air_date || '').slice(0, 4) || 'TBA')} · ${h.media_type.toUpperCase()}</small></span>
              </span>
              <span class="qs-add">+ Tambah</span>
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

  // AI Taste Analysis & Recommendations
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
    if (badge) badge.textContent = '✨ AI sedang membedah karakter tontonanmu...';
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
      if (!data.ok || !data.ai) throw new Error(data.error || 'Gagal analisa AI');
      const ai = data.ai;
      if (ai.tagline) document.getElementById('w-tagline').textContent = ai.tagline;
      if (ai.analysis) document.getElementById('w-analysis-text').textContent = ai.analysis;
      if (badge) badge.textContent = `✨ Dibedah AI (${data.model || 'Groq'}) · +3 Rekomendasi Personal`;
      const recsGrid = document.getElementById('w-recs-grid');
      if (recsGrid && Array.isArray(ai.recommendations)) {
        recsGrid.innerHTML = ai.recommendations
          .map(
            (r) => `
            <a href="/search?q=${encodeURIComponent(r.title || '')}" class="rec-card">
              <div class="rec-title">${M.esc(r.title)} <span class="muted">(${M.esc(r.year || '')})</span></div>
              <div class="card-sub mt-12">${M.esc(r.reason || '')}</div>
            </a>`
          )
          .join('');
      }
      document.getElementById('ai-analysis-box')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
      setTimeout(() => { copyBtn.textContent = '🔗 Salin Link'; }, 2000);
    } catch {
      prompt('Salin link Wrapped ini:', url);
    }
  });

  // Shared URL (?m=m438631,t108978,...)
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
