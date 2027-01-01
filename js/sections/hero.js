import { CFG } from '../config.js';
import { onFrame, onResize } from '../core/ticker.js';
import { frameLoader, preloadAll } from '../core/sequence.js';
import { L } from '../core/scroll.js';
import { ZM, clamp01, smooth } from '../core/utils.js';

/* Hero image sequence: 301 frame diputar sesuai scroll */
export default function hero() {
  const FRAMES = 301, EXT = '.avif';                  // sequence HD (301 frame) di folder frame/
  const pin = document.querySelector('.hero-pin');
  const hero = document.querySelector('.hero-secition');
  const canvas = document.querySelector('.hero-canvas');
  if (!pin || !hero || !canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  const movers = [...document.querySelectorAll('.hero-move')];
  const W = 1440, H = 900;
  let current = -1, shown = -1, lastDir = 1, freed = false, warmed = false;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // resolusi canvas = resolusi asli frame (1280×720) setelah object-fit cover. Lebih besar dari itu tidak menambah detail
  // (frame hanya diperbesar), tapi sangat memperberat drawImage di layar retina / besar (dulu sampai 4320px lebar)
  const sizeCanvas = () => {
    const hh = hero.clientHeight || H, k = Math.min(dpr * ZM(), 1 / Math.max(W / 1280, hh / 720));
    const w = Math.round(W * k), h = Math.round(hh * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; current = shown = -1; freed = false; }
  };
  sizeCanvas();

  // frame di-decode di luar main thread, hanya di sekitar posisi scroll (lihat frameLoader)
  const F = frameLoader(i => 'frame/frame_' + String(i + 1).padStart(4, '0') + EXT, FRAMES,
    { ahead: 16, behind: 6, onReady: () => { if (shown !== current) update(); } });

  function draw(img) {            // object-fit: cover
    const cw = canvas.width, ch = canvas.height, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const s = Math.max(cw / iw, ch / ih);
    const w = iw * s, h = ih * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  let heroDone = false, folded = false, armed = false;   // heroDone: sequence pernah sampai akhir (tidak diputar ulang)
  function update(force) {
    if (folded && armed && !force && canvas.__fade === 0 && pin.getBoundingClientRect().bottom <= 0) {   // hero di luar layar
      if (shown === 0 && !freed) { freed = true; F.free(); }   // state 1 sudah tergambar di canvas: memori frame dilepas
      return;
    }
    const r = pin.getBoundingClientRect();
    const total = r.height - Math.max(innerHeight, hero.getBoundingClientRect().height);
    let p = total > 0 ? clamp01(-r.top / total) : 0, fade = 1;
    if (p >= 1) heroDone = true;
    if (p > 0 && !warmed) { warmed = true; preloadAll(); }   // user mulai scroll: sequence section lain diunduh di latar
    if (folded && !armed) {
      // baru dilipat & hero masih di layar (user sedang turun ke podium): tetap frame terakhir (hitam), jangan kembali
      // ke state 1. Mode "kembali dari podium" baru aktif setelah hero benar-benar keluar layar
      if (hero.getBoundingClientRect().bottom <= 0) armed = true;
      p = 1;
    }
    if (folded && armed) {
      // hero sudah jadi section biasa. Saat user kembali dari podium, frame terakhir (hitam) berganti ke
      // state 1 secara bertahap mengikuti seberapa banyak hero terlihat, bukan layar hitam lalu konten muncul tiba-tiba
      p = 0;
      const hr = hero.getBoundingClientRect(), v = clamp01(hr.bottom / Math.min(innerHeight, hr.height));
      fade = smooth(v);
    } else if (heroDone) p = 1;                       // menunggu dilipat: tahan frame terakhir (tidak lompat ke state 1)
    if (canvas.__fade !== fade) { canvas.style.opacity = fade >= 1 ? '' : fade.toFixed(3); canvas.__fade = fade; }

    const idx = F.q(Math.min(FRAMES - 1, Math.floor(p * FRAMES)));
    if (idx !== current) { if (current >= 0) lastDir = idx > current ? 1 : -1; current = idx; F.want(idx, lastDir); }
    if (force || shown !== idx) {
      const f = F.get(idx);
      if (f && (force || f.i !== shown)) { draw(f.im); shown = f.i; }
    }

    // SILVER, ARROWS & Closest Races dissolve begitu sequence mencapai 30% (muncul lagi di bawah 30%);
    // setelah dilipat: muncul saat lebih dari separuh hero terlihat
    const gone = folded && armed ? fade < 0.5 : p >= CFG.hero.hilang;
    if (movers.gone !== gone) { movers.gone = gone; movers.forEach(el => el.classList.toggle('hero-gone', gone)); }
  }

  // begitu sequence selesai (hero menempel di bawah pin), pin hero dilipat jadi setinggi hero biasa
  // (sekali untuk seluruh kunjungan). Tanpa ini, balik ke hero dari podium harus melewati ±2 layar pin berisi frame hitam
  // (layar hitam / terasa freeze). Hero tetap di posisi layarnya: scroll (dan kunci section, bila aktif) dikoreksi.
  function fold() {
    if (folded || !heroDone || L.auto) return;
    if (pin.getBoundingClientRect().bottom > innerHeight + 1) return;
    const ref = pin.nextElementSibling || pin.parentElement, before = ref.getBoundingClientRect().top, y0 = scrollY;
    pin.classList.add('hero-done'); folded = true; F.hot(false); preloadAll();
    const d = ref.getBoundingClientRect().top - before;              // negatif: konten di bawah naik (0 bila browser sudah menjangkar)
    if (L.y !== null) L.y = Math.max(0, L.y + Math.round(d));
    if (Math.abs(d) > 0.5) scrollTo({ top: scrollY + d, behavior: 'instant' });
    if (L.shift && scrollY !== y0) L.shift(scrollY - y0);
  }

  onFrame.add(() => { fold(); update(); });
  onResize(() => { sizeCanvas(); update(true); });
  F.hot(true); F.want(0, 1); F.load(); update(true);
}
