import { CFG } from '../config.js';
import { raf } from '../core/ticker.js';
import { REDUCED } from '../core/utils.js';

/* Next Races: countdown (sesuai video) – saat section terlihat, angka muncul dari transparan ke putih
   sambil menghitung mundur cepat dari angka lebih besar (±+25 hari / +20 jam) lalu melambat sampai nilai asli; setelah itu live */
export default function createCountdown() {
  const els = [...document.querySelectorAll('.nr-count')];
  if (!els.length) return () => {};
  const target = Date.now() + ((30 * 24 + 23) * 3600 + 59 * 60 + 59) * 1000;   // 30 hari 23 jam dari saat halaman dibuka
  const parts = () => {
    const ms = Math.max(0, target - Date.now());
    return { DAYS: Math.floor(ms / 864e5), HRS: Math.floor(ms / 36e5) % 24 };
  };
  const EXTRA = { DAYS: 25, HRS: 20 };                // angka awal = nilai asli + EXTRA (video: 55→30, 43→23)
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
    const DUR = CFG.next.angka * 1000;   // video: 55 → 30 dalam ±0.8s
    const end = parts();
    if (REDUCED) { set(end); els.forEach(el => el.style.opacity = '1'); return; }
    const t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3);         // cepat di awal, melambat di akhir
    (function step(now) {
      const t = Math.min(1, (now - t0) / DUR), e = ease(t);
      const v = {};
      for (const u in end) v[u] = Math.round(end[u] + EXTRA[u] * (1 - e));
      set(v);
      const f = ease(Math.min(1, (now - t0) / 350));   // video: redup (±25%) → putih penuh dalam ±0.35s, hitungan tetap jalan
      els.forEach(el => el.style.opacity = (0.25 + 0.75 * f).toFixed(3));
      if (t < 1) raf(step);
      else { set(parts()); setInterval(() => set(parts()), 1000); }   // live
    })(t0);
  }
  return play;                                       // dipanggil oleh urutan section Next Races
}
