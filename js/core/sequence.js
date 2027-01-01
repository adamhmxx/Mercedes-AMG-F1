import { raf, caf } from './ticker.js';
import { quality } from './quality.js';

/* Frame sequence (hero, helm Statement, Aero, Footer). Frame diunduh sebagai blob, lalu hanya jendela kecil di sekitar
   frame yang sedang dipakai di-decode di luar main thread (createImageBitmap). Frame yang belum siap diganti frame terdekat
   yang sudah siap, jadi tidak pernah menahan scroll.
   q(i): frame yang benar-benar dipakai (mode ringan: tiap frame ke-2) • want(centers, dir): frame yang dibutuhkan sekarang
   get(i): bitmap frame i atau yang terdekat • free(): lepas memori bitmap sampai want() berikutnya */
export const frameLoader = (url, n, { ahead = 12, behind = 4, loop = false, onReady } = {}) => {
  const blobs = new Array(n), bmp = new Map(), busy = new Set();
  let started = false, centers = [0], dir = 1, inflight = 0;
  const q = i => quality.lite && i !== n - 1 ? i - i % 2 : i;
  const norm = i => loop ? ((i % n) + n) % n : i;
  const inWin = i => centers.some(c => { const d = (i - c) * dir; return loop ? ((d % n + n) % n <= ahead || n - (d % n + n) % n <= behind) : d >= -behind && d <= ahead; });
  function pump() {
    for (const [i, b] of bmp) if (!inWin(i)) { b.close(); bmp.delete(i); }
    const order = [];
    for (let k = 0; k <= ahead; k++) centers.forEach(c => order.push(norm(c + k * dir)));
    for (let k = 1; k <= behind; k++) centers.forEach(c => order.push(norm(c - k * dir)));
    for (const i of order) {
      if (inflight >= 3) break;
      if (i < 0 || i >= n || i !== q(i) || !blobs[i] || bmp.has(i) || busy.has(i)) continue;
      busy.add(i); inflight++;
      createImageBitmap(blobs[i]).then(b => {
        if (inWin(i)) { bmp.set(i, b); onReady && onReady(i); } else b.close();
      }, () => { blobs[i] = null; }).finally(() => { busy.delete(i); inflight--; pump(); });   // frame rusak: dilewati
    }
  }
  function load() {
    if (started) return; started = true;
    let next = 0;
    const worker = async () => {                       // 6 unduhan paralel, urut dari frame awal
      while (next < n) {
        const i = next++;
        if (i !== q(i)) continue;
        try { const r = await fetch(url(i)); if (r.ok) blobs[i] = await r.blob(); } catch (e) { /* frame terdekat dipakai */ }
        if (inWin(i)) pump();
      }
    };
    for (let k = 0; k < 6; k++) worker();
  }
  return {
    q, load,
    want(c, d) { centers = (Array.isArray(c) ? c : [c]).map(norm); if (d) dir = d > 0 ? 1 : -1; pump(); },
    get(i) {
      if (bmp.has(i)) return { im: bmp.get(i), i };
      for (let k = 1; k <= Math.max(ahead, behind) + 2; k++) {
        const a = norm(i - k * dir), b = norm(i + k * dir);
        if (bmp.has(a)) return { im: bmp.get(a), i: a };
        if (bmp.has(b)) return { im: bmp.get(b), i: b };
      }
      return null;
    },
    free() { centers = []; for (const b of bmp.values()) b.close(); bmp.clear(); },
  };
};

/* ===== Image sequence berulang (Aero: aero/, footer: footer/) — canvas menggantikan <img>, frame dimuat saat section
   mendekat, diputar terus selama terlihat. xfade > 0: akhir sequence di-crossfade ke awal supaya loop tanpa loncatan ===== */
export const loopSequence = (img, dir, n, { fps = 24, xfade = 0 } = {}) => {
  // resolusi canvas = frame HD 1920×1080 (ukuran tampil tetap dari CSS)
  const c = document.createElement('canvas'); c.className = img.className; c.width = 1920; c.height = 1080;
  c.setAttribute('aria-hidden', 'true'); img.after(c); c.style.visibility = 'hidden';
  const g = c.getContext('2d');
  let on = false, frame = 0, t0 = 0, want = 0, shown = -1, first = true;
  // frame di-decode di luar main thread, ±0,5 dtk ke depan dari frame yang diputar (+ frame awal untuk crossfade loop)
  const F = frameLoader(i => `${dir}/frame_${String(i + 1).padStart(4, '0')}.avif`, n, { ahead: 12, behind: 2,
    onReady: i => { if (first && i === want) { draw(want); } else if (!on && i === want) draw(want); } });
  const span = n - xfade;                                     // panjang loop setelah crossfade
  const blendOf = i => i - (n - xfade);                       // frame ujung → campur dengan frame awal
  function draw(i) {
    const f = F.get(i); if (!f || f.i === shown) return;        // frame (atau penggantinya) sudah tampil: tidak digambar ulang
    g.globalAlpha = 1; g.drawImage(f.im, 0, 0, c.width, c.height);
    const k = blendOf(f.i);
    if (xfade && k >= 0) { const b = F.get(k); if (b && b.i === k) { g.globalAlpha = (k + 1) / (xfade + 1); g.drawImage(b.im, 0, 0, c.width, c.height); } }
    shown = f.i;
    if (first) { first = false; c.style.visibility = ''; img.style.visibility = 'hidden'; }
  }
  const frameAt = t => { const f = Math.floor((t - t0) / 1000 * fps); return f < n ? f : xfade + (f - n) % span; };
  function tick(t) {
    if (!on) return;
    const i = F.q(frameAt(t));
    if (i !== want) {
      want = i;
      const cs = [i], k = blendOf(i);
      if (xfade && (k >= 0 || blendOf(i + 12) >= 0)) cs.push(Math.max(0, k));   // frame awal untuk crossfade
      if (i + 12 >= n) cs.push(xfade);                                          // titik kembali loop
      F.want(cs, 1);
    }
    if (want !== shown) draw(want);                           // gambar hanya saat frame berganti (24 fps), bukan tiap refresh layar
    frame = raf(tick);
  }
  const load = () => F.load();
  const play = () => { if (on) return; load(); on = true; t0 = performance.now(); want = -1; frame = raf(tick); };
  const restart = () => { t0 = performance.now(); };          // putar ulang dari frame awal (tetap berjalan)
  const stop = () => { on = false; caf(frame); };
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load()), { rootMargin: '1500px 0px' }).observe(img);
  let vis = false;                                           // putar otomatis hanya selama terlihat (frame tidak dimuat saat halaman dibuka)
  new IntersectionObserver(es => es.forEach(e => {
    const was = vis; vis = e.isIntersecting;
    if (vis) { c.dataset.auto && play(); } else if (was) { stop(); F.free(); }   // di luar layar: lepas memori, gambar terakhir tetap di canvas
  }), { rootMargin: '200px 0px' }).observe(img.parentElement);
  F.want([0], 1);
  // frame(i): tampilkan frame tertentu (mode scrub, tanpa putar otomatis)
  return { canvas: c, play: () => { c.dataset.auto = 1; if (vis) play(); }, stop, load, restart, frame: i => { want = F.q(Math.max(0, Math.min(n - 1, i))); F.want([want], 1); draw(want); } };
};
