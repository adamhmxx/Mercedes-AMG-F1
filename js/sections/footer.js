import { EASES, CFG } from '../config.js';
import { raf, onFrame } from '../core/ticker.js';
import { loopSequence } from '../core/sequence.js';
import { L } from '../core/scroll.js';
import { REDUCED, setVars, fit, sleep, handwriting } from '../core/utils.js';

/* ===== Join our community: mobil masuk dari kanan (sequence diputar) → sampai di posisi → teks/form/footer muncul ===== */
export default function footer() {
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
  let tk = 1;
  { const c = CFG.footer; tk = plan().tk; setVars(sec, { '--tk': tk.toFixed(4), '--fs': c.gerak, '--ez': EASES[c.ease] }); }
  const push = $('.pushing'), move = $('.movement'), news = $('[class^="get-weekly-race"]'), form = $('.frame-2095586580'), foot = $('.frame-2095586634'), foot2 = $('.frame-2095586438');
  [push, move].forEach(e => e && e.classList.add('jc-p'));
  [news, form, foot, foot2].forEach(e => e && e.classList.add('jc-p', 'jc-up'));
  [foot, foot2].forEach(e => e && e.style.setProperty('--tk', 1));
  const hands = handwriting($('.join-our-community'), 'jc-hand', [[0, .4], [.35, .55]]);
  const at = (e, d) => { if (!e) return; e.style.setProperty('--d', d + 's'); e.classList.add('is-in'); };
  let played = false;
  const play = () => { played = true; at(push, 0); at(move, 0.2 * tk); const c = CFG.footer; setTimeout(() => hands.forEach(h => h.classList.add('is-in')), c.tulisan * tk * 1000); at(news, c.form * tk); at(form, (c.form + 0.15) * tk); };
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.2) { seq.load(); seq.frame(179); play(); [foot, foot2].forEach(e => at(e, 0)); return; }
  sec.classList.add('jc-ready');
  // masuk: hidung mobil muncul dari kanan → mobil melaju ke posisi akhir sambil image sequence diputar (ban berputar,
  // berhenti di frame terakhir/ban hitam) → setelah sampai, baru konten (PUSHING/MOVEMENT, tulisan tangan, form) muncul
  car.style.transform = 'translate3d(3500px, 0, 0)';
  let started = false;
  const y = () => sec.getBoundingClientRect().top + scrollY;
  async function drive() {
    started = true; seq.load();
    const c = CFG.footer, p = plan(), DRIVE = c.mobil * tk * 1000;
    await L.to(y(), c.geser * tk * 1000, sec);   // pinned: tunggu mobil sampai & konten muncul
    const t0 = performance.now();
    await new Promise(res => (function step(now) {
      const t = Math.min(1, (now - t0) / DRIVE), e = (1 - Math.cos(Math.PI * t)) / 2;   // sinus: mulai, melaju & berhenti halus
      car.style.transform = `translate3d(${((1 - e) * 3500).toFixed(1)}px, 0, 0)`;
      seq.frame(Math.round(t * 179));
      if (t >= c.konten && !played) play();            // konten mulai muncul saat mobil hampir berhenti (menyambung)
      if (t < 1) raf(step); else res();
    })(t0));
    await sleep(p.lock - (c.geser + c.mobil) * tk);    // konten hampir selesai → lepas pin
    L.release(sec); update();
  }
  function update() {
    const r = sec.getBoundingClientRect();
    if (!started && r.top < innerHeight * 0.45) drive();
    if (played && foot && foot.getBoundingClientRect().top < innerHeight * 0.92) { at(foot, 0); at(foot2, 0.12); }
  }
  onFrame.add(update); update();
}
