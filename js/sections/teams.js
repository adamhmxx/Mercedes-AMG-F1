import { EASES, CFG } from '../config.js';
import { onFrame } from '../core/ticker.js';
import { L } from '../core/scroll.js';
import { ZM, REDUCED, setVars, fit, timeline, handwriting } from '../core/utils.js';

/* ===== Teams Line Up: otomatis saat tiba (sesuai video) ===== */
export default function teams() {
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
  // kaca (backdrop blur) harus muncul bersamaan dengan kartu. filter blur di pembungkus kartu mematikan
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
  let tk = 1;
  { const c = CFG.teams; tk = plan().tk; setVars(sec, { '--tk': tk.toFixed(4), '--fs': c.gerak, '--ez': EASES[c.ease] }); }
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
  // (gambar latar helmet tanpa parallax)
  const PAR = [['.teams-line-up', 0.12], ['.our-drivers', 0.12],
    ['.frame-2095586360', 0.32], ['.george-rusell', 0.32], ['.vector-201', 0.32], ['.frame-2095586390', 0.32],
    ['.frame-2095586359', 0.48], ['.subtract-2', 0.48], ['.frame-2095586389', 0.48]];
  PAR.forEach(([q, k]) => sec.querySelectorAll(q).forEach(e => { e.classList.add('tl-par'); e.style.setProperty('--k', k); }));
  const parallax = () => {
    const r0 = () => -240 * ZM();                     // posisi terkunci: tepi atas section 240px (desain) di atas layar
    const upd = () => {                                // di luar layar tidak menyentuh style
      const r = sec.getBoundingClientRect();
      if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
      sec.style.setProperty('--tl-d', ((r0() - r.top)).toFixed(1));
    };
    sec.classList.add('tl-par-on'); upd();
    onFrame.add(upd);
  };
  const finish = () => { sec.classList.add('tl-ready'); arrive(); drivers(); parallax(); };
  if (REDUCED) { sec.classList.add('tl-ready'); arrive(); drivers(); return; }
  if (sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('tl-ready');
  const y = () => sec.getBoundingClientRect().top + scrollY + 240 * ZM();
  async function run() {
    const c = CFG.teams, p = plan();
    await L.to(y(), c.geser * 1000, sec);              // masuk: section terkunci
    await timeline([
      [0, arrive],                                     // video 17.0s: latar, judul, "Our Drivers"
      [c.pembalap, drivers],                           // video 17.9s: langsung lanjut tanpa scroll
      [(p.lock - p.base) / p.tk, () => { parallax(); L.release(sec); }],   // parallax aktif begitu scroll dibuka
    ], p.tk, L.wait);
  }
  L.reached(sec).then(run);
}
