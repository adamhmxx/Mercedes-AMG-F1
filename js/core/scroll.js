import { CFG } from '../config.js';
import { REDUCED, SCROLL_KEYS, ZM, isTyping, smooth } from './utils.js';
import { onFrame, onResize, raf, rafScroll } from './ticker.js';

const maxY = () => document.documentElement.scrollHeight - innerHeight;
const clampY = y => Math.max(0, Math.min(Math.round(y), maxY()));

/* ===== Kunci scroll bersama (Podium, Statement, Teams, Steering, Aero, Footer) =====
   L.to(y, dur, owner): geser halus lalu kunci • L.release(owner) • L.wait(detik): jeda yang bisa diselesaikan seketika.
   owner = section pemegang kunci: section hanya bisa melepas kuncinya sendiri ===== */
export const L = { y: null, auto: false, owner: null, inter: 0, ff: false, drag: null };

/* Gesture wheel: momentum trackpad = event beruntun yang deltanya makin kecil. Gesture baru = jeda > 160ms, ganti arah, atau
   delta melonjak lagi. Dipakai section supaya sisa momentum dari section sebelumnya tidak dianggap scroll user */
let wLast = -1e9, wAbs = 0, wDir = 0, wStart = -1e9;
addEventListener('wheel', e => {
  const n = performance.now(), a = Math.abs(e.deltaY), d = Math.sign(e.deltaY);
  if (d !== wDir || n - wLast > 160 || a > wAbs * 1.6 + 4) wStart = n;
  wLast = n; wAbs = a; wDir = d;
}, { capture: true, passive: true });
L.gesture = () => wStart;

/* Selama terkunci, scroll user ditahan (zoom Ctrl + scroll dan mengetik di kolom email tetap jalan) */
const block = e => { if (L.y !== null && !e.ctrlKey && e.cancelable) e.preventDefault(); };
addEventListener('wheel', block, { passive: false });
addEventListener('touchmove', block, { passive: false });
addEventListener('keydown', e => { if (L.y !== null && SCROLL_KEYS.has(e.key) && !isTyping(e)) e.preventDefault(); });
// scrollbar ditarik saat terkunci: posisi dikembalikan, tapi jaraknya diteruskan ke section yang sedang menunggu scroll (L.drag).
// Tanpa ini, user yang memakai scrollbar terjebak selamanya di Aero
addEventListener('scroll', () => {
  if (L.y === null || L.auto) return;
  const d = scrollY - L.y; if (Math.abs(d) <= 1) return;
  scrollTo(0, L.y);
  if (L.drag && !resizing()) L.drag(d);
});

/* Scroll ke ATAS saat animasi otomatis berjalan: kunci langsung lepas dan animasi selesai seketika (L.wait selesai, L.to hanya
   boleh ke atas). Fase interaktif (mobil Aero mengecil) menangani scroll ke atas sendiri (L.inter > 0) */
const waits = new Set(), aborts = new Set(), phases = new Set();
let upUntil = 0;
L.up = () => performance.now() < upUntil;
L.onUp = f => { aborts.add(f); return () => aborts.delete(f); };
/* L.phase: fase yang sedang menunggu scroll user. L.flush() (dipanggil menu sebelum melompat) menyelesaikan semuanya, supaya section
   yang ditinggalkan tidak tetap mendengarkan scroll di belakang layar */
L.phase = f => { phases.add(f); return () => phases.delete(f); };
L.flush = () => [phases, waits, aborts].forEach(s => [...s].forEach(f => f()));
L.wait = t => new Promise(r => {
  if (L.ff || L.up()) return setTimeout(r, 0);
  const f = () => { clearTimeout(id); waits.delete(f); r(); }, id = setTimeout(f, t * 1000);
  waits.add(f);
});
const abortUp = () => {
  if (L.y === null || L.ff || L.inter > 0) return;
  upUntil = performance.now() + 400;
  L.cancel();
  [waits, aborts].forEach(s => [...s].forEach(f => f()));
};
let touchY = null;
addEventListener('wheel', e => { if (e.deltaY < -4 && !e.ctrlKey) abortUp(); }, { capture: true, passive: true });
addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { capture: true, passive: true });
addEventListener('touchmove', e => { if (touchY !== null && e.touches[0].clientY - touchY > 12) abortUp(); }, { capture: true, passive: true });
addEventListener('keydown', e => { if (['ArrowUp', 'PageUp', 'Home'].includes(e.key) && !isTyping(e)) abortUp(); }, { capture: true });

L.reached = (el, frac = 0.6) => new Promise(r => {
  const check = () => { if (el.getBoundingClientRect().top > innerHeight * frac) return; removeEventListener('scroll', check); r(); };
  addEventListener('scroll', check, { passive: true }); check();
});

/* Kecepatan scroll user (px/ms) sesaat sebelum section mengambil alih: geser otomatis meneruskan kecepatan itu */
let vY = scrollY, vT = 0, vel = 0;
addEventListener('scroll', () => {
  const n = performance.now(), dt = n - vT; if (dt < 4) return;
  vel = dt < 100 ? (scrollY - vY) / dt : 0; vY = scrollY; vT = n;
}, { capture: true, passive: true });
const glide = (t, m0) => smooth(t) + m0 * t * (1 - t) * (1 - t);   // Hermite: kecepatan awal m0, melambat ke 0 di akhir

let toId = 0, toP = null;
// resolve true bila selesai, false bila diambil alih L.to lain (mis. section berikutnya)
L.to = (y, dur, owner = null) => {
  y = clampY(y);
  if (L.auto && L.y === y && toP) return toP;          // tujuan sama & masih bergerak: animasi yang sama (tanpa hentakan)
  // lompat via menu: section yang dilewati menyelesaikan urutannya seketika, tanpa menggeser / mengunci halaman
  if (L.ff || (L.up() && y >= scrollY)) { L.y = null; return Promise.resolve(true); }
  // user melompat jauh ke bawah (End, scrollbar): section yang terlewati memutar animasinya di tempat, halaman tidak ditarik balik
  if (owner && scrollY - y > innerHeight * 0.6) return Promise.resolve(true);
  const id = ++toId, from = scrollY;
  L.y = y; L.auto = true; L.owner = owner; spot = place(y);
  dur = dur || Math.min(1100, Math.max(500, Math.abs(y - from) * 0.9));
  const m0 = y !== from && performance.now() - vT < 100 ? Math.min(2.5, Math.max(0, vel * dur / (y - from))) : 0;
  const t0 = performance.now();
  return toP = new Promise(res => (function step() {
    if (id !== toId) return res(false);
    const t = Math.min(1, (performance.now() - t0) / dur);
    scrollTo(0, from + ((L.y ?? y) - from) * glide(t, m0));
    if (t < 1) rafScroll(step); else { L.auto = false; res(true); }
  })());
};
L.release = owner => { if (owner && L.owner !== owner) return; L.y = L.owner = null; };
L.cancel = () => { toId++; L.auto = false; L.y = L.owner = null; };   // hentikan geser otomatis + lepas kunci seketika

/* Angka diacak lalu terkunci berurutan kiri → kanan */
const finals = new WeakMap();                          // teks asli + putaran terakhir (diputar ulang di tengah acakan: teks asli tetap benar)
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
      if (t < 1) raf(tick);
    })(t0);
  }, delay * 1000);
};

/* ===== Posisi baca dipertahankan saat ukuran jendela berubah (fullscreen, DevTools, pindah monitor) =====
   Tinggi halaman mengikuti lebar & tinggi layar, jadi posisi px yang lama menunjuk ke section lain. Posisi disimpan relatif
   terhadap section di tengah layar (spot), lalu dihitung ulang setelah semua section mengukur ulang dirinya ===== */
const PINNED = '.hero-pin:not(.hero-done), .option-2, .sw-pin, .ae-pin';   // setinggi beberapa layar: disimpan sebagai progres
const place = (y = scrollY) => {
  const vh = innerHeight, d = scrollY - y;
  for (const el of document.querySelectorAll('.landing-page > *')) {
    const r = el.getBoundingClientRect(), top = r.top + d;
    if (top + r.height <= vh / 2) continue;
    const travel = r.height - vh;
    return el.matches(PINNED) && top <= 0 && -top <= travel ? { el, p: -top / travel } : { el, d: -top / ZM() };
  }
  return null;
};
let spot = null, spotT = 0, sizedAt = -1e9, sized = true;   // sized false: ukuran berubah, posisi belum dikembalikan
const resizing = () => performance.now() - sizedAt < 300;
addEventListener('resize', () => { sizedAt = performance.now(); sized = false; }, { capture: true });
const remember = () => { clearTimeout(spotT); spotT = setTimeout(() => { if (!sized) return remember(); if (!L.auto) spot = place(L.y ?? scrollY); }, 150); };
onFrame.add(remember);
onResize(() => {
  sized = true;
  if (!spot || document.documentElement.classList.contains('is-loading')) return;
  const r = spot.el.getBoundingClientRect();
  const y = clampY(r.top + scrollY + (spot.p !== undefined ? spot.p * (r.height - innerHeight) : spot.d * ZM()));
  if (L.y !== null) L.y = y;
  if (!L.auto) scrollTo(0, y);
}, true);

/* ===== Smooth scroll seluruh halaman: wheel/trackpad digerakkan halus dengan easing. Mengalah ke kunci section.
   Touch & prefers-reduced-motion tetap scroll bawaan browser ===== */
let target = scrollY, cur = scrollY, moving = 0, set = scrollY, lastT = 0, padT = -1e9, soft = CFG.umum.halus;   // set: posisi terakhir yang ditulis di sini
L.shift = d => { target += d; cur += d; set = scrollY; };                    // halaman bergeser d px (pin hero dilipat): ikut geser
L.halt = () => { target = cur = set = scrollY; };                            // hentikan sisa geser halus di posisi sekarang
function glideStep(now) {
  moving = 0;
  if (L.y !== null || L.auto || Math.abs(scrollY - set) > 2) return;         // section / scrollbar / keyboard mengambil alih
  // berbasis waktu: saat fps turun, scroll tetap secepat biasa (tidak terasa freeze)
  const dt = Math.min(100, lastT ? now - lastT : 16.7); lastT = now;
  cur += (target - cur) * (1 - Math.pow(1 - soft, dt / 16.7));
  if (Math.abs(target - cur) < 0.5) cur = target;
  scrollTo(0, cur); set = scrollY;
  if (cur !== target) moving = rafScroll(glideStep);
}
if (!REDUCED) addEventListener('wheel', e => {
  if (e.defaultPrevented || e.ctrlKey || L.y !== null || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  const d = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
  if (!moving || Math.abs(scrollY - set) > 2) target = cur = set = scrollY;  // mulai dari posisi sekarang
  // trackpad sudah dihaluskan sistem: dihaluskan lagi sekuat mouse = halaman tertinggal dari jari (lag)
  const n = performance.now(); if (e.wheelDeltaY % 120) padT = n;
  soft = n - padT < 500 ? CFG.umum.trackpad : CFG.umum.halus;
  target = Math.max(0, Math.min(maxY(), target + d));
  if (!moving) { lastT = 0; moving = rafScroll(glideStep); }
}, { passive: false });

window.__amgLock = L;                                  // akses dari konsol
