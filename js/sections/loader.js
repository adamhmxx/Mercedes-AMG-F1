import { EASES, CFG } from '../config.js';
import { raf, onResize } from '../core/ticker.js';
import { REDUCED, SCROLL_KEYS, setVars, splitLetters } from '../core/utils.js';

/* ===== Loading screen (lama tetap: CFG.loader.total): jajargenjang ke-k berkedip lalu menyala, persen & garis mengikuti waktu. 100% → konten loader hilang →
   potongan jajargenjang latar naik bergantian → appear hero (mobil, SILVER/ARROWS per huruf, nav, kartu). ===== */
export default function loader() {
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
  // huruf masuk dari samping sesuai posisinya (SILVER dari kanan, ARROWS dari kiri) dari balik mask kotak teksnya;
  // huruf terdepan bergerak duluan supaya tidak saling tumpuk
  const silver = document.querySelector('.april-16th'), arrows = document.querySelector('.saudi-arabia');
  const heroEls = [document.querySelector('.hero-secition'), document.querySelector('.site-nav')];
  const split = () => { const j = CFG.hero.jarak; return [splitLetters(silver && silver.querySelector('.april-16th__j8ctig'), silver, 0.2, true, j), splitLetters(arrows, arrows, 0.35, false, j)].filter(Boolean); };
  const letters = split();
  { const c = CFG.hero; heroEls.forEach(e => setVars(e, { '--ld': c.huruf + 's', '--zoom': c.zoom + 's', '--nav': c.nav + 's', '--kartu': c.kartu + 's', '--ez': EASES[c.ease] }));
    setVars(document.querySelector('.hero-pin'), { '--layar': c.layar }); }
  const heroEnd = () => { const c = CFG.hero; return Math.max(c.zoom, c.nav + 0.9, c.kartu + 0.9, 0.35 + 5 * c.jarak + c.huruf); };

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
  onResize(() => { if (!ld.classList.contains('is-out')) slices(); });

  // lama loader selalu tetap (CFG.loader.total), tidak menunggu aset.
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
  let RUN = 0, t0 = 0, seg = 0, lastPct = -1;
  function start() {
    RUN = plan().run * 1000; t0 = performance.now(); seg = 0; lastPct = -1;
    ld.style.setProperty('--bl', (RUN / polys.length / 3000).toFixed(4) + 's');
    raf(tick);
  }
  function tick() {
    const t = Math.min(1, (performance.now() - t0) / RUN);
    const s = Math.min(polys.length, Math.floor(t * polys.length + 1e-6));
    while (seg < s) { polys[seg].classList.remove('is-fill'); polys[seg].classList.add('is-on'); seg++; }
    if (seg < polys.length) polys[seg].classList.add('is-fill');
    const p = Math.floor(t * 100);
    if (p !== lastPct) { pctEl.textContent = p; lastPct = p; }
    line.style.setProperty('--p', t.toFixed(4));
    if (t >= 1) exit(); else raf(tick);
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
    letters.forEach(s => s.measure());                                 // ukur ulang lebar teks (font sudah ter-load)
    ld.classList.add('is-done');                                       // semua jajargenjang berkedip
    await wait(550);
    ld.classList.add('is-clear');                // konten loader hilang
    await wait(360);
    ld.classList.add('is-out');                                        // potongan jajargenjang naik bergantian
    await wait(REDUCED ? 360 : plan().out * 1000);
    root.classList.remove('is-loading');
    warmUp();
    if (REDUCED) { root.classList.remove('hero-pre'); letters.forEach(s => s.restore()); ld.classList.add('is-gone'); return; }
    setTimeout(() => ld.classList.add('is-gone'), 300);
    await appear();
  }
  async function appear() {                                            // appear hero
    root.classList.add('hero-anim');
    raf(() => raf(() => root.classList.remove('hero-pre')));
    await wait(heroEnd() * 1000 + 400);
    root.classList.remove('hero-anim'); letters.forEach(s => s.restore());
  }
  start();
}
