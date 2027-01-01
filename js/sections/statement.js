import { CFG } from '../config.js';
import { raf, onFrame, onResize } from '../core/ticker.js';
import { frameLoader } from '../core/sequence.js';
import { L } from '../core/scroll.js';
import { REDUCED, clamp01, smooth, inOut, setVars } from '../core/utils.js';

/* Statement: pin + sequence helmet + teks (komposisi Figma) */
export default function statement() {
  const sec = document.querySelector('.option-2');
  const stage = sec && sec.querySelector('.st-stage');
  if (!stage) return;
  const canvas = stage.querySelector('.st-canvas'), g = canvas.getContext('2d');
  const helmet = stage.querySelector('.st-helmet');
  const left = stage.querySelector('.st-left'), right = stage.querySelector('.st-right');
  const v1 = stage.querySelector('.st-v1'), v2 = stage.querySelector('.st-v2');
  const N = 180;
  // frame helmet dimuat saat section mendekat (bukan saat halaman dibuka, supaya tidak berebut dengan frame hero);
  // di-decode di luar main thread di sekitar posisi scroll (lihat frameLoader)
  let want = 0, lastFrame = -1, fdir = 1;
  const F = frameLoader(i => `helmet/frame_${String(i + 1).padStart(4, '0')}.avif`, N,
    { ahead: 14, behind: 4, onReady: i => { if (lastFrame !== want && !seen) draw(want); } });
  const fio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { fio.disconnect(); F.want(0, 1); F.hot(true); F.load(); } }, { rootMargin: '2500px 0px' });
  fio.observe(sec);
  function draw(i) {
    i = F.q(i);
    if (i !== want) { fdir = i > want ? 1 : -1; want = i; F.want(i, fdir); }
    const f = F.get(i);
    if (f && f.i !== lastFrame) { g.drawImage(f.im, 0, 0, 1280, 720); lastFrame = f.i; }
  }
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  // Figma: frame 1600 tinggi, tengah frame (y 800) = tengah layar saat geser = 0
  const FRAME_H = 1600, SHIFT_FROM = 330, SHIFT_TO = -360, HELMET_W = 920;
  let cur = 0;
  // teks kiri & kanan: begitu helmet utuh (p = 0.4) scroll ditahan, teks masuk ke posisinya dulu, baru bisa lanjut scroll
  const ENTER_P = 0.4;
  setVars(sec, { '--layar': CFG.statement.layar });
  const plan = () => { const c = CFG.statement, dur = Math.max(0.3, c.total - c.tahan), end = c.tahan + dur; return { dur, end, lock: Math.max(c.tahan, end - c.awal) }; };
  let textIn = 0, played = false, entering = false, seen = false;
  const vDone = [false, false];
  async function enterText() {
    if (L.ff) { cur = ENTER_P; textIn = 1; played = seen = true; render(cur); return; }
    entering = true;
    const p = plan();
    // selama teks masuk scroll dikunci ±1,5 dtk; scroll ke ATAS (kunci bersama) membatalkan kunci
    // seketika dan teks langsung utuh, supaya user bisa kembali ke section di atas tanpa tertahan
    let abort = false;
    const offUp = L.onUp(() => { abort = true; });
    await L.to(scrollY, CFG.statement.tahan * 1000, sec);                      // ditahan di posisi user, tidak ditarik balik ke 0.4
    const t0 = performance.now();
    await new Promise(res => (function anim(now) {
      const t = (now - t0) / 1000;
      if (!abort && t >= p.lock - CFG.statement.tahan) L.release(sec);   // scroll dibuka sedikit sebelum teks berhenti
      if (L.owner !== sec) cur = progress();
      textIn = abort ? 1 : inOut(Math.min(1, t / p.dur)); render(cur);
      if (textIn < 1) raf(anim); else res();
    })(t0));
    offUp();
    played = seen = true; entering = false;
    if (!abort) L.release(sec);
    onScroll();
  }
  function render(p) {
    const vh = stage.clientHeight;
    // setelah teks pernah masuk, scroll naik dari section bawah tidak memutar mundur wireframe & tidak
    // memudarkan teks: helmet tetap utuh di tengah, teks hanya bergeser
    if (!seen) draw(Math.round(seg(p, 0, 0.3) * (N - 1)));            // 1) titik → wireframe
    else if (lastFrame >= 0) { F.free(); lastFrame = -2; }            // wireframe tidak dipakai lagi: lepas memori frame
    const x = seen ? 1 : smooth(seg(p, 0.28, 0.4));                    // 2) wireframe → helmet Figma
    canvas.style.opacity = (1 - x).toFixed(3);
    helmet.style.opacity = x.toFixed(3);
    // 3) teks masuk dari samping ke posisinya (berbasis waktu, scroll ditahan sampai selesai); scroll ke atas → memudar
    const inT = seen ? 1 : textIn * (p >= ENTER_P ? 1 : seg(p, ENTER_P - 0.1, ENTER_P));
    const shift = SHIFT_FROM + (SHIFT_TO - SHIFT_FROM) * seg(p, 0.4, 1);
    const frameTop = vh / 2 - FRAME_H / 2 + shift;
    const lTop = frameTop + FRAME_H / 2 - left.offsetHeight / 2;          // Figma: teks kiri di tengah vertikal frame
    const rTop = frameTop + 1448 - right.offsetHeight;                     // Figma: teks kanan rata bawah di y 1448
    const { blur: BL, jarak: DX } = CFG.statement, blur = (BL * (1 - inT)).toFixed(2);
    left.style.transform = `translate3d(${(-DX * (1 - inT)).toFixed(1)}px, ${lTop.toFixed(1)}px, 0)`;
    right.style.transform = `translate3d(${(DX * (1 - inT)).toFixed(1)}px, ${rTop.toFixed(1)}px, 0)`;
    left.style.opacity = right.style.opacity = inT.toFixed(3);
    left.style.filter = right.style.filter = +blur > 0.05 ? `blur(${blur}px)` : 'none';
    // 4) "Vision & Misson" ditulis kiri → kanan, baris demi baris
    // setelah tertulis, teks tetap ada saat user scroll ke atas (tidak terhapus mundur)
    const w = [seg(p, 0.6, 0.7), seg(p, 0.7, 0.8)].map((x, i) => (vDone[i] = vDone[i] || x >= 1) ? 1 : x);
    [v1, v2].forEach((v, i) => {
      v.classList.toggle('is-done', w[i] >= 1);
      if (w[i] < 1) v.style.clipPath = `inset(-30% ${(100 * (1 - w[i])).toFixed(1)}% -30% -20%)`; else v.style.clipPath = '';
    });
  }
  function progress() {
    const r = sec.getBoundingClientRect(), total = r.height - innerHeight;
    return total > 0 ? clamp01(-r.top / total) : 1;
  }
  // tanpa smoothing kedua (lerp) di atas smooth scroll global → kecepatan sama dengan section lain
  function onScroll() {
    const r = sec.getBoundingClientRect();
    if (entering || r.bottom < -200 || r.top > innerHeight + 200) return;
    cur = progress();
    if (!played && cur >= ENTER_P) {
      if (cur < ENTER_P + 0.3) { enterText(); return; }
      played = seen = true; textIn = 1;                // datang dari bawah / melompat ke ujung section: tanpa ditarik balik
    }
    render(cur);
  }
  // sejajarkan wireframe (canvas) dengan helmet Figma: bbox wireframe di frame 1280×720 = (232,42)–(1060,668).
  // Batas piksel helmet (alpha > 60) setelah diputar −15° di kotak 924×800, relatif ke tengah layar — dihitung sekali
  // dari gambar helmet (tanpa membaca piksel saat runtime: getImageData diblokir saat dibuka dari file://)
  const HB = { x0: -437.424, x1: 462.602, y0: -345.719, y1: 336.344 };
  function alignCanvas() {
    const hb = helmet.querySelector('.st-hbox'), cx = stage.clientWidth / 2, cy = stage.clientHeight / 2;
    const hs = HELMET_W / (HB.x1 - HB.x0);                            // lebar helmet yang terlihat = 920px, tinggi ikut proporsi
    hb.style.setProperty('--hs', hs.toFixed(4));
    const hx0 = cx + HB.x0 * hs, hx1 = cx + HB.x1 * hs, hy0 = cy + HB.y0 * hs, hy1 = cy + HB.y1 * hs;
    const k = (hx1 - hx0) / 828;                                       // lebar helmet wireframe 828px di frame 1280
    stage.style.setProperty('--cv-w', (1280 * k).toFixed(1) + 'px'); stage.style.setProperty('--cv-h', (720 * k).toFixed(1) + 'px');
    stage.style.setProperty('--cv-l', ((hx0 + hx1) / 2 - 646 * k).toFixed(1) + 'px');
    stage.style.setProperty('--cv-t', ((hy0 + hy1) / 2 - cy - 355 * k).toFixed(1) + 'px');
  }
  if (REDUCED) {
    helmet.style.opacity = 1; canvas.style.opacity = 0;
    [left, right].forEach(el => el.style.opacity = 1);
    [v1, v2].forEach(el => { el.style.clipPath = 'none'; el.classList.add('is-done'); });
    return;
  }
  alignCanvas();
  onFrame.add(onScroll);
  onResize(() => { alignCanvas(); onScroll(); });
  cur = progress();
  if (cur > ENTER_P) { played = seen = true; textIn = 1; }                     // dibuka di tengah/bawah section: teks langsung tampil
  render(cur);
}
