import { EASES, CFG } from '../config.js';
import { raf, onResize } from '../core/ticker.js';
import { L } from '../core/scroll.js';
import { REDUCED, setVars, fit, handwriting } from '../core/utils.js';

/* ===== Driven Ecosystem: otomatis saat section terlihat ===== */
export default function driven() {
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
    let period = [];
    const measure = () => { period = cols.map(([c]) => c.scrollHeight / 3); };
    onResize(measure);
    // saat user scroll, kecepatan kedua kolom naik 20% lalu perlahan kembali ke kecepatan normal
    let last = 0, visible = false, frame = 0, boost = 1, act = -1e9;
    const poke = () => { act = performance.now(); };
    ['wheel', 'scroll', 'touchmove'].forEach(t => addEventListener(t, poke, { passive: true }));
    function loop(now) {                               // jalan hanya selama section terlihat
      if (!visible) { frame = 0; return; }
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const goal = now - act < 160 ? 1.2 : 1;          // masih scroll → menuju +20% (cepat); berhenti → kembali pelan
      boost += (goal - boost) * (1 - Math.exp(-dt / (goal > boost ? 0.25 : 1.4)));
      cols.forEach(([c, dir, v], k) => {
        const half = period[k]; if (!half) return;   // satu periode = satu set logo
        off[k] = (off[k] + CFG.driven[v] * boost * dt) % half;
        c.style.transform = `translate3d(0, ${(dir > 0 ? off[k] - half : -off[k]).toFixed(1)}px, 0)`;
      });
      frame = raf(loop);
    }
    new IntersectionObserver(es => {
      visible = es.some(e => e.isIntersecting);
      if (visible) measure();
      if (visible && !frame) { last = performance.now(); frame = raf(loop); }
    }, { rootMargin: '200px 0px' }).observe(sec);
  }
  const plan = () => { const c = CFG.driven, g = c.gerak; return fit(c.total, 0, [[0, 0.8 * g], [c.tulisan + 0.3, 0.45 * g], [c.angka, 0.8 * g], [c.angka + 0.8, 0], [c.teks, 0.8 * g], [c.logo + 0.15, c.lamaLogo]]); };
  let tk = 1;
  { const c = CFG.driven; tk = plan().tk; setVars(sec, { '--tk': tk.toFixed(4), '--fs': c.gerak, '--ez': EASES[c.ease], '--logo': c.lamaLogo + 's' }); }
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
    at(title, 0); setTimeout(() => hands.forEach(h => h.classList.add('is-in')), c.tulisan * tk * 1000);
    at(stat, c.angka); L.scramble(stat && stat.querySelector('h1'), c.angka * tk, 0.8 * tk); at(text, c.teks);
    at(logos, c.logo); at($('.frame-2095586622'), c.logo); at($('.frame-2095586624'), c.logo + 0.15);   // logo masuk dari atas & bawah
  };
  if (sec.getBoundingClientRect().top < innerHeight * 0.5) { at(title, 0); [stat, text, logos, $('.frame-2095586622'), $('.frame-2095586624')].forEach(e => at(e, 0)); hands.forEach(h => h.classList.add('is-in')); return; }
  sec.classList.add('de-ready');
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); play(); }, { rootMargin: '0px 0px -35% 0px' });
  io.observe(sec);
}
