/* ===== Tablet & mobile: layar "desktop only". Tiap kunjungan dapat 1 dari 3 animasi secara acak; CTA kirim link ke desktop ===== */
(() => {
  const mg = document.querySelector('.mg');
  if (!mg) return;
  const kinds = ['steer', 'helmet', 'tire'];
  mg.dataset.anim = kinds[Math.floor(Math.random() * kinds.length)];
  // audit 24/12 (lag): animasi helm hanya dimuat & digambar saat layar "desktop only" benar-benar tampil. Dulu ikut berjalan di
  // desktop (tersembunyi): 61 frame terunduh dan canvas digambar terus selama halaman terbuka, pada 1 dari 3 kunjungan
  const gate = matchMedia('(max-width: 1024px), (hover: none) and (pointer: coarse)'), wasGate = gate.matches;
  let resume = null;                                   // lanjutkan animasi saat jendela dikecilkan lagi
  const enter = () => { if (mg.dataset.anim === 'helmet') resume ? resume() : (resume = gateHelmet(mg)); };
  if (wasGate) enter();
  // halaman dibuka di jendela sempit lalu dilebarkan: skrip desktop belum berjalan → muat ulang
  gate.addEventListener('change', () => { if (gate.matches) enter(); else if (wasGate) location.reload(); });
  // helm: sama dengan statement desktop. Frame helmet/ (titik → wireframe) diputar di canvas, crossfade ke helmet −15°,
  // tahan, crossfade balik ke wireframe, sequence mundur ke titik, ulang. Tiap frame ke-3 saja (60 frame) supaya ringan di HP
  function gateHelmet(mg) {
    const box = mg.querySelector('.mg-helmet'), hd = box.querySelector('.mg-hd'), cv = box.querySelector('.mg-cv'), hl = box.querySelector('.mg-hl');
    const g = cv.getContext('2d');
    // lebar helmet (px desktop, setelah diputar) = 900 → diskalakan selebar stage (25vw)
    const fit = () => hd.style.setProperty('--hsc', (box.clientWidth / 900).toFixed(4));
    fit(); addEventListener('resize', fit);
    const ids = []; for (let i = 1; i <= 180; i += 3) ids.push(i); ids.push(180);
    const frames = ids.map(i => { const im = new Image(); im.decoding = 'async'; im.src = `helmet/frame_${String(i).padStart(4, '0')}.avif`; return im; });
    const N = frames.length;
    let last = -1;
    const draw = i => { for (let k = i; k >= 0; k--) { const im = frames[k]; if (im.complete && im.naturalWidth) { if (k !== last) { g.drawImage(im, 0, 0, 1280, 720); last = k; } return; } } };
    const smooth = t => t * t * (3 - 2 * t), clamp = v => Math.min(1, Math.max(0, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { hl.style.opacity = 1; cv.style.opacity = 0; return () => {}; }
    // linimasa (detik), rasio sama dengan desktop: wireframe selesai di 0.3, crossfade 0.28 → 0.4
    const SEQ = 3, X0 = SEQ * .28 / .3, X1 = SEQ * .4 / .3, HOLD = 2, BACK = .9, REV = 2.4, GAP = .5;
    const T1 = X1 + HOLD, T2 = T1 + BACK, T3 = T2 + REV, LOOP = T3 + GAP;
    let t0 = 0, raf = 0;
    const tick = now => {
      raf = 0; if (!gate.matches) return;              // tersembunyi: berhenti
      if (!t0) t0 = now;
      const t = ((now - t0) / 1000) % LOOP;
      let f, x;
      if (t < T1) { f = seg(t, 0, SEQ); x = smooth(seg(t, X0, X1)); }
      else if (t < T2) { f = 1; x = 1 - smooth(seg(t, T1, T2)); }
      else { f = 1 - seg(t, T2, T3); x = 0; }
      draw(Math.round(f * (N - 1)));
      cv.style.opacity = (1 - x).toFixed(3); hl.style.opacity = x.toFixed(3);
      raf = requestAnimationFrame(tick);
    };
    // mulai setelah frame pertama dimuat supaya canvas tidak kosong
    let go = false;
    const start = () => { if (go) return; go = true; raf = requestAnimationFrame(tick); };
    frames[0].onload = start;
    if (frames[0].complete && frames[0].naturalWidth) start();
    return () => { fit(); if (go && !raf) raf = requestAnimationFrame(tick); };
  }
  const btn = mg.querySelector('.mg-cta'), txt = btn.querySelector('.mg-cta-t'), label = txt.textContent;
  let tm = 0;
  const done = s => { txt.textContent = s; clearTimeout(tm); tm = setTimeout(() => { txt.textContent = label; }, 2400); };
  btn.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    // share sheet bawaan HP (AirDrop, email, chat ke diri sendiri); kalau tidak ada / gagal → salin link
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); }
    catch (e) { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    done('Link copied');
  });
})();

/* halaman desktop: tidak dijalankan di tablet & mobile (html.is-gate diset di <head>) */
if (!document.documentElement.classList.contains('is-gate')) {
/* Skala: desain 1440px diperbesar / diperkecil (CSS zoom) mengikuti lebar layar; --z diset di <head> index.html */
const ZM = () => window.__amgZ || 1;

/* ===== helper bersama ===== */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar']);
const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = t => t * t * (3 - 2 * t);
const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ===== Angka semua animasi (detik, kecuali disebut lain). Bisa dicoba langsung lewat control panel: buka halaman dengan ?panel=1
   total = elemen TERAKHIR selesai bergerak • awal = scroll dibuka sekian detik sebelum total • geser = halaman digeser ke section.
   Waktu mulai tiap elemen ditulis dalam tempo asli video, lalu dikali tk (dihitung fit()) supaya totalnya tepat; lama gerak tiap
   elemen tidak ikut dipadatkan, jadi tetap halus. gerak = pengali lama gerak elemen ===== */
const EASES = { lembut: 'cubic-bezier(.2, .75, .25, 1)', cepat: 'cubic-bezier(.16, 1, .3, 1)', dua: 'cubic-bezier(.45, 0, .25, 1)', pantul: 'cubic-bezier(.34, 1.3, .64, 1)', rata: 'linear' };
const CFG0 = {
  umum: { halus: 0.1 },
  loader: { total: 3.6, potongan: 0.1 },
  hero: { huruf: 1.2, jarak: 0.08, zoom: 2.4, nav: 1.1, kartu: 1.1, layar: 2, hilang: 0.25, ease: 'cepat' },
  podium1: { total: 3, roda: 1.45, garis: 0.7, jarak: 0.18, putar: 14 },
  podium2: { total: 1.7, awal: 0.25, mobil: 0.65, teks: 0.5, jarak: 0.07, huruf: 1.1, tulisan: 1.05, ease: 'lembut' },
  kartu: { total: 2, awal: 0.3, jarak: 0.25, ease: 'lembut' },
  next: { total: 3, besar: 0.8, hitung: 1, angka: 0.7, teks: 1.85, tulisan: 0.5, gerak: 1 },
  statement: { total: 1, awal: 0.25, tahan: 0.3, jarak: 80, blur: 4, layar: 2.5 },
  anatomy: { mobil: 1, garis: 0.15, kotak: 0.5, teks: 0.6, gambar: 0.8, gerak: 0.95, putar: 3.5, ease: 'cepat' },
  teams: { total: 3.2, awal: 0.35, geser: 0.6, pembalap: 0.8, selisih: 0.1, ttd: 0.75, gerak: 0.95, ease: 'lembut' },
  steering: { total: 3.4, awal: 0.4, geser: 0.5, cincin: 2.2, kokpit: 1.45, putar: 0.85, jarak: 0.1, gerak: 1, layar: 5, ease: 'lembut' },
  aero: { total: 3, awal: 0.5, geser: 0.45, kecil: 900, judul: 0.4, tulisan: 0.8, busur: 1.6, jarak: 0.07, angka: 2.35, gerak: 0.95, layar: 2, ease: 'lembut' },
  driven: { total: 2.9, tulisan: 0.7, angka: 1.4, teks: 1.4, logo: 0.8, lamaLogo: 1.5, kiri: 32, kanan: 32, gerak: 1, ease: 'lembut' },
  footer: { total: 4, awal: 0.5, geser: 0.75, mobil: 3.7, konten: 0.85, tulisan: 0.6, form: 1.05, gerak: 0.95, ease: 'lembut' },
};
const PANEL = new URLSearchParams(location.search).get('panel') === '1';
const CFG = JSON.parse(JSON.stringify(CFG0));
// nilai dari panel (tersimpan di browser ini) hanya dipakai saat panel dibuka; pengunjung biasa selalu memakai angka di atas
if (PANEL) try {
  const o = JSON.parse(localStorage.getItem('amg-anim') || '{}');
  for (const a in CFG) for (const b in CFG[a]) { const v = o[a] && o[a][b]; if (typeof v === typeof CFG[a][b] && (b === 'ease' ? v in EASES : Number.isFinite(v))) CFG[a][b] = v; }
} catch (e) {}
// PLAY[id] = { y, reset, run } untuk memutar ulang section • INFO[id]() = waktu nyata { end, lock, tk, base }
const PLAY = {}, INFO = {}, varFns = [];
const cssVars = f => { varFns.push(f); f(); };
const setVars = (el, o) => { if (el) for (const k in o) el.style.setProperty(k, o[k]); };
// items: [mulai (tempo asli), lama gerak (detik)] → tk supaya elemen terakhir selesai tepat di total
const fit = (total, base, items) => {
  const tk = Math.min(3, Math.max(0.15, Math.min(...items.filter(i => i[0] > 0).map(([d, dur]) => (total - base - dur) / d))));
  return { tk, base, end: Math.max(...items.map(([d, dur]) => base + d * tk + dur)) };
};
// jalankan langkah [waktu (tempo asli), fungsi] berurutan; ok() false = diputar ulang / dibatalkan
const timeline = async (steps, tk, ok, wait) => {
  const t0 = performance.now();
  for (const [t, f] of steps.sort((a, b) => a[0] - b[0])) { await wait(Math.max(0, t * tk - (performance.now() - t0) / 1000)); if (!ok()) return false; f(); }
  return true;
};
const sleep = t => new Promise(r => setTimeout(r, t * 1000));
// kembali ke keadaan awal seketika (tanpa transisi)
const snap = (els, f) => { els = [els].flat().filter(Boolean); els.forEach(e => e.classList.add('no-tr')); f(); els.forEach(e => { void e.getBoundingClientRect(); }); els.forEach(e => e.classList.remove('no-tr')); };

// baris teks yang dipisah <br> (tag Figma di dalamnya dibuang)
const linesOf = el => el.innerHTML.split(/<br\s*\/?>/i).map(t => t.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
// ulang animasi CSS: lepas class, paksa layout, pasang lagi
const replay = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
// elemen biasa → tombol (klik, Enter, Spasi)
const asButton = (el, fn, label) => {
  el.setAttribute('role', 'button'); el.tabIndex = 0; if (label) el.setAttribute('aria-label', label);
  el.addEventListener('click', fn);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
};
// satu listener scroll + satu requestAnimationFrame untuk semua section (dulu tiap section punya sendiri)
const onFrame = (() => {
  const fns = new Set(); let queued = false;
  const run = () => { queued = false; fns.forEach(f => f()); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
  return { add: f => fns.add(f), off: f => fns.delete(f) };
})();

/* ===== helper: pecah teks besar per huruf untuk animasi masuk dari balik mask kotaknya (SILVER/ARROWS di hero, RACE/PODIUM di podium).
   Huruf terdepan bergerak duluan supaya tidak saling tumpuk; restore() mengembalikan teks asli (kerning tetap). ===== */
const splitLetters = (el, box, d0, fromRight, gap = 0.06) => {
  if (!el || !box) return null;
  const t = el.textContent, n = t.length;
  el.textContent = '';
  [...t].forEach((ch, i) => {
    const s = document.createElement('span'); s.className = 'hl-ch'; s.textContent = ch;
    s.style.setProperty('--d', (d0 + (fromRight ? i : n - 1 - i) * gap).toFixed(2) + 's'); el.appendChild(s);
  });
  const measure = () => box.style.setProperty('--w', (fromRight ? 1 : -1) * Math.ceil(box.offsetWidth + 8) + 'px');
  measure();
  return { measure, restore: () => { el.textContent = t; box.style.removeProperty('--w'); } };
};

/* ===== Frame sequence (hero, helm Statement, Aero, Footer): feedback 5/12 (patah-patah). Dulu tiap frame AVIF di-decode
   sinkron di main thread saat drawImage (frame 1080p Aero/Footer: 24× per detik) → scroll & hover tersendat.
   Sekarang frame diunduh sebagai blob, lalu hanya jendela kecil di sekitar frame yang sedang dipakai di-decode di luar
   main thread (createImageBitmap). Frame yang belum siap → frame terdekat yang sudah siap (tidak pernah menahan scroll).
   want(centers, dir): frame yang dibutuhkan sekarang • get(i): bitmap frame i (atau terdekat) • free(): lepas memori ===== */
const frameLoader = (url, n, { ahead = 12, behind = 4, loop = false, onReady } = {}) => {
  const blobs = new Array(n), bmp = new Map(), busy = new Set();
  const fast = 'createImageBitmap' in window && 'fetch' in window;
  const imgs = fast ? null : [];
  let started = false, centers = [0], dir = 1, inflight = 0;
  const norm = i => loop ? ((i % n) + n) % n : i;
  const inWin = i => centers.some(c => { const d = loop ? ((i - c) * dir % n + n) % n : (i - c) * dir; return loop ? (d <= ahead || n - d <= behind) : (d >= -behind && d <= ahead); });
  function pump() {
    if (!fast) return;
    for (const [i, b] of bmp) if (!inWin(i)) { b.close(); bmp.delete(i); }
    const order = [];
    for (let k = 0; k <= ahead; k++) centers.forEach(c => order.push(norm(c + k * dir)));
    for (let k = 1; k <= behind; k++) centers.forEach(c => order.push(norm(c - k * dir)));
    for (const i of order) {
      if (inflight >= 3) break;
      if (i < 0 || i >= n || !blobs[i] || bmp.has(i) || busy.has(i)) continue;
      busy.add(i); inflight++;
      createImageBitmap(blobs[i]).then(b => {
        if (inWin(i)) { bmp.set(i, b); onReady && onReady(i); } else b.close();
      }, () => {}).finally(() => { busy.delete(i); inflight--; pump(); });
    }
  }
  function load() {
    if (started) return; started = true;
    if (!fast) {
      for (let i = 0; i < n; i++) { const im = new Image(); im.decoding = 'async'; im.src = url(i); im.onload = () => onReady && onReady(i); imgs.push(im); }
      return;
    }
    let next = 0;
    const worker = async () => {                       // 6 unduhan paralel, urut dari frame awal
      while (next < n) {
        const i = next++;
        try { const r = await fetch(url(i)); if (r.ok) blobs[i] = await r.blob(); } catch (e) {}
        if (inWin(i)) pump();
      }
    };
    for (let k = 0; k < 6; k++) worker();
  }
  return {
    load,
    want(c, d) { centers = (Array.isArray(c) ? c : [c]).map(norm); if (d) dir = d > 0 ? 1 : -1; pump(); },
    // bitmap frame i; bila belum siap → frame terdekat yang siap (utamakan ke arah belakang)
    get(i) {
      if (!fast) { for (let k = i; k >= 0; k--) { const im = imgs[k]; if (im && im.complete && im.naturalWidth) return { im, i: k }; } return null; }
      if (bmp.has(i)) return { im: bmp.get(i), i };
      for (let k = 1; k <= Math.max(ahead, behind) + 2; k++) {
        const a = norm(i - k * dir), b = norm(i + k * dir);
        if (bmp.has(a)) return { im: bmp.get(a), i: a };
        if (bmp.has(b)) return { im: bmp.get(b), i: b };
      }
      return null;
    },
    free() { for (const b of bmp.values()) b.close(); bmp.clear(); },
  };
};

/* ===== Loading screen (lama tetap: CFG.loader.total): jajargenjang ke-k berkedip lalu menyala, persen & garis mengikuti waktu. 100% → konten loader hilang →
   potongan jajargenjang latar naik bergantian → appear hero (mobil, SILVER/ARROWS per huruf, nav, kartu). ===== */
(() => {
  const root = document.documentElement, ld = document.querySelector('.ld');
  if (!ld) { root.classList.remove('is-loading', 'hero-pre'); return; }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const loading = () => root.classList.contains('is-loading');
  scrollTo(0, 0);
  // selama loading halaman tetap di atas (scrollbar tetap ada supaya lebar layar / skala tidak berubah setelahnya)
  const stop = e => { if (!loading() || (e.type === 'keydown' && !SCROLL_KEYS.has(e.key))) return; e.preventDefault(); e.stopImmediatePropagation(); };
  ['wheel', 'touchmove', 'keydown'].forEach(t => addEventListener(t, stop, { capture: true, passive: false }));
  addEventListener('scroll', () => { if (loading() && scrollY) scrollTo(0, 0); });

  // SILVER & ARROWS dipecah per huruf untuk animasi appear (teks asli dikembalikan setelahnya → kerning tetap)
  // feedback: huruf masuk dari samping sesuai posisinya (SILVER dari kanan, ARROWS dari kiri) dari balik mask kotak teksnya;
  // huruf terdepan bergerak duluan supaya tidak saling tumpuk
  const silver = document.querySelector('.april-16th'), arrows = document.querySelector('.saudi-arabia');
  const heroEls = [document.querySelector('.hero-secition'), document.querySelector('.site-nav')];
  const split = () => { const j = CFG.hero.jarak; return [splitLetters(silver && silver.querySelector('.april-16th__j8ctig'), silver, 0.2, true, j), splitLetters(arrows, arrows, 0.35, false, j)].filter(Boolean); };
  let letters = split();
  cssVars(() => { const c = CFG.hero; heroEls.forEach(e => setVars(e, { '--ld': c.huruf + 's', '--zoom': c.zoom + 's', '--nav': c.nav + 's', '--kartu': c.kartu + 's', '--ez': EASES[c.ease] }));
    setVars(document.querySelector('.hero-pin'), { '--layar': c.layar }); });
  INFO.hero = () => { const c = CFG.hero; return { end: Math.max(c.zoom, c.nav + 0.9, c.kartu + 0.9, 0.35 + 5 * c.jarak + c.huruf) }; };

  // latar loader = potongan jajargenjang (miring sama dengan indikator: 23px per 32px) yang menutup layar
  const bg = ld.querySelector('.ld-bg'), N = 8, TAN = 23 / 32;
  function slices() {
    const W = innerWidth, off = innerHeight * TAN, step = (W + off) / N;
    bg.innerHTML = '';
    for (let i = 0; i < N; i++) {
      const e = document.createElement('i');
      e.style.left = (i * step - off / 2 - 1).toFixed(1) + 'px'; e.style.width = (step + 2).toFixed(1) + 'px';
      e.style.transitionDelay = (i * CFG.loader.potongan).toFixed(3) + 's'; bg.appendChild(e);
    }
  }
  slices();
  const onResize = () => { if (!ld.classList.contains('is-out')) slices(); };
  addEventListener('resize', onResize);

  // feedback 4/12: lama loader selalu tetap (CFG.loader.total), tidak menunggu aset.
  // Frame hero yang belum selesai tetap dimuat di belakang; selama itu hero memakai frame terdekat yang sudah ada.
  const pctEl = ld.querySelector('.ld-pct span'), desc = ld.querySelector('.ld-desc'), line = ld.querySelector('.ld-line');
  const polys = [...ld.querySelectorAll('.ld-segs polygon')];
  // deskripsi: satu fakta acak seputar Mercedes-AMG F1 & balapan (seperti loading screen game)
  const FACTS = [
    'Eight consecutive Constructors’ titles, from 2014 to 2021.',
    'The "Silver Arrows" name dates back to Mercedes’ racing cars of 1934.',
    'The chassis is built in Brackley, and the power unit in Brixworth.',
    'A good pit stop changes four tyres in around two seconds.',
    'Drivers can lose up to 3 kg of body fluid in a hot race.',
    'Under heavy braking, drivers feel more than 5G.',
    'Carbon brake discs can glow above 1,000°C.',
    'The steering wheel packs over 20 buttons, rotaries and switches.',
    'DRS opens a flap in the rear wing to cut drag on the straights.',
    'Downforce pushes the car into the track harder the faster it goes.',
    'Live telemetry streams from the car to the garage and the factory.',
    'Lewis Hamilton won six Drivers’ titles with Mercedes.',
    'Nico Rosberg took the 2016 Drivers’ Championship.',
    'George Russell’s first Grand Prix win came in São Paulo, 2022.',
    'Tyre warmers bring the rubber up to temperature before it hits the track.',
  ];
  desc.textContent = FACTS[Math.floor(Math.random() * FACTS.length)];
  // jajargenjang berjalan kiri → kanan: item k berkedip 3× lalu menyala; garis & persen mengikuti waktu
  const plan = () => { const c = CFG.loader, out = 0.82 + (N - 1) * c.potongan - 0.18, run = Math.max(0.5, c.total - 0.91 - out); return { run, out, end: run + 0.91 + out }; };
  INFO.loader = plan;
  let gen = 0, RUN = 0, t0 = 0, seg = 0, lastPct = -1;
  function start() {
    gen++; RUN = plan().run * 1000; t0 = performance.now(); seg = 0; lastPct = -1;
    ld.style.setProperty('--bl', (RUN / polys.length / 3000).toFixed(4) + 's');
    requestAnimationFrame(tick);
  }
  function tick() {
    const t = Math.min(1, (performance.now() - t0) / RUN);
    const s = Math.min(polys.length, Math.floor(t * polys.length + 1e-6));
    while (seg < s) { polys[seg].classList.remove('is-fill'); polys[seg].classList.add('is-on'); seg++; }
    if (seg < polys.length) polys[seg].classList.add('is-fill');
    const p = Math.floor(t * 100);
    if (p !== lastPct) { pctEl.textContent = p; lastPct = p; }
    line.style.setProperty('--p', t.toFixed(4));
    if (t >= 1) exit(); else requestAnimationFrame(tick);
  }
  // gambar lazy (di bawah hero) dimuat bertahap di latar setelah halaman tampil: pembukaan pertama ringan, tapi gambar
  // sudah siap sebelum user sampai di section-nya (6 sekaligus, batch berikutnya setelah batch sebelumnya selesai)
  function warmUp() {
    const rest = [...document.images].filter(im => im.loading === 'lazy' && !im.complete);
    const next = () => {
      const batch = rest.splice(0, 6); if (!batch.length) return;
      Promise.all(batch.map(im => new Promise(r => { if (im.complete) return r(); im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); im.loading = 'eager'; })))
        .then(() => (window.requestIdleCallback || setTimeout)(next));
    };
    setTimeout(next, 1200);
  }
  async function exit() {
    const id = gen;
    letters.forEach(s => s.measure());                                 // ukur ulang lebar teks (font sudah ter-load)
    ld.classList.add('is-done');                                       // semua jajargenjang berkedip
    await wait(550); if (id !== gen) return;
    ld.classList.add('is-clear');                // konten loader hilang
    await wait(360); if (id !== gen) return;
    ld.classList.add('is-out');                                        // potongan jajargenjang naik bergantian
    await wait(REDUCED ? 360 : plan().out * 1000); if (id !== gen) return;
    root.classList.remove('is-loading');
    removeEventListener('resize', onResize);
    if (!warm) { warm = true; warmUp(); }
    if (REDUCED) { root.classList.remove('hero-pre'); letters.forEach(s => s.restore()); ld.classList.add('is-gone'); return; }
    setTimeout(() => { if (id === gen) ld.classList.add('is-gone'); }, 300);
    await appear();
  }
  let warm = false, hg = 0;
  async function appear() {                                            // appear hero
    const id = ++hg;
    root.classList.add('hero-anim');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('hero-pre')));
    await wait(INFO.hero().end * 1000 + 400); if (id !== hg) return;
    root.classList.remove('hero-anim'); letters.forEach(s => s.restore());
  }
  const heroReset = () => { hg++; HERO.unfold(); scrollTo(0, 0);
    snap([root, ...heroEls], () => { root.classList.remove('hero-anim'); letters.forEach(s => s.restore()); letters = split(); root.classList.add('hero-pre'); }); };
  PLAY.hero = { y: () => 0, reset: heroReset, run: appear };
  PLAY.loader = { y: () => 0, reset() {
    heroReset(); root.classList.add('is-loading');
    ld.classList.remove('is-done', 'is-clear', 'is-out', 'is-gone'); polys.forEach(p => p.classList.remove('is-on', 'is-fill'));
    line.style.setProperty('--p', 0); pctEl.textContent = 0; slices();
  }, async run() { start(); const id = gen; await wait(plan().end * 1000 + 100); while (id === gen && loading()) await wait(50); await wait(INFO.hero().end * 1000); } };
  start();
})();
const HERO = { unfold() {} };                          // diisi script hero sequence

/* ===== Kunci scroll bersama (Podium, Statement, Teams, Steering, Aero, Footer) =====
   L.to(y, dur, owner): geser halus lalu kunci • L.release(owner) • L.wait(detik): jeda yang bisa diselesaikan seketika.
   owner = section pemegang kunci: section hanya bisa melepas kuncinya sendiri ===== */
const L = (() => {
  const L = { y: null, auto: false, owner: null };
  // gesture wheel: momentum trackpad (inersia) = event beruntun yang deltanya makin kecil. Gesture baru = jeda > 160ms
  // atau delta melonjak lagi. L.gesture() = waktu mulai gesture yang sedang berjalan (dipakai section supaya sisa
  // momentum dari section sebelumnya tidak dianggap scroll user)
  let wLast = -1e9, wAbs = 0, wDir = 0, wStart = -1e9;   // ganti arah = gesture baru
  addEventListener('wheel', e => { const n = performance.now(), a = Math.abs(e.deltaY), d = Math.sign(e.deltaY); if (d !== wDir || n - wLast > 160 || a > wAbs * 1.6 + 4) wStart = n; wLast = n; wAbs = a; wDir = d; }, { capture: true, passive: true });
  L.gesture = () => wStart;
  const block = e => { if (L.y !== null) e.preventDefault(); };
  addEventListener('wheel', block, { passive: false });
  addEventListener('touchmove', block, { passive: false });
  addEventListener('keydown', e => { if (L.y !== null && SCROLL_KEYS.has(e.key)) e.preventDefault(); });
  addEventListener('scroll', () => { if (L.y !== null && !L.auto && Math.abs(scrollY - L.y) > 1) scrollTo(0, L.y); });
  // feedback 4/12 (layar hitam / freeze saat naik ke hero): selama animasi otomatis sebuah section mengunci scroll,
  // scroll ke ATAS (wheel / swipe / tombol) langsung melepas kunci dan menyelesaikan animasi itu seketika (L.wait
  // selesai, L.to hanya boleh ke atas). Fase interaktif (mobil Aero mengecil) tidak terpengaruh karena sudah menangani scroll ke atas sendiri (L.inter > 0).
  const waits = new Set(), aborts = new Set(), phases = new Set();
  let upUntil = 0;
  L.inter = 0;
  L.up = () => performance.now() < upUntil;
  L.onUp = f => { aborts.add(f); return () => aborts.delete(f); };
  // fase interaktif yang sedang menunggu scroll user (podium menunggu kartu, mobil Aero mengecil). L.flush() (dipanggil menu sebelum
  // melompat, saat L.ff aktif) menyelesaikan semuanya ke arah bawah + semua jeda & animasi otomatis. Tanpa ini section
  // yang ditinggalkan lewat menu tetap mendengarkan scroll di belakang layar: scroll berikutnya "ditelan" (terasa macet)
  // dan L.inter tertahan > 0 sehingga scroll ke atas tidak lagi menyelesaikan animasi terkunci
  L.phase = f => { phases.add(f); return () => phases.delete(f); };
  L.flush = () => { [...phases].forEach(f => f()); [...waits].forEach(f => f()); [...aborts].forEach(f => f()); };
  L.wait = t => new Promise(r => {
    if (L.ff || L.up()) return setTimeout(r, 0);
    const f = () => { clearTimeout(id); waits.delete(f); r(); }, id = setTimeout(f, t * 1000);
    waits.add(f);
  });
  const abortUp = () => {
    if (L.y === null || L.ff || L.inter > 0) return;
    upUntil = performance.now() + 400;
    L.cancel();
    [...waits].forEach(f => f()); [...aborts].forEach(f => f());
  };
  addEventListener('wheel', e => { if (e.deltaY < -4) abortUp(); }, { capture: true, passive: true });
  let uy = null;
  addEventListener('touchstart', e => { uy = e.touches[0].clientY; }, { capture: true, passive: true });
  addEventListener('touchmove', e => { if (uy !== null && e.touches[0].clientY - uy > 12) abortUp(); }, { capture: true, passive: true });
  addEventListener('keydown', e => { if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) abortUp(); }, { capture: true });
  L.reached = (el, frac = 0.6) => new Promise(r => {
    const check = () => { if (el.getBoundingClientRect().top > innerHeight * frac) return; removeEventListener('scroll', check); r(); };
    addEventListener('scroll', check, { passive: true }); check();
  });
  let toId = 0, toP = null, anc = null;
  // ukuran jendela berubah saat terkunci (fullscreen, DevTools, pindah layar): posisi kunci lama (px) tidak lagi
  // menunjuk ke tempat yang sama → section bergeser keluar layar & user tidak bisa scroll. Posisi kunci disimpan
  // relatif terhadap section tempatnya berada, lalu dihitung ulang setelah resize
  const anchor = y => {
    anc = null;
    for (const el of document.querySelectorAll('.landing-page > *')) {
      const r = el.getBoundingClientRect(), t = r.top + scrollY;
      if (y >= t && y < t + r.height) { anc = { el, f: (y - t) / r.height, y }; return; }
    }
  };
  let rq = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => {
    if (L.y === null || !anc || anc.y !== L.y) return;
    const r = anc.el.getBoundingClientRect();
    const y = Math.max(0, Math.min(Math.round(r.top + scrollY + anc.f * r.height), document.documentElement.scrollHeight - innerHeight));
    L.y = anc.y = y;
    if (!L.auto) scrollTo(0, y);
  }); });
  // kecepatan scroll user (px/ms) sesaat sebelum section mengambil alih → geser otomatis meneruskan kecepatan itu
  let vY = scrollY, vT = 0, vel = 0;
  addEventListener('scroll', () => { const n = performance.now(), dt = n - vT; if (dt < 4) return; vel = dt < 100 ? (scrollY - vY) / dt : 0; vY = scrollY; vT = n; }, { capture: true, passive: true });
  // 31/12 (terasa terburu-buru): kurva halus (Hermite) dengan kecepatan awal m0, melambat ke 0 di akhir. Dulu selalu mulai dari
  // diam lalu melonjak 3× kecepatan rata-rata
  const glide = (t, m0) => smooth(t) + m0 * t * (1 - t) * (1 - t);
  L.to = (y, dur, owner = null) => {                   // geser halus ke y lalu kunci di sana; resolve true bila selesai,
    y = Math.max(0, Math.min(Math.round(y), document.documentElement.scrollHeight - innerHeight));
    if (L.auto && L.y === y && toP) return toP;        // tujuan sama & masih bergerak: pakai animasi yang sama (tanpa hentakan)
    // lompat via menu (fast-forward): section yang dilewati menyelesaikan urutannya seketika, tanpa menggeser/mengunci halaman
    if (L.ff || (L.up() && y >= scrollY)) { L.y = null; return Promise.resolve(true); }
    // audit 24/12 (halaman tertarik balik): user melompat jauh ke bawah (tombol End, tarik scrollbar) → section yang sudah
    // terlewati memutar animasinya di tempat tanpa menarik halaman kembali ke atas
    if (owner && scrollY - y > innerHeight * 0.6) return Promise.resolve(true);
    const id = ++toId;                                 // false bila diambil alih L.to lain (mis. section berikutnya)
    L.y = y; L.auto = true; L.owner = owner; anchor(y);
    const from = scrollY;
    dur = dur || Math.min(1100, Math.max(500, Math.abs(y - from) * 0.9));
    const m0 = y !== from && performance.now() - vT < 100 ? Math.min(2.5, Math.max(0, vel * dur / (y - from))) : 0;
    return toP = new Promise(res => { const t0 = performance.now(); (function step() {
      if (id !== toId) return res(false);
      const t = Math.min(1, (performance.now() - t0) / dur); scrollTo(0, from + ((L.y ?? y) - from) * glide(t, m0));
      if (t < 1) requestAnimationFrame(step); else { L.auto = false; res(true); } })(); });
  };
  L.release = owner => { if (owner && L.owner !== owner) return; L.y = L.owner = null; };
  L.cancel = () => { toId++; L.auto = false; L.y = L.owner = null; };   // hentikan geser otomatis + lepas kunci seketika
  const finals = new WeakMap();                       // teks asli + putaran terakhir (diputar ulang di tengah acakan: teks asli tetap benar)
  L.scramble = (el, delay = 0, dur = 0.9) => {
    if (!el) return;
    const rec = finals.get(el) || { text: el.textContent, n: 0 }, final = rec.text, n = ++rec.n; finals.set(el, rec);
    const idx = [...final].map((ch, i) => /\d/.test(ch) ? i : -1).filter(i => i >= 0);
    setTimeout(() => {
      const t0 = performance.now(); let last = 0;
      (function tick(now) {
        if (n !== rec.n) return;
        const t = Math.min(1, (now - t0) / (dur * 1000));
        if (now - last > 45 || t === 1) {
          last = now; const chars = [...final];
          idx.forEach((ci, k) => { if (t < (k + 1) / (idx.length + 1) + 0.25) chars[ci] = String(Math.floor(Math.random() * 10)); });
          el.textContent = t === 1 ? final : chars.join('');
        }
        if (t < 1) requestAnimationFrame(tick);
      })(t0);
    }, delay * 1000);
  };
  window.__amgLock = L;                              // akses dari konsol
  return L;
})();

/* ===== helper: pecah tulisan tangan per baris (ditulis kiri → kanan) ===== */
const handwriting = (el, cls, times) => {
  if (!el) return [];
  const lines = linesOf(el);
  el.setAttribute('aria-label', lines.join(' '));
  el.innerHTML = lines.map((t, i) => { const [d, sd] = times[i] || [i * 0.4, 0.4]; return `<span class="${cls}" aria-hidden="true" style="--d:${d}s;--sd:${sd}s">${t}</span>`; }).join('<br>');
  return [...el.querySelectorAll('.' + cls)];
};

/* Konfigurasi animasi & interaksi stack card (lift diukur dari video: kartu hover naik ±92px) */
const RC = {
  lift: 92, spreadLeft: 172, spreadRight: 177, driftLeft: 0.29, driftRight: 0.1,
  hoverIn: 0.5, hoverOut: 0.45,
  easeIn: 'cubic-bezier(.25, .8, .25, 1)', easeOut: 'cubic-bezier(.45, 0, .25, 1)'
};
// kartu masuk: jarak antar kartu dari CFG, lama gerak tiap kartu = sisa dari total (5 kartu)
const cardPlan = () => { const c = CFG.kartu, dur = Math.max(0.3, c.total - 4 * c.jarak), end = dur + 4 * c.jarak; return { dur, end, lock: Math.max(0.3, end - c.awal) }; };

/* Podium section: 3 fase berurutan
   1) roda 320px berputar -> mengecil; garis gradient memanjang dari roda ke kiri/kanan + bendera & negara muncul
   2) mobil naik, RACE/PODIUM masuk di antara layer mobil, "Latest Races" digambar
   3) kartu race masuk dari kanan satu per satu (menunggu kartu terlihat), lalu hover interaction aktif */
(() => {
  const row = document.querySelector('.frame-2095586528');
  const tire = row && row.querySelector('.magnific-generate-gambar-ban-dari-uyvj8blwny-1');
  if (!row || !tire || !('IntersectionObserver' in window)) return;
  const line = row.querySelector('.line-10');
  const deck = document.querySelector('.frame-2095586604');
  const cards = ['.frame-2095586505', '.frame-2095586506', '.frame-2095586507', '.frame-2095586508', '.frame-2095586509']
    .map(q => deck && deck.querySelector(':scope > ' + q)).filter(Boolean);
  const viewBtn = deck && deck.querySelector(':scope > .frame-2095586574-2');   // tombol View Details milik kartu Monza

  // posisi tengah roda -> titik neon garis (default state, juga tanpa animasi)
  function placeLine() {
    if (!line) return 0;
    const rr = row.getBoundingClientRect(), tr = tire.getBoundingClientRect();
    const cx = (tr.left + tr.width * (153.5 / 308) - rr.left) / ZM();
    line.style.setProperty('--cx', cx.toFixed(1) + 'px');
    return cx;
  }
  placeLine();
  setupHover();
  if (REDUCED) return;

  // ---------- Fase 1: roda ----------
  // PNG 308x308: ban ada di x 68-239, y 46-218 -> poros (153.5, 132); sisanya bayangan bawaan (dipotong lewat CSS)
  const origin = `${(153.5 / 308 * 100).toFixed(2)}% ${(132 / 308 * 100).toFixed(2)}%`;
  const TIRE_RATIO = 172 / 308;                        // diameter ban yang terlihat / lebar PNG
  const tcs = getComputedStyle(tire);
  const wheel = document.createElement('div');         // pembungkus: skala; gambar ban: rotasi di porosnya
  wheel.className = 'pi-wheel-wrap pi-wheel';
  Object.assign(wheel.style, { left: tcs.left, top: tcs.top, width: tcs.width, height: tcs.height,
    zIndex: tcs.zIndex, transformOrigin: origin });
  tire.parentNode.insertBefore(wheel, tire);
  wheel.appendChild(tire);
  tire.style.transformOrigin = origin;
  tire.classList.add('pi-spin');

  const items = ['.frame-2095586530', '.frame-2095586531', '.frame-2095586524-3', '.frame-2095586533', '.frame-2095586534']
    .map(q => row.querySelector(q)).filter(Boolean);
  const car = document.querySelector('.frame-2095586473');
  const latest = car && car.querySelector('.latest-races');
  const splitRace = () => car ? [['.race', false], ['.podium', true]].map(([q, r]) => splitLetters(car.querySelector(q), car.querySelector(q), 0, r, CFG.podium2.jarak)).filter(Boolean) : [];
  let raceTxt = splitRace();
  if (car) car.classList.add('car-ready');
  if (latest) buildLatestRaces(latest);
  const plan2 = () => {
    const c = CFG.podium2, lr = latest ? [...latest.querySelectorAll('.lr-line')].map(l => [c.tulisan + parseFloat(l.style.getPropertyValue('--lr-off')), parseFloat(l.style.getPropertyValue('--lr-dur'))]) : [];
    const p = fit(c.total, 0, [[c.teks + 5 * c.jarak, c.huruf], [c.mobil, 0], ...lr]); p.lock = Math.max(0.3, p.end - c.awal); return p;
  };
  INFO.podium1 = () => ({ end: CFG.podium1.total, lock: CFG.podium1.total });
  INFO.podium2 = plan2; INFO.kartu = cardPlan;
  cssVars(() => {
    const a = CFG.podium1, b = CFG.podium2, k = CFG.kartu;
    setVars(row, { '--wd': a.roda + 's', '--pj': a.jarak + 's', '--idle': a.putar + 's' });
    setVars(car, { '--cd': b.mobil + 's', '--lt': b.teks + 's', '--ld': b.huruf + 's', '--ez': EASES[b.ease] });
    setVars(deck, { '--rcd': cardPlan().dur + 's', '--rcs': k.jarak + 's', '--ez': EASES[k.ease] });
  });
  row.classList.add('pi-ready');
  if (line) line.classList.add('pi-line');
  items.forEach(i => {
    i.classList.add('pi-item');
    const flag = i.querySelector('img:not(.magnific-generate-gambar-ban-dari-uyvj8blwny-1)');
    if (flag) flag.parentElement.classList.add('pi-flag');
    // feedback 4/12: titik (outline) di garis ikut tersembunyi sampai garis melewatinya (dulu terlihat saat roda masih berputar)
    const dot = i.firstElementChild; if (dot && !dot.children.length && dot.tagName === 'DIV') dot.classList.add('pi-dot');
    i.querySelectorAll('h1, h6').forEach((t, k) => { t.classList.add('pi-txt'); t.style.setProperty('--k', k); });
  });
  if (deck && cards.length) {
    deck.classList.add('rc-ready');
    // tiap kartu mulai tepat di luar batas kanan layar
    const dl = deck.getBoundingClientRect().left;
    cards.forEach((c, i) => {
      c.style.setProperty('--i', i);
      c.style.setProperty('--from', Math.ceil((innerWidth - dl) / ZM() - c.offsetLeft + 40) + 'px');
    });
  }

  function setupPhase1(scrollAhead = 0) {          // scrollAhead: sisa scroll otomatis yang sedang berjalan
    const rr = row.getBoundingClientRect(), W = row.offsetWidth;
    const cx = placeLine(), { total: PHASE1, roda: WHEEL_END, garis: LINE_DUR, jarak } = CFG.podium1;
    wheel.style.setProperty('--ws', (320 / (wheel.offsetWidth * TIRE_RATIO)).toFixed(3));
    // roda masuk dari bawah layar, berputar besar di tengah layar, lalu mengecil sambil naik ke garis
    const wr = wheel.getBoundingClientRect(), wc = wr.top + wr.height * (132 / 308) - scrollAhead;
    wheel.style.setProperty('--wy', Math.round((innerHeight / 2 - wc) / ZM()) + 'px');
    wheel.style.setProperty('--wy0', Math.round((innerHeight - wc) / ZM() + 180) + 'px');
    if (line) line.style.setProperty('--d', WHEEL_END + 's'), line.style.setProperty('--dur', LINE_DUR + 's');
    items.forEach(i => {
      const r = i.getBoundingClientRect(), x = (r.left + r.width / 2 - rr.left) / ZM();
      const side = x < cx ? cx : W - cx;
      i.style.setProperty('--d', (WHEEL_END + Math.abs(x - cx) / side * LINE_DUR).toFixed(3) + 's');
    });
    const raw = Math.max(WHEEL_END + LINE_DUR, ...items.map(i => parseFloat(i.style.getPropertyValue('--d')) + 0.92 + 2 * jarak));   // bendera + 3 teks bertahap
    row.style.setProperty('--tk', (PHASE1 / raw).toFixed(4));
    return PHASE1;
  }

  // "Latest Races": tiap baris dibungkus span supaya bisa "ditulis" kiri -> kanan, baris demi baris
  function buildLatestRaces(h) {
    const LR_SPEED = 440;                              // px per detik, kecepatan pena (video)
    const lines = linesOf(h);
    h.setAttribute('aria-label', lines.join(' '));
    h.innerHTML = lines.map(t => `<span class="lr-line" aria-hidden="true">${t}</span>`).join('<br>');
    let off = 0;
    h.querySelectorAll('.lr-line').forEach(sp => {
      const dur = Math.max(0.6, sp.offsetWidth / LR_SPEED);
      sp.style.setProperty('--lr-off', off.toFixed(2) + 's');
      sp.style.setProperty('--lr-dur', dur.toFixed(2) + 's');
      off += dur * 0.75;                                 // baris 2 mulai sebelum baris 1 selesai
    });
    h.dataset.dur = off.toFixed(2);
  }

  // ---------- Urutan fase: tiap fase harus selesai dulu sebelum fase berikutnya ----------
  // Selama fase berjalan scroll dikunci (kunci bersama L); fase berikutnya baru mulai setelah elemennya terlihat.
  const section = row.parentElement, wait = L.wait;
  const unlock = () => L.release(section);
  // selesai saat bagian atas elemen sudah melewati garis pemicu (juga kalau user scroll cepat melewatinya)
  const whenReached = (el, line) => new Promise(r => {
    const check = () => {
      if (el.getBoundingClientRect().top >= line(el)) return false;
      removeEventListener('scroll', check); removeEventListener('resize', check); r(); return true;
    };
    if (!check()) { addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); }
  });
  // kunci scroll, lalu geser pelan (easing) sampai elemen fase berada di tengah layar
  function targetY(el, padTop = 40, padBottom = 40, alignTop = false) {
    const r = el.getBoundingClientRect(), z = ZM();
    padTop *= z; padBottom *= z;
    const room = innerHeight - padTop - padBottom;
    const y = scrollY + r.top - padTop - (!alignTop && r.height < room ? (room - r.height) / 2 : 0);
    return Math.max(0, Math.min(Math.round(y), document.documentElement.scrollHeight - innerHeight));
  }
  function focusAndLock(el, padTop = 40, padBottom = 40, alignTop = false, fast = false) {
    if (L.ff || L.up()) return Promise.resolve();
    const y = targetY(el, padTop, padBottom, alignTop), dist = y - scrollY;
    if (Math.abs(dist) < 2) { L.y = y; L.owner = section; return Promise.resolve(); }
    const dur = fast ? 600 : Math.min(1100, Math.max(700, 500 + Math.abs(dist) * 0.6));   // ms
    return L.to(y, dur, section).then(() => wait(fast ? 0 : 0.15));                                // jeda kecil sebelum fase main
  }
  // fase berikutnya baru jalan saat user scroll ke bawah lagi (wheel / swipe / tombol / scrollbar)
  // feedback 3/12: hanya bereaksi selama section podium memang di layar. Dulu listener ini global: user naik ke hero lalu
  // scroll turun → gerakan itu dimakan (freeze) dan halaman ditarik paksa ke kartu podium (jump scroll)
  function waitScrollDown() {
    const here = () => { const r = section.getBoundingClientRect(); return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5; };
    return new Promise(res => {
      if (L.ff) return res();
      const y0 = scrollY;
      let ty = null;
      const done = e => {
        if (e && e.cancelable) e.preventDefault();
        removeEventListener('wheel', onWheel); removeEventListener('touchstart', onTS);
        removeEventListener('touchmove', onTM); removeEventListener('keydown', onKey);
        removeEventListener('scroll', onScroll); offP();
        res();
      };
      const offP = L.phase(() => done());                // menu melompat: kartu langsung tampil (tidak tertinggal kosong)
      const onWheel = e => { if (e.deltaY > 0 && here()) done(e); };
      const onTS = e => { ty = e.touches[0].clientY; };
      const onTM = e => { if (ty !== null && ty - e.touches[0].clientY > 8 && here()) done(e); };
      const onKey = e => { if (['ArrowDown', 'PageDown', ' ', 'Spacebar', 'End'].includes(e.key) && here()) done(e); };
      const onScroll = () => { if (scrollY > y0 + 4 && here()) done(); };
      addEventListener('wheel', onWheel, { passive: false });
      addEventListener('touchstart', onTS, { passive: true });
      addEventListener('touchmove', onTM, { passive: false });
      addEventListener('keydown', onKey);
      addEventListener('scroll', onScroll, { passive: true });
    });
  }

  const ahead = () => targetY(section, 100, 0, true) - scrollY;
  let rt = 0;
  // Fase 1: roda -> garis -> bendera & negara. Roda langsung jalan bersamaan dengan scroll otomatis ke posisi section (100px dari atas layar)
  async function phase1() {
    const p1 = setupPhase1(ahead());
    row.classList.add('pi-play');
    await Promise.all([focusAndLock(section, 100, 0, true, true), wait(p1)]);
  }
  // Fase 2: mobil, RACE/PODIUM, Latest Races (langsung setelah fase 1, seperti video; scroll tetap terkunci)
  async function phase2() {
    if (!car) return;
    await focusAndLock(section, 100, 0, true);         // posisi sama dengan fase 1 (tidak bergeser)
    raceTxt.forEach(s => s.measure());                  // ukur ulang lebar teks (font sudah ter-load)
    // gradient teks (background-clip: text) tidak menembus huruf inline-block → tiap huruf membawa potongan gradient-nya
    ['.race', '.podium'].forEach(q => { const t = car.querySelector(q); if (!t) return; t.style.setProperty('--bw', t.offsetWidth + 'px');
      t.querySelectorAll('.hl-ch').forEach(s => s.style.setProperty('--bx', -s.offsetLeft + 'px')); });
    const c = CFG.podium2, p = plan2();
    car.style.setProperty('--tk', p.tk.toFixed(4));
    car.style.setProperty('--car-d', '0s'); car.classList.add('car-play');
    clearTimeout(rt); rt = setTimeout(() => raceTxt.forEach(s => s.restore()), ((c.teks + 5 * c.jarak) * p.tk + c.huruf) * 1000 + 100);
    if (latest) { latest.style.setProperty('--lr-d', c.tulisan + 's'); latest.classList.add('lr-play'); }
    await wait(p.lock);
  }
  // Fase 3: kartu race masuk dari kanan, lalu hover aktif
  async function phase3() {
    const p = cardPlan(); setVars(deck, { '--rcd': p.dur + 's' });
    deck.classList.add('rc-play');                      // feedback: tanpa jeda – kartu langsung masuk begitu user scroll
    await Promise.all([focusAndLock(cards[0], 122, 0, true), wait(p.lock)]);   // bagian atas kartu ~158px dari atas layar
    unlock();
    await wait(p.end - p.lock);
    deck.classList.add('rc-live');
  }
  const carReset = () => snap(car, () => { if (!car) return; clearTimeout(rt); car.classList.remove('car-play'); if (latest) latest.classList.remove('lr-play'); raceTxt.forEach(s => s.restore()); raceTxt = splitRace(); });
  const secY = () => targetY(section, 100, 0, true);
  PLAY.podium1 = { y: secY, from: 0.6, reset() { carReset(); row.classList.remove('pi-play'); void row.offsetWidth; }, async run() { await phase1(); await phase2(); unlock(); } };
  PLAY.podium2 = { y: secY, reset: carReset, async run() { await phase2(); unlock(); } };
  if (deck && cards.length) PLAY.kartu = { y: () => targetY(cards[0], 122, 0, true), from: 0.3, reset() { deck.classList.remove('rc-play', 'rc-live'); void deck.offsetWidth; }, run: phase3 };

  (async () => {
    // dipicu begitu section podium masuk layar (tidak perlu melewati area hitam kosong dulu)
    await whenReached(section, () => innerHeight * 0.9);
    await phase1(); await phase2();
    unlock();
    if (deck && cards.length) { await waitScrollDown(); await phase3(); }   // kartu dipicu scroll berikutnya
  })();

  // ---------- Hover kartu (sesuai video) ----------
  // Default: semua kartu sama, tidak ada yang aktif. Hover kartu k:
  //   1) kartu di kiri bergeser ke kiri-atas, kartu di kanan ke kanan (merenggang) sampai k tidak tertutup
  //   2) k pindah ke lapisan paling depan, naik sedikit, kaca berubah teal
  // Mouse keluar / pindah kartu: dibalik dulu sampai default, baru kartu berikutnya aktif (diantrekan).
  function setupHover() {
    if (!deck || cards.length < 2) return;
    const { lift: LIFT, hoverIn: T_SPREAD, hoverOut: T_RISE, spreadRight: RIGHT_SHIFT, easeIn: EASE_OUT, easeOut: EASE_IN_OUT } = RC;
    const LEFT_SHIFT = [1, 0.58, 0.29, 0.145].map(k => -RC.spreadLeft * k);
    const baseZ = cards.map(c => parseInt(getComputedStyle(c).zIndex, 10) || 0);
    const topZ = Math.max(...baseZ) + 1;
    let raised = -1, busy = false, pending = null, layoutK = -1;
    const pause = sec => new Promise(r => setTimeout(r, sec * 1000));
    const set = (c, tx, ty, dur) => {
      c.style.setProperty('--delay', '0s'); c.style.setProperty('--zdelay', '0s'); c.style.setProperty('--dur', dur + 's');
      c.style.setProperty('--tx', tx.toFixed(1) + 'px'); c.style.setProperty('--ty', ty.toFixed(1) + 'px');
    };
    // Tata letak hover k (kartu kiri berada DI ATAS kartu kanan: z 5→1).
    //  - tetangga kiri (k-1) menyingkir ke kiri, kartu k bergeser ke kanan di atas kartu-kartu kanan (yang memang di bawahnya)
    //    sampai k benar-benar tidak tertutup → baru k naik ke lapisan depan (tidak menembus kartu lain)
    //  - semua kartu tetap di dalam layar (EDGE px dari tepi); kartu boleh menyelip di bawah kartu yang lebih atas
    const EDGE = 24, GAP = 12;
    let layout = cards.map(() => 0);
    const computeLayout = k => {
      const out = cards.map(() => 0);
      if (k < 0) return out;
      const dl = deck.getBoundingClientRect().left / ZM(), vw = document.documentElement.clientWidth / ZM();
      const W = geo[0].w * SKEW_X;
      const rest = geo.map(g => dl + g.l);
      const roomL = i => Math.max(0, rest[i] - EDGE);                 // seberapa jauh kartu i boleh ke kiri
      const roomR = i => Math.max(0, vw - EDGE - (rest[i] + W));      // seberapa jauh kartu i boleh ke kanan
      if (k > 0) {
        const need = rest[k - 1] + W - rest[k] + GAP;                 // tumpang tindih k-1 di atas k (+ jarak)
        const left = Math.min(need, RC.spreadLeft, roomL(k - 1));
        out[k - 1] = -left;
        out[k] = Math.min(need - left, roomR(k));
        if (need - left > roomR(k)) out[k - 1] = -Math.min(need - out[k], roomL(k - 1));
        for (let i = k - 2; i >= 0; i--) out[i] = -Math.min(-LEFT_SHIFT[k - 1 - i], roomL(i));
      }
      for (let j = k + 1; j < cards.length; j++) out[j] = Math.min(RIGHT_SHIFT, roomR(j));   // kartu kanan di bawah k
      return out;
    };
    const clear = k => {                                              // k sudah tidak tertutup kartu kiri mana pun?
      const r = cards[k].querySelector('.card-shape').getBoundingClientRect();
      for (let i = 0; i < k; i++) { const q = cards[i].querySelector('.card-shape').getBoundingClientRect(); if (q.right > r.left + 1) return false; }
      return true;
    };
    const waitClear = (k, maxSec) => new Promise(res => {
      const t0 = performance.now();
      (function tick() { if (clear(k) || performance.now() - t0 > maxSec * 1000) res(); else requestAnimationFrame(tick); })();
    });
    const drift = dx => dx * (dx < 0 ? RC.driftLeft : RC.driftRight);    // ikut arah miring deck
    // Urutan hover (sesuai video):
    //  1) kartu lain merenggang + kartu k naik → k pindah ke paling depan begitu tidak tertutup
    //  2) kartu-kartu lain merapat lagi ke posisi awal (di bawah k), k tetap terangkat di depan
    //  keluar / pindah kartu: merenggang sebentar sambil k turun → k kembali ke lapisannya (tanpa menembus) → merapat
    async function transition(k) {
      if (raised >= 0) {
        const j = raised; raised = -1;
        layout = computeLayout(j);
        cards[j].classList.remove('is-active');
        cards.forEach((c, i) => { c.style.setProperty('--ease', EASE_IN_OUT); set(c, layout[i], drift(layout[i]), T_RISE); });
        await pause(T_RISE);
        cards[j].style.zIndex = baseZ[j];
        layoutK = j;
      }
      if (k < 0) {                                     // merapat kembali ke default
        if (layoutK !== -1) {
          cards.forEach(c => { c.style.setProperty('--ease', EASE_IN_OUT); set(c, 0, 0, T_SPREAD); });
          layoutK = -1; layout = computeLayout(-1); await pause(T_SPREAD);
        }
        return;
      }
      // 1) merenggang + naik; lapisan depan diambil saat k sudah tidak tertutup (dicek tiap frame)
      layout = computeLayout(k);
      cards.forEach((c, i) => {
        c.style.setProperty('--ease', EASE_OUT);
        if (i !== k) set(c, layout[i], drift(layout[i]), T_SPREAD);
      });
      layoutK = k;
      set(cards[k], layout[k], drift(layout[k]) - LIFT, T_SPREAD);
      cards[k].classList.add('is-active');
      const t0 = performance.now();
      await waitClear(k, T_SPREAD + 1.5);           // cadangan kalau frame tertahan
      cards[k].style.zIndex = topZ;
      raised = k;
      const left = T_SPREAD - (performance.now() - t0) / 1000;
      if (left > 0) await pause(left);
      if (pending !== null && pending !== k) return;   // mouse sudah pindah: langsung lanjut
      // 2) kartu lain merapat lagi ke posisi awal, k tetap di depan & terangkat
      cards.forEach((c, i) => {
        c.style.setProperty('--ease', EASE_IN_OUT);
        set(c, 0, i === k ? -LIFT : 0, T_SPREAD);
      });
      layoutK = -1;
      await pause(T_SPREAD);
    }
    const settled = p => p < 0 ? raised === -1 && layoutK === -1 : raised === p;
    function request(k) {
      pending = k;
      if (busy) return;
      busy = true;
      (async () => {
        while (pending !== null && !settled(pending)) {
          const k = pending; pending = null; await transition(k);
        }
        pending = null; busy = false;
      })();
    }
    const live = () => deck.classList.contains('rc-live') || !deck.classList.contains('rc-ready');
    const reset = () => { if (live()) request(-1); };
    // kursor "View Details" mengikuti mouse dengan sedikit delay (lerp)
    let cx = 0, cy = 0, tx = 0, ty = 0, rafId = 0;
    function follow() {
      cx += (tx - cx) * 0.25; cy += (ty - cy) * 0.25;
      viewBtn.style.setProperty('--px', (cx - viewBtn.offsetWidth / 2).toFixed(1) + 'px');
      viewBtn.style.setProperty('--py', (cy - viewBtn.offsetHeight / 2).toFixed(1) + 'px');
      rafId = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(follow) : 0;
    }
    function cursorTo(x, y, show) {
      if (!viewBtn) return;
      if (!viewBtn.classList.contains('is-shown') && show) { cx = x; cy = y; }
      tx = x; ty = y;
      viewBtn.classList.toggle('is-shown', show);
      deck.classList.toggle('rc-cursor', show);
      if (!rafId) rafId = requestAnimationFrame(follow);
    }
    // area hover = bentuk kartu (jajar genjang miring) di posisi awalnya; kartu aktif juga di posisi naiknya
    const SKEW_X = 0.9613, SKEW_Y = 0.2756;
    const order = cards.map((_, i) => i).sort((a, b) => baseZ[b] - baseZ[a]);   // paling depan dulu
    let geo = [];
    const measure = () => { geo = cards.map(c => ({ l: c.offsetLeft, t: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight })); };
    const inside = (g, x, y, ty = 0, tx = 0) => {
      const u = (x - g.l - tx) / SKEW_X, v = y - g.t - ty - SKEW_Y * u;
      return u >= 0 && u <= g.w && v >= 0 && v <= g.h;
    };
    function hitTest(x, y) {
      if (raised >= 0) {
        const ty = parseFloat(cards[raised].style.getPropertyValue('--ty')) || 0;
        const tx = parseFloat(cards[raised].style.getPropertyValue('--tx')) || 0;
        if (inside(geo[raised], x, y, ty, tx) || inside(geo[raised], x, y)) return raised;
      }
      const k = order.find(i => inside(geo[i], x, y));
      return k === undefined ? -1 : k;
    }
    measure();
    addEventListener('resize', measure);
    deck.addEventListener('pointermove', e => {
      if (!live()) return;
      const dr = deck.getBoundingClientRect();
      const x = (e.clientX - dr.left) / ZM(), y = (e.clientY - dr.top) / ZM();
      const k = hitTest(x, y);
      cursorTo(x, y, k >= 0);
      k < 0 ? reset() : request(k);
    });
    deck.addEventListener('pointerleave', () => { cursorTo(tx, ty, false); reset(); });
  }
})();

/* Next Races: countdown (sesuai video) – saat section terlihat, angka muncul dari transparan ke putih
   sambil menghitung mundur cepat dari angka lebih besar (±+25 hari / +20 jam) lalu melambat sampai nilai asli; setelah itu live */
const countdown = (() => {
  const els = [...document.querySelectorAll('.nr-count')];
  if (!els.length) return Object.assign(() => {}, { hide() {} });
  const target = Date.now() + ((30 * 24 + 23) * 3600 + 59 * 60 + 59) * 1000;   // 30 hari 23 jam dari saat halaman dibuka
  const parts = () => {
    const ms = Math.max(0, target - Date.now());
    return { DAYS: Math.floor(ms / 864e5), HRS: Math.floor(ms / 36e5) % 24 };
  };
  const EXTRA = { DAYS: 25, HRS: 20 };                // angka awal = nilai asli + EXTRA (video: 55→30, 43→23)
  let live = 0, gen = 0;
  const pad = v => String(v).padStart(2, '0');
  els.forEach(el => {
    el.innerHTML = `<span class="cd-num">00</span><span class="cd-unit">${el.dataset.unit}</span>`;
    el.style.opacity = '0';
  });
  const nums = els.map(el => el.querySelector('.cd-num'));
  function set(v) {                                  // DOM hanya disentuh saat angkanya berubah (live tiap detik)
    els.forEach((el, i) => {
      const u = el.dataset.unit, s = pad(v[u]);
      if (nums[i].textContent === s) return;
      nums[i].textContent = s;
      el.setAttribute('aria-label', `${v[u]} ${u.toLowerCase()}`);
    });
  }
  function play() {
    const DUR = CFG.next.angka * 1000, id = ++gen; clearInterval(live);   // video: 55 → 30 dalam ±0.8s
    const end = parts();
    if (REDUCED) { set(end); els.forEach(el => el.style.opacity = '1'); return; }
    const t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3);         // cepat di awal, melambat di akhir
    (function step(now) {
      if (id !== gen) return;
      const t = Math.min(1, (now - t0) / DUR), e = ease(t);
      const v = {};
      for (const u in end) v[u] = Math.round(end[u] + EXTRA[u] * (1 - e));
      set(v);
      const f = ease(Math.min(1, (now - t0) / 350));   // video: redup (±25%) → putih penuh dalam ±0.35s, hitungan tetap jalan
      els.forEach(el => el.style.opacity = (0.25 + 0.75 * f).toFixed(3));
      if (t < 1) requestAnimationFrame(step);
      else { set(parts()); live = setInterval(() => set(parts()), 1000); }   // live
    })(t0);
  }
  play.hide = () => { gen++; clearInterval(live); els.forEach(el => el.style.opacity = '0'); };
  return play;                                       // dipanggil oleh urutan section Next Races
})();

/* Hero: kartu Closest Races – 5 sirkuit (track + nama + tanggal) via chevron;
   hover: kartu jadi teal neon dan track digambar ulang dari satu ujung sampai bentuk aslinya */
(() => {
  const card = document.querySelector('.frame-2095586576');
  if (!card) return;
  const RACES = [{"name": "Jeddah", "country": "Saudi Arabia", "date": "Apr 19", "vb": "-2 -2 167.2 131.6", "d": "M64.5 89.5L64.5 88.5L62.8 89.3L61.0 92.8L60.0 97.3L58.0 99.3L53.8 101.8L51.0 102.5L44.8 99.3L42.3 99.0L37.5 101.0L30.3 102.0L26.5 103.8L3.0 118.3L1.3 120.0L1.3 122.5L3.5 125.3L6.8 126.0L9.0 125.3L12.3 122.5L15.3 116.5L17.5 114.0L23.5 110.5L27.5 109.5L34.0 109.0L40.3 107.0L42.5 107.5L45.8 110.0L50.3 110.0L55.3 108.3L60.0 103.5L62.0 100.3L67.8 94.3L78.3 87.8L82.5 84.0L88.8 73.8L94.3 68.5L98.5 65.8L108.3 62.5L109.5 61.0L110.8 55.0L114.8 50.8L118.0 49.0L122.5 48.3L131.5 48.8L135.0 48.0L139.5 45.8L144.3 42.3L150.0 36.5L156.0 28.8L157.3 26.5L160.0 17.0L161.3 7.3L161.3 2.8L160.3 1.5L159.3 1.3L156.8 2.0L133.0 23.5L127.0 29.5L117.8 40.3L114.3 43.3L113.0 45.5L104.5 54.3L104.3 56.3L105.0 57.0L105.0 59.3L103.8 60.8L97.5 61.8L95.3 62.8L81.3 74.8L79.5 76.5L78.5 82.5L75.8 85.5L73.8 86.3L67.3 86.8L64.8 88.3"}, {"name": "Montréal", "country": "Canada", "date": "May 24", "vb": "-3 -3 168.6 112.7", "d": "M80.6 70.4C73.9 74.3 59.7 82.5 50.2 87.7C40.7 92.9 30.0 98.6 23.7 101.8C17.4 104.9 16.0 105.7 12.6 106.5C9.3 107.4 5.8 107.5 3.7 106.7C1.6 106.0 0.4 103.8 0.0 101.9C-0.4 100.1 0.1 97.1 1.2 95.6C2.3 94.1 4.5 92.9 6.5 92.8C8.5 92.7 11.3 95.1 13.2 94.9C15.2 94.6 16.8 93.0 18.1 91.2C19.4 89.4 19.5 86.1 21.0 83.9C22.5 81.8 25.1 79.5 27.1 78.4C29.2 77.3 31.4 78.6 33.4 77.4C35.4 76.1 35.8 73.7 39.0 71.0C42.3 68.3 49.4 64.1 53.1 61.2C56.8 58.3 58.8 55.0 61.4 53.4C64.0 51.9 66.4 53.2 68.5 51.9C70.7 50.6 71.9 46.9 74.2 45.5C76.5 44.1 77.8 45.6 82.2 43.5C86.5 41.4 96.3 35.6 100.3 32.8C104.2 29.9 103.6 27.7 105.9 26.3C108.2 24.9 108.6 27.4 113.9 24.4C119.3 21.3 132.3 12.0 138.1 8.1C144.0 4.2 145.9 2.5 149.1 1.1C152.4 -0.2 155.4 -0.3 157.6 0.0C159.8 0.3 161.9 1.7 162.6 3.0C163.3 4.3 162.9 6.4 161.8 7.9C160.7 9.5 161.0 8.6 156.1 12.1C151.2 15.7 140.4 23.3 132.4 29.3C124.4 35.2 113.7 43.9 108.2 47.8C102.7 51.6 101.3 50.7 99.4 52.5C97.5 54.2 98.3 56.4 96.9 58.3C95.4 60.2 93.5 61.9 90.8 63.9C88.0 65.9 87.4 66.4 80.6 70.4Z"}, {"name": "Monaco", "country": "Monaco", "date": "Jun 7", "vb": "-3 -3 179.0 83.0", "d": "M46.0 76.0C38.3 75.8 17.7 76.7 10.0 76.0C2.3 75.3 1.2 74.3 0.0 72.0C-1.2 69.7 -0.3 67.0 3.0 62.0C6.3 57.0 14.5 48.2 20.0 42.0C25.5 35.8 31.0 30.0 36.0 25.0C41.0 20.0 45.3 15.8 50.0 12.0C54.7 8.2 59.3 4.0 64.0 2.0C68.7 0.0 74.0 -0.5 78.0 0.0C82.0 0.5 85.5 2.7 88.0 5.0C90.5 7.3 90.7 11.8 93.0 14.0C95.3 16.2 99.2 18.7 102.0 18.0C104.8 17.3 107.7 11.3 110.0 10.0C112.3 8.7 114.8 8.7 116.0 10.0C117.2 11.3 118.0 15.3 117.0 18.0C116.0 20.7 109.5 23.7 110.0 26.0C110.5 28.3 116.0 30.3 120.0 32.0C124.0 33.7 128.7 34.0 134.0 36.0C139.3 38.0 146.3 41.0 152.0 44.0C157.7 47.0 164.5 51.0 168.0 54.0C171.5 57.0 173.2 59.8 173.0 62.0C172.8 64.2 170.2 66.3 167.0 67.0C163.8 67.7 157.3 65.2 154.0 66.0C150.7 66.8 150.7 71.3 147.0 72.0C143.3 72.7 137.2 70.0 132.0 70.0C126.8 70.0 120.3 72.8 116.0 72.0C111.7 71.2 109.2 65.0 106.0 65.0C102.8 65.0 100.2 71.8 97.0 72.0C93.8 72.2 90.2 66.0 87.0 66.0C83.8 66.0 81.0 70.2 78.0 72.0C75.0 73.8 71.7 77.3 69.0 77.0C66.3 76.7 64.2 70.0 62.0 70.0C59.8 70.0 58.7 76.0 56.0 77.0C53.3 78.0 53.7 76.2 46.0 76.0Z"}, {"name": "Spielberg", "country": "Austria", "date": "Jun 28", "vb": "-3 -3 143.0 98.0", "d": "M26.0 92.0C43.0 92.0 98.3 92.5 116.0 92.0C133.7 91.5 128.5 91.0 132.0 89.0C135.5 87.0 139.7 87.0 137.0 80.0C134.3 73.0 123.0 59.0 116.0 47.0C109.0 35.0 99.5 15.8 95.0 8.0C90.5 0.2 91.3 1.2 89.0 0.0C86.7 -1.2 83.2 -0.5 81.0 1.0C78.8 2.5 82.7 5.0 76.0 9.0C69.3 13.0 52.2 20.0 41.0 25.0C29.8 30.0 15.8 35.5 9.0 39.0C2.2 42.5 1.0 43.5 0.0 46.0C-1.0 48.5 0.3 51.8 3.0 54.0C5.7 56.2 11.7 58.8 16.0 59.0C20.3 59.2 24.5 54.7 29.0 55.0C33.5 55.3 39.3 58.3 43.0 61.0C46.7 63.7 50.8 68.2 51.0 71.0C51.2 73.8 47.5 77.2 44.0 78.0C40.5 78.8 35.2 75.8 30.0 76.0C24.8 76.2 17.0 77.2 13.0 79.0C9.0 80.8 5.8 84.8 6.0 87.0C6.2 89.2 10.7 91.2 14.0 92.0C17.3 92.8 9.0 92.0 26.0 92.0Z"}, {"name": "Baku", "country": "Azerbaijan", "date": "Sep 26", "vb": "-3 -3 184.0 102.0", "d": "M136.0 96.0C115.0 96.0 62.5 96.2 46.0 96.0C29.5 95.8 38.7 96.7 37.0 95.0C35.3 93.3 36.2 89.2 36.0 86.0C35.8 82.8 36.5 78.8 36.0 76.0C35.5 73.2 36.3 70.3 33.0 69.0C29.7 67.7 20.0 68.7 16.0 68.0C12.0 67.3 10.3 67.3 9.0 65.0C7.7 62.7 8.2 57.5 8.0 54.0C7.8 50.5 7.5 46.5 8.0 44.0C8.5 41.5 7.3 40.0 11.0 39.0C14.7 38.0 26.0 39.0 30.0 38.0C34.0 37.0 35.3 35.3 35.0 33.0C34.7 30.7 31.0 26.7 28.0 24.0C25.0 21.3 20.7 18.0 17.0 17.0C13.3 16.0 8.8 19.0 6.0 18.0C3.2 17.0 0.3 13.5 0.0 11.0C-0.3 8.5 1.7 4.2 4.0 3.0C6.3 1.8 10.7 4.5 14.0 4.0C17.3 3.5 19.0 0.5 24.0 0.0C29.0 -0.5 39.5 -0.5 44.0 1.0C48.5 2.5 47.7 7.5 51.0 9.0C54.3 10.5 60.8 11.0 64.0 10.0C67.2 9.0 66.5 4.0 70.0 3.0C73.5 2.0 81.7 2.5 85.0 4.0C88.3 5.5 87.0 10.3 90.0 12.0C93.0 13.7 100.0 12.0 103.0 14.0C106.0 16.0 103.8 20.0 108.0 24.0C112.2 28.0 120.7 32.3 128.0 38.0C135.3 43.7 144.7 51.3 152.0 58.0C159.3 64.7 167.7 72.8 172.0 78.0C176.3 83.2 178.0 86.0 178.0 89.0C178.0 92.0 179.0 94.8 172.0 96.0C165.0 97.2 157.0 96.0 136.0 96.0Z"}];
  const info = card.querySelector('.cr-info');
  const nameEl = card.querySelector('.cr-name'), dateEl = card.querySelector('.cr-date');
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'cr-track'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const path = document.createElementNS(NS, 'path'); svg.appendChild(path); card.appendChild(svg);
  const BOX_W = 172, BOX_H = 122, STROKE = 2;
  function draw() {                                   // garis digambar dari satu ujung sampai membentuk sirkuit utuh
    if (!REDUCED) replay(svg, 'is-drawing');
  }
  let i = 0;
  function show(n, animate) {
    i = (n + RACES.length) % RACES.length;
    const r = RACES[i];
    nameEl.textContent = r.name; dateEl.textContent = r.date;
    svg.setAttribute('viewBox', r.vb); path.setAttribute('d', r.d);
    const [, , w, h] = r.vb.split(' ').map(Number);
    const k = Math.min(BOX_W / w, BOX_H / h);          // tebal garis sama (2px) untuk semua sirkuit
    path.style.strokeWidth = (STROKE / k).toFixed(3);
    const len = path.getTotalLength();
    path.style.strokeDasharray = len.toFixed(1);
    path.style.setProperty('--len', len.toFixed(1));
    if (animate) {
      draw();
      if (!REDUCED) replay(info, 'is-swap');
    }
  }
  show(0, false);
  card.querySelector('.cr-prev')?.addEventListener('click', () => show(i - 1, true));
  card.querySelector('.cr-next')?.addEventListener('click', () => show(i + 1, true));
  card.addEventListener('pointerenter', () => { card.classList.add('is-hover'); draw(); });
  card.addEventListener('pointerleave', () => card.classList.remove('is-hover'));
})();

/* Navbar: sembunyi saat scroll ke bawah setelah hero selesai, muncul saat scroll ke atas */
(() => {
  const nav = document.querySelector('.site-nav');
  const pin = document.querySelector('.hero-pin');
  if (!nav || !pin) return;
  let lastY = scrollY;
  const heroEnd = () => pin.getBoundingClientRect().bottom + scrollY - innerHeight;
  // progres sequence hero (0–1), sama dengan perhitungan di script hero
  const heroP = () => { const r = pin.getBoundingClientRect(), t = r.height - innerHeight; return t > 0 ? clamp01(-r.top / t) : 0; };
  // feedback 24/12: selama Aero menempel di layar navbar tetap tersembunyi (logo & ikon menu menimpa 5.0G dan AERO-12)
  const aero = document.querySelector('.nerve-system');
  const aeroPinned = () => !!aero && Math.abs(aero.getBoundingClientRect().top) < 2;
  // feedback 4/12: di hero navbar dissolve saat sequence ≥ 30%; setelah itu navbar hanya muncul saat scroll ke atas
  function onScroll() {
    const y = scrollY, dy = y - lastY;
    if (nav.classList.contains('menu-open')) { lastY = y; return; }
    if (y <= heroEnd() && heroP() < CFG.hero.hilang) nav.classList.remove('is-hidden', 'nav-gone');   // awal hero: selalu tampil
    else if (y <= heroEnd()) { if (dy > 4) nav.classList.add('nav-gone'); else if (dy < -4) nav.classList.remove('nav-gone', 'is-hidden'); }
    else if (dy > 4 || aeroPinned()) nav.classList.add('is-hidden');   // scroll ke bawah: sembunyi
    else if (dy < -4) nav.classList.remove('is-hidden', 'nav-gone');   // scroll ke atas: muncul
    if (Math.abs(dy) > 4) lastY = y;
  }
  onFrame.add(onScroll);
  onScroll();
})();

/* Hero image sequence: 301 frame diputar sesuai scroll */
(() => {
  const FRAMES = 301, EXT = '.avif';                  // sequence HD (301 frame) di folder frame/
  const pin = document.querySelector('.hero-pin');
  const hero = document.querySelector('.hero-secition');
  const canvas = document.querySelector('.hero-canvas');
  if (!pin || !hero || !canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const movers = [...document.querySelectorAll('.hero-move')];
  const W = 1440, H = 900;
  let current = -1, shown = -1, lastDir = 1;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // resolusi canvas = resolusi asli frame (1280×720) setelah object-fit cover. Lebih besar dari itu tidak menambah detail
  // (frame hanya diperbesar), tapi sangat memperberat drawImage di layar retina / besar (dulu sampai 4320px lebar)
  const sizeCanvas = () => {
    const hh = hero.clientHeight || H, k = Math.min(dpr * ZM(), 1 / Math.max(W / 1280, hh / 720));
    const w = Math.round(W * k), h = Math.round(hh * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; current = shown = -1; }
  };
  sizeCanvas();

  // frame di-decode di luar main thread, hanya di sekitar posisi scroll (lihat frameLoader)
  const F = frameLoader(i => 'frame/frame_' + String(i + 1).padStart(4, '0') + EXT, FRAMES,
    { ahead: 16, behind: 6, onReady: i => { if (i === current && shown !== current) update(true); else if (shown < 0) update(true); } });

  function draw(img) {            // object-fit: cover
    const cw = canvas.width, ch = canvas.height, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(cw / iw, ch / ih);
    const w = iw * s, h = ih * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  let heroDone = false, folded = false, armed = false;   // heroDone: sequence pernah sampai akhir (tidak diputar ulang)
  function update(force) {
    if (folded && armed && !force && canvas.__fade === 0 && pin.getBoundingClientRect().bottom <= 0) return;   // hero di luar layar
    const r = pin.getBoundingClientRect();
    const total = r.height - Math.max(innerHeight, hero.getBoundingClientRect().height);
    let p = total > 0 ? clamp01(-r.top / total) : 0, fade = 1;
    if (p >= 1) heroDone = true;
    if (folded && !armed) {
      // baru dilipat & hero masih di layar (user sedang turun ke podium): tetap frame terakhir (hitam), jangan kembali
      // ke state 1. Mode "kembali dari podium" baru aktif setelah hero benar-benar keluar layar
      if (hero.getBoundingClientRect().bottom <= 0) armed = true;
      p = 1;
    }
    if (folded && armed) {
      // feedback 4/12: hero sudah jadi section biasa. Saat user kembali dari podium, frame terakhir (hitam) berganti ke
      // state 1 secara bertahap mengikuti seberapa banyak hero terlihat, bukan layar hitam lalu konten muncul tiba-tiba
      p = 0;
      const hr = hero.getBoundingClientRect(), v = clamp01(hr.bottom / Math.min(innerHeight, hr.height));
      fade = smooth(v);
    } else if (heroDone) p = 1;                       // menunggu dilipat: tahan frame terakhir (tidak lompat ke state 1)
    if (canvas.__fade !== fade) { canvas.style.opacity = fade >= 1 ? '' : fade.toFixed(3); canvas.__fade = fade; }

    const idx = Math.min(FRAMES - 1, Math.floor(p * FRAMES));
    if (idx !== current) { if (current >= 0) lastDir = idx > current ? 1 : -1; current = idx; F.want(idx, lastDir); }
    if (force || shown !== idx) {
      const f = F.get(idx);
      if (f && (force || f.i !== shown)) { draw(f.im); shown = f.i; }
    }

    // feedback 4/12: SILVER, ARROWS & Closest Races dissolve begitu sequence mencapai 30% (muncul lagi di bawah 30%);
    // setelah dilipat: muncul saat lebih dari separuh hero terlihat
    const gone = folded && armed ? fade < 0.5 : p >= CFG.hero.hilang;
    if (movers.gone !== gone) { movers.gone = gone; movers.forEach(el => el.classList.toggle('hero-gone', gone)); }
  }

  // feedback 3/12 & 4/12: begitu sequence selesai (hero menempel di bawah pin), pin hero dilipat jadi setinggi hero biasa
  // (sekali untuk seluruh kunjungan). Tanpa ini, balik ke hero dari podium harus melewati ±2 layar pin berisi frame hitam
  // (layar hitam / terasa freeze). Hero tetap di posisi layarnya: scroll (dan kunci section, bila aktif) dikoreksi.
  function fold() {
    if (folded || !heroDone || L.auto) return;
    if (pin.getBoundingClientRect().bottom > innerHeight + 1) return;
    const ref = pin.nextElementSibling || pin.parentElement, before = ref.getBoundingClientRect().top, y0 = scrollY;
    pin.classList.add('hero-done'); folded = true;
    const d = ref.getBoundingClientRect().top - before;              // negatif: konten di bawah naik (0 bila browser sudah menjangkar)
    if (L.y !== null) L.y = Math.max(0, L.y + Math.round(d));
    if (Math.abs(d) > 0.5) scrollTo({ top: scrollY + d, behavior: 'instant' });
    if (L.shift && scrollY !== y0) L.shift(scrollY - y0);
  }

  // putar ulang (panel): pin hero dibuka lagi, sequence mulai dari awal
  HERO.unfold = () => { pin.classList.remove('hero-done'); folded = armed = heroDone = false; scrollTo(0, 0); update(true); };
  onFrame.add(() => { fold(); update(); });
  addEventListener('resize', () => { sizeCanvas(); update(true); });
  F.want(0, 1); F.load(); update(true);
})();

/* Statement: pin + sequence helmet + teks (komposisi Figma) */
(() => {
  const sec = document.querySelector('.option-2');
  const stage = sec && sec.querySelector('.st-stage');
  if (!stage) return;
  const canvas = stage.querySelector('.st-canvas'), g = canvas.getContext('2d');
  const helmet = stage.querySelector('.st-helmet');
  const left = stage.querySelector('.st-left'), right = stage.querySelector('.st-right');
  const v1 = stage.querySelector('.st-v1'), v2 = stage.querySelector('.st-v2');
  const N = 180;
  // frame helmet dimuat saat section mendekat (bukan saat halaman dibuka, supaya tidak berebut dengan frame hero);
  // di-decode di luar main thread di sekitar posisi scroll (lihat frameLoader)
  let want = 0, lastFrame = -1, fdir = 1;
  const F = frameLoader(i => `helmet/frame_${String(i + 1).padStart(4, '0')}.avif`, N,
    { ahead: 14, behind: 4, onReady: i => { if (lastFrame !== want && !seen) draw(want); } });
  const fio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { fio.disconnect(); F.want(0, 1); F.load(); } }, { rootMargin: '2500px 0px' });
  fio.observe(sec);
  function draw(i) {
    if (i !== want) { fdir = i > want ? 1 : -1; want = i; F.want(i, fdir); }
    const f = F.get(i);
    if (f && f.i !== lastFrame) { g.drawImage(f.im, 0, 0, 1280, 720); lastFrame = f.i; }
  }
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  // Figma: frame 1600 tinggi, tengah frame (y 800) = tengah layar saat geser = 0
  const FRAME_H = 1600, SHIFT_FROM = 330, SHIFT_TO = -360, HELMET_W = 920;
  let cur = 0;
  // teks kiri & kanan: begitu helmet utuh (p = 0.4) scroll ditahan, teks masuk ke posisinya dulu, baru bisa lanjut scroll
  const ENTER_P = 0.4;
  cssVars(() => setVars(sec, { '--layar': CFG.statement.layar }));
  const plan = () => { const c = CFG.statement, dur = Math.max(0.3, c.total - c.tahan), end = c.tahan + dur; return { dur, end, lock: Math.max(c.tahan, end - c.awal) }; };
  INFO.statement = plan;
  let textIn = 0, played = false, entering = false, seen = false, gen = 0;
  const vDone = [false, false];
  async function enterText() {
    if (L.ff) { cur = ENTER_P; textIn = 1; played = seen = true; render(cur); return; }
    entering = true;
    const p = plan(), id = ++gen;
    // feedback 3/12 (freeze): selama teks masuk scroll dikunci ±1,5 dtk; scroll ke ATAS (kunci bersama) membatalkan kunci
    // seketika dan teks langsung utuh, supaya user bisa kembali ke section di atas tanpa tertahan
    let abort = false;
    const offUp = L.onUp(() => { abort = true; });
    await L.to(scrollY, CFG.statement.tahan * 1000, sec);                      // audit 24/12: ditahan di posisi user, tidak ditarik balik ke 0.4
    const t0 = performance.now();
    await new Promise(res => (function anim(now) {
      if (id !== gen) return res();
      const t = (now - t0) / 1000;
      if (!abort && t >= p.lock - CFG.statement.tahan) L.release(sec);   // scroll dibuka sedikit sebelum teks berhenti
      if (L.owner !== sec) cur = progress();
      textIn = abort ? 1 : inOut(Math.min(1, t / p.dur)); render(cur);
      if (textIn < 1) requestAnimationFrame(anim); else res();
    })(t0));
    offUp(); if (id !== gen) return;
    played = seen = true; entering = false;
    if (!abort) L.release(sec);
    onScroll();
  }
  function render(p) {
    const vh = stage.clientHeight;
    // feedback: setelah teks pernah masuk, scroll naik dari section bawah tidak memutar mundur wireframe & tidak
    // memudarkan teks: helmet tetap utuh di tengah, teks hanya bergeser
    if (!seen) draw(Math.round(seg(p, 0, 0.3) * (N - 1)));            // 1) titik → wireframe
    else if (lastFrame >= 0) { F.free(); lastFrame = -2; }            // wireframe tidak dipakai lagi: lepas memori frame
    const x = seen ? 1 : smooth(seg(p, 0.28, 0.4));                    // 2) wireframe → helmet Figma
    canvas.style.opacity = (1 - x).toFixed(3);
    helmet.style.opacity = x.toFixed(3);
    // 3) teks masuk dari samping ke posisinya (berbasis waktu, scroll ditahan sampai selesai); scroll ke atas → memudar
    const inT = seen ? 1 : textIn * (p >= ENTER_P ? 1 : seg(p, ENTER_P - 0.1, ENTER_P));
    const shift = SHIFT_FROM + (SHIFT_TO - SHIFT_FROM) * seg(p, 0.4, 1);
    const frameTop = vh / 2 - FRAME_H / 2 + shift;
    const lTop = frameTop + FRAME_H / 2 - left.offsetHeight / 2;          // Figma: teks kiri di tengah vertikal frame
    const rTop = frameTop + 1448 - right.offsetHeight;                     // Figma: teks kanan rata bawah di y 1448
    const { blur: BL, jarak: DX } = CFG.statement, blur = (BL * (1 - inT)).toFixed(2);
    left.style.transform = `translate3d(${(-DX * (1 - inT)).toFixed(1)}px, ${lTop.toFixed(1)}px, 0)`;
    right.style.transform = `translate3d(${(DX * (1 - inT)).toFixed(1)}px, ${rTop.toFixed(1)}px, 0)`;
    left.style.opacity = right.style.opacity = inT.toFixed(3);
    left.style.filter = right.style.filter = +blur > 0.05 ? `blur(${blur}px)` : 'none';
    // 4) "Vision & Misson" ditulis kiri → kanan, baris demi baris
    // feedback 4/12: setelah tertulis, teks tetap ada saat user scroll ke atas (tidak terhapus mundur)
    const w = [seg(p, 0.6, 0.7), seg(p, 0.7, 0.8)].map((x, i) => (vDone[i] = vDone[i] || x >= 1) ? 1 : x);
    [v1, v2].forEach((v, i) => {
      v.classList.toggle('is-done', w[i] >= 1);
      if (w[i] < 1) v.style.clipPath = `inset(-30% ${(100 * (1 - w[i])).toFixed(1)}% -30% -20%)`; else v.style.clipPath = '';
    });
  }
  function progress() {
    const r = sec.getBoundingClientRect(), total = r.height - innerHeight;
    return total > 0 ? clamp01(-r.top / total) : 1;
  }
  // feedback 4/12: tanpa smoothing kedua (lerp) di atas smooth scroll global → kecepatan sama dengan section lain
  function onScroll() {
    const r = sec.getBoundingClientRect();
    if (entering || r.bottom < -200 || r.top > innerHeight + 200) return;
    cur = progress();
    if (!played && cur >= ENTER_P) {
      if (cur < ENTER_P + 0.3) { enterText(); return; }
      played = seen = true; textIn = 1;                // datang dari bawah / melompat ke ujung section: tanpa ditarik balik
    }
    render(cur);
  }
  // sejajarkan wireframe (canvas) dengan helmet Figma: bbox wireframe di frame 1280×720 = (232,42)–(1060,668).
  // Batas piksel helmet (alpha > 60) setelah diputar −15° di kotak 924×800, relatif ke tengah layar — dihitung sekali
  // dari gambar helmet (tanpa membaca piksel saat runtime: getImageData diblokir saat dibuka dari file://)
  const HB = { x0: -437.424, x1: 462.602, y0: -345.719, y1: 336.344 };
  function alignCanvas() {
    const hb = helmet.querySelector('.st-hbox'), cx = stage.clientWidth / 2, cy = stage.clientHeight / 2;
    const hs = HELMET_W / (HB.x1 - HB.x0);                            // lebar helmet yang terlihat = 920px, tinggi ikut proporsi
    hb.style.setProperty('--hs', hs.toFixed(4));
    const hx0 = cx + HB.x0 * hs, hx1 = cx + HB.x1 * hs, hy0 = cy + HB.y0 * hs, hy1 = cy + HB.y1 * hs;
    const k = (hx1 - hx0) / 828;                                       // lebar helmet wireframe 828px di frame 1280
    stage.style.setProperty('--cv-w', (1280 * k).toFixed(1) + 'px'); stage.style.setProperty('--cv-h', (720 * k).toFixed(1) + 'px');
    stage.style.setProperty('--cv-l', ((hx0 + hx1) / 2 - 646 * k).toFixed(1) + 'px');
    stage.style.setProperty('--cv-t', ((hy0 + hy1) / 2 - cy - 355 * k).toFixed(1) + 'px');
  }
  if (REDUCED) {
    helmet.style.opacity = 1; canvas.style.opacity = 0;
    [left, right].forEach(el => el.style.opacity = 1);
    [v1, v2].forEach(el => { el.style.clipPath = 'none'; el.classList.add('is-done'); });
    return;
  }
  PLAY.statement = {                                   // mulai tepat di titik helmet utuh: teks langsung masuk
    y: () => sec.getBoundingClientRect().top + scrollY + (sec.getBoundingClientRect().height - innerHeight) * (ENTER_P + 0.01),
    reset() { gen++; entering = true; played = seen = false; textIn = 0; vDone.fill(false); want = lastFrame = -1; F.load(); cur = ENTER_P; render(cur); },
    async run() { entering = false; cur = progress(); await enterText(); },
  };
  alignCanvas();
  onFrame.add(onScroll);
  addEventListener('resize', () => { alignCanvas(); onScroll(); });
  cur = progress();
  if (cur > ENTER_P) { played = seen = true; textIn = 1; }                     // dibuka di tengah/bawah section: teks langsung tampil
  render(cur);
})();

/* Podium cards: animasi draw line sirkuit – saat entrance (berurutan) dan setiap kartu di-hover */
(() => {
  const deck = document.querySelector('.frame-2095586604');
  if (!deck) return;
  const svgs = [...deck.querySelectorAll('.track-line')];
  // tebal garis tetap 3px tanpa non-scaling-stroke (supaya dash/draw akurat): stroke dibagi skala viewBox
  const prep = () => svgs.forEach(svg => {
    const vb = svg.viewBox.baseVal, path = svg.querySelector('path');
    if (!vb || !vb.width || !svg.clientWidth) return;
    const k = Math.min(svg.clientWidth / vb.width, svg.clientHeight / vb.height);
    path.style.strokeWidth = (3 / k).toFixed(3);
    path.style.setProperty('--len', path.getTotalLength().toFixed(1));
    svg.classList.add('tl-ready');
  });
  const draw = (svg, delay = 0, dur = 1.4) => {
    if (REDUCED) return;
    svg.style.setProperty('--tl-delay', delay + 's'); svg.style.setProperty('--tl-dur', dur + 's');
    replay(svg, 'is-drawing');
  };
  prep(); addEventListener('load', prep); addEventListener('resize', prep);
  // entrance: ikut urutan & jeda kartu masuk
  let inn = false;
  const mo = new MutationObserver(() => {
    const on = deck.classList.contains('rc-play'); if (on === inn) return;
    inn = on; if (!on) return;
    const order = ['.frame-2095586505', '.frame-2095586506', '.frame-2095586507', '.frame-2095586508', '.frame-2095586509'];
    // feedback: garis tiap kartu selesai tepat saat kartunya selesai menumpuk (mulai & durasi = entrance kartu)
    order.forEach((sel, i) => { const svg = deck.querySelector(sel + ' .track-line'); if (svg) draw(svg, i * CFG.kartu.jarak, cardPlan().dur); });
  });
  mo.observe(deck, { attributes: true, attributeFilter: ['class'] });
  // hover: kartu yang jadi aktif menggambar ulang lintasannya
  svgs.forEach(svg => {
    const card = svg.closest('.frame-2095586604 > div');
    let was = false;
    new MutationObserver(() => {
      const on = card.classList.contains('is-active');
      if (on && !was) draw(svg, 0, 1.2);
      was = on;
    }).observe(card, { attributes: true, attributeFilter: ['class'] });
  });
})();

/* Next Races (100vh, tanpa pin): saat section terlihat → kartu membesar → countdown hitung mundur →
   label/JEDDAH/Length/Distance/tulisan tangan; setelah selesai, parallax aktif saat keluar section */
(() => {
  const sec = document.querySelector('.frame-2095586544');
  if (!sec) return;
  // jeda sesuai video: JEDDAH 0s, Length +0.2s, Distance +0.4s
  const step2 = [['.frame-2095586535', 0], ['.frame-2095586406', 0.2], ['.frame-2095586408', 0.4]];
  step2.forEach(([sel, d]) => { const el = sec.querySelector(sel); if (el) { el.classList.add('nr-step2'); el.style.setProperty('--sd', d + 's'); } });
  // tulisan tangan: tiap baris "ditulis" kiri → kanan, baris demi baris
  const hand = sec.querySelector('.closest-race');
  if (hand) {
    const lines = linesOf(hand);
    hand.setAttribute('aria-label', lines.join(' '));
    const HW = [[0, 0.65], [0.7, 0.45]];            // ditambah CFG.next.tulisan. video: "CLOSEST" mulai +0.5s (0.65s), "RACE" mulai +1.2s (0.45s)
    hand.innerHTML = lines.map((t, i) => { const [d, du] = HW[i] || [1.2 + i * 0.5, 0.45]; return `<span class="cr-hand" aria-hidden="true" style="--hdl:calc(var(--ht, .5s) + ${d}s);--hd:${du}s">${t}</span>`; }).join('<br>');
  }
  // parallax saat keluar section (aktif setelah semua animasi selesai): countdown & tekstur bergerak lebih lambat
  // feedback 4/12 (freeze statement → countdown): dihitung sekali per frame (bukan tiap event scroll) dan hanya saat
  // nilainya berubah; di luar layar tidak menyentuh style sama sekali
  let parLast = -1;
  const parallax = () => {
    const r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const p = Math.round(clamp01(-r.top / r.height) * 1000) / 1000;
    if (p === parLast) return;
    parLast = p; sec.style.setProperty('--nr-p', p.toFixed(3));
  };
  ['.nr-texture', '.frame-2095586508-3', '.node-152654', '.frame-2095586406', '.node-151922', '.frame-2095586408', '.node-151923',
   '.frame-2095586535', '.closest-race'].forEach(q => sec.querySelector(q)?.classList.add('nr-par'));
  const finish = () => { sec.classList.add('nr-ready', 'nr-s1', 'nr-s2', 'nr-done'); countdown(); onFrame.add(parallax); parallax(); };
  // sudah melewati section saat halaman dibuka / reduced motion → langsung tampil lengkap
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('nr-ready');
  // tanpa pin: animasi jalan begitu section terlihat (kartu membesar → countdown → konten), scroll tetap bebas
  // waktu mulai = CFG.next dalam tempo asli video, dikali tk (CSS: --tk) supaya elemen terakhir selesai tepat di total
  const plan = () => { const c = CFG.next, g = c.gerak; return fit(c.total, 0, [[0, c.besar], [c.hitung, c.angka], [c.teks + 0.4, 0.5 * g], [c.teks + 1.3, 0], [c.teks + c.tulisan, 0.65 * g], [c.teks + c.tulisan + 0.7, 0.45 * g]]); };
  INFO.next = plan;
  cssVars(() => { const c = CFG.next; setVars(sec, { '--tk': plan().tk.toFixed(4), '--grow': c.besar + 's', '--ht': c.tulisan + 's', '--fs': c.gerak }); });
  let gen = 0;
  async function run() {
    const id = ++gen, c = CFG.next, { tk, end } = plan();
    await timeline([
      [0, () => sec.classList.add('nr-s1')],           // kartu membesar
      [c.hitung, () => countdown()],                   // countdown hitung mundur
      [c.teks, () => {
        sec.classList.add('nr-s2');                    // label, JEDDAH, Length/Distance, tulisan tangan
        // angka Length & Distance di-scramble saat muncul: tiap digit acak lalu terkunci berurutan kiri → kanan
        L.scramble(sec.querySelector('.node-152662'), 0.2 * tk, 0.9 * tk);
        L.scramble(sec.querySelector('.node-152667'), 0.4 * tk, 0.9 * tk);
      }],
      [end / tk, () => { sec.classList.add('nr-done'); onFrame.add(parallax); parallax(); }],
    ], tk, () => id === gen, sleep);
  }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.55 });
  PLAY.next = { y: () => sec.getBoundingClientRect().top + scrollY, reset() { gen++; io.disconnect(); onFrame.off(parallax); countdown.hide(); snap(sec, () => sec.classList.remove('nr-s1', 'nr-s2', 'nr-done')); }, run };
  io.observe(sec);
})();

/* ===== Anatomy of Speed: scroll bebas, callout aktif mengikuti posisi scroll ===== */
(() => {
  const sec = document.querySelector('.option-3');
  if (!sec) return;
  const PATHS = {"union-9": "M337 41C337 41 337 41.0002 337 41.0005V343C337 346.314 334.314 349 331 349H27C23.6863 349 21 346.314 21 343V47C21 43.6863 23.6863 41 27 41H232.909C234.262 41 235.576 40.5422 236.637 39.7009L258.578 22.2991C259.639 21.4578 260.953 21 262.306 21H330.999C334.313 21 336.999 23.6863 336.999 27V40.9995C336.999 40.9998 336.999 41 337 41Z", "union-10": "M330.999 21H262.306C260.953 21 259.639 21.4578 258.578 22.2991L237.269 39.2C236.208 40.0412 234.894 40.499 233.54 40.499H27C23.6863 40.499 21 43.1853 21 46.499V346.499C21 349.813 23.6863 352.499 27 352.499H331C334.314 352.499 337 349.813 337 346.499V40.4995C337 40.4992 337 40.499 337 40.499C336.999 40.499 336.999 40.4988 336.999 40.4985V27C336.999 23.6863 334.313 21 330.999 21Z", "union-11": "M331 21H263.157C261.744 21 260.377 21.4986 259.295 22.4081L238.269 40.0919C237.188 41.0014 235.82 41.5 234.407 41.5H27C23.6863 41.5 21 44.1863 21 47.5V347.5C21 350.814 23.6863 353.5 27 353.5H331C334.314 353.5 337 350.814 337 347.5V27C337 23.6863 334.314 21 331 21Z", "union-12": "M330.999 21H262.306C260.953 21 259.639 21.4578 258.578 22.2991L237.269 39.2C236.208 40.0412 234.894 40.499 233.54 40.499H27C23.6863 40.499 21 43.1853 21 46.499V346.499C21 349.813 23.6863 352.499 27 352.499H331C334.314 352.499 337 349.813 337 346.499V40.4995C337 40.4992 337 40.499 337 40.499C336.999 40.499 336.999 40.4988 336.999 40.4985V27C336.999 23.6863 334.313 21 330.999 21Z"};
  // kotak abu-abu (bentuk kotak Figma, tanpa garis teal)
  Object.entries(PATHS).forEach(([cls, d]) => {
    const img = sec.querySelector('.' + cls); if (!img) return;
    const box = document.createElement('div'); box.className = 'an-box an-p an-fade ' + cls + '-box';
    box.style.cssText = `left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${img.offsetWidth}px;height:${img.offsetHeight}px;clip-path:path('${d}')`;
    // outline putih tipis mengikuti bentuk kotak (stroke 2px, separuh di dalam clip → garis 1px)
    box.innerHTML = `<svg class="an-outline" width="100%" height="100%" aria-hidden="true"><path d="${d}"/></svg>`;
    img.after(box);
  });
  // tiap callout: [garis, titik di mobil, titik di kotak, kotak, nomor, judul+deskripsi, ilustrasi, arah garis dari mobil]
  const C = [
    { hl: '.scanner', line: '.vector-16-2', car: '.ellipse-20', end: '.ellipse-19', box: '.union-9-box', num: '.node-152722', text: '.frame-2095586462-2', illu: '.mask-group-5', from: 'left' },
    { hl: '.scanner-2', line: '.vector-18-2', car: '.ellipse-23', end: '.ellipse-24', box: '.union-10-box', num: '.node-152721', text: '.frame-2095586626', illu: '.mask-group-4', from: 'right' },
    { hl: '.scanner-3', line: '.vector-15-2', car: '.ellipse-18', end: '.ellipse-17', box: '.union-11-box', num: '.node-152713', text: '.frame-2095586627', illu: '.mask-group-2', from: 'left' },
    { hl: '.scanner-4', line: '.vector-17-2', car: '.ellipse-21', end: '.ellipse-22', box: '.union-12-box', num: '.node-152714', text: '.frame-2095586462', illu: '.mask-group-3', from: 'right' }
  ].map(c => {
    const q = k => sec.querySelector(c[k]);
    const o = { line: q('line'), car: q('car'), end: q('end'), box: q('box'), num: q('num'), text: q('text'), illu: q('illu') };
    o.hlEl = q('hl');
    o.line.classList.add('an-p', 'an-line'); o.line.style.transformOrigin = c.from + ' center';
    [o.car, o.end].forEach(e => e.classList.add('an-p', 'an-dot'));
    [o.num, o.text].forEach(e => e.classList.add('an-p', 'an-fade'));
    o.illu.classList.add('an-p', 'an-illu');
    return o;
  });
  // ilustrasi dipotong mengikuti badan kartu (video: garis tidak keluar dari tepi kiri/kanan/bawah kartu)
  const clipIllu = () => C.forEach(o => {
    const pth = o.box.querySelector('path'); if (!pth) return;
    const b = pth.getBBox(), i = o.illu;
    const x0 = o.box.offsetLeft + b.x, x1 = x0 + b.width, y1 = o.box.offsetTop + b.y + b.height;
    const l = Math.max(0, x0 - i.offsetLeft + 1), r = Math.max(0, i.offsetLeft + i.offsetWidth - x1 + 1), bt = Math.max(0, i.offsetTop + i.offsetHeight - y1 + 1);
    i.style.clipPath = `inset(0 ${r}px ${bt}px ${l}px round 0 0 6px 6px)`;
  });
  if (document.readyState === 'complete') clipIllu(); else addEventListener('load', clipIllu);
  // timer tiap elemen disimpan supaya bisa dibatalkan: kalau user pindah langkah sebelum ilustrasi muncul (0,85s),
  // timer lama tidak boleh memunculkan gambar kartu yang sudah disembunyikan (bug: gambar tertinggal)
  const timers = new Map();
  const show = (el, d) => { clearTimeout(timers.get(el)); timers.set(el, setTimeout(() => { timers.delete(el); el.classList.add('an-show'); }, d * 1000)); };
  // "Speed Systems": ditulis saat section tiba (video 0–0.35s)
  handwriting(sec.querySelector('.speed-systems'), 'an-hand', [[0, .22], [.18, .3]]);
  const writeTitle = () => sec.querySelectorAll('.an-hand').forEach(h => h.classList.add('an-show'));
  // highlight tiap bagian (feedback: bentuk harus persis bagian mobil, bukan poligon Figma): siluet bagian diambil dari
  // video (cincin glow saat menyala) → gambar putih per bagian; glow = pita lembut di tepi siluet (filter SVG #hl-glow)
  // [scanner, gambar, kiri, atas, lebar, tinggi] dalam koordinat section (px)
  // feedback: potongan (masking) highlight mengikuti bentuk "Front Line" tiap Scanner di Figma (Anatomy, node 2337:574)
  const PARTS = [['.scanner', 'assets/30cecb891615.svg', 534.03, 373.77, 393.37, 194.27],
    ['.scanner-2', 'assets/dc64f4aa495b.svg', 500.23, 1024.53, 217.45, 752.98],
    ['.scanner-3', 'assets/804e6472ef8e.svg', 821.07, 1356.6, 136.92, 403.48],
    ['.scanner-4', 'assets/2ab3a814458f.svg', 533.91, 1868.5, 384.59, 193.94]];
  const PAD = 80;
  function buildHighlights() {
    PARTS.forEach(([q, n, l, t, w, h]) => {
      const sc = sec.querySelector(q); if (!sc || sc.querySelector('.hl-fx')) return;
      const part = document.createElement('img'); part.className = 'an-part'; part.alt = ''; part.src = n;
      part.style.cssText = `left:${(l - sc.offsetLeft).toFixed(1)}px;top:${(t - sc.offsetTop).toFixed(1)}px;width:${w}px;height:${h}px`;
      sc.appendChild(part);
      // 2 lapis: glow dasar (utuh) + glow sorotan yang berputar (mask conic)
      ['hl-fx hl-glow', 'hl-fx hl-glow hl-spot'].forEach(cls => {
        const layer = document.createElement('div'); layer.className = cls; layer.setAttribute('aria-hidden', 'true');
        const c = part.cloneNode(); c.className = ''; c.style.opacity = '1';
        // lapisan glow diperlebar PAD px ke segala arah: mask & filter memotong di kotak lapisan → glow luar tidak terpotong kotak
        c.style.left = (parseFloat(part.style.left) + PAD) + 'px'; c.style.top = (parseFloat(part.style.top) + PAD) + 'px';
        layer.appendChild(c);
        sc.appendChild(layer);
      });
    });
  }
  if (document.readyState === 'complete') buildHighlights(); else addEventListener('load', buildHighlights);
  // putar sorotan glow (±4,5 detik per putaran) selama ada bagian yang disorot – lewat JS supaya jalan di semua browser
  // (loop hanya jalan selama ada bagian yang disorot)
  let lit = null, spinRaf = 0;
  function spin(now) {
    if (!lit) { spinRaf = 0; return; }
    lit.querySelectorAll('.hl-spot').forEach(el => el.style.setProperty('--hl-a', ((now / (CFG.anatomy.putar * 1000) * 360) % 360).toFixed(1) + 'deg'));
    spinRaf = requestAnimationFrame(spin);
  }
  function playCallout(c) {                            // timing dari video
    if (lit && lit !== c.hlEl) lit.classList.remove('an-hl');          // highlight sebelumnya padam
    if (c.hlEl) { replay(c.hlEl, 'an-hl'); lit = c.hlEl; }
    if (lit && !spinRaf) spinRaf = requestAnimationFrame(spin);
    const t = CFG.anatomy;
    show(c.car, 0); show(c.line, t.garis); show(c.end, t.garis + 0.37 * t.gerak);
    show(c.box, t.kotak); show(c.num, t.kotak + 0.05); show(c.text, t.teks); show(c.illu, t.gambar);
  }
  const hideCallout = c => ['car', 'line', 'end', 'box', 'num', 'text', 'illu'].forEach(k => { if (!c[k]) return; clearTimeout(timers.get(c[k])); timers.delete(c[k]); c[k].classList.remove('an-show'); });
  cssVars(() => { const c = CFG.anatomy; setVars(sec, { '--card': c.mobil + 's', '--fs': c.gerak, '--ez': EASES[c.ease] }); });
  INFO.anatomy = () => { const c = CFG.anatomy; return { end: c.mobil + Math.max(c.gambar + 0.8 + 1.3 * c.gerak, c.teks + 0.7 * c.gerak) }; };
  const finish = () => { writeTitle(); sec.classList.add('an-ready', 'an-car'); C.forEach(c => Object.entries(c).forEach(([k, e]) => e && e.classList && k !== 'hlEl' && e.classList.add('an-show'))); };
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('an-ready');
  // feedback 24/12: tanpa step per scroll & tanpa kunci. Callout yang kotaknya paling dekat ke tengah layar aktif (satu
  // sekaligus), dua arah; di luar section semuanya padam (dan sorotan berhenti berputar)
  let idx = -1, intro = false, ready = false, it = 0;
  const offAll = () => { if (lit) lit.classList.remove('an-hl'); lit = null; };
  const activate = i => {
    if (i === idx) return;
    offAll(); if (idx >= 0) hideCallout(C[idx]);
    idx = i; if (i >= 0) playCallout(C[i]);
  };
  function update() {
    const r = sec.getBoundingClientRect(), vh = innerHeight;
    if (!intro) {                                      // pertama kali: judul ditulis, mobil naik; callout setelah mobil sampai
      if (r.top > vh * 0.6) return;
      intro = true; writeTitle(); sec.classList.add('an-car');
      it = setTimeout(() => { ready = true; update(); }, L.ff ? 0 : CFG.anatomy.mobil * 1000);
    }
    if (!ready) return;
    if (r.top > vh * 0.35 || r.bottom < vh * 0.15) return activate(-1);
    const dist = C.map(c => { const b = c.box.getBoundingClientRect(); return Math.abs(b.top + b.height / 2 - vh / 2); });
    const near = dist.indexOf(Math.min(...dist));
    if (idx < 0 || dist[idx] - dist[near] > vh * 0.08) activate(near);   // selisih kecil: tidak bolak-balik di perbatasan
  }
  PLAY.anatomy = {
    y: () => sec.getBoundingClientRect().top + scrollY,
    reset() { clearTimeout(it); activate(-1); intro = true; ready = false; snap(sec, () => { sec.classList.remove('an-car'); sec.querySelectorAll('.an-hand').forEach(h => h.classList.remove('an-show')); }); },
    async run() { intro = false; update(); await sleep(INFO.anatomy().end); },
  };
  onFrame.add(update); addEventListener('resize', update);
  update();
})();

/* ===== Teams Line Up: otomatis saat tiba (sesuai video) ===== */
(() => {
  const sec = document.querySelector('.frame-2095586364');
  if (!sec) return;
  const $ = q => sec.querySelector(q);
  const title = $('.teams-line-up'), our = $('.our-drivers');
  const george = $('.frame-2095586360'), kimi = $('.frame-2095586359');
  const gName = $('.george-rusell'), kName = $('.kimi-antonelli');
  const gSign = $('.vector-201'), kSign = $('.subtract-2');
  const gPts = $('.frame-2095586390'), kPts = $('.frame-2095586389');
  // "Our Drivers": tiap baris ditulis kiri → kanan
  const hands = handwriting(our, 'tl-hand', [[.45, .2], [.65, .3]]);
  // feedback 3/12: kaca (backdrop blur) harus muncul bersamaan dengan kartu. filter blur di pembungkus kartu mematikan
  // backdrop-filter kaca sampai filter selesai (kotak dulu, blur menyusul = glitch) → blur hanya di foto, kaca cukup fade
  const gGlass = george && george.querySelector('.union-13'), kGlass = kimi && kimi.querySelector('.union-14');
  const gPhoto = george && george.querySelector('.frame-2095586351'), kPhoto = kimi && kimi.querySelector('.frame-2095586350');
  [title, gPhoto, kPhoto].forEach(e => e && e.classList.add('tl-p', 'tl-blur'));
  [gGlass, kGlass].forEach(e => e && e.classList.add('tl-p'));
  [gName, kName].forEach(e => e && e.classList.add('tl-p', 'tl-up'));
  [gPts, kPts].forEach(e => e && e.classList.add('tl-p', 'tl-blur'));            // video: poin muncul dari blur sambil scramble
  [gSign, kSign].forEach(e => e && e.classList.add('tl-sign'));
  const at = (el, d, extra) => { if (!el) return; el.style.setProperty('--d', d + 's'); if (extra) el.style.setProperty('--sd', extra + 's'); el.classList.add('tl-show'); };
  // waktu isi di bawah ditulis dalam tempo asli
  // video (3,6 detik), lalu dikali tk (CSS: --tk)
  const plan = () => {
    const c = CFG.teams, g = c.gerak, k = c.pembalap, j = c.selisih;
    const p = fit(c.total, c.geser, [[0.15, 0.8 * g], [0.65, 0.3 * g], [k + c.ttd, 0.6 * g], [k + 1.35, 0.8 * g], [k + c.ttd + 0.55, 0.65 * g], [k + 1.9 + j, 0.8 * g], [k + 1.9 + j, 0]]);
    p.lock = Math.max(c.geser + k * p.tk, p.end - c.awal); return p;
  };
  INFO.teams = plan;
  let tk = 1;
  cssVars(() => { const c = CFG.teams; tk = plan().tk; setVars(sec, { '--tk': tk.toFixed(4), '--fs': c.gerak, '--ez': EASES[c.ease] }); });
  const arrive = () => { sec.classList.add('tl-in'); at(title, 0.15); hands.forEach(h => h.classList.add('tl-show')); };
  const drivers = () => {                              // timing dari video (George dulu, lalu Kimi)
    const { selisih: j, ttd } = CFG.teams;
    at(gGlass, 0); at(gPhoto, 0); at(kGlass, j); at(kPhoto, j);   // video (0 = scroll): kaca + foto dari blur ±0.5s
    at(gSign, ttd, 0.6);                               // tanda tangan George
    at(gPts, 1.2); L.scramble(gPts && gPts.querySelector('h1'), 1.2 * tk, 0.5 * tk); at(gName, 1.35);
    at(kPts, 1.3); L.scramble(kPts && kPts.querySelector('h1'), 1.3 * tk, 0.7 * tk);
    at(kSign, ttd + 0.55, 0.65); at(kName, 1.9 + j);             // Kimi selesai ±2.0s
  };
  // parallax setelah animasi muncul selesai: tiap lapis bergerak dengan kecepatan berbeda saat discroll
  // (latar helmet lebih lambat, judul sedikit, George lebih cepat, Kimi paling cepat); 0 = posisi terkunci
  // (feedback: gambar latar helmet tanpa parallax)
  const PAR = [['.teams-line-up', 0.12], ['.our-drivers', 0.12],
    ['.frame-2095586360', 0.32], ['.george-rusell', 0.32], ['.vector-201', 0.32], ['.frame-2095586390', 0.32],
    ['.frame-2095586359', 0.48], ['.subtract-2', 0.48], ['.frame-2095586389', 0.48]];
  PAR.forEach(([q, k]) => sec.querySelectorAll(q).forEach(e => { e.classList.add('tl-par'); e.style.setProperty('--k', k); }));
  let parUpd = null;
  const parallax = () => {
    if (parUpd) onFrame.off(parUpd);
    const r0 = () => -240 * ZM();                     // posisi terkunci: tepi atas section 240px (desain) di atas layar
    const upd = () => {                                // di luar layar tidak menyentuh style
      const r = sec.getBoundingClientRect();
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
      sec.style.setProperty('--tl-d', ((r0() - r.top)).toFixed(1));
    };
    sec.classList.add('tl-par-on'); upd();
    onFrame.add(parUpd = upd);
  };
  const finish = () => { sec.classList.add('tl-ready'); arrive(); drivers(); parallax(); };
  if (REDUCED) { sec.classList.add('tl-ready'); arrive(); drivers(); return; }
  if (sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('tl-ready');
  let gen = 0;
  const y = () => sec.getBoundingClientRect().top + scrollY + 240 * ZM();
  async function run() {
    const id = ++gen, c = CFG.teams, p = plan();
    await L.to(y(), c.geser * 1000, sec);              // masuk: section terkunci
    if (id !== gen) return;
    await timeline([
      [0, arrive],                                     // video 17.0s: latar, judul, "Our Drivers"
      [c.pembalap, drivers],                           // video 17.9s: langsung lanjut tanpa scroll
      [(p.lock - p.base) / p.tk, () => { parallax(); L.release(sec); }],   // parallax aktif begitu scroll dibuka
    ], p.tk, () => id === gen, L.wait);
  }
  PLAY.teams = { y, from: 0.5, run, reset() { gen++; if (parUpd) onFrame.off(parUpd);
    snap(sec, () => { sec.classList.add('tl-ready'); sec.classList.remove('tl-in', 'tl-par-on'); sec.querySelectorAll('.tl-show').forEach(e => e.classList.remove('tl-show')); }); } };
  L.reached(sec).then(run);
})();

/* ===== Section sticky dengan n langkah yang mengikuti posisi scroll (Steering 5 fitur, Aero 5 nilai) =====
   pertama kali datang dari atas (tepi atas pin <= enterAt layar) → intro() terkunci, lalu kunci dilepas; datang dari bawah atau
   melompat ke tengah (tarik scrollbar) → skip() tanpa intro. intro() yang mengembalikan false = batal, kembali ke atas */
const stickySteps = ({ sec, n, get, set, enterAt, intro, skip, cancel }) => {
  const pin = sec.parentElement;
  const travel = () => pin.getBoundingClientRect().height - sec.getBoundingClientRect().height;
  let started = false, ready = false, lastY = scrollY, dirY = 1, fromBelow = 0.5;   // fromBelow 0: baru dibatalkan, bukan datang dari bawah
  const S = {
    top: () => pin.getBoundingClientRect().top + scrollY,
    ready: () => { ready = true; },
    goTo(k) {                                          // klik: geser ke tengah rentang langkah itu
      if (!ready || k === get()) return;
      if (travel() <= 10) return set(k);
      L.to(S.top() + travel() * (k + 0.5) / n, 600).then(ok => { if (ok) L.release(); });
    },
    start: () => addEventListener('scroll', onScroll, { passive: true }),
    replay() { removeEventListener('scroll', onScroll); ready = false; return run(); },
    hold() { started = true; ready = false; },         // selama direset (panel): posisi scroll tidak mengubah langkah
  };
  function update() {
    const t = travel(); if (!ready || t <= 10) return;
    const p = clamp01(-pin.getBoundingClientRect().top / t) * n, c = get();
    if (p > c - 0.06 && p < c + 1.06) return;          // toleransi kecil: tidak bolak-balik di perbatasan
    set(Math.min(n - 1, Math.floor(p)));
  }
  onFrame.add(update);
  async function run() {
    started = true;
    if (await intro(S) === false) {
      fromBelow = 0; cancel(); await L.to(Math.max(0, S.top() - innerHeight * 0.75), 700); L.release(); started = false; S.start(); return;
    }
    ready = true; L.release(sec); update();
  }
  function onScroll() {
    const y = scrollY; if (y !== lastY) dirY = y > lastY ? 1 : -1; lastY = y;
    if (started || L.y !== null) return;
    const r = pin.getBoundingClientRect();
    if (dirY > 0 && r.top <= innerHeight * enterAt && r.top > -innerHeight * 0.5) run();
    else if (r.bottom > 0 && r.top < (dirY < 0 ? innerHeight * fromBelow : 0)) { started = ready = true; skip(); update(); }
    if (started) removeEventListener('scroll', onScroll);
  }
  return S;
};

/* ===== Steering Systems: intro kokpit (cincin 0→100% otomatis, terkunci), lalu 5 fitur mengikuti posisi scroll (sticky) ===== */
(() => {
  const sec = document.querySelector('.option-4');
  if (!sec) return;
  const $ = q => sec.querySelector(q);
  const FEAT = [
    ['Overtake Button (Button [OT])', 'The adrenaline switch boosts the hybrid engine’s power, giving extra energy for swift maneuvers and confident overtaking during competition.'],
    ['Differential Dials (Rotary Switches)', 'Cornering calibration thumbwheels let drivers adjust power between rear wheels, customizing stability during turns.'],
    ['Brake Balance Toggle (BBAL ±)', 'Stopping power distribution adjusts front or rear brake grip, preventing lockups during high speed to tight chicane transitions.'],
    ['Central LED Display (PU508 Screen)', 'The digital dashboard shows live telemetry, gear shifts, lap time deltas, and engine temperatures in the driver’s view.'],
    ['Engine Mode Dial (RT Switch)', 'The strategy dial switches engine maps for qualifying, race, or energy saving modes, tuning power delivery to the moment.']
  ];
  // sementara (belum ada image sequence putaran setir): sudut setir per fitur
  // kemiringan setir per fitur (diukur dari video; aset setir tunggal, tanpa image sequence)
  // ukuran dari video (diukur per piksel, 1440×900): state 1 setir ±874×519 berpusat (720, 468) → kotak dasar 674×400 di
  // (383, 128) digeser 140px & skala 1.2967; state 2 kembali ke kotak dasar (720, 328) lalu miring per fitur
  const WHEEL = 'translateY(var(--swy, 140px)) scale(calc(1.2967 * var(--swk, 1))) rotate(0deg)';
  // state 2: skala & posisi dari fitPose() supaya setir yang miring tidak pernah menyentuh garis progres
  const POSE = [-27, -8, 2, 12, 18].map(a => `translateY(var(--sw2y, 0px)) scale(var(--sw2s, 1)) rotate(${a}deg)`);
  const COCKPIT = 'assets/7c79d5f20fa9.avif';   // aset State 1 (Figma sizing guide Steering): kokpit 1440×900, setir di foto pas dengan setir overlay
  const wheel = $('[class^="magnific-generate-gambar-setirnya"]'); wheel.classList.add('sw-wheel');
  wheel.src = 'assets/2f72531108af.avif';   // aset setir baru (transparan)
  const ref = $('.overtake-button-button-ot'), rcs = getComputedStyle(ref);
  // judul 5 fitur dalam satu baris (carousel)
  const track = document.createElement('div'); track.className = 'sw-track sw-fade';
  FEAT.forEach(([t]) => { const h = document.createElement('h1'); h.textContent = t;
    h.style.cssText = `font:${rcs.fontWeight} ${rcs.fontSize}/${rcs.lineHeight} ${rcs.fontFamily};text-transform:${rcs.textTransform};letter-spacing:${rcs.letterSpacing}`; track.appendChild(h); });
  ref.before(track);
  const titles = [...track.children];
  const segs = [...$('.frame-2095586563').children], thumbs = [...$('.frame-2095586483').children];
  const bar = document.createElement('div'); bar.className = 'sw-progress'; $('.frame-2095586563').appendChild(bar);
  const desc = $('[class^="the-adrenaline-switch"]'), num = $('.node-152815');
  [desc, num].forEach(e => e.classList.add('sw-swap'));
  const hands = handwriting($('.steering-systems'), 'sw-hand', [[0, .35], [.3, .4]]);
  const ui = [track, $('.frame-2095586563'), $('.frame-2095586569'), num];
  ui.forEach(e => e.classList.add('sw-fade'));
  // intro: latar kokpit (sementara: setir yang sama di-blur), cincin progres, "Scroll now", (0%)
  const cock = document.createElement('div'); cock.className = 'sw-cockpit'; cock.innerHTML = `<img src="${COCKPIT}" alt="">`; sec.prepend(cock);
  const NS = 'http://www.w3.org/2000/svg', ring = document.createElementNS(NS, 'svg');
  ring.setAttribute('class', 'sw-ring'); ring.setAttribute('viewBox', '0 0 900 900');   // video: jari-jari ±418px, pusat (720, 448)
  let ticks = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ticks += `<line data-a="${i * 30}" x1="${(450 + Math.sin(a) * 375).toFixed(1)}" y1="${(450 - Math.cos(a) * 375).toFixed(1)}" x2="${(450 + Math.sin(a) * 353).toFixed(1)}" y2="${(450 - Math.cos(a) * 353).toFixed(1)}"/>`; }
  ring.innerHTML = `<circle class="sw-ring-bg" cx="450" cy="450" r="418"/><circle class="sw-ring-fg" cx="450" cy="450" r="418" pathLength="1" transform="rotate(-90 450 450)"/>${ticks}`;
  const fg = ring.querySelector('.sw-ring-fg'), tickEls = [...ring.querySelectorAll('line')];   // 8 garis tiap 45°, ±28px memotong lingkaran
  sec.appendChild(ring);
  const hint = document.createElement('div'); hint.className = 'sw-label sw-hint'; hint.textContent = 'Scroll now';
  const pct = document.createElement('div'); pct.className = 'sw-label sw-pct'; pct.textContent = '(0%)';
  sec.append(hint, pct);
  // urutan: geser → cincin → jeda 0,35 → kokpit memudar → setir berputar (S) → judul/garis/thumbnail/teks → tulisan tangan
  const plan = () => {
    const c = CFG.steering, g = c.gerak, S = c.cincin + 0.35 + c.kokpit;
    const p = fit(c.total, c.geser, [[S, c.putar], [S + 0.25 + 3 * c.jarak, 0.7 * g], [S + 0.7, 0.4 * g]]);
    p.S = S; p.lock = Math.max(c.geser + (S + 0.4) * p.tk, p.end - c.awal); return p;
  };
  INFO.steering = plan;
  cssVars(() => { const c = CFG.steering; setVars(sec, { '--fs': c.gerak, '--ez': EASES[c.ease] }); setVars(sec.parentElement, { '--layar': c.layar }); });
  let cur = -1;
  function setFeature(i, first) {
    cur = i;
    const t = titles[i];
    track.style.transform = `translateX(${(170 - t.offsetLeft).toFixed(1)}px)`;   // video: judul aktif rata kiri di x ±170, sebelumnya terlihat di kiri
    titles.forEach((h, k) => h.classList.toggle('is-on', k === i));
    segs.forEach((g, k) => g.classList.toggle('is-on', k === i));
    bar.style.width = (i / (FEAT.length - 1) * 100).toFixed(2) + '%';
    thumbs.forEach((g, k) => g.classList.toggle('is-on', k === i));
    if (!sec.classList.contains('sw-intro')) wheel.style.transform = POSE[i];   // saat intro: setir tetap zoom (kelas sw-intro)
    const swap = () => { desc.textContent = FEAT[i][1]; num.textContent = `(0${i + 1})`; };
    if (first) swap();
    else { [desc, num].forEach(e => e.classList.add('is-out')); setTimeout(() => { swap(); [desc, num].forEach(e => e.classList.remove('is-out')); }, 350); }
  }
  // menu: klik / Enter pada thumbnail → fitur itu (aktif setelah intro selesai)
  // komposisi state 2 (feedback 24/12): garis progres & judul mengikuti tinggi layar, dulu setir tetap 674×400 di y 328 →
  // menabrak garis. Tinggi setir pada kemiringan terbesar (−27°) = 535px (diukur dari piksel aset, ±267 dari pusat).
  // Setir diskalakan & dipusatkan di antara 9% tinggi layar (tulisan tangan hanya menimpa tepi atas setir) dan 28px di atas garis
  const fitPose = () => {
    const H = sec.offsetHeight, y0 = H * 0.09, y1 = H * 0.66667 - 28;
    sec.style.setProperty('--sw2s', Math.min(1, (y1 - y0) / 535).toFixed(4));
    sec.style.setProperty('--sw2y', ((y0 + y1) / 2 - 328).toFixed(1) + 'px');
  };
  fitPose(); addEventListener('resize', fitPose);
  const steps = stickySteps({ sec, n: FEAT.length, get: () => cur, set: setFeature, enterAt: 0.6, intro: playIntro, skip: showFeatures });
  thumbs.forEach((g, k) => asButton(g, () => steps.goTo(k), FEAT[k][0]));
  const finish = () => { steps.ready(); sec.classList.remove('sw-intro'); ui.forEach(e => e.classList.remove('sw-hidden')); hands.forEach(h => h.classList.add('is-in')); setFeature(0, true); };
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('sw-intro'); ui.forEach(e => e.classList.add('sw-hidden'));
  setFeature(0, true); track.style.transform += ' translateX(160px)';
  // feedback 3/12: cincin kokpit bukan scroll animation lagi. Begitu user tiba, cincin terisi 0→100% sendiri selama 3 detik
  // (feedback 4/12: 2 detik; scroll tetap terkunci), lalu lanjut ke fitur steering (pinned)
  const renderRing = p => { fg.style.strokeDashoffset = (1 - p).toFixed(4); tickEls.forEach(t => t.classList.toggle('is-on', p > 0 && +t.dataset.a <= p * 360 + 0.5)); pct.textContent = `(${Math.round(p * 100)}%)`; };
  const fillRing = (ms, ok) => new Promise(res => {
    const render = renderRing;
    if (L.ff || L.up()) { render(1); return res(); }
    const DUR = ms, t0 = performance.now(), ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    hint.classList.add('is-gone');
    let up = false; const off = L.onUp(() => { up = true; });     // scroll ke atas: cincin langsung penuh
    (function tick(now) { if (!ok()) { off(); return res(); } const t = up ? 1 : Math.min(1, (now - t0) / DUR); render(ease(t)); if (t < 1) requestAnimationFrame(tick); else { off(); res(); } })(t0);
  });
  // cincin + label dalam bingkai 900px yang diskalakan agar muat tinggi section (layar besar: dulu terpotong atas/bawah)
  const ringWrap = document.createElement('div'); ringWrap.className = 'sw-ringwrap'; sec.appendChild(ringWrap); ringWrap.append(ring, hint, pct);
  // seluruh komposisi state 1 (cincin, setir, kokpit) diskalakan k dari pusat section → layar pendek (mis. 1920×1080 = tinggi
  // 810px desain) tetap sama seperti video: setir 18px·k di bawah pusat cincin, lebar 874px·k
  const fitRing = () => {
    const H = sec.offsetHeight, k = Math.min(1, H / 900), yc = H / 2 + 18 * k;
    sec.style.setProperty('--swk', k.toFixed(4));
    sec.style.setProperty('--swy', (yc - 328).toFixed(1) + 'px');      // pusat kotak dasar setir di y 328
    sec.style.setProperty('--scy', (yc - 450).toFixed(1) + 'px');      // pusat setir di foto kokpit di y 450
  };
  fitRing(); addEventListener('resize', fitRing);
  // alur (video): masuk & terkunci → cincin 0→100% (3 dtk) → cincin hilang → kokpit blur & memudar (setir diam) → setir naik ke
  // tengah (ukuran sama, tanpa putar) → setir miring ke pose fitur 01 + judul/konten → kunci dilepas, fitur mengikuti posisi scroll
  let gen = 0;
  async function playIntro() {
    const id = ++gen, ok = () => id === gen, c = CFG.steering, p = plan(), { tk, S } = p, R = c.cincin;
    sec.style.setProperty('--tk', tk.toFixed(4));
    await L.to(steps.top(), c.geser * 1000, sec);              // masuk: terkunci, tampilan kokpit
    await fillRing(R * tk * 1000, ok); if (!ok()) return;      // cincin 0% → 100% (otomatis)
    const t = S - R;                                           // dihitung sejak cincin penuh
    await timeline([
      [0, () => sec.classList.add('sw-out')],                  // video 2.6s: cincin & label hilang
      [0.35, () => {
        sec.classList.remove('sw-intro');                      // video 2.8–3.4s: kokpit blur + memudar
        sec.querySelector('.sw-cockpit').style.opacity = '0';
        wheel.style.transform = WHEEL;                         // video 2.6–4.2s: setir diam di posisi intro selama kokpit hilang
      }],
      [t, () => {
        wheel.style.transition = `transform ${c.putar}s cubic-bezier(.45, 0, .25, 1)`;
        wheel.style.transform = POSE[0];                       // video 4.2–4.7s: setir miring ke pose fitur 01 (ukuran tetap)
      }],
      [t + 0.25, () => { setFeature(0, true); ui.forEach((e, k) => setTimeout(() => { if (ok()) e.classList.remove('sw-hidden'); }, k * c.jarak * tk * 1000)); }],   // video 4.5s: judul, garis, thumbnail, teks
      [t + 0.4, () => hands.forEach(h => h.classList.add('is-in'))],   // video 4.6s: "Steering Systems" ditulis
      [(p.lock - p.base) / tk - R, () => { wheel.style.transition = ''; sec.style.removeProperty('--tk'); }],   // scroll dibuka
    ], tk, ok, L.wait);
  }
  function showFeatures() {                                    // belum pernah masuk, datang dari bawah: tanpa intro
    sec.classList.add('sw-out'); sec.classList.remove('sw-intro'); sec.querySelector('.sw-cockpit').style.opacity = '0';
    hands.forEach(h => h.classList.add('is-in')); ui.forEach(e => e.classList.remove('sw-hidden'));
    setFeature(FEAT.length - 1, true);
  }
  PLAY.steering = { y: steps.top, from: 0.5, run: steps.replay, reset() { gen++; steps.hold(); snap(sec, () => {
    sec.classList.remove('sw-out'); sec.classList.add('sw-intro'); sec.querySelector('.sw-cockpit').style.opacity = '';
    wheel.style.transition = wheel.style.transform = ''; hint.classList.remove('is-gone'); renderRing(0);
    ui.forEach(e => e.classList.add('sw-hidden')); hands.forEach(h => h.classList.remove('is-in'));
    setFeature(0, true); track.style.transform += ' translateX(160px)'; }); } };
  steps.start();
})();

/* ===== Image sequence berulang (Aero: aero/, footer: footer/) — canvas menggantikan <img>, frame dimuat saat section
   mendekat, diputar terus selama terlihat. xfade > 0: akhir sequence di-crossfade ke awal supaya loop tanpa loncatan ===== */
const loopSequence = (img, dir, n, { fps = 24, xfade = 0 } = {}) => {
  // resolusi canvas = frame HD 1920×1080 (ukuran tampil tetap dari CSS)
  const c = document.createElement('canvas'); c.className = img.className; c.width = 1920; c.height = 1080;
  c.setAttribute('aria-hidden', 'true'); img.after(c); c.style.visibility = 'hidden';
  const g = c.getContext('2d');
  let on = false, raf = 0, t0 = 0, want = 0, shown = -1, first = true;
  // frame di-decode di luar main thread, ±0,5 dtk ke depan dari frame yang diputar (+ frame awal untuk crossfade loop)
  const F = frameLoader(i => `${dir}/frame_${String(i + 1).padStart(4, '0')}.avif`, n, { ahead: 12, behind: 2,
    onReady: i => { if (first && i === want) { draw(want); } else if (!on && i === want) draw(want); } });
  const span = n - xfade;                                     // panjang loop setelah crossfade
  const blendOf = i => i - (n - xfade);                       // frame ujung → campur dengan frame awal
  function draw(i) {
    const f = F.get(i); if (!f || f.i === shown) return;        // frame (atau penggantinya) sudah tampil: tidak digambar ulang
    g.globalAlpha = 1; g.drawImage(f.im, 0, 0, c.width, c.height);
    const k = blendOf(f.i);
    if (xfade && k >= 0) { const b = F.get(k); if (b && b.i === k) { g.globalAlpha = (k + 1) / (xfade + 1); g.drawImage(b.im, 0, 0, c.width, c.height); } }
    shown = f.i;
    if (first) { first = false; c.style.visibility = ''; img.style.visibility = 'hidden'; }
  }
  const frameAt = t => { const f = Math.floor((t - t0) / 1000 * fps); return f < n ? f : xfade + (f - n) % span; };
  function tick(t) {
    if (!on) return;
    const i = frameAt(t);
    if (i !== want) {
      want = i;
      const cs = [i], k = blendOf(i);
      if (xfade && (k >= 0 || blendOf(i + 12) >= 0)) cs.push(Math.max(0, k));   // frame awal untuk crossfade
      if (i + 12 >= n) cs.push(xfade);                                          // titik kembali loop
      F.want(cs, 1);
    }
    if (want !== shown) draw(want);                           // gambar hanya saat frame berganti (24 fps), bukan tiap refresh layar
    raf = requestAnimationFrame(tick);
  }
  const load = () => F.load();
  const play = () => { if (on) return; load(); on = true; t0 = performance.now(); want = -1; raf = requestAnimationFrame(tick); };
  const restart = () => { t0 = performance.now(); };          // putar ulang dari frame awal (tetap berjalan)
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load()), { rootMargin: '1500px 0px' }).observe(img);
  let vis = false;                                           // putar otomatis hanya selama terlihat (frame tidak dimuat saat halaman dibuka)
  new IntersectionObserver(es => es.forEach(e => {
    vis = e.isIntersecting;
    if (vis) { c.dataset.auto && play(); } else { stop(); F.want([want < 0 ? 0 : want], 1); }
  }), { rootMargin: '200px 0px' }).observe(img.parentElement);
  F.want([0], 1);
  // frame(i): tampilkan frame tertentu (mode scrub, tanpa putar otomatis)
  return { canvas: c, play: () => { c.dataset.auto = 1; if (vis) play(); }, stop, load, restart, frame: i => { want = Math.max(0, Math.min(n - 1, i)); F.want([want], 1); draw(want); } };
};

/* ===== Aero-12: masuk → mobil mengecil ke posisinya → judul → tulisan tangan → gauge → 5 nilai mengikuti posisi scroll (sticky) ===== */
(() => {
  const sec = document.querySelector('.nerve-system');
  if (!sec) return;
  const $ = q => sec.querySelector(q);
  const DATA = [
    ['.node-152825', 'Peak lateral load through fast corners, held in place by the downforce the car creates.'],
    ['.node-152826', 'Thirty seconds of airflow tracked per run, mapping every wing and floor adjustment.'],
    ['.node-152827', 'The W15’s floor and wings create downforce, pressing the chassis down.'],
    ['.node-152828', 'Kilometres of tunnel running behind each aero update before it reaches the track.'],
    ['.node-152829', 'Share of total grip generated by airflow rather than the tyres alone.']
  ];
  const seq = loopSequence($('img[class^="magnific-tambahkan-pattern-aerodynamic"]'), 'aero', 240, { fps: 24, xfade: 36 });
  seq.canvas.classList.add('ae-car');
  // sequence + gradient pembaur = satu aset: dibungkus satu kotak, ikut mengecil ke pojok kanan bawah bersama-sama
  const car = document.createElement('div'); car.className = 'ae-asset';
  seq.canvas.before(car); car.append(seq.canvas); const grad = $('.rectangle-33'); if (grad) car.append(grad);
  // sequence diputar terus berulang selama terlihat, dan mulai dari awal saat user tiba di section
  seq.play();
  const cover = () => {                                // transform awal supaya kotak sequence menutupi seluruh layar
    const W = car.offsetWidth, H = car.offsetHeight, R = car.offsetLeft + W, B = car.offsetTop + H, vh = innerHeight / ZM();
    const s = Math.max(sec.offsetWidth / W, vh / H);
    return { s, x: (sec.offsetWidth + W * s) / 2 - R, y: (vh + H * s) / 2 - B };
  };
  // feedback: saat section masuk, sequence tetap full screen (cover); mengecil ke posisinya baru setelah section ter-pin,
  // mengikuti scroll user (lihat shrink()). k: 1 = full screen, 0 = ukuran akhir
  const setShrink = k => {
    const C = cover();
    car.style.transform = k <= 0 ? 'none' : `translate(${(C.x * k).toFixed(1)}px, ${(C.y * k).toFixed(1)}px) scale(${(1 + (C.s - 1) * k).toFixed(4)})`;
  };
  const entry = () => setShrink(1);
  // fase mengecil saat ter-pin: wheel/touch/keyboard menggerakkan progres 0→1 (±1 layar scroll), dihaluskan per frame.
  // resolve 1 = selesai mengecil, -1 = user scroll ke atas di awal (keluar ke atas, kembali full screen)
  const shrink = () => new Promise(res => {
    if (L.ff) { setShrink(0); return res(1); }
    if (L.up()) return res(-1);
    const SPAN = CFG.aero.kecil;                       // jarak scroll (px delta) untuk mengecil penuh
    let pt = 0, pc = 0, raf = 0, ty = null, done = false;
    L.inter++;                                         // fase interaktif: menangani scroll ke atas sendiri
    let demo = 0;
    const finish = d => { if (done) return; done = true; clearInterval(demo); L.inter--; off(); offP(); cancelAnimationFrame(raf); res(d); };
    const offP = L.phase(() => { if (done) return; setShrink(0); finish(1); });   // menu melompat: selesai
    const push = dy => {
      if (dy < 0 && pt <= 0 && pc < 0.02) return finish(-1);
      pt = Math.min(1, Math.max(0, pt + dy / SPAN));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      pc += (pt - pc) * 0.14; if (Math.abs(pt - pc) < 0.002) pc = pt;
      setShrink(1 - pc);   // linear: ukuran benar-benar mengikuti jarak scroll
      if (pc >= 1) { setShrink(0); return finish(1); }
      raf = pc !== pt ? requestAnimationFrame(tick) : 0;
    };
    // feedback 4/12: hanya gesture yang dimulai setelah section terkunci (sisa momentum dari Steering diabaikan →
    // mobil tidak mengecil & nilai tidak maju sendiri)
    const armed = performance.now();
    const onWheel = e => { if (e.cancelable) e.preventDefault();
      // sisa momentum diabaikan paling lama 1,2 dtk: roda mouse yang diputar tanpa jeda tidak terasa macet
      if (L.gesture() < armed && performance.now() - armed < 1200) return;
      push(e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY);
    };
    const onTS = e => { ty = e.touches[0].clientY; };
    const onTM = e => { if (ty === null) return; if (e.cancelable) e.preventDefault(); const y = e.touches[0].clientY; push((ty - y) * 1.5); ty = y; };
    const onKey = e => {
      if (['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); push(SPAN / 4); }
      else if (e.key === 'End') push(SPAN); else if (e.key === 'Home') push(-SPAN);
      else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); push(-SPAN / 4); }
    };
    if (L.demo) demo = setInterval(() => push(18), 20);   // tombol Play di panel: scroll disimulasikan (±900px per detik)
    const off = () => { removeEventListener('wheel', onWheel); removeEventListener('touchstart', onTS); removeEventListener('touchmove', onTM); removeEventListener('keydown', onKey); };
    addEventListener('wheel', onWheel, { passive: false }); addEventListener('touchstart', onTS, { passive: true });
    addEventListener('touchmove', onTM, { passive: false }); addEventListener('keydown', onKey);
  });
  const title = $('.aero-12'), desc = $('[class^="the-w15-s-floor"]');
  // speedometer baru (SVG): pusat (2, 450), radius 449 (geometri lingkaran Figma). sudut: −90° = atas, 90° = bawah
  const CX = 2, CY = 450, R = 449, NS = 'http://www.w3.org/2000/svg';
  const g = document.createElementNS(NS, 'svg'); g.setAttribute('class', 'ae-gauge'); g.setAttribute('viewBox', '0 0 470 900'); g.setAttribute('aria-hidden', 'true');
  const arcD = `M${CX} ${CY - R} A${R} ${R} 0 0 1 ${CX} ${CY + R}`;
  let ticks = '';
  for (let a = -84, k = 0; a <= 84; a += 6, k++) {
    const t = a * Math.PI / 180, r1 = R - 34, r2 = R - 20;
    ticks += `<line class="ae-tick" data-a="${a}" style="--d:${(k * 0.035).toFixed(3)}s" x1="${(CX + r1 * Math.cos(t)).toFixed(1)}" y1="${(CY + r1 * Math.sin(t)).toFixed(1)}" x2="${(CX + r2 * Math.cos(t)).toFixed(1)}" y2="${(CY + r2 * Math.sin(t)).toFixed(1)}"/>`;
  }
  g.innerHTML = `<path class="ae-base" d="${arcD}" pathLength="180"/><path class="ae-prog" d="${arcD}" pathLength="180"/>${ticks}`;
  sec.appendChild(g);
  const prog = g.querySelector('.ae-prog'), tickEls = [...g.querySelectorAll('.ae-tick')];
  const vals = DATA.map(([q]) => $(q));
  // feedback 3/12: gauge + 5 nilai + deskripsi dalam satu bingkai desain 900px yang diskalakan agar muat tinggi section
  // (layar besar: section lebih pendek dari 900px desain → dulu busur terpotong atas/bawah dan nilai bergeser dari busur)
  const left = document.createElement('div'); left.className = 'ae-left';
  sec.appendChild(left); left.appendChild(g); vals.forEach(v => v && left.appendChild(v)); if (desc) left.appendChild(desc);
  const fitLeft = () => left.style.setProperty('--aek', Math.min(1, sec.offsetHeight / 900).toFixed(4));
  fitLeft(); addEventListener('resize', fitLeft);
  title.classList.add('ae-p'); desc.classList.add('ae-p', 'ae-desc'); vals.forEach(v => v.classList.add('ae-p', 'ae-val'));
  g.classList.add('ae-arc');
  const hands = handwriting($('.aerodynamic-mechanism'), 'ae-hand', [[0, .45], [.4, .5]]);
  // sudut tiap nilai dari posisinya terhadap pusat gauge (z = skala gauge di layar); nilai terakhir → busur penuh sampai bawah (video)
  const angleOf = v => { const r = v.getBoundingClientRect(), b = g.getBoundingClientRect(), z = b.height / 900; return Math.atan2((r.top - b.top + r.height / 2) / z - CY, (r.left - b.left + r.width / 2) / z - CX) * 180 / Math.PI; };
  function setVal(i, first) {
    const a = i === vals.length - 1 ? 90 : Math.min(90, angleOf(vals[i]) + 4);
    prog.style.strokeDashoffset = (180 - (a + 90)).toFixed(2);           // busur progres putih tumbuh dari atas
    tickEls.forEach(t => t.classList.toggle('is-on', +t.dataset.a <= a));
    vals.forEach((v, k) => v.classList.toggle('is-on', k <= i));        // video: nilai menyala bertahap
    const swap = () => { desc.textContent = DATA[i][1]; };
    if (first) swap(); else { desc.classList.add('is-out'); setTimeout(() => { swap(); desc.classList.remove('is-out'); }, 350); }
  }
  let vi = 0;
  const finish = () => { onFrame.off(entry); vi = DATA.length - 1; car.style.transform = 'none'; seq.play(); sec.classList.add('ae-ready', 'ae-in'); [title, desc, ...vals, g].forEach(e => e.classList.add('is-in')); hands.forEach(h => h.classList.add('is-in')); setVal(DATA.length - 1, true); };
  const steps = stickySteps({ sec, n: DATA.length, get: () => vi, set: i => { vi = i; setVal(i); }, enterAt: 0.04, intro: playIntro, skip: finish,
    cancel: () => { onFrame.add(entry); } });          // batal di fase mengecil: full screen lagi, siap masuk lagi
  vals.forEach((v, k) => asButton(v, () => steps.goTo(k)));
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.6) { steps.ready(); finish(); return; }
  sec.classList.add('ae-ready');
  onFrame.add(entry); entry();
  // total = geser + urutan setelah mobil mengecil (lama mengecil mengikuti scroll user, di luar total)
  const plan = () => {
    const c = CFG.aero, g = c.gerak;
    const p = fit(c.total, c.geser, [[c.judul, 0.7 * g], [c.tulisan + 0.4, 0.5 * g], [c.busur, 1.1 * g], [c.busur + 1, 0.25], [c.busur + 0.2 + 4 * c.jarak, 0.5], [c.angka, 0.8]]);
    p.lock = Math.max(c.geser + Math.max(c.angka, c.busur) * p.tk, p.end - c.awal); return p;
  };
  INFO.aero = plan;
  cssVars(() => { const c = CFG.aero; setVars(sec, { '--fs': c.gerak, '--ez': EASES[c.ease] }); setVars(sec.parentElement, { '--layar': c.layar }); });
  let gen = 0;
  async function playIntro() {
    const id = ++gen, ok = () => id === gen, c = CFG.aero, p = plan(), tk = p.tk;
    seq.restart();                                             // feedback 3/12: sequence mulai dari awal saat tiba
    await L.to(steps.top(), c.geser * 1000, sec);
    onFrame.off(entry); setShrink(1);
    if (await shrink() < 0) return false;               // scroll ke atas sebelum mengecil: keluar ke atas
    if (!ok()) return;
    sec.style.setProperty('--tk', tk.toFixed(4)); sec.classList.add('ae-in');
    await timeline([
      [c.judul, () => title.classList.add('is-in')],           // AERO-12 blur → tajam
      [c.tulisan, () => hands.forEach(h => h.classList.add('is-in'))],   // "Aerodynamic Mechanism"
      [c.busur, () => { g.classList.add('is-in');              // gauge tergambar
        vals.forEach((v, k) => setTimeout(() => { if (ok()) v.classList.add('is-in'); }, (0.2 + k * c.jarak) * tk * 1000)); }],
      [c.angka, () => { vi = 0; setVal(0, true); desc.classList.add('is-in'); }],   // 5.0G
      [(p.lock - p.base) / tk, () => sec.style.removeProperty('--tk')],   // scroll dibuka
    ], tk, ok, L.wait);
  }
  PLAY.aero = { y: steps.top, from: 0.5, run: steps.replay, reset() { gen++; steps.hold(); onFrame.add(entry); setShrink(1); snap(sec, () => {
    sec.classList.add('ae-ready'); sec.classList.remove('ae-in'); [title, desc, ...vals, g, ...hands].forEach(e => e.classList.remove('is-in'));
    prog.style.strokeDashoffset = 180; [...tickEls, ...vals].forEach(e => e.classList.remove('is-on')); vi = 0; }); } };
  steps.start();
})();

/* ===== Driven Ecosystem: otomatis saat section terlihat ===== */
(() => {
  const sec = document.querySelector('.option-5');
  if (!sec) return;
  const $ = q => sec.querySelector(q);
  // logo: duplikat isi kolom supaya gulirannya tanpa putus
  // (isi diulang 3× → kolom selalu lebih tinggi dari area tampil di posisi mana pun, tanpa celah kosong)
  ['.frame-2095586622', '.frame-2095586624'].forEach(q => { const c = $(q); if (!c) return; const orig = [...c.children];
    for (let k = 0; k < 2; k++) orig.forEach(ch => { const d = ch.cloneNode(true); d.setAttribute('aria-hidden', 'true'); c.appendChild(d); }); });
  // guliran tanpa batas sesuai arah munculnya: kolom kiri terus turun, kolom kanan terus naik
  if (!REDUCED) {
    const cols = [[$('.frame-2095586622'), 1, 'kiri'], [$('.frame-2095586624'), -1, 'kanan']].filter(c => c[0]);   // [kolom, arah, kecepatan (px/detik) di CFG.driven]
    const off = cols.map(() => 0);
    // feedback 3/12: saat user scroll, kecepatan kedua kolom naik 20% lalu perlahan kembali ke kecepatan normal
    let last = 0, visible = false, raf = 0, boost = 1, act = -1e9;
    const poke = () => { act = performance.now(); };
    ['wheel', 'scroll', 'touchmove'].forEach(t => addEventListener(t, poke, { passive: true }));
    function loop(now) {                               // jalan hanya selama section terlihat
      if (!visible) { raf = 0; return; }
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const goal = now - act < 160 ? 1.2 : 1;          // masih scroll → menuju +20% (cepat); berhenti → kembali pelan
      boost += (goal - boost) * (1 - Math.exp(-dt / (goal > boost ? 0.25 : 1.4)));
      cols.forEach(([c, dir, v], k) => {
        const half = c.scrollHeight / 3; if (!half) return;   // satu periode = satu set logo
        off[k] = (off[k] + CFG.driven[v] * boost * dt) % half;
        c.style.transform = `translate3d(0, ${(dir > 0 ? off[k] - half : -off[k]).toFixed(1)}px, 0)`;
      });
      raf = requestAnimationFrame(loop);
    }
    new IntersectionObserver(es => {
      visible = es.some(e => e.isIntersecting);
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }, { rootMargin: '200px 0px' }).observe(sec);
  }
  const plan = () => { const c = CFG.driven, g = c.gerak; return fit(c.total, 0, [[0, 0.8 * g], [c.tulisan + 0.3, 0.45 * g], [c.angka, 0.8 * g], [c.angka + 0.8, 0], [c.teks, 0.8 * g], [c.logo + 0.15, c.lamaLogo]]); };
  INFO.driven = plan;
  let tk = 1, ht = 0;
  cssVars(() => { const c = CFG.driven; tk = plan().tk; setVars(sec, { '--tk': tk.toFixed(4), '--fs': c.gerak, '--ez': EASES[c.ease], '--logo': c.lamaLogo + 's' }); });
  const title = $('.driven-ecosystem'), stat = $('.frame-2095586405-3'), text = $('[class^="a-showcase-of-confidence"]'), logos = $('.frame-2095586625');
  const at = (e, d) => { if (!e) return; e.style.setProperty('--d', (d * tk).toFixed(3) + 's'); e.classList.add('is-in'); };
  [title, stat, text, logos].forEach(e => e && e.classList.add('de-p'));
  // video: "Our Partner" di ujung kanan bawah ECOSYSTEM (export Figma menaruhnya di dalam kolom logo yang ter-clip)
  const op = $('.our-partner');
  if (op && op.offsetParent && op.offsetParent !== sec) {
    const par = op.offsetParent, x = op.offsetLeft + par.offsetLeft, y = op.offsetTop + par.offsetTop;
    sec.appendChild(op); op.style.left = (x - 437) + 'px'; op.style.top = (y + 20) + 'px';
  }
  const hands = handwriting($('.our-partner'), 'de-hand', [[0, .3], [.3, .45]]);
  const play = () => {
    const c = CFG.driven;
    at(title, 0); ht = setTimeout(() => hands.forEach(h => h.classList.add('is-in')), c.tulisan * tk * 1000);
    at(stat, c.angka); L.scramble(stat && stat.querySelector('h1'), c.angka * tk, 0.8 * tk); at(text, c.teks);
    at(logos, c.logo); at($('.frame-2095586622'), c.logo); at($('.frame-2095586624'), c.logo + 0.15);   // logo masuk dari atas & bawah
  };
  if (sec.getBoundingClientRect().top < innerHeight * 0.5) { at(title, 0); [stat, text, logos, $('.frame-2095586622'), $('.frame-2095586624')].forEach(e => at(e, 0)); hands.forEach(h => h.classList.add('is-in')); return; }
  sec.classList.add('de-ready');
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); play(); }, { rootMargin: '0px 0px -35% 0px' });
  PLAY.driven = { y: () => sec.getBoundingClientRect().top + scrollY, reset() { io.disconnect(); clearTimeout(ht); snap(sec, () => { sec.classList.add('de-ready'); sec.querySelectorAll('.is-in').forEach(e => e.classList.remove('is-in')); }); },
    async run() { play(); await sleep(plan().end); } };
  io.observe(sec);
})();

/* ===== Join our community: mobil masuk dari kanan (sequence diputar) → sampai di posisi → teks/form/footer muncul ===== */
(() => {
  const sec = document.querySelector('.option-6');
  if (!sec) return;
  const $ = q => sec.querySelector(q);
  // mobil footer: image sequence ban berputar berlawanan jarum jam (footer/, 180 frame, loop). Frame 1280×720 diperbesar
  // 2,8× supaya roda belakang & sayap belakang tepat di posisi gambar Figma; seluruh mobil masuk dari kanan saat scroll
  // video: roda berputar selama mobil masuk (frame mengikuti scroll) lalu diam di frame terakhir (ban hitam)
  const seq = loopSequence($('img[class^="magnific-generate-image-ini"]'), 'footer', 180);
  const car = seq.canvas; car.classList.add('jc-car', 'jc-seq');
  // urutan: geser → mobil melaju → teks mulai saat mobil hampir berhenti (konten) → tulisan tangan → form.
  // Baris link footer punya animasi sendiri setelah kunci lepas: temponya tetap (--tk 1)
  const plan = () => {
    const c = CFG.footer, g = c.gerak, K = c.geser + c.mobil * c.konten;
    const p = fit(c.total, 0, [[c.geser + c.mobil, 0], [K + 0.2, 0.9 * g], [K + c.tulisan + 0.35, 0.55 * g], [K + c.form + 0.15, 0.9 * g]]);
    p.lock = Math.max((c.geser + c.mobil) * p.tk, p.end - c.awal); return p;
  };
  INFO.footer = plan;
  let tk = 1, ht = 0, gen = 0;
  cssVars(() => { const c = CFG.footer; tk = plan().tk; setVars(sec, { '--tk': tk.toFixed(4), '--fs': c.gerak, '--ez': EASES[c.ease] }); });
  const push = $('.pushing'), move = $('.movement'), news = $('[class^="get-weekly-race"]'), form = $('.frame-2095586580'), foot = $('.frame-2095586634'), foot2 = $('.frame-2095586438');
  [push, move].forEach(e => e && e.classList.add('jc-p'));
  [news, form, foot, foot2].forEach(e => e && e.classList.add('jc-p', 'jc-up'));
  [foot, foot2].forEach(e => e && e.style.setProperty('--tk', 1));
  const hands = handwriting($('.join-our-community'), 'jc-hand', [[0, .4], [.35, .55]]);
  const at = (e, d) => { if (!e) return; e.style.setProperty('--d', d + 's'); e.classList.add('is-in'); };
  let played = false;
  const play = () => { played = true; at(push, 0); at(move, 0.2 * tk); const c = CFG.footer; ht = setTimeout(() => hands.forEach(h => h.classList.add('is-in')), c.tulisan * tk * 1000); at(news, c.form * tk); at(form, (c.form + 0.15) * tk); };
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.2) { seq.load(); seq.frame(179); play(); [foot, foot2].forEach(e => at(e, 0)); return; }
  sec.classList.add('jc-ready');
  // masuk: hidung mobil muncul dari kanan → mobil melaju ke posisi akhir sambil image sequence diputar (ban berputar,
  // berhenti di frame terakhir/ban hitam) → setelah sampai, baru konten (PUSHING/MOVEMENT, tulisan tangan, form) muncul
  car.style.transform = 'translate3d(3500px, 0, 0)';
  let started = false;
  const y = () => sec.getBoundingClientRect().top + scrollY;
  async function drive() {
    started = true; seq.load();
    const id = ++gen, c = CFG.footer, p = plan(), DRIVE = c.mobil * tk * 1000;
    await L.to(y(), c.geser * tk * 1000, sec);   // pinned: tunggu mobil sampai & konten muncul
    const t0 = performance.now();
    await new Promise(res => (function step(now) {
      if (id !== gen) return res();
      const t = Math.min(1, (now - t0) / DRIVE), e = (1 - Math.cos(Math.PI * t)) / 2;   // sinus: mulai, melaju & berhenti halus
      car.style.transform = `translate3d(${((1 - e) * 3500).toFixed(1)}px, 0, 0)`;
      seq.frame(Math.round(t * 179));
      if (t >= c.konten && !played) play();            // konten mulai muncul saat mobil hampir berhenti (menyambung)
      if (t < 1) requestAnimationFrame(step); else res();
    })(t0));
    await sleep(p.lock - (c.geser + c.mobil) * tk);    // konten hampir selesai → lepas pin
    if (id === gen) { L.release(sec); update(); }
  }
  function update() {
    const r = sec.getBoundingClientRect();
    if (!started && r.top < innerHeight * 0.45) drive();
    if (played && foot && foot.getBoundingClientRect().top < innerHeight * 0.92) { at(foot, 0); at(foot2, 0.12); }
  }
  PLAY.footer = { y, from: 0.5, run: drive, reset() { gen++; started = true; played = false; clearTimeout(ht); car.style.transform = 'translate3d(3500px, 0, 0)'; seq.frame(0);
    snap(sec, () => { sec.classList.add('jc-ready'); sec.querySelectorAll('.is-in').forEach(e => e.classList.remove('is-in')); }); } };
  onFrame.add(update); update();
})();

/* ===== Smooth scroll seluruh halaman (feedback): wheel/trackpad digerakkan halus dengan easing (lerp), seperti Lenis.
   Mengalah ke kunci section: selama L memegang scroll (atau event sudah dipakai section), tidak ikut campur.
   Touch & prefers-reduced-motion tetap scroll bawaan browser. ===== */
(() => {
  if (REDUCED) return;
  INFO.umum = () => ({});
  let target = scrollY, cur = scrollY, raf = 0, set = scrollY;   // set: posisi terakhir yang ditulis di sini
  L.shift = d => { target += d; cur += d; set = scrollY; };           // halaman bergeser d px (mis. pin hero dilipat): ikut geser
  const max = () => document.documentElement.scrollHeight - innerHeight;
  let lastT = 0;
  function step(now) {
    if (L.y !== null || L.auto) { raf = 0; return; }   // section mengambil alih scroll
    // audit 24/12 (bounce back): scrollbar / keyboard / menu memindahkan halaman di tengah inersia → ikuti posisi user,
    // jangan ditulis ulang ke posisi lama
    if (Math.abs(scrollY - set) > 2) { raf = 0; return; }
    // berbasis waktu (bukan per frame): saat fps turun di section berat, scroll tetap secepat biasa (tidak terasa freeze)
    const dt = Math.min(100, lastT ? now - lastT : 16.7); lastT = now;
    cur += (target - cur) * (1 - Math.pow(1 - CFG.umum.halus, dt / 16.7)   /* makin kecil makin halus/lambat */);
    if (Math.abs(target - cur) < 0.5) cur = target;
    scrollTo(0, cur); set = scrollY;
    raf = cur !== target ? requestAnimationFrame(step) : 0;
  }
  addEventListener('wheel', e => {
    if (e.defaultPrevented || e.ctrlKey || L.y !== null || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.target.closest && e.target.closest('textarea, select')) return;   // panel yang bisa di-scroll sendiri
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!raf || Math.abs(scrollY - set) > 2) target = cur = set = scrollY;                  // mulai dari posisi sekarang (bisa berubah oleh scrollbar/keyboard/section)
    target = Math.max(0, Math.min(max(), target + d));
    if (!raf) { lastT = 0; raf = requestAnimationFrame(step); }
  }, { passive: false });
})();

/* Menu navbar: buka/tutup panel kanan, klik menu → tutup lalu geser ke section */
(() => {
  const nav = document.querySelector('.site-nav'), btn = nav && nav.querySelector('.frame-2095586474');
  const menu = document.getElementById('nav-menu');
  if (!btn || !menu) return;
  const links = [...menu.querySelectorAll('.nm-list a')];
  const cover = document.createElement('div'); cover.className = 'nav-cover'; cover.setAttribute('aria-hidden', 'true'); document.body.appendChild(cover);
  links.forEach((a, i) => a.style.setProperty('--i', i));
  let open = false;
  let closeT = 0;
  function set(v) {
    if (open && !v) { nav.classList.add('menu-closing'); clearTimeout(closeT); closeT = setTimeout(() => nav.classList.remove('menu-closing'), 500); }
    open = v;
    menu.classList.toggle('is-open', v); nav.classList.toggle('menu-open', v);
    menu.setAttribute('aria-hidden', String(!v));
    btn.setAttribute('aria-expanded', String(v)); btn.setAttribute('aria-label', v ? 'Close menu' : 'Open menu');
    if (v) { nav.classList.remove('is-hidden', 'nav-gone'); setTimeout(() => links[0] && links[0].focus({ preventScroll: true }), 400); }
  }
  asButton(btn, () => set(!open));
  menu.addEventListener('click', e => { if (e.target === menu) set(false); });                 // klik di luar panel
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { set(false); btn.focus(); } });
  const block = e => { if (open && e.cancelable) e.preventDefault(); };                         // halaman tidak ikut scroll saat menu terbuka
  addEventListener('wheel', block, { passive: false }); addEventListener('touchmove', block, { passive: false });
  const target = k => {
    const el = k === 'aero' ? document.querySelector('.nerve-system') : document.querySelector(k);
    return el && (el.closest('.sw-pin, .ae-pin') || el);  // section sticky: tujuan = awal pin, bukan posisi menempelnya saat ini
  };
  let jumping = false;                                  // klik menu lagi saat lompatan masih berjalan: diabaikan
  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const el = target(a.dataset.go); set(false);
    if (!el || jumping) return;
    jumping = true;
    // Lompat ke section: layar ditutup hitam sebentar, halaman di-fast-forward melewati section di tengah
    // (urutan animasi & kunci scroll mereka selesai seketika), lalu berhenti tepat di section tujuan yang diputar normal
    const frame = () => new Promise(r => setTimeout(r, 40));
    const scrolled = () => new Promise(r => { const t = setTimeout(r, 400); addEventListener('scroll', () => { clearTimeout(t); setTimeout(r, 0); }, { once: true }); });
    const destY = () => el.getBoundingClientRect().top + scrollY;
    setTimeout(async () => {
      cover.classList.add('is-on'); await new Promise(r => setTimeout(r, 320));
      {
        // section yang sedang aktif (intro otomatis / menunggu scroll) diselesaikan dulu di balik layar hitam,
        // supaya tidak ada yang tertinggal mendengarkan scroll setelah lompat (lihat L.flush)
        L.cancel(); L.ff = true;
        for (let i = 0; i < 6; i++) { L.flush(); await frame(); }
        L.ff = false; L.release(); L.auto = false;
      }
      if (destY() > scrollY + innerHeight) {
        L.ff = true;
        // berhenti saat tepi atas tujuan tepat di bawah layar: section sebelumnya sudah terpicu & selesai, tujuan belum
        for (let i = 0; i < 80 && scrollY < destY() - innerHeight - 2; i++) {
          scrollTo({ top: Math.min(scrollY + innerHeight * 0.6, destY() - innerHeight), behavior: 'instant' });
          await scrolled(); await frame();               // tunggu event scroll benar-benar terkirim ke semua section
        }
        for (let i = 0; i < 4; i++) await frame();
        L.ff = false; L.release();
      } else if (destY() < scrollY) {
        // ke atas: berhenti satu layar di atas tujuan dulu, supaya tujuan dimasuki dari atas (mulai dari awal)
        L.ff = true;
        scrollTo({ top: Math.max(0, destY() - innerHeight), behavior: 'instant' });
        await scrolled(); for (let i = 0; i < 4; i++) await frame();
        L.ff = false; L.release();
      }
      for (let i = 0; i < 3; i++) { scrollTo({ top: destY(), behavior: 'instant' }); await frame(); await frame(); }
      cover.classList.remove('is-on'); jumping = false;
    }, 380);
  }));
})();

/* Newsletter (prototipe): email dicek lalu pesan sukses muncul. Belum ada backend: email tidak disimpan / dikirim */
(() => {
  const form = document.querySelector('.option-6 form');
  if (!form) return;
  const input = form.querySelector('input'), msg = form.querySelector('.nl-msg');
  const say = (text, bad) => { msg.textContent = text; bad ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'); };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { say(v ? 'Please enter a valid email' : 'Please enter your email', true); input.focus({ preventScroll: true }); return; }
    form.reset(); say('Thank you for joining');
  });
  input.addEventListener('input', () => say(''));
})();

/* Link teks (footer + menu): hover → huruf dissolve blur, muncul lagi dari kiri ke kanan sampai utuh (feedback: arah dibalik) */
(() => {
  const links = document.querySelectorAll('.option-6 .subscribe, .option-6 .frame-2095586584 > h5, .option-6 .frame-2095586438 > div > div > h5, .nm-list a');
  links.forEach(el => {
    const t = el.textContent;
    el.setAttribute('aria-label', t.trim());
    el.innerHTML = [...t].map((ch, i) => `<span class="lk-c" aria-hidden="true" style="--r:${i}">${ch}</span>`).join('');
    el.classList.add('ft-link');
    el.addEventListener('mouseenter', () => replay(el, 'lk-play'));
  });
})();

/* Control panel animasi (?panel=1): panel.js hanya diunduh saat panel dibuka */
if (PANEL) {
  window.__amg = { CFG, CFG0, EASES, PLAY, INFO, L, apply: () => varFns.forEach(f => f()) };
  const s = document.createElement('script'); s.src = 'panel.js?v=' + (document.currentScript.src.split('v=')[1] || ''); document.body.appendChild(s);
}
}
