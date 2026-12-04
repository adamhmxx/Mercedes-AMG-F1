/* ===== Tablet & mobile: layar "desktop only". Tiap kunjungan dapat 1 dari 3 animasi secara acak; CTA kirim link ke desktop ===== */
(() => {
  const mg = document.querySelector('.mg');
  if (!mg) return;
  const kinds = ['steer', 'helmet', 'tire'];
  mg.dataset.anim = kinds[Math.floor(Math.random() * kinds.length)];
  if (mg.dataset.anim === 'helmet') gateHelmet(mg);
  // helm: sama dengan statement desktop. Frame helmet/ (titik → wireframe) diputar di canvas, crossfade ke helmet −15°,
  // tahan, crossfade balik ke wireframe, sequence mundur ke titik, ulang. Tiap frame ke-3 saja (60 frame) supaya ringan di HP
  function gateHelmet(mg) {
    const box = mg.querySelector('.mg-helmet'), hd = box.querySelector('.mg-hd'), cv = box.querySelector('.mg-cv'), hl = box.querySelector('.mg-hl');
    const g = cv.getContext('2d');
    // ukuran helmet (px desktop, setelah diputar) = 900 × 682 di sekitar titik tengah → skalakan agar muat di stage
    const fit = () => hd.style.setProperty('--hsc', Math.min(box.clientWidth * .96 / 900, box.clientHeight * .96 / 682).toFixed(4));
    fit(); addEventListener('resize', fit);
    const ids = []; for (let i = 1; i <= 180; i += 3) ids.push(i); ids.push(180);
    const frames = ids.map(i => { const im = new Image(); im.decoding = 'async'; im.src = `helmet/frame_${String(i).padStart(4, '0')}.avif`; return im; });
    const N = frames.length;
    let last = -1;
    const draw = i => { for (let k = i; k >= 0; k--) { const im = frames[k]; if (im.complete && im.naturalWidth) { if (k !== last) { g.drawImage(im, 0, 0, 1280, 720); last = k; } return; } } };
    const smooth = t => t * t * (3 - 2 * t), clamp = v => Math.min(1, Math.max(0, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { hl.style.opacity = 1; cv.style.opacity = 0; return; }
    // linimasa (detik), rasio sama dengan desktop: wireframe selesai di 0.3, crossfade 0.28 → 0.4
    const SEQ = 3, X0 = SEQ * .28 / .3, X1 = SEQ * .4 / .3, HOLD = 2, BACK = .9, REV = 2.4, GAP = .5;
    const T1 = X1 + HOLD, T2 = T1 + BACK, T3 = T2 + REV, LOOP = T3 + GAP;
    let t0 = 0;
    const tick = now => {
      if (!t0) t0 = now;
      const t = ((now - t0) / 1000) % LOOP;
      let f, x;
      if (t < T1) { f = seg(t, 0, SEQ); x = smooth(seg(t, X0, X1)); }
      else if (t < T2) { f = 1; x = 1 - smooth(seg(t, T1, T2)); }
      else { f = 1 - seg(t, T2, T3); x = 0; }
      draw(Math.round(f * (N - 1)));
      cv.style.opacity = (1 - x).toFixed(3); hl.style.opacity = x.toFixed(3);
      requestAnimationFrame(tick);
    };
    // mulai setelah frame pertama dimuat supaya canvas tidak kosong
    let go = false;
    const start = () => { if (go) return; go = true; requestAnimationFrame(tick); };
    frames[0].onload = start;
    if (frames[0].complete && frames[0].naturalWidth) start();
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
/* Skala layar besar: desain 1440px diperbesar (CSS zoom) mengikuti lebar layar; --z diset di <head> index.html */
const ZM = () => window.__amgZ || 1;

/* ===== Loading screen: persen = frame hero + gambar halaman + font yang sudah ter-load (aset lain tetap di-load di belakang).
   Jajargenjang ke-k berkedip saat persen di rentang 20k–20(k+1), lalu menyala. 100% → konten loader hilang →
   potongan jajargenjang latar naik bergantian → appear hero (mobil, SILVER/ARROWS per huruf, nav, kartu). ===== */
(() => {
  const root = document.documentElement, ld = document.querySelector('.ld');
  if (!ld) { root.classList.remove('is-loading', 'hero-pre'); return; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const loading = () => root.classList.contains('is-loading');
  scrollTo(0, 0);
  // selama loading halaman tetap di atas (scrollbar tetap ada supaya lebar layar / skala tidak berubah setelahnya)
  const KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar']);
  const stop = e => { if (!loading() || (e.type === 'keydown' && !KEYS.has(e.key))) return; e.preventDefault(); e.stopImmediatePropagation(); };
  ['wheel', 'touchmove', 'keydown'].forEach(t => addEventListener(t, stop, { capture: true, passive: false }));
  addEventListener('scroll', () => { if (loading() && scrollY) scrollTo(0, 0); });

  // SILVER & ARROWS dipecah per huruf untuk animasi appear (teks asli dikembalikan setelahnya → kerning tetap)
  // feedback: huruf masuk dari samping sesuai posisinya (SILVER dari kanan, ARROWS dari kiri) dari balik mask kotak teksnya;
  // huruf terdepan bergerak duluan supaya tidak saling tumpuk
  const sideMeasures = [];
  const split = (el, box, d0, fromRight) => {
    if (!el || !box) return null;
    const t = el.textContent; el.textContent = '';
    const n = t.length;
    [...t].forEach((ch, i) => {
      const s = document.createElement('span'); s.className = 'hl-ch'; s.textContent = ch;
      s.style.setProperty('--d', (d0 + (fromRight ? i : n - 1 - i) * 0.06).toFixed(2) + 's'); el.appendChild(s);
    });
    const measure = () => box.style.setProperty('--w', (fromRight ? 1 : -1) * Math.ceil(box.offsetWidth + 8) + 'px');
    measure(); sideMeasures.push(measure);
    return () => { el.textContent = t; box.style.removeProperty('--w'); };
  };
  const silver = document.querySelector('.april-16th'), arrows = document.querySelector('.saudi-arabia');
  const restore = [split(silver && silver.querySelector('.april-16th__j8ctig'), silver, 0.2, true), split(arrows, arrows, 0.35, false)];

  // latar loader = potongan jajargenjang (miring sama dengan indikator: 23px per 32px) yang menutup layar
  const bg = ld.querySelector('.ld-bg'), N = 8, TAN = 23 / 32, STAG = 0.064;
  function slices() {
    const W = innerWidth, off = innerHeight * TAN, step = (W + off) / N;
    bg.innerHTML = '';
    for (let i = 0; i < N; i++) {
      const e = document.createElement('i');
      e.style.left = (i * step - off / 2 - 1).toFixed(1) + 'px'; e.style.width = (step + 2).toFixed(1) + 'px';
      e.style.transitionDelay = (i * STAG).toFixed(2) + 's'; bg.appendChild(e);
    }
  }
  slices();
  const onResize = () => { if (!ld.classList.contains('is-out')) slices(); };
  addEventListener('resize', onResize);

  // progres
  const imgs = [...document.images].filter(im => im.loading !== 'lazy');   // hanya gambar hero/nav; sisanya lazy (dimuat di latar)
  let imgDone = 0, fontsDone = 0;
  imgs.forEach(im => {
    if (im.complete) { imgDone++; return; }
    const f = () => { imgDone++; im.removeEventListener('load', f); im.removeEventListener('error', f); };
    im.addEventListener('load', f); im.addEventListener('error', f);
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fontsDone = 1; });
  const FW = 10, MAX_WAIT = 30000, t0 = performance.now();          // font = 10 unit; batas tunggu 30 dtk
  const pctEl = ld.querySelector('.ld-pct span'), desc = ld.querySelector('.ld-desc'), line = ld.querySelector('.ld-line');
  const polys = [...ld.querySelectorAll('.ld-segs polygon')];
  function actual() {
    const H = window.__amgHero || { total: 301, done: 0 }, hd = Math.min(H.done, H.total);
    const tot = H.total + imgs.length + FW, a = (hd + imgDone + fontsDone * FW) / tot;
    return performance.now() - t0 > MAX_WAIT ? 1 : a;
  }
  // deskripsi: fakta acak seputar Mercedes-AMG F1 & balapan, bergantian seperti loading screen game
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
  let fi = Math.floor(Math.random() * FACTS.length);
  desc.textContent = FACTS[fi];
  const nextFact = () => {                                           // fakta baru tiap satu jajargenjang selesai
    desc.classList.add('is-swap');
    setTimeout(() => { fi = (fi + 1 + Math.floor(Math.random() * (FACTS.length - 1))) % FACTS.length; desc.textContent = FACTS[fi]; desc.classList.remove('is-swap'); }, 400);
  };
  // jajargenjang berjalan kiri → kanan: item k berkedip 3× (SEG ms) lalu menyala, baru item berikutnya mulai.
  // Item baru selesai di akhir satu siklus kedip setelah loading asli mencapai 20(k+1)%; persen tampil sinkron dengan item.
  const SEG = 540;
  let shown = 0, disp = 0, vel = 0, lastT = 0, lastPct = -1, seg = 0, segT = 0, segEnd = 0;
  function tick() {
    const now = performance.now(), real = actual() * 100;
    if (seg < polys.length) {
      const g = polys[seg];
      if (!segT) { segT = now; segEnd = now + SEG; g.classList.add('is-fill'); }
      if (now >= segEnd) {
        if (real >= 20 * (seg + 1)) {
          g.classList.remove('is-fill'); g.classList.add('is-on');
          seg++; segT = 0;
          if (seg < polys.length) nextFact();
        } else segEnd += SEG;                                          // loading belum sampai: kedip satu siklus lagi
      }
    }
    const segP = seg >= polys.length ? 100 : 20 * seg + 20 * Math.min(1, (now - segT) / SEG);
    shown = Math.max(shown, seg >= polys.length ? 100 : Math.min(real, segP));
    // garis & persen bergerak kontinu dengan kecepatan yang berubah halus (bukan berhenti-jalan):
    // kecepatan tujuan = sisa jarak / 0,6 dtk (min. 1,5%/dtk supaya tetap merayap saat loading tertahan),
    // kecepatan aktual meng-ease ke sana; tidak melewati batas item yang sedang berkedip.
    const dt = Math.min(64, now - (lastT || now)); lastT = now;
    const cap = seg >= polys.length ? 100 : 20 * (seg + 1) - 0.4;
    const tgtV = Math.min(70, Math.max(1.5, (shown - disp) / 0.6));
    vel += (tgtV - vel) * Math.min(1, dt / 260);
    disp = Math.min(cap, disp + vel * dt / 1000);
    const p = disp >= 100 ? 100 : Math.min(99, Math.floor(disp));
    if (p !== lastPct) { pctEl.textContent = p; lastPct = p; }
    line.style.setProperty('--p', (disp / 100).toFixed(4));
    if (p >= 100) exit(); else requestAnimationFrame(tick);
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
    sideMeasures.forEach(m => m());                                    // ukur ulang lebar teks (font sudah ter-load)
    ld.classList.add('is-done');                                       // semua jajargenjang berkedip
    await wait(550);
    ld.classList.add('is-clear');                // konten loader hilang
    await wait(360);
    ld.classList.add('is-out');                                        // potongan jajargenjang naik bergantian
    await wait(reduced ? 360 : 820 + (N - 1) * STAG * 1000 - 180);
    root.classList.remove('is-loading');
    removeEventListener('resize', onResize);
    warmUp();
    if (reduced) { root.classList.remove('hero-pre'); restore.forEach(f => f && f()); ld.classList.add('is-gone'); return; }
    root.classList.add('hero-anim');                                   // appear hero
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('hero-pre')));
    await wait(300);
    ld.classList.add('is-gone');
    await wait(2200);
    root.classList.remove('hero-anim'); restore.forEach(f => f && f());
  }
  requestAnimationFrame(tick);
})();

/* ===== Kunci scroll bersama (Podium, Statement, Anatomy, Teams, Steering, Aero, Footer) =====
   L.to(y): geser halus lalu kunci • L.release() • L.dir(): tunggu satu gerakan scroll (1 bawah / -1 atas) ===== */
(() => {
  const KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar']);
  const L = { y: null, auto: false };
  // gesture wheel: momentum trackpad (inersia) = event beruntun yang deltanya makin kecil. Gesture baru = jeda > 160ms
  // atau delta melonjak lagi. L.gesture() = waktu mulai gesture yang sedang berjalan (dipakai section supaya sisa
  // momentum dari section sebelumnya tidak dianggap scroll user)
  let wLast = -1e9, wAbs = 0, wStart = -1e9;
  addEventListener('wheel', e => { const n = performance.now(), a = Math.abs(e.deltaY); if (n - wLast > 160 || a > wAbs * 1.6 + 4) wStart = n; wLast = n; wAbs = a; }, { capture: true, passive: true });
  L.gesture = () => wStart;
  const block = e => { if (L.y !== null) e.preventDefault(); };
  addEventListener('wheel', block, { passive: false });
  addEventListener('touchmove', block, { passive: false });
  addEventListener('keydown', e => { if (L.y !== null && KEYS.has(e.key)) e.preventDefault(); });
  addEventListener('scroll', () => { if (L.y !== null && !L.auto && Math.abs(scrollY - L.y) > 1) scrollTo(0, L.y); });
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  L.wait = t => new Promise(r => setTimeout(r, L.ff ? 0 : t * 1000));
  L.reached = (el, frac = 0.6) => new Promise(r => {
    const check = () => { if (el.getBoundingClientRect().top > innerHeight * frac) return; removeEventListener('scroll', check); r(); };
    addEventListener('scroll', check, { passive: true }); check();
  });
  let toId = 0, toP = null;
  L.to = (y, dur) => {                                 // geser halus ke y lalu kunci di sana; resolve true bila selesai,
    y = Math.max(0, Math.min(Math.round(y), document.documentElement.scrollHeight - innerHeight));
    if (L.auto && L.y === y && toP) return toP;        // tujuan sama & masih bergerak: pakai animasi yang sama (tanpa hentakan)
    // lompat via menu (fast-forward): section yang dilewati menyelesaikan urutannya seketika, tanpa menggeser/mengunci halaman
    if (L.ff) { L.y = null; return Promise.resolve(true); }
    const id = ++toId;                                 // false bila diambil alih L.to lain (mis. section berikutnya)
    L.y = y; L.auto = true;
    const from = scrollY, dist = y - from;
    dur = dur || Math.min(1100, Math.max(500, Math.abs(dist) * 0.9));
    return toP = new Promise(res => { const t0 = performance.now(); (function step() {
      if (id !== toId) return res(false);
      const t = Math.min(1, (performance.now() - t0) / dur); scrollTo(0, from + dist * ease(t));
      if (t < 1) requestAnimationFrame(step); else { L.auto = false; res(true); } })(); });
  };
  L.release = () => { L.y = null; };
  L.cancel = () => { toId++; L.auto = false; L.y = null; };   // hentikan geser otomatis + lepas kunci seketika
  L.dir = fresh => new Promise(res => {              // tunggu satu gerakan scroll: 1 = ke bawah, -1 = ke atas
    if (L.ff) return res(1);
    let ty = null;
    const t0 = performance.now();                      // fresh: abaikan sisa momentum gesture yang mulai sebelum ini
    const done = (e, d) => { if (e && e.cancelable) e.preventDefault(); off(); res(d); };
    const onWheel = e => { if (fresh && L.gesture() < t0) { if (e.cancelable) e.preventDefault(); return; } if (Math.abs(e.deltaY) > 2) done(e, e.deltaY > 0 ? 1 : -1); };
    const onTS = e => { ty = e.touches[0].clientY; };
    const onTM = e => { if (ty === null) return; const d = ty - e.touches[0].clientY; if (Math.abs(d) > 8) done(e, d > 0 ? 1 : -1); };
    const onKey = e => { if (['ArrowDown', 'PageDown', ' ', 'Spacebar', 'End'].includes(e.key)) done(e, 1); else if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) done(e, -1); };
    const off = () => { removeEventListener('wheel', onWheel); removeEventListener('touchstart', onTS); removeEventListener('touchmove', onTM); removeEventListener('keydown', onKey); };
    addEventListener('wheel', onWheel, { passive: false }); addEventListener('touchstart', onTS, { passive: true });
    addEventListener('touchmove', onTM, { passive: false }); addEventListener('keydown', onKey);
  });
  L.scramble = (el, delay = 0, dur = 0.9) => {
    if (!el) return;
    const final = el.dataset.final || (el.dataset.final = el.textContent);
    const idx = [...final].map((ch, i) => /\d/.test(ch) ? i : -1).filter(i => i >= 0);
    setTimeout(() => {
      const t0 = performance.now(); let last = 0;
      (function tick(now) {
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
  window.__amgLock = L;
})();

/* ===== helper: pecah tulisan tangan per baris (ditulis kiri → kanan) ===== */
window.__amgHand = (el, cls, times) => {
  if (!el) return [];
  const lines = el.innerHTML.split(/<br\s*\/?>/i).map(t => t.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
  el.setAttribute('aria-label', lines.join(' '));
  el.innerHTML = lines.map((t, i) => { const [d, sd] = times[i] || [i * 0.4, 0.4]; return `<span class="${cls}" aria-hidden="true" style="--d:${d}s;--sd:${sd}s">${t}</span>`; }).join('<br>');
  return [...el.querySelectorAll('.' + cls)];
};

/* Konfigurasi animasi & interaksi stack card */
window.RC_DEFAULTS = Object.freeze({
  lift: 92, spreadLeft: 172,   /* lift: diukur dari video (kartu hover naik ±92px) */
  spreadRight: 177, driftLeft: 0.29, driftRight: 0.1,
  hoverIn: 0.5, hoverOut: 0.45, zSwitch: 0.6,
  easeIn: 'cubic-bezier(.25, .8, .25, 1)', easeOut: 'cubic-bezier(.45, 0, .25, 1)',
  enterDur: 1.3, enterStagger: 0.3, enterEase: 'cubic-bezier(.16, 1, .3, 1)',
  glassBlur: 24, tealGlow: 0.35, cursor: true
});
window.RC_CFG = Object.assign({}, window.RC_DEFAULTS);
try { localStorage.removeItem('rc-cfg'); } catch (e) {}   /* panel kontrol dihapus: selalu pakai nilai default (blur kaca 24px) */

/* Podium section: 3 fase berurutan
   1) roda 320px berputar -> mengecil; garis gradient memanjang dari roda ke kiri/kanan + bendera & negara muncul
   2) mobil naik, RACE/PODIUM masuk di antara layer mobil, "Latest Races" digambar
   3) kartu race masuk dari kanan satu per satu (menunggu kartu terlihat), lalu hover interaction aktif */
(() => {
  const row = document.querySelector('.frame-2095586528');
  const tire = row && row.querySelector('.magnific-generate-gambar-ban-dari-uyvj8blwny-1');
  if (!row || !tire || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  if (reduced) return;

  // ---------- Fase 1: roda ----------
  // PNG 308x308: ban ada di x 68-239, y 46-218 -> poros (153.5, 132); sisanya bayangan bawaan (dipotong lewat CSS)
  const origin = `${(153.5 / 308 * 100).toFixed(2)}% ${(132 / 308 * 100).toFixed(2)}%`;
  const TIRE_RATIO = 172 / 308;                        // diameter ban yang terlihat / lebar PNG
  const WHEEL_END = 1.56, LINE_DUR = 0.7;             // detik: roda selesai, garis memanjang (video)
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
  if (car) car.classList.add('car-ready');
  if (latest) buildLatestRaces(latest);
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
    const cx = placeLine();
    wheel.style.setProperty('--ws', (320 / (wheel.offsetWidth * TIRE_RATIO)).toFixed(3));
    // roda masuk dari bawah layar, berputar besar di tengah layar, lalu mengecil sambil naik ke garis
    const wr = wheel.getBoundingClientRect(), wc = wr.top + wr.height * (132 / 308) - scrollAhead;
    wheel.style.setProperty('--wy', Math.round((innerHeight / 2 - wc) / ZM()) + 'px');
    wheel.style.setProperty('--wy0', Math.round((innerHeight - wc) / ZM() + 180) + 'px');
    const dur = LINE_DUR;                              // scaleX dari titik roda: kiri & kanan selesai bersamaan
    if (line) line.style.setProperty('--d', WHEEL_END + 's'), line.style.setProperty('--dur', dur.toFixed(3) + 's');
    items.forEach(i => {
      const r = i.getBoundingClientRect(), x = (r.left + r.width / 2 - rr.left) / ZM();
      const side = x < cx ? cx : W - cx;
      i.style.setProperty('--d', (WHEEL_END + Math.abs(x - cx) / side * dur).toFixed(3) + 's');
    });
    return Math.max(WHEEL_END + dur, ...items.map(i => parseFloat(i.style.getPropertyValue('--d')) + 1.12));   // bendera + 3 teks bertahap
  }

  // "Latest Races": tiap baris dibungkus span supaya bisa "ditulis" kiri -> kanan, baris demi baris
  function buildLatestRaces(h) {
    const LR_SPEED = 440;                              // px per detik, kecepatan pena (video)
    const lines = h.innerHTML.split(/<br\s*\/?>/i).map(t => t.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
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
  // Selama fase berjalan scroll dikunci (kunci bersama window.__amgLock); fase berikutnya baru mulai setelah elemennya terlihat.
  const L = window.__amgLock;
  const unlock = () => L.release();
  const wait = L.wait;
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
    if (L.ff) return Promise.resolve();
    const y = targetY(el, padTop, padBottom, alignTop), dist = y - scrollY;
    if (Math.abs(dist) < 2) { L.y = y; return Promise.resolve(); }
    const dur = fast ? 600 : Math.min(1100, Math.max(700, 500 + Math.abs(dist) * 0.6));   // ms
    return L.to(y, dur).then(() => wait(fast ? 0 : 0.15));                                // jeda kecil sebelum fase main
  }
  // fase berikutnya baru jalan saat user scroll ke bawah lagi (wheel / swipe / tombol / scrollbar)
  // feedback 3/12: hanya bereaksi selama section podium memang di layar. Dulu listener ini global: user naik ke hero lalu
  // scroll turun → gerakan itu dimakan (freeze) dan halaman ditarik paksa ke kartu podium (jump scroll)
  function waitScrollDown(sec) {
    const here = () => { if (!sec) return true; const r = sec.getBoundingClientRect(); return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5; };
    return new Promise(res => {
      if (L.ff) return res();
      const y0 = scrollY;
      let ty = null;
      const done = e => {
        if (e && e.cancelable) e.preventDefault();
        removeEventListener('wheel', onWheel); removeEventListener('touchstart', onTS);
        removeEventListener('touchmove', onTM); removeEventListener('keydown', onKey);
        removeEventListener('scroll', onScroll);
        res();
      };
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

  (async () => {
    // Fase 1: roda -> garis -> bendera & negara (dipicu saat user scroll sampai baris race)
    // dipicu begitu section podium masuk layar (tidak perlu melewati area hitam kosong dulu)
    const section = row.parentElement;
    await whenReached(section, () => innerHeight * 0.9);
    // roda langsung jalan bersamaan dengan scroll otomatis ke posisi section (100px dari atas layar)
    const p1 = setupPhase1(targetY(section, 100, 0, true) - scrollY);
    row.classList.add('pi-play');
    await Promise.all([focusAndLock(section, 100, 0, true, true), wait(p1)]);

    // Fase 2: mobil, RACE/PODIUM, Latest Races (langsung setelah fase 1, seperti video; scroll tetap terkunci)
    if (car) {
      await focusAndLock(section, 100, 0, true);       // posisi sama dengan fase 1 (tidak bergeser)
      car.style.setProperty('--car-d', '0s'); car.classList.add('car-play');
      let p2 = 0.55 + 1.1;
      if (latest) {
        latest.style.setProperty('--lr-d', '1.2s'); latest.classList.add('lr-play');
        p2 = Math.max(p2, 1.2 + (+latest.dataset.dur || 0) + 0.3);
      }
      await wait(p2);
    }
    unlock();

    // Fase 3: kartu race masuk dari kanan, lalu hover aktif (dipicu scroll berikutnya)
    if (deck && cards.length) {
      await waitScrollDown(section);
      deck.classList.add('rc-play');                    // feedback: tanpa jeda – kartu langsung masuk begitu user scroll
      await Promise.all([focusAndLock(cards[0], 122, 0, true),   // bagian atas kartu ~158px dari atas layar
        wait((cards.length - 1) * +RC_CFG.enterStagger + +RC_CFG.enterDur)]);
      deck.classList.add('rc-live');
      unlock();
    }
  })();

  // ---------- Hover kartu (sesuai video) ----------
  // Default: semua kartu sama, tidak ada yang aktif. Hover kartu k:
  //   1) kartu di kiri bergeser ke kiri-atas, kartu di kanan ke kanan (merenggang) sampai k tidak tertutup
  //   2) k pindah ke lapisan paling depan, naik sedikit, kaca berubah teal
  // Mouse keluar / pindah kartu: dibalik dulu sampai default, baru kartu berikutnya aktif (diantrekan).
  if (deck) deck.__replayEntrance = () => {
    deck.__setActive && deck.__setActive(-1);
    deck.classList.remove('rc-play', 'rc-live'); deck.classList.add('rc-ready');
    void deck.offsetWidth;
    deck.classList.add('rc-play');
    setTimeout(() => deck.classList.add('rc-live'), ((cards.length - 1) * +RC_CFG.enterStagger + +RC_CFG.enterDur) * 1000);
  };
  function setupHover() {
    if (!deck || cards.length < 2) return;
    const C = window.RC_CFG;
    let LIFT, T_SPREAD, T_RISE, LEFT_SHIFT, RIGHT_SHIFT, EASE_OUT, EASE_IN_OUT;
    const applyCfg = () => {                         // baca nilai terbaru dari panel kontrol
      LIFT = +C.lift; T_SPREAD = +C.hoverIn; T_RISE = +C.hoverOut;
      const L = +C.spreadLeft; LEFT_SHIFT = [-L, -L * 0.58, -L * 0.29, -L * 0.145]; RIGHT_SHIFT = +C.spreadRight;
      EASE_OUT = C.easeIn; EASE_IN_OUT = C.easeOut;
    };
    applyCfg();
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
        const left = Math.min(need, +C.spreadLeft, roomL(k - 1));
        out[k - 1] = -left;
        out[k] = Math.min(need - left, roomR(k));
        if (need - left > roomR(k)) out[k - 1] = -Math.min(need - out[k], roomL(k - 1));
        for (let i = k - 2; i >= 0; i--) out[i] = -Math.min(-LEFT_SHIFT[k - 1 - i], roomL(i));
      }
      for (let j = k + 1; j < cards.length; j++) out[j] = Math.min(RIGHT_SHIFT, roomR(j));   // kartu kanan di bawah k
      return out;
    };
    const shift = (k, i) => layout[i];
    const clear = k => {                                              // k sudah tidak tertutup kartu kiri mana pun?
      const r = cards[k].querySelector('.card-shape').getBoundingClientRect();
      for (let i = 0; i < k; i++) { const q = cards[i].querySelector('.card-shape').getBoundingClientRect(); if (q.right > r.left + 1) return false; }
      return true;
    };
    const waitClear = (k, maxSec) => new Promise(res => {
      const t0 = performance.now();
      (function tick() { if (clear(k) || performance.now() - t0 > maxSec * 1000) res(); else requestAnimationFrame(tick); })();
    });
    const drift = dx => dx * (dx < 0 ? +C.driftLeft : +C.driftRight);    // ikut arah miring deck
    // Urutan hover (sesuai video):
    //  1) kartu lain merenggang + kartu k naik → k pindah ke paling depan begitu tidak tertutup
    //  2) kartu-kartu lain merapat lagi ke posisi awal (di bawah k), k tetap terangkat di depan
    //  keluar / pindah kartu: merenggang sebentar sambil k turun → k kembali ke lapisannya (tanpa menembus) → merapat
    async function transition(k) {
      applyCfg();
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
    deck.__setActive = request;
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
      cursorTo(x, y, k >= 0 && !!C.cursor);
      k < 0 ? reset() : request(k);
    });
    deck.addEventListener('pointerleave', () => { cursorTo(tx, ty, false); reset(); });
  }
})();

/* Next Races: countdown (sesuai video) – saat section terlihat, angka muncul dari transparan ke putih
   sambil menghitung mundur cepat dari angka lebih besar (±+25 hari / +20 jam) lalu melambat sampai nilai asli; setelah itu live */
(() => {
  const els = [...document.querySelectorAll('.nr-count')];
  if (!els.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = Date.now() + ((30 * 24 + 23) * 3600 + 59 * 60 + 59) * 1000;   // 30 hari 23 jam dari saat halaman dibuka
  const parts = () => {
    const ms = Math.max(0, target - Date.now());
    return { DAYS: Math.floor(ms / 864e5), HRS: Math.floor(ms / 36e5) % 24 };
  };
  const EXTRA = { DAYS: 25, HRS: 20 };                // angka awal = nilai asli + EXTRA (video: 55→30, 43→23)
  const DUR = 800;                                    // ms (video: 55 → 30 dalam ±0.8s)
  const pad = v => String(v).padStart(2, '0');
  els.forEach(el => {
    el.innerHTML = `<span class="cd-num">00</span><span class="cd-unit">${el.dataset.unit}</span>`;
    el.style.opacity = '0';
  });
  const nums = els.map(el => el.querySelector('.cd-num'));
  function set(v) {
    els.forEach((el, i) => {
      const u = el.dataset.unit;
      nums[i].textContent = pad(v[u]);
      el.setAttribute('aria-label', `${v[u]} ${u.toLowerCase()}`);
    });
  }
  function play() {
    const end = parts();
    if (reduced) { set(end); els.forEach(el => el.style.opacity = '1'); return; }
    const t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3);         // cepat di awal, melambat di akhir
    (function step(now) {
      const t = Math.min(1, (now - t0) / DUR), e = ease(t);
      const v = {};
      for (const u in end) v[u] = Math.round(end[u] + EXTRA[u] * (1 - e));
      set(v);
      const f = ease(Math.min(1, (now - t0) / 350));   // video: redup (±25%) → putih penuh dalam ±0.35s, hitungan tetap jalan
      els.forEach(el => el.style.opacity = (0.25 + 0.75 * f).toFixed(3));
      if (t < 1) requestAnimationFrame(step);
      else { set(parts()); setInterval(() => set(parts()), 1000); }   // live
    })(t0);
  }
  window.__nrCountdown = play;                       // dipanggil oleh urutan pinned section Next Races
})();

/* Hero: kartu Closest Races – 5 sirkuit (track + nama + tanggal) via chevron;
   hover: kartu jadi teal neon dan track digambar ulang dari satu ujung sampai bentuk aslinya */
(() => {
  const card = document.querySelector('.frame-2095586576');
  if (!card) return;
  const RACES = [{"name": "Jeddah", "country": "Saudi Arabia", "date": "Apr 19", "vb": "-2 -2 167.2 131.6", "d": "M64.5 89.5L64.5 88.5L62.8 89.3L61.0 92.8L60.0 97.3L58.0 99.3L53.8 101.8L51.0 102.5L44.8 99.3L42.3 99.0L37.5 101.0L30.3 102.0L26.5 103.8L3.0 118.3L1.3 120.0L1.3 122.5L3.5 125.3L6.8 126.0L9.0 125.3L12.3 122.5L15.3 116.5L17.5 114.0L23.5 110.5L27.5 109.5L34.0 109.0L40.3 107.0L42.5 107.5L45.8 110.0L50.3 110.0L55.3 108.3L60.0 103.5L62.0 100.3L67.8 94.3L78.3 87.8L82.5 84.0L88.8 73.8L94.3 68.5L98.5 65.8L108.3 62.5L109.5 61.0L110.8 55.0L114.8 50.8L118.0 49.0L122.5 48.3L131.5 48.8L135.0 48.0L139.5 45.8L144.3 42.3L150.0 36.5L156.0 28.8L157.3 26.5L160.0 17.0L161.3 7.3L161.3 2.8L160.3 1.5L159.3 1.3L156.8 2.0L133.0 23.5L127.0 29.5L117.8 40.3L114.3 43.3L113.0 45.5L104.5 54.3L104.3 56.3L105.0 57.0L105.0 59.3L103.8 60.8L97.5 61.8L95.3 62.8L81.3 74.8L79.5 76.5L78.5 82.5L75.8 85.5L73.8 86.3L67.3 86.8L64.8 88.3"}, {"name": "Montréal", "country": "Canada", "date": "May 24", "vb": "-3 -3 168.6 112.7", "d": "M80.6 70.4C73.9 74.3 59.7 82.5 50.2 87.7C40.7 92.9 30.0 98.6 23.7 101.8C17.4 104.9 16.0 105.7 12.6 106.5C9.3 107.4 5.8 107.5 3.7 106.7C1.6 106.0 0.4 103.8 0.0 101.9C-0.4 100.1 0.1 97.1 1.2 95.6C2.3 94.1 4.5 92.9 6.5 92.8C8.5 92.7 11.3 95.1 13.2 94.9C15.2 94.6 16.8 93.0 18.1 91.2C19.4 89.4 19.5 86.1 21.0 83.9C22.5 81.8 25.1 79.5 27.1 78.4C29.2 77.3 31.4 78.6 33.4 77.4C35.4 76.1 35.8 73.7 39.0 71.0C42.3 68.3 49.4 64.1 53.1 61.2C56.8 58.3 58.8 55.0 61.4 53.4C64.0 51.9 66.4 53.2 68.5 51.9C70.7 50.6 71.9 46.9 74.2 45.5C76.5 44.1 77.8 45.6 82.2 43.5C86.5 41.4 96.3 35.6 100.3 32.8C104.2 29.9 103.6 27.7 105.9 26.3C108.2 24.9 108.6 27.4 113.9 24.4C119.3 21.3 132.3 12.0 138.1 8.1C144.0 4.2 145.9 2.5 149.1 1.1C152.4 -0.2 155.4 -0.3 157.6 0.0C159.8 0.3 161.9 1.7 162.6 3.0C163.3 4.3 162.9 6.4 161.8 7.9C160.7 9.5 161.0 8.6 156.1 12.1C151.2 15.7 140.4 23.3 132.4 29.3C124.4 35.2 113.7 43.9 108.2 47.8C102.7 51.6 101.3 50.7 99.4 52.5C97.5 54.2 98.3 56.4 96.9 58.3C95.4 60.2 93.5 61.9 90.8 63.9C88.0 65.9 87.4 66.4 80.6 70.4Z"}, {"name": "Monaco", "country": "Monaco", "date": "Jun 7", "vb": "-3 -3 179.0 83.0", "d": "M46.0 76.0C38.3 75.8 17.7 76.7 10.0 76.0C2.3 75.3 1.2 74.3 0.0 72.0C-1.2 69.7 -0.3 67.0 3.0 62.0C6.3 57.0 14.5 48.2 20.0 42.0C25.5 35.8 31.0 30.0 36.0 25.0C41.0 20.0 45.3 15.8 50.0 12.0C54.7 8.2 59.3 4.0 64.0 2.0C68.7 0.0 74.0 -0.5 78.0 0.0C82.0 0.5 85.5 2.7 88.0 5.0C90.5 7.3 90.7 11.8 93.0 14.0C95.3 16.2 99.2 18.7 102.0 18.0C104.8 17.3 107.7 11.3 110.0 10.0C112.3 8.7 114.8 8.7 116.0 10.0C117.2 11.3 118.0 15.3 117.0 18.0C116.0 20.7 109.5 23.7 110.0 26.0C110.5 28.3 116.0 30.3 120.0 32.0C124.0 33.7 128.7 34.0 134.0 36.0C139.3 38.0 146.3 41.0 152.0 44.0C157.7 47.0 164.5 51.0 168.0 54.0C171.5 57.0 173.2 59.8 173.0 62.0C172.8 64.2 170.2 66.3 167.0 67.0C163.8 67.7 157.3 65.2 154.0 66.0C150.7 66.8 150.7 71.3 147.0 72.0C143.3 72.7 137.2 70.0 132.0 70.0C126.8 70.0 120.3 72.8 116.0 72.0C111.7 71.2 109.2 65.0 106.0 65.0C102.8 65.0 100.2 71.8 97.0 72.0C93.8 72.2 90.2 66.0 87.0 66.0C83.8 66.0 81.0 70.2 78.0 72.0C75.0 73.8 71.7 77.3 69.0 77.0C66.3 76.7 64.2 70.0 62.0 70.0C59.8 70.0 58.7 76.0 56.0 77.0C53.3 78.0 53.7 76.2 46.0 76.0Z"}, {"name": "Spielberg", "country": "Austria", "date": "Jun 28", "vb": "-3 -3 143.0 98.0", "d": "M26.0 92.0C43.0 92.0 98.3 92.5 116.0 92.0C133.7 91.5 128.5 91.0 132.0 89.0C135.5 87.0 139.7 87.0 137.0 80.0C134.3 73.0 123.0 59.0 116.0 47.0C109.0 35.0 99.5 15.8 95.0 8.0C90.5 0.2 91.3 1.2 89.0 0.0C86.7 -1.2 83.2 -0.5 81.0 1.0C78.8 2.5 82.7 5.0 76.0 9.0C69.3 13.0 52.2 20.0 41.0 25.0C29.8 30.0 15.8 35.5 9.0 39.0C2.2 42.5 1.0 43.5 0.0 46.0C-1.0 48.5 0.3 51.8 3.0 54.0C5.7 56.2 11.7 58.8 16.0 59.0C20.3 59.2 24.5 54.7 29.0 55.0C33.5 55.3 39.3 58.3 43.0 61.0C46.7 63.7 50.8 68.2 51.0 71.0C51.2 73.8 47.5 77.2 44.0 78.0C40.5 78.8 35.2 75.8 30.0 76.0C24.8 76.2 17.0 77.2 13.0 79.0C9.0 80.8 5.8 84.8 6.0 87.0C6.2 89.2 10.7 91.2 14.0 92.0C17.3 92.8 9.0 92.0 26.0 92.0Z"}, {"name": "Baku", "country": "Azerbaijan", "date": "Sep 26", "vb": "-3 -3 184.0 102.0", "d": "M136.0 96.0C115.0 96.0 62.5 96.2 46.0 96.0C29.5 95.8 38.7 96.7 37.0 95.0C35.3 93.3 36.2 89.2 36.0 86.0C35.8 82.8 36.5 78.8 36.0 76.0C35.5 73.2 36.3 70.3 33.0 69.0C29.7 67.7 20.0 68.7 16.0 68.0C12.0 67.3 10.3 67.3 9.0 65.0C7.7 62.7 8.2 57.5 8.0 54.0C7.8 50.5 7.5 46.5 8.0 44.0C8.5 41.5 7.3 40.0 11.0 39.0C14.7 38.0 26.0 39.0 30.0 38.0C34.0 37.0 35.3 35.3 35.0 33.0C34.7 30.7 31.0 26.7 28.0 24.0C25.0 21.3 20.7 18.0 17.0 17.0C13.3 16.0 8.8 19.0 6.0 18.0C3.2 17.0 0.3 13.5 0.0 11.0C-0.3 8.5 1.7 4.2 4.0 3.0C6.3 1.8 10.7 4.5 14.0 4.0C17.3 3.5 19.0 0.5 24.0 0.0C29.0 -0.5 39.5 -0.5 44.0 1.0C48.5 2.5 47.7 7.5 51.0 9.0C54.3 10.5 60.8 11.0 64.0 10.0C67.2 9.0 66.5 4.0 70.0 3.0C73.5 2.0 81.7 2.5 85.0 4.0C88.3 5.5 87.0 10.3 90.0 12.0C93.0 13.7 100.0 12.0 103.0 14.0C106.0 16.0 103.8 20.0 108.0 24.0C112.2 28.0 120.7 32.3 128.0 38.0C135.3 43.7 144.7 51.3 152.0 58.0C159.3 64.7 167.7 72.8 172.0 78.0C176.3 83.2 178.0 86.0 178.0 89.0C178.0 92.0 179.0 94.8 172.0 96.0C165.0 97.2 157.0 96.0 136.0 96.0Z"}];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const info = card.querySelector('.cr-info');
  const nameEl = card.querySelector('.cr-name'), dateEl = card.querySelector('.cr-date');
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'cr-track'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const path = document.createElementNS(NS, 'path'); svg.appendChild(path); card.appendChild(svg);
  const BOX_W = 172, BOX_H = 122, STROKE = 2;
  function draw() {                                   // garis digambar dari satu ujung sampai membentuk sirkuit utuh
    if (reduced) return;
    svg.classList.remove('is-drawing'); void svg.getBoundingClientRect(); svg.classList.add('is-drawing');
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
      if (!reduced) { info.classList.remove('is-swap'); void info.offsetWidth; info.classList.add('is-swap'); }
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
  let lastY = scrollY, ticking = false;
  const heroEnd = () => pin.getBoundingClientRect().bottom + scrollY - innerHeight;
  // progres sequence hero (0–1), sama dengan perhitungan di script hero
  const heroP = () => { const r = pin.getBoundingClientRect(), t = r.height - innerHeight; return t > 0 ? Math.min(1, Math.max(0, -r.top / t)) : 0; };
  // feedback 4/12: di hero navbar dissolve saat sequence ≥ 30%; setelah itu navbar hanya muncul saat scroll ke atas
  function onScroll() {
    const y = scrollY, dy = y - lastY;
    if (nav.classList.contains('menu-open')) { lastY = y; ticking = false; return; }
    if (y <= heroEnd() && heroP() < 0.3) nav.classList.remove('is-hidden', 'nav-gone');   // awal hero: selalu tampil
    else if (y <= heroEnd()) { if (dy > 4) nav.classList.add('nav-gone'); else if (dy < -4) nav.classList.remove('nav-gone', 'is-hidden'); }
    else if (dy > 4) nav.classList.add('is-hidden');              // scroll ke bawah: sembunyi
    else if (dy < -4) nav.classList.remove('is-hidden', 'nav-gone');   // scroll ke atas: muncul
    if (Math.abs(dy) > 4) lastY = y;
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();

/* Hero image sequence: 301 frame diputar sesuai scroll */
(() => {
  const FRAMES = 301, EXT = '.avif';                  // sequence HD (301 frame)
  // dicoba berurutan sampai frame pertama ketemu
  const CANDIDATES = ['frame/', 'assets/frame/', 'assets/hero-sequence/'];
  const pin = document.querySelector('.hero-pin');
  const hero = document.querySelector('.hero-secition');
  const canvas = document.querySelector('.hero-canvas');
  if (!pin || !hero || !canvas) { console.error('[hero] elemen hero tidak ditemukan'); return; }
  const ctx = canvas.getContext('2d');
  const movers = [...document.querySelectorAll('.hero-move')];
  const W = 1440, H = 900, imgs = [];
  const HL = window.__amgHero = { total: FRAMES, done: 0 };   // progres loading untuk loading screen
  let current = -1;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // resolusi canvas mengikuti ukuran tampil (layar besar: hero diperbesar & setinggi layar)
  const sizeCanvas = () => {
    const k = Math.min(dpr * ZM(), 3), w = Math.round(W * k), h = Math.round((hero.clientHeight || H) * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; current = -1; }
  };
  sizeCanvas();

  const name = i => 'frame_' + String(i).padStart(4, '0') + EXT;

  function showError(msg) {
    const d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99;' +
      'max-width:640px;padding:16px 20px;background:#b00020;color:#fff;font:14px/1.5 Geist,sans-serif;border-radius:8px;text-align:center';
    hero.appendChild(d);
    console.error('[hero] ' + msg);
  }

  function findBase(k) {
    if (k >= CANDIDATES.length) {
      HL.done = HL.total;                               // loader tidak menunggu frame yang tidak ada
      showError('Frame image sequence tidak ditemukan. Pastikan file frame_0001.avif ... frame_0301.avif ada di folder frame/ (sejajar dengan index.html).');
      return;
    }
    const test = new Image();
    test.onload = () => load(CANDIDATES[k]);
    test.onerror = () => findBase(k + 1);
    test.src = CANDIDATES[k] + name(1);
  }

  function load(base) {
    for (let i = 1; i <= FRAMES; i++) {
      const img = new Image();
      img.src = base + name(i);
      img.onload = () => { HL.done++; if (i === 1 || i - 1 === current) update(true); };
      img.onerror = () => { HL.done++; };
      imgs.push(img);
    }
    update(true);
  }

  function ready(img) { return img && img.complete && img.naturalWidth > 0; }

  function draw(img) {            // object-fit: cover
    const cw = canvas.width, ch = canvas.height;
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  let heroDone = false;                // true setelah user melewati hero; sequence tidak diputar ulang
  function update(force) {
    const r = pin.getBoundingClientRect();
    const total = r.height - Math.max(innerHeight, hero.getBoundingClientRect().height);
    let p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    // feedback: setelah sequence sampai akhir, scroll balik ke hero langsung state 1 (tanpa sequence mundur);
    // kembali ke paling atas halaman → sequence bisa diputar lagi dari awal
    // kembali dari podium: frame terakhir sequence hitam → state 1 muncul bertahap (crossfade mengikuti scroll), tidak sekedip
    let fade = 1;
    if (p >= 1) heroDone = true;
    else if (heroDone && p <= 0) heroDone = false;
    else if (heroDone) p = 0;                         // feedback: kembali dari podium langsung state awal (tanpa dissolve)
    const showFade = heroDone && fade < 1 ? fade : 1;
    if (canvas.__fade !== showFade) { canvas.style.opacity = showFade === 1 ? '' : showFade.toFixed(3); canvas.__fade = showFade; }

    if (imgs.length) {
      const idx = Math.min(FRAMES - 1, Math.floor(p * FRAMES));
      if (force || idx !== current) {
        let k = idx;
        while (k > 0 && !ready(imgs[k])) k--;
        if (ready(imgs[k])) draw(imgs[k]);
        current = idx;
      }
    }

    // feedback 4/12: SILVER, ARROWS & Closest Races dissolve begitu sequence mencapai 30% (muncul lagi di bawah 30%)
    const gone = p >= 0.3;
    if (movers.gone !== gone) { movers.gone = gone; movers.forEach(el => el.classList.toggle('hero-gone', gone)); }
  }

  // feedback 3/12: setelah sequence selesai dan hero sudah lewat layar, pin hero dilipat jadi setinggi hero biasa
  // (sekali untuk seluruh kunjungan). Tanpa ini, balik ke hero dari bawah harus melewati ±1800px pin yang diam
  // (terasa scroll freeze) lalu gambar melompat ke frame terakhir. Posisi scroll dikoreksi supaya konten tidak bergeser.
  let folded = false;
  function fold() {
    const Lk = window.__amgLock;
    if (folded || !heroDone || (Lk && (Lk.y !== null || Lk.auto))) return;
    if (pin.getBoundingClientRect().bottom > 0) return;              // hero masih terlihat: tunggu sampai lewat
    const ref = pin.nextElementSibling || pin.parentElement, before = ref.getBoundingClientRect().top, y0 = scrollY;
    pin.classList.add('hero-done'); folded = true;
    const d = ref.getBoundingClientRect().top - before;              // negatif: konten di bawah naik (0 bila browser sudah menjangkar)
    if (Math.abs(d) > 0.5) scrollTo({ top: scrollY + d, behavior: 'instant' });
    if (Lk && Lk.shift && scrollY !== y0) Lk.shift(scrollY - y0);
    update(true);
  }

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); fold(); ticking = false; });
  }, { passive: true });
  addEventListener('resize', () => { sizeCanvas(); update(true); });
  update(true);
  findBase(0);
})();

/* Statement: pin + sequence helmet + teks (komposisi Figma, scroll dihaluskan) */
(() => {
  const sec = document.querySelector('.option-2');
  const stage = sec && sec.querySelector('.st-stage');
  if (!stage) return;
  const canvas = stage.querySelector('.st-canvas'), g = canvas.getContext('2d');
  const helmet = stage.querySelector('.st-helmet');
  const L = stage.querySelector('.st-left'), R = stage.querySelector('.st-right');
  const v1 = stage.querySelector('.st-v1'), v2 = stage.querySelector('.st-v2');
  const N = 180, frames = [];
  // frame helmet dimuat saat section mendekat (bukan saat halaman dibuka, supaya tidak berebut dengan frame hero)
  const loadFrames = () => { if (frames.length) return; for (let i = 1; i <= N; i++) { const im = new Image(); im.decoding = 'async'; im.src = `helmet/frame_${String(i).padStart(4, '0')}.avif`; frames.push(im); } frames[0].onload = () => render(cur); };
  const fio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { fio.disconnect(); loadFrames(); } }, { rootMargin: '2500px 0px' });
  fio.observe(sec);
  let lastFrame = -1;
  function draw(i) {
    for (let k = i; k >= 0; k--) { const im = frames[k]; if (im && im.complete && im.naturalWidth) { if (k !== lastFrame) { g.drawImage(im, 0, 0, 1280, 720); lastFrame = k; } return; } }
  }
  const clamp = v => Math.min(1, Math.max(0, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  // Figma: frame 1600 tinggi, tengah frame (y 800) = tengah layar saat geser = 0
  const FRAME_H = 1600, SHIFT_FROM = 330, SHIFT_TO = -360, HELMET_W = 920;
  let target = 0, cur = 0, raf = 0;
  // teks kiri & kanan: begitu helmet utuh (p = 0.4) scroll ditahan, teks masuk ke posisinya dulu, baru bisa lanjut scroll
  const ENTER_P = 0.4, ENTER_DUR = 1100;
  let textIn = 0, played = false, entering = false, seen = false;
  const vDone = [false, false];
  async function enterText() {
    const Lk = window.__amgLock;
    if (Lk && Lk.ff) { target = cur = ENTER_P; textIn = 1; played = seen = true; render(cur); return; }
    entering = true;
    // feedback 3/12 (freeze): selama teks masuk scroll dikunci ±1,5 dtk; scroll ke ATAS membatalkan kunci seketika
    // (teks langsung utuh) supaya user bisa kembali ke section di atas tanpa tertahan
    let abort = false, ty = null;
    const up = () => { if (abort) return; abort = true; if (Lk) Lk.cancel(); };
    const onW = e => { if (e.deltaY < -2) up(); };
    const onTS = e => { ty = e.touches[0].clientY; };
    const onTM = e => { if (ty !== null && e.touches[0].clientY - ty > 8) up(); };
    const onK = e => { if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) up(); };
    addEventListener('wheel', onW, { capture: true, passive: true }); addEventListener('touchstart', onTS, { capture: true, passive: true });
    addEventListener('touchmove', onTM, { capture: true, passive: true }); addEventListener('keydown', onK, { capture: true });
    const r = sec.getBoundingClientRect(), total = r.height - innerHeight;
    if (Lk) await Lk.to(scrollY + r.top + ENTER_P * total, 350);
    if (!abort) target = cur = ENTER_P;
    const t0 = performance.now();
    await new Promise(res => (function anim(now) {
      textIn = abort ? 1 : inOut(Math.min(1, (now - t0) / ENTER_DUR)); render(cur);
      if (textIn < 1) requestAnimationFrame(anim); else res();
    })(t0));
    removeEventListener('wheel', onW, { capture: true }); removeEventListener('touchstart', onTS, { capture: true });
    removeEventListener('touchmove', onTM, { capture: true }); removeEventListener('keydown', onK, { capture: true });
    played = seen = true; entering = false;
    if (Lk && !abort) Lk.release();
  }
  function render(p) {
    const vh = stage.clientHeight;
    // feedback: setelah teks pernah masuk, scroll naik dari section bawah tidak memutar mundur wireframe & tidak
    // memudarkan teks: helmet tetap utuh di tengah, teks hanya bergeser
    if (!seen) draw(Math.round(seg(p, 0, 0.3) * (N - 1)));            // 1) titik → wireframe
    const x = seen ? 1 : smooth(seg(p, 0.28, 0.4));                    // 2) wireframe → helmet Figma
    canvas.style.opacity = (1 - x).toFixed(3);
    helmet.style.opacity = x.toFixed(3);
    // 3) teks masuk dari samping ke posisinya (berbasis waktu, scroll ditahan sampai selesai); scroll ke atas → memudar
    const inT = seen ? 1 : textIn * (p >= ENTER_P ? 1 : seg(p, ENTER_P - 0.1, ENTER_P));
    const shift = SHIFT_FROM + (SHIFT_TO - SHIFT_FROM) * seg(p, 0.4, 1);
    const frameTop = vh / 2 - FRAME_H / 2 + shift;
    const lTop = frameTop + FRAME_H / 2 - L.offsetHeight / 2;          // Figma: teks kiri di tengah vertikal frame
    const rTop = frameTop + 1448 - R.offsetHeight;                     // Figma: teks kanan rata bawah di y 1448
    const blur = (8 * (1 - inT)).toFixed(2);
    L.style.transform = `translate3d(${(-90 * (1 - inT)).toFixed(1)}px, ${lTop.toFixed(1)}px, 0)`;
    R.style.transform = `translate3d(${(90 * (1 - inT)).toFixed(1)}px, ${rTop.toFixed(1)}px, 0)`;
    L.style.opacity = R.style.opacity = inT.toFixed(3);
    L.style.filter = R.style.filter = +blur > 0.05 ? `blur(${blur}px)` : 'none';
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
    return total > 0 ? clamp(-r.top / total) : 1;
  }
  function tick() {                                                    // scroll dihaluskan (lerp) → gerakan lembut
    cur += (target - cur) * 0.12;
    if (Math.abs(target - cur) < 0.0005) cur = target;
    render(cur);
    raf = cur !== target ? requestAnimationFrame(tick) : 0;
  }
  function onScroll() {
    const r = sec.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    target = progress();
    if (Math.abs(target - cur) > 0.25) cur = target;                   // lompat jauh (mis. reload di tengah): langsung
    if (entering) return;
    if (!played && target >= ENTER_P) { enterText(); return; }
    if (!raf) raf = requestAnimationFrame(tick);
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
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    helmet.style.opacity = 1; canvas.style.opacity = 0;
    [L, R].forEach(el => el.style.opacity = 1);
    [v1, v2].forEach(el => { el.style.clipPath = 'none'; el.classList.add('is-done'); });
    return;
  }
  alignCanvas();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { alignCanvas(); onScroll(); });
  target = cur = progress();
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
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    svg.style.setProperty('--tl-delay', delay + 's'); svg.style.setProperty('--tl-dur', dur + 's');
    svg.classList.remove('is-drawing'); void svg.getBoundingClientRect(); svg.classList.add('is-drawing');
  };
  prep(); addEventListener('load', prep); addEventListener('resize', prep);
  // entrance: ikut urutan & jeda kartu masuk
  new MutationObserver(() => {
    if (!deck.classList.contains('rc-play') || deck.__tlPlayed) return;
    deck.__tlPlayed = true;
    const C = window.RC_CFG || { enterStagger: .3, enterDur: 1.3 };
    const order = ['.frame-2095586505', '.frame-2095586506', '.frame-2095586507', '.frame-2095586508', '.frame-2095586509'];
    // feedback: garis tiap kartu selesai tepat saat kartunya selesai menumpuk (mulai & durasi = entrance kartu)
    order.forEach((sel, i) => { const svg = deck.querySelector(sel + ' .track-line'); if (svg) draw(svg, i * +C.enterStagger, +C.enterDur); });
  }).observe(deck, { attributes: true, attributeFilter: ['class'] });
  // hover: kartu yang jadi aktif menggambar ulang lintasannya
  deck.querySelectorAll('.track-line').forEach(svg => {
    const card = svg.closest('.frame-2095586604 > div');
    new MutationObserver(() => {
      const on = card.classList.contains('is-active');
      if (on && !card.__tlOn) draw(svg, 0, 1.2);
      card.__tlOn = on;
    }).observe(card, { attributes: true, attributeFilter: ['class'] });
  });
  // replay entrance dari panel kontrol ikut menggambar ulang
  const rep = deck.__replayEntrance;
  if (rep) deck.__replayEntrance = () => { deck.__tlPlayed = false; rep(); };
})();

/* Next Races (100vh, tanpa pin): saat section terlihat → kartu membesar → countdown hitung mundur →
   label/JEDDAH/Length/Distance/tulisan tangan; setelah selesai, parallax aktif saat keluar section */
(() => {
  const sec = document.querySelector('.frame-2095586544');
  if (!sec) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // jeda sesuai video: JEDDAH 0s, Length +0.2s, Distance +0.4s
  const step2 = [['.frame-2095586535', 0], ['.frame-2095586406', 0.2], ['.frame-2095586408', 0.4]];
  step2.forEach(([sel, d]) => { const el = sec.querySelector(sel); if (el) { el.classList.add('nr-step2'); el.style.setProperty('--sd', d + 's'); } });
  // tulisan tangan: tiap baris "ditulis" kiri → kanan, baris demi baris
  const hand = sec.querySelector('.closest-race');
  if (hand) {
    const lines = hand.innerHTML.split(/<br\s*\/?>/i).map(t => t.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
    hand.setAttribute('aria-label', lines.join(' '));
    const HW = [[0.5, 0.65], [1.2, 0.45]];          // video: "CLOSEST" mulai +0.5s (0.65s), "RACE" mulai +1.2s (0.45s)
    hand.innerHTML = lines.map((t, i) => { const [d, du] = HW[i] || [1.2 + i * 0.5, 0.45]; return `<span class="cr-hand" aria-hidden="true" style="--hdl:${d}s;--hd:${du}s">${t}</span>`; }).join('<br>');
  }
  // scramble angka: tiap digit berganti acak lalu terkunci berurutan kiri → kanan (titik/koma tetap)
  const scramble = (el, delay, dur) => { if (!reduced && window.__amgLock) window.__amgLock.scramble(el, delay, dur); };
  // parallax saat keluar section (aktif setelah semua animasi selesai): countdown & tekstur bergerak lebih lambat
  // feedback 4/12 (freeze statement → countdown): dihitung sekali per frame (bukan tiap event scroll) dan hanya saat
  // nilainya berubah; di luar layar tidak menyentuh style sama sekali
  let parQ = false, parLast = -1;
  const parallaxNow = () => {
    parQ = false;
    const r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const p = Math.round(Math.min(1, Math.max(0, -r.top / r.height)) * 1000) / 1000;
    if (p === parLast) return;
    parLast = p; sec.style.setProperty('--nr-p', p.toFixed(3));
  };
  const parallax = () => { if (!parQ) { parQ = true; requestAnimationFrame(parallaxNow); } };
  ['.nr-texture', '.frame-2095586508-3', '.node-152654', '.frame-2095586406', '.node-151922', '.frame-2095586408', '.node-151923',
   '.frame-2095586535', '.closest-race'].forEach(q => sec.querySelector(q)?.classList.add('nr-par'));
  const finish = () => { sec.classList.add('nr-ready', 'nr-s1', 'nr-s2', 'nr-done'); window.__nrCountdown && window.__nrCountdown(); addEventListener('scroll', parallax, { passive: true }); parallax(); };
  // sudah melewati section saat halaman dibuka / reduced motion → langsung tampil lengkap
  if (reduced || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('nr-ready');
  // tanpa pin: animasi jalan begitu section terlihat (kartu membesar → countdown → konten), scroll tetap bebas
  const wait = t => new Promise(r => setTimeout(r, t * 1000));
  const io = new IntersectionObserver(async es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    sec.classList.add('nr-s1');                        // kartu membesar
    await wait(1.15);
    window.__nrCountdown && window.__nrCountdown();   // countdown hitung mundur (±0.8s)
    await wait(1.1);
    sec.classList.add('nr-s2');                        // label, JEDDAH, Length/Distance, tulisan tangan
    scramble(sec.querySelector('.node-152662'), 0.2);  // angka Length & Distance di-scramble saat muncul
    scramble(sec.querySelector('.node-152667'), 0.4);
    await wait(1.7);
    sec.classList.add('nr-done');
    addEventListener('scroll', parallax, { passive: true }); parallax();
  }, { threshold: 0.55 });
  io.observe(sec);
})();

/* ===== Komentar ala Figma (minimal, UX-first) =====
   C / tombol: mode komentar • klik di mana saja: pin + ketik, Enter kirim (Shift+Enter baris baru), Esc batal
   klik pin / baris: edit • Copy: salin semua (lengkap dengan section, elemen, selector, posisi) lalu kosongkan, bisa Undo */
(() => {
  const KEY = 'amg-comments';
  const $ = s => document.querySelector(s);
  const fab = $('.cm-fab'), layer = $('.cm-layer'), panel = $('.cm-panel'), list = panel.querySelector('.cm-list'), hint = $('.cm-hint');
  const ed = $('.cm-editor'), ta = ed.querySelector('textarea'), send = ed.querySelector('.cm-send'), toast = $('.cm-toast');
  let items = []; try { items = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { items = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items, (k, v) => k === '_pin' ? undefined : v)); } catch (e) {} };
  const SECTIONS = [
    ['.site-nav', 'Navbar'], ['.hero-pin', 'Hero'], ['.landing-page > .option', 'Podium races'],
    ['.frame-2095586544', 'Next races (countdown)'], ['.option-2', 'Statement (helmet)'], ['.option-3', 'Anatomy of speed'],
    ['.frame-2095586364', 'Drivers (Teams line up)'], ['.option-4', 'Steering systems'], ['.nerve-system', 'Nerve system'],
    ['.option-5', 'Partners (Driven ecosystem)'], ['.option-6', 'Community / footer']
  ];
  const txt = el => (el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('alt'))) || (el.textContent || '').trim().replace(/\s+/g, ' ');
  function describe(el) {
    const secPair = SECTIONS.find(([sel]) => el.closest(sel));
    const secEl = secPair ? el.closest(secPair[0]) : null;
    let section = secPair ? secPair[1] : 'Lainnya';
    // detail sub-bagian yang sering dikomentari
    const card = el.closest('.frame-2095586604 > div');
    if (card && card.querySelector('[class^="frame-2095586401"] h1')) section += ' › kartu "' + card.querySelector('[class^="frame-2095586401"] h1').textContent.trim() + '"';
    else if (el.closest('.frame-2095586576') || el.closest('.closest-races')) section += ' › kartu Closest Races (' + (document.querySelector('.cr-name')?.textContent || '') + ')';
    else if (el.closest('.frame-2095586508-3')) section += ' › kartu sirkuit';
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(c => !/^(is-|cm-)/.test(c)).slice(0, 2).join('.') : '';
    const label = el.tagName.toLowerCase() + (cls ? '.' + cls : '');
    let t = txt(el); if (t.length > 50) t = t.slice(0, 50) + '…';
    return { section, label, text: t, selector: selectorOf(el, secEl) };
  }
  function selectorOf(el, root) {
    const parts = [];
    let n = el;
    while (n && n !== document.body && n.nodeType === 1) {
      const cls = typeof n.className === 'string' ? n.className.trim().split(/\s+/).filter(c => c && !/^(is-|cm-|nr-|rc-|car-|pi-|lr-|tl-)/.test(c)) : [];
      if (cls.length && document.querySelectorAll('.' + cls[0]).length === 1) { parts.unshift('.' + cls[0]); break; }
      const idx = n.parentElement ? [...n.parentElement.children].indexOf(n) + 1 : 1;
      parts.unshift((cls.length ? '.' + cls[0] : n.tagName.toLowerCase()) + ':nth-child(' + idx + ')');
      if (n === root) break;
      n = n.parentElement;
    }
    return parts.join(' > ');
  }
  const findEl = c => { try { return c.selector ? document.querySelector(c.selector) : null; } catch (e) { return null; } };
  // posisi pin di layar: ikut elemen (transform, sticky, animasi); cadangan: koordinat halaman
  function screenPos(c) {
    const el = findEl(c);
    if (el) { const r = el.getBoundingClientRect(); if (r.width || r.height) return [r.left + c.fx * r.width, r.top + c.fy * r.height]; }
    return [c.pageX - scrollX, c.pageY - scrollY];
  }
  const isOn = () => document.body.classList.contains('cm-on');
  let draft = null, editing = null, raf = 0;
  function renderPins() {
    layer.innerHTML = '';
    items.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cm-pin'; b.textContent = i + 1; b.title = c.text;
      b.addEventListener('click', e => { e.stopPropagation(); openEditor(c); });
      c._pin = b; layer.appendChild(b);
    });
    if (draft) { const b = document.createElement('div'); b.className = 'cm-pin is-draft'; b.textContent = items.length + 1; draft._pin = b; layer.appendChild(b); }
    place();
  }
  function place() {
    [...items, ...(draft ? [draft] : [])].forEach(c => {
      if (!c._pin) return;
      const [x, y] = screenPos(c);
      c._pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      c._pin.classList.toggle('is-off', y < -40 || y > innerHeight + 40);
    });
    if (editing) placeEditor();
  }
  const loop = () => { place(); raf = isOn() ? requestAnimationFrame(loop) : 0; };
  function renderList() {
    fab.querySelector('.cm-count').textContent = items.length || '';
    panel.classList.toggle('is-empty', !items.length);
    hint.classList.toggle('is-on', !items.length && !editing);
    panel.querySelector('.cm-total').textContent = items.length + ' komentar';
    list.innerHTML = '';
    items.forEach((c, i) => {
      const row = document.createElement('div'); row.className = 'cm-item';
      row.innerHTML = `<span class="cm-n">${i + 1}</span><div><div class="cm-sec"></div><div class="cm-txt"></div></div><button type="button" class="cm-icon" title="Hapus" aria-label="Hapus komentar ${i + 1}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
      row.querySelector('.cm-sec').textContent = c.section;
      row.querySelector('.cm-txt').textContent = c.text;
      row.addEventListener('click', () => goTo(c));
      row.querySelector('.cm-icon').addEventListener('click', e => { e.stopPropagation(); remove(c); });
      list.appendChild(row);
    });
  }
  function goTo(c) {
    const [, y] = screenPos(c);
    if (y < 80 || y > innerHeight - 80) document.documentElement.scrollTop += y - innerHeight / 2;
    setTimeout(() => { c._pin && c._pin.classList.add('is-focus'); setTimeout(() => c._pin && c._pin.classList.remove('is-focus'), 900); openEditor(c); }, 120);
  }
  function placeEditor() {
    const [x, y] = screenPos(editing), w = ed.offsetWidth, h = ed.offsetHeight;
    ed.style.left = Math.min(innerWidth - w - 12, Math.max(12, x + 16)) + 'px';
    ed.style.top = Math.min(innerHeight - h - 12, Math.max(12, y - h / 2 - 14)) + 'px';
  }
  function openEditor(c, isNew) {
    if (editing && editing !== c) commit(true);
    editing = c;
    ta.value = isNew ? '' : c.text;
    ed.querySelector('.cm-remove').style.display = isNew ? 'none' : '';
    ed.classList.add('is-open'); syncSend(); placeEditor(); hint.classList.remove('is-on');
    ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length);   // langsung fokus: bisa langsung mengetik
  }
  const syncSend = () => { send.disabled = !ta.value.trim(); };
  function closeEditor() { ed.classList.remove('is-open'); editing = null; if (draft) { draft = null; renderPins(); } renderList(); }
  function commit(quiet) {                             // kosong → batal (komentar lama yang dikosongkan ikut terhapus)
    const c = editing, v = ta.value.trim();
    if (!c) return;
    if (c === draft) { if (v) { c.text = v; delete c._pin; items.push(c); } draft = null; }
    else if (v) c.text = v; else items = items.filter(x => x !== c);
    save(); ed.classList.remove('is-open'); editing = null; if (!quiet) { renderPins(); renderList(); }
  }
  function remove(c) { items = items.filter(x => x !== c); save(); if (editing === c) { ed.classList.remove('is-open'); editing = null; } renderPins(); renderList(); }
  function setOn(on) {
    document.body.classList.toggle('cm-on', on); fab.setAttribute('aria-pressed', on);
    if (!on && editing) commit();
    renderPins(); renderList();
    if (on && !raf) raf = requestAnimationFrame(loop);
  }
  fab.addEventListener('click', () => setOn(!isOn()));
  send.addEventListener('click', () => commit());
  ed.querySelector('.cm-remove').addEventListener('click', () => editing && remove(editing));
  ta.addEventListener('input', syncSend);
  ta.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeEditor(); }
    e.stopPropagation();
  });
  addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'c' || e.key === 'C') { e.preventDefault(); setOn(!isOn()); }
    else if (e.key === 'Escape' && isOn()) { if (editing) closeEditor(); else setOn(false); }
  });
  // klik di halaman saat mode komentar: interaksi website tidak jalan, yang terjadi hanya menaruh pin
  const isUI = t => t.closest && t.closest('.cm-ui');
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach(type => addEventListener(type, e => {
    if (isOn() && !isUI(e.target)) { e.preventDefault(); e.stopPropagation(); }
  }, true));
  addEventListener('click', e => {
    if (!isOn() || isUI(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (editing) { commit(); return; }                 // klik di luar kotak: simpan (atau batal kalau kosong), seperti Figma
    const el = e.target, r = el.getBoundingClientRect(), d = describe(el);
    draft = { id: Date.now(), section: d.section, label: d.label, elText: d.text, selector: d.selector,
      fx: r.width ? (e.clientX - r.left) / r.width : 0, fy: r.height ? (e.clientY - r.top) / r.height : 0,
      cx: Math.round(e.clientX), cy: Math.round(e.clientY), pageX: e.clientX + scrollX, pageY: e.clientY + scrollY,
      scrollY: Math.round(scrollY), vw: innerWidth, vh: innerHeight, time: new Date().toISOString(), text: '' };
    renderPins(); openEditor(draft, true);
  }, true);
  // Copy: teks lengkap & presisi supaya bisa dikerjakan tepat sasaran
  function exportText() {
    const head = `Feedback – Mercedes-AMG F1 landing page (index.html) · ${items.length} komentar · ${new Date().toLocaleString('id-ID')}`;
    const body = items.map((c, i) => [
      `#${i + 1} · ${c.section}`,
      `Elemen: ${c.label}${c.elText ? ' "' + c.elText + '"' : ''}`,
      `Selector: ${c.selector || '-'}`,
      `Posisi: ${Math.round(c.fx * 100)}% × ${Math.round(c.fy * 100)}% di elemen · klik layar (${c.cx ?? '-'}, ${c.cy ?? '-'}) · scrollY ${c.scrollY ?? Math.round(c.pageY - (c.cy || 0))} · halaman y ${Math.round(c.pageY)}px · viewport ${c.vw}×${c.vh}`,
      `Komentar: ${c.text}`
    ].join('\n')).join('\n\n');
    return head + '\n\n' + body;
  }
  const tMsg = toast.querySelector('span'), tBtn = toast.querySelector('button');
  let undoFn = null;
  function flash(msg, undo) {
    tMsg.textContent = msg; tBtn.textContent = undo ? 'Undo' : ''; undoFn = undo || null;
    toast.classList.add('is-on'); clearTimeout(flash.t); flash.t = setTimeout(() => { toast.classList.remove('is-on'); undoFn = null; }, undo ? 6000 : 1800);
  }
  tBtn.addEventListener('click', () => { if (undoFn) undoFn(); toast.classList.remove('is-on'); undoFn = null; });
  panel.querySelector('.cm-copy').addEventListener('click', async () => {
    if (editing) commit();
    if (!items.length) return;
    const t = exportText();
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const a = document.createElement('textarea'); a.value = t; a.className = 'cm-ui'; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); }
    const copied = items, n = items.length;
    items = []; save(); renderPins(); renderList();     // sudah disalin = sudah dibaca → kosongkan
    flash(n + ' komentar disalin', () => { items = copied; save(); renderPins(); renderList(); });
  });
  addEventListener('resize', place);
  renderList();
})();



/* ===== Anatomy of Speed: step per scroll (sesuai video) ===== */
(() => {
  const sec = document.querySelector('.option-3'), L = window.__amgLock;
  if (!sec || !L) return;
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
  window.__amgHand(sec.querySelector('.speed-systems'), 'an-hand', [[0, .22], [.18, .3]]);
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
  const SPIN = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lit = null, spinRaf = 0;
  function spin(now) {
    if (!lit) { spinRaf = 0; return; }
    lit.querySelectorAll('.hl-spot').forEach(el => el.style.setProperty('--hl-a', ((now / 4500 * 360) % 360).toFixed(1) + 'deg'));
    spinRaf = requestAnimationFrame(spin);
  }
  function playCallout(c) {                            // timing dari video
    if (lit && lit !== c.hlEl) lit.classList.remove('an-hl');          // highlight sebelumnya padam
    if (c.hlEl) { c.hlEl.classList.remove('an-hl'); void c.hlEl.offsetWidth; c.hlEl.classList.add('an-hl'); lit = c.hlEl; }
    if (SPIN && lit && !spinRaf) spinRaf = requestAnimationFrame(spin);
    show(c.car, 0); show(c.line, 0.05); show(c.end, 0.42);
    show(c.box, 0.45); show(c.num, 0.5); show(c.text, 0.6); show(c.illu, 0.85);
    return L.wait(1.6);
  }
  const top = () => sec.getBoundingClientRect().top + scrollY;
  const OFF = [20, -5, -40, -75];                  // koreksi posisi tiap langkah (registrasi ke video; kotak masih +10px saat dihitung)
  const stopY = i => OFF[i] * ZM() + (i === 0 ? top() : (() => { const r = C[i].box.getBoundingClientRect(); return scrollY + r.top + r.height / 2 - innerHeight / 2; })());
  const hideCallout = c => ['car', 'line', 'end', 'box', 'num', 'text', 'illu'].forEach(k => { if (!c[k]) return; clearTimeout(timers.get(c[k])); timers.delete(c[k]); c[k].classList.remove('an-show'); });
  const finish = () => { writeTitle(); sec.classList.add('an-ready', 'an-car'); C.forEach(c => Object.entries(c).forEach(([k, e]) => e && e.classList && k !== 'hlEl' && e.classList.add('an-show'))); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('an-ready');
  // langkah per scroll, dua arah: bawah → callout berikutnya (setelah 004 meluncur ke Teams), atas → callout sebelumnya
  // (dari 001 keluar ke atas). Masuk lagi dari bawah (scroll naik dari Teams) → langsung di 004.
  const teams = document.querySelector('.frame-2095586364');
  let idx = -1, state = 'above', intro = false, lastY = scrollY, dirY = 1;
  const offAll = () => { if (lit) lit.classList.remove('an-hl'); lit = null; };
  async function goStep(i) {
    offAll(); if (idx >= 0) hideCallout(C[idx]);
    await L.to(stopY(i), 900);
    idx = i; playCallout(C[i]); await L.wait(0.7);    // jeda singkat supaya satu gesture = satu langkah
  }
  async function run(start) {
    state = 'active';
    if (!intro) {                                      // pertama kali: judul ditulis, mobil naik, callout 001
      intro = true; writeTitle(); sec.classList.add('an-car');   // feedback: mobil langsung naik tanpa jeda
      await L.to(stopY(0)); await L.wait(0.5);
      idx = 0; playCallout(C[0]); await L.wait(0.9);
    } else await goStep(start);
    for (;;) {
      const d = await L.dir();
      if (d > 0 && idx < C.length - 1) { await goStep(idx + 1); continue; }
      if (d < 0 && idx > 0) { await goStep(idx - 1); continue; }
      offAll(); hideCallout(C[idx]);
      if (d > 0) {                                     // keluar ke bawah: satu luncuran halus ke Teams (+240)
        state = 'below';
        const done = await L.to(teams.getBoundingClientRect().top + scrollY + 240 * ZM(), 1200);
        if (done && !teams.dataset.tlBusy) L.release(); // Teams sedang memutar animasinya → Teams yang melepas kunci
      } else {                                         // keluar ke atas
        state = 'above';
        await L.to(Math.max(0, stopY(0) - innerHeight * 0.75), 700); L.release();
      }
      idx = -1; return;
    }
  }
  addEventListener('scroll', () => {
    const y = scrollY; if (y !== lastY) dirY = y > lastY ? 1 : -1; lastY = y;
    if (L.y !== null || state === 'active') return;
    if (state === 'above' && dirY > 0 && sec.getBoundingClientRect().top <= innerHeight * 0.6) run(0);
    else if (state === 'below' && dirY < 0 && y <= stopY(C.length - 1) + 40) run(C.length - 1);
  }, { passive: true });
  if (sec.getBoundingClientRect().top <= innerHeight * 0.6) run(0);
})();

/* ===== Teams Line Up: otomatis saat tiba (sesuai video) ===== */
(() => {
  const sec = document.querySelector('.frame-2095586364'), L = window.__amgLock;
  if (!sec || !L) return;
  const $ = q => sec.querySelector(q);
  const title = $('.teams-line-up'), our = $('.our-drivers');
  const george = $('.frame-2095586360'), kimi = $('.frame-2095586359');
  const gName = $('.george-rusell'), kName = $('.kimi-antonelli');
  const gSign = $('.vector-201'), kSign = $('.subtract-2');
  const gPts = $('.frame-2095586390'), kPts = $('.frame-2095586389');
  // "Our Drivers": tiap baris ditulis kiri → kanan
  const hands = window.__amgHand(our, 'tl-hand', [[.45, .2], [.65, .3]]);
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
  const arrive = () => { sec.classList.add('tl-in'); at(title, 0.15); hands.forEach(h => h.classList.add('tl-show')); };
  const drivers = () => {                              // timing dari video (George dulu, lalu Kimi)
    at(gGlass, 0); at(gPhoto, 0); at(kGlass, 0.1); at(kPhoto, 0.1);   // video (0 = scroll): kaca + foto dari blur ±0.5s
    at(gSign, 0.8, 0.6);                               // tanda tangan George 0.8–1.4
    at(gPts, 1.2); L.scramble(gPts && gPts.querySelector('h1'), 1.2, 0.5); at(gName, 1.35);
    at(kPts, 1.3); L.scramble(kPts && kPts.querySelector('h1'), 1.3, 0.7);
    at(kSign, 1.35, 0.65); at(kName, 2.0);             // Kimi selesai ±2.0s
  };
  // parallax setelah animasi muncul selesai: tiap lapis bergerak dengan kecepatan berbeda saat discroll
  // (latar helmet lebih lambat, judul sedikit, George lebih cepat, Kimi paling cepat); 0 = posisi terkunci
  // (feedback: gambar latar helmet tanpa parallax)
  const PAR = [['.teams-line-up', 0.12], ['.our-drivers', 0.12],
    ['.frame-2095586360', 0.32], ['.george-rusell', 0.32], ['.vector-201', 0.32], ['.frame-2095586390', 0.32],
    ['.frame-2095586359', 0.48], ['.subtract-2', 0.48], ['.frame-2095586389', 0.48]];
  PAR.forEach(([q, k]) => sec.querySelectorAll(q).forEach(e => { e.classList.add('tl-par'); e.style.setProperty('--k', k); }));
  const parallax = () => {
    const anchor = sec.getBoundingClientRect().top + scrollY + 240 * ZM();
    let queued = false;
    const upd = () => { queued = false; sec.style.setProperty('--tl-d', (scrollY - anchor).toFixed(1)); };
    sec.classList.add('tl-par-on'); upd();
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(upd); } }, { passive: true });
  };
  const finish = () => { sec.classList.add('tl-ready'); arrive(); drivers(); parallax(); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.classList.add('tl-ready'); arrive(); drivers(); return; }
  if (sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('tl-ready');
  (async () => {
    await L.reached(sec);
    sec.dataset.tlBusy = '1';                          // Teams memegang kunci sampai animasinya selesai
    await L.to(sec.getBoundingClientRect().top + scrollY + 240 * ZM());   // masuk: section terkunci
    arrive();                                          // video 17.0s: latar, judul, "Our Drivers"
    await L.wait(0.9);
    drivers();                                         // video 17.9s: langsung lanjut tanpa scroll
    await L.wait(2.3);
    parallax();                                        // animasi muncul selesai → parallax aktif
    delete sec.dataset.tlBusy; L.release();
  })();
})();

/* ===== Steering Systems: intro kokpit (cincin 0→100% otomatis 3 detik, terkunci), lalu 5 fitur step per scroll (pinned) ===== */
(() => {
  const sec = document.querySelector('.option-4'), L = window.__amgLock;
  if (!sec || !L) return;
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
  const WHEEL = 'translateY(var(--swy, 140px)) scale(calc(1.2967 * var(--swk, 1)))';
  const POSE = [-27, -8, 2, 12, 18].map(a => `rotate(${a}deg)`);   // video state 2: kotak Figma 674×400 berpusat (720, 328)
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
  const hands = window.__amgHand($('.steering-systems'), 'sw-hand', [[0, .35], [.3, .4]]);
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
  thumbs.forEach((g, k) => {
    g.setAttribute('role', 'button'); g.tabIndex = 0; g.setAttribute('aria-label', FEAT[k][0]);
    const go = () => { if (!sec.classList.contains('sw-intro') && k !== cur) setFeature(k); };
    g.addEventListener('click', go);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  const finish = () => { sec.classList.remove('sw-intro'); ui.forEach(e => e.classList.remove('sw-hidden')); hands.forEach(h => h.classList.add('is-in')); setFeature(0, true); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('sw-intro'); ui.forEach(e => e.classList.add('sw-hidden'));
  setFeature(0, true); track.style.transform += ' translateX(160px)';
  // feedback 3/12: cincin kokpit bukan scroll animation lagi. Begitu user tiba, cincin terisi 0→100% sendiri selama 3 detik
  // (feedback 4/12: 2 detik; scroll tetap terkunci), lalu lanjut ke fitur steering (pinned)
  const fillRing = () => new Promise(res => {
    const render = p => { fg.style.strokeDashoffset = (1 - p).toFixed(4); tickEls.forEach(t => t.classList.toggle('is-on', p > 0 && +t.dataset.a <= p * 360 + 0.5)); pct.textContent = `(${Math.round(p * 100)}%)`; };
    if (L.ff) { render(1); return res(); }
    const DUR = 2000, t0 = performance.now(), ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    hint.classList.add('is-gone');
    (function tick(now) { const t = Math.min(1, (now - t0) / DUR); render(ease(t)); if (t < 1) requestAnimationFrame(tick); else res(); })(t0);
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
  // tengah (ukuran sama, tanpa putar) → setir miring ke pose fitur 01 + judul/konten → fitur per scroll, dua arah
  const top = () => sec.getBoundingClientRect().top + scrollY;
  let state = 'above', intro = false, lastY = scrollY, dirY = 1;
  async function playIntro() {
    await L.to(top());                                         // masuk: terkunci, tampilan kokpit
    await fillRing();                                          // cincin 0% → 100% (3 detik, otomatis)
    sec.classList.add('sw-out');                               // video 2.6s: cincin & label hilang
    await L.wait(0.35);
    sec.classList.remove('sw-intro');                          // video 2.8–3.4s: kokpit blur + memudar
    sec.querySelector('.sw-cockpit').style.opacity = '0';
    wheel.style.transform = WHEEL;                             // video 2.6–4.2s: setir diam di posisi intro selama kokpit hilang
    await L.wait(1.5);
    wheel.style.transition = 'transform .6s cubic-bezier(.45, 0, .2, 1)';
    wheel.style.transform = POSE[0];                           // video 4.2–4.7s: setir miring ke pose fitur 01 (ukuran tetap)
    await L.wait(0.25);
    setFeature(0, true);
    ui.forEach((e, k) => setTimeout(() => e.classList.remove('sw-hidden'), k * 80));   // video 4.5s: judul, garis, thumbnail, teks
    await L.wait(0.15);
    hands.forEach(h => h.classList.add('is-in'));              // video 4.6s: "Steering Systems" ditulis
    await L.wait(0.6);
    wheel.style.transition = '';
  }
  function showFeatures(i) {                                   // masuk lagi (intro sudah pernah): langsung ke fitur
    sec.classList.add('sw-out'); sec.classList.remove('sw-intro'); sec.querySelector('.sw-cockpit').style.opacity = '0';
    hands.forEach(h => h.classList.add('is-in')); ui.forEach(e => e.classList.remove('sw-hidden'));
    setFeature(i, true);
  }
  // feedback 3/12: fitur kembali di-pin, satu fitur per scroll (bawah → berikutnya, atas → sebelumnya). Setelah fitur 05 →
  // lanjut ke Aero. Dari fitur 01 scroll ke atas → keluar ke Teams; masuk lagi dari atas → pin lagi (tanpa intro kokpit).
  // Pin hanya nonaktif setelah user menyelesaikan section ini lalu kembali lagi (dari bawah atau atas): fitur dipilih lewat klik.
  let introDone = false;
  async function features() {
    for (;;) {
      const d = await L.dir();
      if (d > 0 && cur < FEAT.length - 1) { setFeature(cur + 1); await L.wait(0.7); continue; }
      if (d < 0 && cur > 0) { setFeature(cur - 1); await L.wait(0.7); continue; }
      return d;
    }
  }
  async function run() {
    state = 'active';
    if (!introDone) { await playIntro(); introDone = true; }
    else { await L.to(top(), 600); showFeatures(0); }
    if (await features() > 0) { L.release(); state = 'done'; return; }
    await L.to(Math.max(0, top() - innerHeight * 0.75), 700); L.release(); state = 'above';
  }
  addEventListener('scroll', () => {
    const y = scrollY; if (y !== lastY) dirY = y > lastY ? 1 : -1; lastY = y;
    if (L.y !== null || state !== 'above') return;
    const r = sec.getBoundingClientRect();
    if (dirY > 0 && r.top <= innerHeight * 0.6 && r.top > -innerHeight * 0.5) run();
    else if (dirY < 0 && r.top > -innerHeight && r.top < innerHeight * 0.5) { state = 'done'; showFeatures(0); }   // belum pernah masuk, datang dari bawah: tanpa pin
  }, { passive: true });
  if (sec.getBoundingClientRect().top <= innerHeight * 0.6) run();
})();

/* ===== Image sequence berulang (Aero: aero/, footer: footer/) — canvas menggantikan <img>, frame dimuat saat section
   mendekat, diputar terus selama terlihat. xfade > 0: akhir sequence di-crossfade ke awal supaya loop tanpa loncatan ===== */
window.__amgSeq = (img, dir, n, { fps = 24, xfade = 0 } = {}) => {
  // resolusi canvas = frame HD 1920×1080 (ukuran tampil tetap dari CSS)
  const c = document.createElement('canvas'); c.className = img.className; c.width = 1920; c.height = 1080;
  c.setAttribute('aria-hidden', 'true'); img.after(c); c.style.visibility = 'hidden';
  const g = c.getContext('2d'), frames = [];
  let loaded = false, on = false, raf = 0, t0 = 0;
  const load = () => {
    if (loaded) return; loaded = true;
    for (let i = 1; i <= n; i++) { const im = new Image(); im.decoding = 'async'; im.src = `${dir}/frame_${String(i).padStart(4, '0')}.avif`; frames.push(im); }
    frames[0].onload = () => { draw(want); c.style.visibility = ''; img.style.visibility = 'hidden'; };
    frames.forEach((im, k) => { if (k) im.onload = () => { if (k === want && !on) draw(k); }; });
  };
  let want = 0;
  const ok = im => im && im.complete && im.naturalWidth;
  let last = 0;
  function draw(i) {
    if (!ok(frames[i])) i = last; else last = i;
    if (!ok(frames[i])) return;
    g.globalAlpha = 1; g.drawImage(frames[i], 0, 0, c.width, c.height);
    const k = i - (n - xfade);                                // frame ujung → campur dengan frame awal
    if (xfade && k >= 0 && ok(frames[k])) { g.globalAlpha = (k + 1) / (xfade + 1); g.drawImage(frames[k], 0, 0, c.width, c.height); }
  }
  const span = n - xfade;                                     // panjang loop setelah crossfade
  function tick(t) {
    if (!on) return;
    const f = Math.floor((t - t0) / 1000 * fps);
    draw(f < n ? f : xfade + (f - n) % span);
    raf = requestAnimationFrame(tick);
  }
  const play = () => { if (on) return; load(); on = true; t0 = performance.now(); raf = requestAnimationFrame(tick); };
  const restart = () => { t0 = performance.now(); };          // putar ulang dari frame awal (tetap berjalan)
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load()), { rootMargin: '1500px 0px' }).observe(img);
  let vis = false;                                           // putar otomatis hanya selama terlihat (frame tidak dimuat saat halaman dibuka)
  new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; vis ? (c.dataset.auto && play()) : stop(); }), { rootMargin: '200px 0px' }).observe(img.parentElement);
  // frame(i): tampilkan frame tertentu (mode scrub, tanpa putar otomatis)
  return { canvas: c, play: () => { c.dataset.auto = 1; if (vis) play(); }, stop, load, restart, frame: i => { want = Math.max(0, Math.min(n - 1, i)); draw(want); } };
};

/* ===== Aero-12: masuk → mobil mengecil ke posisinya → judul → tulisan tangan → gauge → 5 nilai step per scroll ===== */
(() => {
  const sec = document.querySelector('.nerve-system'), L = window.__amgLock;
  if (!sec || !L) return;
  const $ = q => sec.querySelector(q);
  const DATA = [
    ['.node-152825', 'Peak lateral load through fast corners, held in place by the downforce the car creates.'],
    ['.node-152826', 'Thirty seconds of airflow tracked per run, mapping every wing and floor adjustment.'],
    ['.node-152827', 'The W15’s floor and wings create downforce, pressing the chassis down.'],
    ['.node-152828', 'Kilometres of tunnel running behind each aero update before it reaches the track.'],
    ['.node-152829', 'Share of total grip generated by airflow rather than the tyres alone.']
  ];
  const seq = window.__amgSeq($('img[class^="magnific-tambahkan-pattern-aerodynamic"]'), 'aero', 240, { fps: 24, xfade: 36 });
  seq.canvas.classList.add('ae-car');
  // sequence + gradient pembaur = satu aset: dibungkus satu kotak, ikut mengecil ke pojok kanan bawah bersama-sama
  const car = document.createElement('div'); car.className = 'ae-asset';
  seq.canvas.before(car); car.append(seq.canvas); const grad = $('.rectangle-33'); if (grad) car.append(grad);
  // feedback 3/12: sequence TIDAK lagi digerakkan scroll (dulu sudah jalan sendiri saat user masih di Steering dan tiba
  // di frame terakhir). Sekarang diputar terus berulang selama terlihat, dan mulai dari awal saat user tiba di section.
  const ENTRY_F = 120, STEP_F = 24;
  const toFrame = () => {};                            // (dulu: scrub frame per scroll)
  seq.play();
  // mobil + asap mengecil ke posisinya mengikuti scroll saat section masuk (0 = section baru muncul di bawah, 1 = pas di layar)
  let entryDone = false;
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
  const HALF_F = ENTRY_F / 2;                          // masuk layar = frame 0→60, mengecil = frame 60→120
  const entry = () => {
    if (entryDone) return;
    const p = Math.min(1, Math.max(0, 1 - sec.getBoundingClientRect().top / innerHeight));
    setShrink(1); toFrame(Math.round(p * HALF_F));
  };
  // fase mengecil saat ter-pin: wheel/touch/keyboard menggerakkan progres 0→1 (±1 layar scroll), dihaluskan per frame.
  // resolve 1 = selesai mengecil, -1 = user scroll ke atas di awal (keluar ke atas, kembali full screen)
  const shrink = () => new Promise(res => {
    if (L.ff) { setShrink(0); toFrame(ENTRY_F); return res(1); }
    const SPAN = 900;                                  // jarak scroll (px delta) untuk mengecil penuh
    let pt = 0, pc = 0, raf = 0, ty = null, done = false;
    const finish = d => { if (done) return; done = true; off(); cancelAnimationFrame(raf); res(d); };
    const push = dy => {
      if (dy < 0 && pt <= 0 && pc < 0.02) return finish(-1);
      pt = Math.min(1, Math.max(0, pt + dy / SPAN));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      pc += (pt - pc) * 0.14; if (Math.abs(pt - pc) < 0.002) pc = pt;
      setShrink(1 - pc); toFrame(Math.round(HALF_F + pc * HALF_F));   // linear: ukuran benar-benar mengikuti jarak scroll
      if (pc >= 1) { setShrink(0); return finish(1); }
      raf = pc !== pt ? requestAnimationFrame(tick) : 0;
    };
    // feedback 4/12: hanya gesture yang dimulai setelah section terkunci (sisa momentum dari Steering diabaikan →
    // mobil tidak mengecil & nilai tidak maju sendiri)
    const armed = performance.now();
    const onWheel = e => { if (e.cancelable) e.preventDefault(); if (L.gesture() < armed) return; push(e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY); };
    const onTS = e => { ty = e.touches[0].clientY; };
    const onTM = e => { if (ty === null) return; if (e.cancelable) e.preventDefault(); const y = e.touches[0].clientY; push((ty - y) * 1.5); ty = y; };
    const onKey = e => {
      if (['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); push(SPAN / 4); }
      else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); push(-SPAN / 4); }
    };
    const off = () => { removeEventListener('wheel', onWheel); removeEventListener('touchstart', onTS); removeEventListener('touchmove', onTM); removeEventListener('keydown', onKey); };
    addEventListener('wheel', onWheel, { passive: false }); addEventListener('touchstart', onTS, { passive: true });
    addEventListener('touchmove', onTM, { passive: false }); addEventListener('keydown', onKey);
  });
  let eq = false;
  const onEntryScroll = () => { if (!eq) { eq = true; requestAnimationFrame(() => { eq = false; entry(); }); } };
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
  const arcs = [g];
  const vals = DATA.map(([q]) => $(q));
  // feedback 3/12: gauge + 5 nilai + deskripsi dalam satu bingkai desain 900px yang diskalakan agar muat tinggi section
  // (layar besar: section lebih pendek dari 900px desain → dulu busur terpotong atas/bawah dan nilai bergeser dari busur)
  const left = document.createElement('div'); left.className = 'ae-left';
  sec.appendChild(left); left.appendChild(g); vals.forEach(v => v && left.appendChild(v)); if (desc) left.appendChild(desc);
  const fitLeft = () => left.style.setProperty('--aek', Math.min(1, sec.offsetHeight / 900).toFixed(4));
  fitLeft(); addEventListener('resize', fitLeft);
  title.classList.add('ae-p'); desc.classList.add('ae-p', 'ae-desc'); vals.forEach(v => v.classList.add('ae-p', 'ae-val'));
  arcs.forEach(a => a.classList.add('ae-arc'));
  const hands = window.__amgHand($('.aerodynamic-mechanism'), 'ae-hand', [[0, .45], [.4, .5]]);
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
  const finish = () => { entryDone = true; car.style.transform = 'none'; seq.play(); sec.classList.add('ae-ready', 'ae-in'); [title, desc, ...vals, ...arcs].forEach(e => e.classList.add('is-in')); hands.forEach(h => h.classList.add('is-in')); setVal(DATA.length - 1, true); };
  // feedback: pin 5 langkah hanya saat pertama datang dari atas; dari bawah / setelahnya section bebas di-scroll dan
  // nilai 5.0G, 30s, … bisa diklik untuk mengganti deskripsi
  vals.forEach((v, k) => {
    v.setAttribute('role', 'button'); v.tabIndex = 0;
    const go = () => { if (!sec.classList.contains('ae-in') || k === vi) return; vi = k; setVal(k); toFrame(ENTRY_F + k * STEP_F); };
    v.addEventListener('click', go);
    v.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('ae-ready');
  addEventListener('scroll', onEntryScroll, { passive: true }); entry();
  // nilai per scroll, dua arah: bawah → nilai berikutnya (setelah 35% lanjut ke Driven), atas → nilai sebelumnya
  // (dari 5.0G keluar ke atas ke Steering). Masuk lagi dari atas/bawah → langsung ke nilai pertama/terakhir.
  const top = () => sec.getBoundingClientRect().top + scrollY;
  let state = 'above', intro = false, lastY = scrollY, dirY = 1;
  async function playIntro() {
    seq.restart();                                             // feedback 3/12: sequence mulai dari awal saat tiba
    await L.to(top(), 450);
    entryDone = true; removeEventListener('scroll', onEntryScroll); setShrink(1);
    if (await shrink() < 0) return false;               // scroll ke atas sebelum mengecil: keluar ke atas
    sec.classList.add('ae-in');
    await L.wait(0.5);
    title.classList.add('is-in');                              // AERO-12 blur → tajam
    await L.wait(0.5);
    hands.forEach(h => h.classList.add('is-in'));              // "Aerodynamic Mechanism"
    await L.wait(0.9);
    arcs.forEach(a => a.classList.add('is-in'));               // gauge tergambar
    vals.forEach((v, k) => setTimeout(() => v.classList.add('is-in'), 200 + k * 90));
    await L.wait(1.1);
    vi = 0; setVal(0, true); desc.classList.add('is-in');      // 5.0G
    await L.wait(0.6);
    return true;
  }
  async function run() {
    state = 'active';
    intro = true;
    if (!await playIntro()) {                          // batal di fase mengecil → kembali ke atas, siap masuk lagi
      entryDone = false; addEventListener('scroll', onEntryScroll, { passive: true });
      await L.to(Math.max(0, top() - innerHeight * 0.75), 700); L.release(); entry(); state = 'above'; return;
    }
    for (;;) {
      const d = await L.dir(true);
      if (d > 0 && vi < DATA.length - 1) { vi++; setVal(vi); toFrame(ENTRY_F + vi * STEP_F); await L.wait(0.6); continue; }
      if (d < 0 && vi > 0) { vi--; setVal(vi); toFrame(ENTRY_F + vi * STEP_F); await L.wait(0.6); continue; }
      if (d > 0) { toFrame(239); await L.to(top() + innerHeight * 0.35, 600); }
      else await L.to(Math.max(0, top() - innerHeight * 0.75), 700);
      L.release(); state = 'done'; return;              // feedback: setelah itu tidak di-pin lagi (nilai dipilih dengan klik)
    }
  }
  addEventListener('scroll', () => {
    const y = scrollY; if (y !== lastY) dirY = y > lastY ? 1 : -1; lastY = y;
    if (L.y !== null || state !== 'above') return;
    const r = sec.getBoundingClientRect();
    if (dirY > 0 && r.top <= innerHeight * 0.04 && r.top > -innerHeight * 0.5) run(0);
    else if (dirY < 0 && r.top > -innerHeight && r.top < innerHeight * 0.5) { state = 'done'; finish(); vi = DATA.length - 1; }   // dari bawah: langsung tampil, tanpa pin
  }, { passive: true });
})();

/* ===== Driven Ecosystem: otomatis saat section terlihat ===== */
(() => {
  const sec = document.querySelector('.option-5'), L = window.__amgLock;
  if (!sec) return;
  const $ = q => sec.querySelector(q);
  // logo: duplikat isi kolom supaya gulirannya tanpa putus
  // (isi diulang 3× → kolom selalu lebih tinggi dari area tampil di posisi mana pun, tanpa celah kosong)
  ['.frame-2095586622', '.frame-2095586624'].forEach(q => { const c = $(q); if (!c) return; const orig = [...c.children];
    for (let k = 0; k < 2; k++) orig.forEach(ch => { const d = ch.cloneNode(true); d.setAttribute('aria-hidden', 'true'); c.appendChild(d); }); });
  // guliran tanpa batas sesuai arah munculnya: kolom kiri terus turun, kolom kanan terus naik
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const cols = [[$('.frame-2095586622'), 1, 32], [$('.frame-2095586624'), -1, 28]].filter(c => c[0]);   // [kolom, arah, px/detik]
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
        off[k] = (off[k] + v * boost * dt) % half;
        c.style.transform = `translate3d(0, ${(dir > 0 ? off[k] - half : -off[k]).toFixed(1)}px, 0)`;
      });
      raf = requestAnimationFrame(loop);
    }
    new IntersectionObserver(es => {
      visible = es.some(e => e.isIntersecting);
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }, { rootMargin: '200px 0px' }).observe(sec);
  }
  const title = $('.driven-ecosystem'), stat = $('.frame-2095586405-3'), text = $('[class^="a-showcase-of-confidence"]'), logos = $('.frame-2095586625');
  const at = (e, d) => { if (!e) return; e.style.setProperty('--d', d + 's'); e.classList.add('is-in'); };
  [title, stat, text, logos].forEach(e => e && e.classList.add('de-p'));
  // video: "Our Partner" di ujung kanan bawah ECOSYSTEM (export Figma menaruhnya di dalam kolom logo yang ter-clip)
  const op = $('.our-partner');
  if (op && op.offsetParent && op.offsetParent !== sec) {
    const par = op.offsetParent, x = op.offsetLeft + par.offsetLeft, y = op.offsetTop + par.offsetTop;
    sec.appendChild(op); op.style.left = (x - 437) + 'px'; op.style.top = (y + 20) + 'px';
  }
  const hands = window.__amgHand($('.our-partner'), 'de-hand', [[0, .3], [.3, .45]]);
  const play = () => {
    at(title, 0); hands.forEach(h => setTimeout(() => h.classList.add('is-in'), 700));
    at(stat, 1.4); L && L.scramble(stat && stat.querySelector('h1'), 1.4, 0.8); at(text, 1.6);
    at(logos, 2.0); at($('.frame-2095586622'), 2.0); at($('.frame-2095586624'), 2.15);   // logo masuk dari atas & bawah
  };
  if (sec.getBoundingClientRect().top < innerHeight * 0.5) { at(title, 0); [stat, text, logos, $('.frame-2095586622'), $('.frame-2095586624')].forEach(e => at(e, 0)); hands.forEach(h => h.classList.add('is-in')); return; }
  sec.classList.add('de-ready');
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); play(); }, { rootMargin: '0px 0px -35% 0px' });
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
  const seq = window.__amgSeq($('img[class^="magnific-generate-image-ini"]'), 'footer', 180);
  const car = seq.canvas; car.classList.add('jc-car', 'jc-seq');
  const push = $('.pushing'), move = $('.movement'), news = $('[class^="get-weekly-race"]'), form = $('.frame-2095586580'), foot = $('.frame-2095586634'), foot2 = $('.frame-2095586438');
  [push, move].forEach(e => e && e.classList.add('jc-p'));
  [news, form, foot, foot2].forEach(e => e && e.classList.add('jc-p', 'jc-up'));
  const hands = window.__amgHand($('.join-our-community'), 'jc-hand', [[0, .4], [.35, .55]]);
  const at = (e, d) => { if (!e) return; e.style.setProperty('--d', d + 's'); e.classList.add('is-in'); };
  let played = false;
  const play = () => { played = true; at(push, 0); at(move, 0.2); hands.forEach(h => setTimeout(() => h.classList.add('is-in'), 550)); at(news, 1.1); at(form, 1.25); };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || sec.getBoundingClientRect().top < innerHeight * 0.2) { seq.load(); seq.frame(179); play(); [foot, foot2].forEach(e => at(e, 0)); return; }
  sec.classList.add('jc-ready');
  // masuk: hidung mobil muncul dari kanan → mobil melaju ke posisi akhir sambil image sequence diputar (ban berputar,
  // berhenti di frame terakhir/ban hitam) → setelah sampai, baru konten (PUSHING/MOVEMENT, tulisan tangan, form) muncul
  car.style.transform = 'translate3d(3500px, 0, 0)';
  let started = false;
  const DRIVE = 3120;                                  // ms (feedback: 30% lebih lama)
  async function drive() {
    started = true; seq.load();
    const L = window.__amgLock;
    if (L) await L.to(sec.getBoundingClientRect().top + scrollY, 780);   // pinned: tunggu mobil sampai & konten muncul
    const t0 = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - t0) / DRIVE), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // ease-in-out: mulai & berhenti halus
      car.style.transform = `translate3d(${((1 - e) * 3500).toFixed(1)}px, 0, 0)`;
      seq.frame(Math.round(t * 179));
      if (t < 1) requestAnimationFrame(step); else { play(); setTimeout(() => { L && L.release(); update(); }, 1600); }   // konten selesai → lepas pin
    })(t0);
  }
  function update() {
    const r = sec.getBoundingClientRect();
    if (!started && r.top < innerHeight * 0.45) drive();
    if (played && foot && foot.getBoundingClientRect().top < innerHeight * 0.92) { at(foot, 0); at(foot2, 0.12); }
  }
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } }, { passive: true }); update();
})();

/* ===== Smooth scroll seluruh halaman (feedback): wheel/trackpad digerakkan halus dengan easing (lerp), seperti Lenis.
   Mengalah ke kunci section: selama window.__amgLock memegang scroll (atau event sudah dipakai section), tidak ikut campur.
   Touch & prefers-reduced-motion tetap scroll bawaan browser. ===== */
(() => {
  const L = window.__amgLock;
  if (!L || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const EASE = 0.1;                                    // makin kecil makin halus/lambat
  let target = scrollY, cur = scrollY, raf = 0;
  L.shift = d => { target += d; cur += d; };           // halaman bergeser d px (mis. pin hero dilipat): ikut geser
  const max = () => document.documentElement.scrollHeight - innerHeight;
  let lastT = 0;
  function step(now) {
    if (L.y !== null || L.auto) { raf = 0; return; }   // section mengambil alih scroll
    // berbasis waktu (bukan per frame): saat fps turun di section berat, scroll tetap secepat biasa (tidak terasa freeze)
    const dt = Math.min(100, lastT ? now - lastT : 16.7); lastT = now;
    cur += (target - cur) * (1 - Math.pow(1 - EASE, dt / 16.7));
    if (Math.abs(target - cur) < 0.5) cur = target;
    scrollTo(0, cur);
    raf = cur !== target ? requestAnimationFrame(step) : 0;
  }
  addEventListener('wheel', e => {
    if (e.defaultPrevented || e.ctrlKey || L.y !== null || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.target.closest && e.target.closest('.cm-ui, .rc-panel, textarea, select')) return;   // panel yang bisa di-scroll sendiri
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!raf) target = cur = scrollY;                  // mulai dari posisi sekarang (bisa berubah oleh scrollbar/keyboard/section)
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
  btn.addEventListener('click', () => set(!open));
  btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(!open); } });
  menu.addEventListener('click', e => { if (e.target === menu) set(false); });                 // klik di luar panel
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { set(false); btn.focus(); } });
  const block = e => { if (open && e.cancelable) e.preventDefault(); };                         // halaman tidak ikut scroll saat menu terbuka
  addEventListener('wheel', block, { passive: false }); addEventListener('touchmove', block, { passive: false });
  const target = k => k === 'aero' ? (document.querySelector('.aerodynamic-mechanism') || {}).closest?.('.nerve-system') : document.querySelector(k);
  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const el = target(a.dataset.go); set(false);
    if (!el) return;
    // Lompat ke section: layar ditutup hitam sebentar, halaman di-fast-forward melewati section di tengah
    // (urutan animasi & kunci scroll mereka selesai seketika), lalu berhenti tepat di section tujuan yang diputar normal
    const L = window.__amgLock, frame = () => new Promise(r => setTimeout(r, 40));
    const scrolled = () => new Promise(r => { const t = setTimeout(r, 400); addEventListener('scroll', () => { clearTimeout(t); setTimeout(r, 0); }, { once: true }); });
    const destY = () => el.getBoundingClientRect().top + scrollY;
    setTimeout(async () => {
      cover.classList.add('is-on'); await new Promise(r => setTimeout(r, 320));
      if (L) { L.release(); L.auto = false; }
      if (L && destY() > scrollY + innerHeight) {
        L.ff = true;
        // berhenti saat tepi atas tujuan tepat di bawah layar: section sebelumnya sudah terpicu & selesai, tujuan belum
        for (let i = 0; i < 80 && scrollY < destY() - innerHeight - 2; i++) {
          scrollTo({ top: Math.min(scrollY + innerHeight * 0.6, destY() - innerHeight), behavior: 'instant' });
          await scrolled(); await frame();               // tunggu event scroll benar-benar terkirim ke semua section
        }
        for (let i = 0; i < 4; i++) await frame();
        L.ff = false; L.release();
      } else if (L && destY() < scrollY) {
        // ke atas: berhenti satu layar di atas tujuan dulu, supaya tujuan dimasuki dari atas (mulai dari awal)
        L.ff = true;
        scrollTo({ top: Math.max(0, destY() - innerHeight), behavior: 'instant' });
        await scrolled(); for (let i = 0; i < 4; i++) await frame();
        L.ff = false; L.release();
      }
      for (let i = 0; i < 3; i++) { scrollTo({ top: destY(), behavior: 'instant' }); await frame(); await frame(); }
      cover.classList.remove('is-on');
    }, 380);
  }));
})();

/* Link teks (footer + menu): hover → huruf dissolve blur, muncul lagi dari kiri ke kanan sampai utuh (feedback: arah dibalik) */
(() => {
  const links = document.querySelectorAll('.option-6 .subscribe, .option-6 .frame-2095586584 > h5, .option-6 .frame-2095586438 > div > div > h5, .nm-list a');
  links.forEach(el => {
    const t = el.textContent;
    el.setAttribute('aria-label', t.trim());
    el.innerHTML = [...t].map((ch, i) => `<span class="lk-c" aria-hidden="true" style="--r:${i}">${ch}</span>`).join('');
    el.classList.add('ft-link');
    el.addEventListener('mouseenter', () => { el.classList.remove('lk-play'); void el.offsetWidth; el.classList.add('lk-play'); });
  });
})();
}
