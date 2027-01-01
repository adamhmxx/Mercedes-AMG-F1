import { raf, caf } from './ticker.js';
import { quality } from './quality.js';

/* ===== Unduhan frame: satu antrean untuk semua sequence =====
   Sequence yang sedang dipakai (hot) didahulukan, lalu sisanya urut halaman. Tiap sequence diunduh renggang dulu
   (tiap frame ke-16, 8, 4, ...), jadi seluruh gerakannya sudah bisa diputar sejak awal unduhan, makin lama makin halus.
   Dulu diunduh berurutan dari frame 1: scroll melewati bagian yang sudah terunduh = gambar berhenti total */
const queue = []; let active = 0, served = 0;
const schedule = () => {
  while (active < 8) {
    // versi renggang semua sequence lebih penting daripada melengkapi satu sequence: tiap giliran ke-3 untuk section berikutnya
    const hot = queue.find(l => l.hot() && l.left()), rough = queue.find(l => l.left() && l.rough());
    const s = hot && (hot.rough() || !rough || served++ % 3) ? hot : rough || queue.find(l => l.left());
    if (!s || (!s.hot() && active >= 6)) return;
    active++; s.fetchNext().finally(() => { active--; schedule(); });
  }
};
// mulai mengunduh semua sequence di latar (dipanggil saat user mulai scroll), supaya siap sebelum section-nya tiba
export const preloadAll = () => queue.forEach(l => l.load());

/* Frame sequence (hero, helm Statement, Aero, Footer). Hanya frame di sekitar posisi sekarang yang di-decode, di luar main
   thread (createImageBitmap). Frame yang belum ada diganti frame terdekat yang sudah ada, sejauh apa pun.
   q(i): frame yang benar-benar dipakai (mode ringan: tiap frame ke-2) • want(centers, dir): frame yang dibutuhkan sekarang
   get(i): bitmap frame i atau yang terdekat • free(): lepas memori bitmap sampai want() berikutnya */
export const frameLoader = (url, n, { ahead = 12, behind = 4, loop = false, onReady } = {}) => {
  const blobs = new Array(n), asked = new Uint8Array(n), bmp = new Map(), busy = new Set();
  let started = false, centers = [0], dir = 1, step = 1, inflight = 0, hot = false, spare = -1, turn = 0, todo = n;
  const q = i => quality.lite && i !== n - 1 ? i - i % 2 : i;
  const norm = i => loop ? ((i % n) + n) % n : i;
  // scroll cepat melewati banyak frame sekaligus: yang disiapkan hanya frame kelipatan step, tapi lebih jauh ke depan
  const reach = () => Math.max(ahead, step * 5);
  const near = i => centers.some(c => { const d = (i - c) * dir; return d >= -behind && d <= reach(); });
  const inWin = i => i === spare || near(i);
  const nearestBlob = c => { for (let k = 0; k < n; k++) { const a = c - k * dir, b = c + k * dir; if (blobs[a]) return a; if (blobs[b]) return b; } return -1; };
  function pump() {
    spare = centers.length ? nearestBlob(q(centers[0])) : -1;
    for (const [i, b] of bmp) if (!inWin(i)) { b.close(); bmp.delete(i); }
    if (!centers.length) return;
    const order = [], R = reach();
    // scroll cepat: frame di posisi sekarang sudah lewat saat selesai di-decode → siapkan yang di depan dulu
    if (step >= 4) for (let k = step, m = 0; k <= R && m < 2; k++) if ((centers[0] + k * dir) % step === 0) { order.push(centers[0] + k * dir); m++; }
    order.push(spare);
    for (let k = 1; k <= R; k++) centers.forEach(c => { const i = c + k * dir; if (k <= 2 || i % step === 0) order.push(i); });
    centers.forEach(c => order.push(c));
    for (let k = 1; k <= behind; k++) centers.forEach(c => order.push(c - k * dir));
    for (const i of order) {
      if (inflight >= 4) break;
      if (i < 0 || i >= n || !blobs[i] || bmp.has(i) || busy.has(i)) continue;
      busy.add(i); inflight++;
      createImageBitmap(blobs[i]).then(b => {
        if (inWin(i)) { bmp.set(i, b); onReady && onReady(i); } else b.close();
      }, () => { blobs[i] = null; }).finally(() => { busy.delete(i); inflight--; pump(); });   // frame rusak: dilewati
    }
  }
  const coarse = [n - 1]; { const seen = new Set(coarse); for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += s) if (!seen.has(i)) { seen.add(i); coarse.push(i); } }
  const full = n - Math.ceil(n / 4) - 1;
  // bergantian: frame renggang berikutnya, lalu frame terdekat di depan posisi sekarang
  function pick() {
    if (hot && centers.length && turn++ % 2) for (let k = 0; k <= 40; k++) { const i = centers[0] + k * dir; if (i >= 0 && i < n && !asked[i] && i === q(i)) return i; }
    while (coarse.length) { const i = coarse.shift(); if (!asked[i] && i === q(i)) return i; }
    return -1;
  }
  const me = {
    hot: () => hot, left: () => started && todo > 0, rough: () => coarse.length > full,   // rough: belum punya tiap frame ke-4
    async fetchNext() {
      const i = pick(); if (i < 0) { todo = 0; return; }
      asked[i] = 1;
      for (let t = 0; t < 2 && !blobs[i]; t++) {         // gagal: dicoba sekali lagi, setelah itu frame terdekat dipakai
        try { const r = await fetch(url(i), { priority: hot ? 'high' : 'low' }); if (r.ok) blobs[i] = await r.blob(); } catch (e) { /* lanjut */ }
      }
      if (centers.length && hot) pump(); else if (centers.length && near(i)) pump();
    },
    load() { if (!started) { started = true; schedule(); } },
  };
  queue.push(me);
  return {
    q, load: me.load,
    hot(v) { hot = v; schedule(); },
    want(c, d) {
      const list = (Array.isArray(c) ? c : [c]).map(norm);
      const jump = centers.length ? Math.abs(list[0] - centers[0]) : 0;
      step = Array.isArray(c) || jump < 3 ? 1 : jump < 6 ? 2 : jump < 12 ? 4 : 8;
      centers = list; if (d) dir = d > 0 ? 1 : -1; pump();
    },
    get(i) {
      if (bmp.has(i)) return { im: bmp.get(i), i };
      // terdekat; yang sudah dilewati didahulukan supaya gambar tidak maju lalu mundur
      let best = -1, cost = Infinity;
      for (const k of bmp.keys()) { const d = (i - k) * dir, c = d >= 0 ? d : 8 - d * 2; if (c < cost) { cost = c; best = k; } }
      return best < 0 ? null : { im: bmp.get(best), i: best };
    },
    free() { centers = []; spare = -1; hot = false; for (const b of bmp.values()) b.close(); bmp.clear(); },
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
    onReady: () => { if (want >= 0 && shown !== want) draw(want); } });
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
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load()), { rootMargin: '2500px 0px' }).observe(img);
  let vis = false;                                           // putar otomatis hanya selama terlihat (frame tidak dimuat saat halaman dibuka)
  new IntersectionObserver(es => es.forEach(e => {
    const was = vis; vis = e.isIntersecting; if (vis) F.hot(true);
    if (vis) { c.dataset.auto && play(); } else if (was) { stop(); F.free(); }   // di luar layar: lepas memori, gambar terakhir tetap di canvas
  }), { rootMargin: '200px 0px' }).observe(img.parentElement);
  F.want([0], 1);
  // frame(i): tampilkan frame tertentu (mode scrub, tanpa putar otomatis)
  return { canvas: c, play: () => { c.dataset.auto = 1; if (vis) play(); }, stop, load, restart, frame: i => { want = F.q(Math.max(0, Math.min(n - 1, i))); F.want([want], 1); draw(want); } };
};
