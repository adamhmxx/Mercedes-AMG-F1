import { EASES, CFG } from '../config.js';
import { raf, onFrame, onResize } from '../core/ticker.js';
import { L } from '../core/scroll.js';
import { REDUCED, setVars, replay, handwriting } from '../core/utils.js';

/* ===== Anatomy of Speed: scroll bebas, callout aktif mengikuti posisi scroll ===== */
export default function anatomy() {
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
  // highlight tiap bagian (bentuk harus persis bagian mobil, bukan poligon Figma): siluet bagian diambil dari
  // video (cincin glow saat menyala) → gambar putih per bagian; glow = pita lembut di tepi siluet (filter SVG #hl-glow)
  // [scanner, gambar, kiri, atas, lebar, tinggi] dalam koordinat section (px)
  // potongan (masking) highlight mengikuti bentuk "Front Line" tiap Scanner di Figma (Anatomy, node 2337:574)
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
    spinRaf = raf(spin);
  }
  function playCallout(c) {                            // timing dari video
    if (lit && lit !== c.hlEl) lit.classList.remove('an-hl');          // highlight sebelumnya padam
    if (c.hlEl) { replay(c.hlEl, 'an-hl'); lit = c.hlEl; }
    if (lit && !spinRaf) spinRaf = raf(spin);
    const t = CFG.anatomy;
    show(c.car, 0); show(c.line, t.garis); show(c.end, t.garis + 0.37 * t.gerak);
    show(c.box, t.kotak); show(c.num, t.kotak + 0.05); show(c.text, t.teks); show(c.illu, t.gambar);
  }
  const hideCallout = c => ['car', 'line', 'end', 'box', 'num', 'text', 'illu'].forEach(k => { if (!c[k]) return; clearTimeout(timers.get(c[k])); timers.delete(c[k]); c[k].classList.remove('an-show'); });
  { const c = CFG.anatomy; setVars(sec, { '--card': c.mobil + 's', '--fs': c.gerak, '--ez': EASES[c.ease] }); }
  const finish = () => { writeTitle(); sec.classList.add('an-ready', 'an-car'); C.forEach(c => Object.entries(c).forEach(([k, e]) => e && e.classList && k !== 'hlEl' && e.classList.add('an-show'))); };
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('an-ready');
  // tembok & mobil = 2 gambar 13 megapiksel: di-decode ±2 layar sebelum terlihat. Kalau baru di-decode saat masuk layar, halaman tersendat
  const near = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return; near.disconnect();
    sec.querySelectorAll('img.bg, img.f1').forEach(im => { im.loading = 'eager'; im.decode().catch(() => {}); });
  }, { rootMargin: '200% 0px' });
  near.observe(sec);
  // tanpa step per scroll & tanpa kunci. Callout yang kotaknya paling dekat ke tengah layar aktif (satu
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
  onFrame.add(update); onResize(update);
  update();
}
