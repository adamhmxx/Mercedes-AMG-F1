import { CFG } from '../config.js';
import { onFrame } from '../core/ticker.js';
import { L } from '../core/scroll.js';
import createCountdown from './countdown.js';
import { REDUCED, clamp01, setVars, fit, timeline, sleep, linesOf } from '../core/utils.js';

/* Next Races (100vh, tanpa pin): saat section terlihat → kartu membesar → countdown hitung mundur →
   label/JEDDAH/Length/Distance/tulisan tangan; setelah selesai, parallax aktif saat keluar section */
export default function nextRaces() {
  const sec = document.querySelector('.frame-2095586544');
  if (!sec) return;
  const countdown = createCountdown();
  // jeda sesuai video: JEDDAH 0s, Length +0.2s, Distance +0.4s
  const step2 = [['.frame-2095586535', 0], ['.frame-2095586406', 0.2], ['.frame-2095586408', 0.4]];
  step2.forEach(([sel, d]) => { const el = sec.querySelector(sel); if (el) { el.classList.add('nr-step2'); el.style.setProperty('--sd', d + 's'); } });
  // tulisan tangan: tiap baris "ditulis" kiri → kanan, baris demi baris
  const hand = sec.querySelector('.closest-race');
  if (hand) {
    const lines = linesOf(hand);
    hand.setAttribute('aria-label', lines.join(' '));
    const HW = [[0, 0.65], [0.7, 0.45]];            // ditambah CFG.next.tulisan. video: "CLOSEST" mulai +0.5s (0.65s), "RACE" mulai +1.2s (0.45s)
    hand.innerHTML = lines.map((t, i) => { const [d, du] = HW[i] || [1.2 + i * 0.5, 0.45]; return `<span class="cr-hand" aria-hidden="true" style="--hdl:calc(var(--ht, .5s) + ${d}s);--hd:${du}s">${t}</span>`; }).join('<br>');
  }
  // parallax saat keluar section (aktif setelah semua animasi selesai): countdown & tekstur bergerak lebih lambat
  // dihitung sekali per frame (bukan tiap event scroll) dan hanya saat
  // nilainya berubah; di luar layar tidak menyentuh style sama sekali
  let parLast = -1;
  const parallax = () => {
    const r = sec.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    const p = Math.round(clamp01(-r.top / r.height) * 1000) / 1000;
    if (p === parLast) return;
    parLast = p; sec.style.setProperty('--nr-p', p.toFixed(3));
  };
  ['.nr-texture', '.frame-2095586508-3', '.node-152654', '.frame-2095586406', '.node-151922', '.frame-2095586408', '.node-151923',
   '.frame-2095586535', '.closest-race'].forEach(q => sec.querySelector(q)?.classList.add('nr-par'));
  const finish = () => { sec.classList.add('nr-ready', 'nr-s1', 'nr-s2', 'nr-done'); countdown(); onFrame.add(parallax); parallax(); };
  // sudah melewati section saat halaman dibuka / reduced motion → langsung tampil lengkap
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('nr-ready');
  // tanpa pin: animasi jalan begitu section terlihat (kartu membesar → countdown → konten), scroll tetap bebas
  // waktu mulai = CFG.next dalam tempo asli video, dikali tk (CSS: --tk) supaya elemen terakhir selesai tepat di total
  const plan = () => { const c = CFG.next, g = c.gerak; return fit(c.total, 0, [[0, c.besar], [c.hitung, c.angka], [c.teks + 0.4, 0.5 * g], [c.teks + 1.3, 0], [c.teks + c.tulisan, 0.65 * g], [c.teks + c.tulisan + 0.7, 0.45 * g]]); };
  { const c = CFG.next; setVars(sec, { '--tk': plan().tk.toFixed(4), '--grow': c.besar + 's', '--ht': c.tulisan + 's', '--fs': c.gerak }); }
  async function run() {
    const c = CFG.next, { tk, end } = plan();
    await timeline([
      [0, () => sec.classList.add('nr-s1')],           // kartu membesar
      [c.hitung, () => countdown()],                   // countdown hitung mundur
      [c.teks, () => {
        sec.classList.add('nr-s2');                    // label, JEDDAH, Length/Distance, tulisan tangan
        // angka Length & Distance di-scramble saat muncul: tiap digit acak lalu terkunci berurutan kiri → kanan
        L.scramble(sec.querySelector('.node-152662'), 0.2 * tk, 0.9 * tk);
        L.scramble(sec.querySelector('.node-152667'), 0.4 * tk, 0.9 * tk);
      }],
      [end / tk, () => { sec.classList.add('nr-done'); onFrame.add(parallax); parallax(); }],
    ], tk, sleep);
  }
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.55 });
  io.observe(sec);
}
