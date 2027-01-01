import { onFrame } from './ticker.js';
import { L } from './scroll.js';
import { clamp01, isTyping } from './utils.js';

/* ===== Section sticky dengan n langkah yang mengikuti posisi scroll (Steering 5 fitur, Aero 5 nilai) =====
   pertama kali datang dari atas (tepi atas pin <= enterAt layar) → intro() terkunci, lalu kunci dilepas; datang dari bawah atau
   melompat ke tengah (tarik scrollbar) → skip() tanpa intro. intro() yang mengembalikan false = batal, kembali ke atas
   perScroll: satu gerakan scroll = satu langkah, berapa pun panjangnya; di langkah terakhir scroll berikutnya keluar section */
export const stickySteps = ({ sec, n, get, set, enterAt, intro, skip, cancel, perScroll }) => {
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
      if (perScroll) return jump(k);
      L.to(S.top() + travel() * (k + 0.5) / n, 600).then(ok => { if (ok) L.release(); });
    },
    start: () => addEventListener('scroll', onScroll, { passive: true }),
  };
  function update() {
    const t = travel(); if (!ready || t <= 10) return;
    const p = clamp01(-pin.getBoundingClientRect().top / t) * n, c = get();
    if (perScroll) { const k = Math.round(p / n * (n - 1)); if (k !== c) set(k); return; }
    if (p > c - 0.06 && p < c + 1.06) return;          // toleransi kecil: tidak bolak-balik di perbatasan
    set(Math.min(n - 1, Math.floor(p)));
  }
  /* perScroll: section menempel di layar, jadi halaman bisa langsung dipindah ke posisi langkah berikutnya tanpa terlihat.
     Langkah pertama = awal pin, terakhir = ujung pin: scroll selanjutnya langsung keluar, tanpa jarak kosong */
  const edge = () => { const a = S.top(); return [Math.ceil(a), Math.floor(a + travel())]; };
  let used = 0, stepT = -1e9, wheelT = -1e9, peak = 0, seen = 0, pass = 0, prevY = scrollY;
  const swallow = () => { used = L.gesture(); stepT = performance.now(); };   // sisa momentum gerakan ini tidak dihitung lagi
  function jump(k) {
    const [a, b] = edge();
    if (k !== get()) set(k);
    scrollTo(0, Math.round(a + (b - a) * k / (n - 1))); L.halt(); prevY = scrollY; swallow();
  }
  const pinned = () => { const [a, b] = edge(); return ready && b - a > 10 && L.y === null && !L.ff && scrollY >= a - 1 && scrollY <= b + 1; };
  function onWheel(e) {
    const now = performance.now(), d = Math.abs(e.deltaY), dir = Math.sign(e.deltaY), g = L.gesture();
    if (e.ctrlKey || !dir || Math.abs(e.deltaX) > d) return;
    wheelT = now;
    if (g !== seen) { seen = g; peak = 0; } peak = Math.max(peak, d);
    if (g === pass || !pinned()) return;               // pass: gerakan yang sedang keluar dari section
    if (now - stepT < 180) used = g;                   // awal usapan trackpad makin cepat: masih gerakan yang sama
    const k = get() + dir, fresh = g !== used && d >= 4, held = d >= 30 && d >= peak * 0.7 && now - stepT > 650;   // held: jari / roda terus digerakkan
    if (now - stepT >= 350 && (fresh || held)) {
      if (k < 0 || k >= n) { pass = g; return; }
      jump(k);
    }
    if (e.cancelable) e.preventDefault();
  }
  function onKey(e) {
    const dir = ['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0, k = get() + dir;
    if (!dir || isTyping(e) || !pinned() || k < 0 || k >= n) return;
    e.preventDefault(); if (performance.now() - stepT >= 250) jump(k);
  }
  // masuk lagi dari atas / bawah dengan scroll: berhenti di langkah pertama / terakhir, momentum tidak melewatkan langkah
  function guard() {
    const y = scrollY, p = prevY; prevY = y;
    if (!ready || L.y !== null || L.ff) return;
    if (performance.now() - wheelT > 300) return update();                     // scrollbar / lompatan: ikut posisi
    const [a, b] = edge(); if (b - a <= 10) return;
    if (p < a - 1 && y > a + 1) jump(0); else if (p > b + 1 && y < b - 1) jump(n - 1);
  }
  if (perScroll) { addEventListener('wheel', onWheel, { capture: true, passive: false }); addEventListener('keydown', onKey); onFrame.add(guard); }
  else onFrame.add(update);
  async function run() {
    started = true;
    if (await intro(S) === false) {
      fromBelow = 0; cancel(); await L.to(Math.max(0, S.top() - innerHeight * 0.75), 700); L.release(); started = false; S.start(); return;
    }
    ready = true; L.release(sec); perScroll && !L.ff ? arrive() : update();
  }
  // intro selesai: gerakan scroll yang masih berjalan tidak ikut dihitung (kecuali user sudah scroll keluar ke atas)
  const arrive = () => { const [a, b] = edge(); if (scrollY >= a - 1 && scrollY <= b + 1) jump(0); };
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
