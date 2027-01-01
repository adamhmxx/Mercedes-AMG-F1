import { onFrame } from './ticker.js';
import { L } from './scroll.js';
import { clamp01 } from './utils.js';

/* ===== Section sticky dengan n langkah yang mengikuti posisi scroll (Steering 5 fitur, Aero 5 nilai) =====
   pertama kali datang dari atas (tepi atas pin <= enterAt layar) → intro() terkunci, lalu kunci dilepas; datang dari bawah atau
   melompat ke tengah (tarik scrollbar) → skip() tanpa intro. intro() yang mengembalikan false = batal, kembali ke atas */
export const stickySteps = ({ sec, n, get, set, enterAt, intro, skip, cancel }) => {
  const pin = sec.parentElement;
  const travel = () => pin.getBoundingClientRect().height - sec.getBoundingClientRect().height;
  let started = false, ready = false, lastY = scrollY, dirY = 1, fromBelow = 0.5;   // fromBelow 0: baru dibatalkan, bukan datang dari bawah
  const S = {
    top: () => pin.getBoundingClientRect().top + scrollY,
    // kunci tanpa menarik halaman mundur: section menempel di layar, jadi sedikit terlewati pun terlihat sama
    lockY: () => Math.max(S.top(), Math.min(scrollY, S.top() + travel() / n * 0.6)),
    ready: () => { ready = true; },
    goTo(k) {                                          // klik: geser ke tengah rentang langkah itu
      if (!ready || k === get()) return;
      if (travel() <= 10) return set(k);
      L.to(S.top() + travel() * (k + 0.5) / n, 600).then(ok => { if (ok) L.release(); });
    },
    start: () => addEventListener('scroll', onScroll, { passive: true }),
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
