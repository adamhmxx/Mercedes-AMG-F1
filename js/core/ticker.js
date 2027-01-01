/* Satu requestAnimationFrame untuk seluruh halaman. Urutan kerja tiap frame:
   1) rafScroll: yang menulis posisi scroll  2) onFrame: section membaca posisi scroll itu  3) raf: animasi lain.
   Section dan scroll selalu digambar di frame yang sama (tidak tertinggal satu frame). */
import { sample } from './quality.js';

let scrollJobs = new Map(), jobs = new Map(), current = null;
let id = 0, queued = false, seenY = -1, last = 0, chained = false;
const watchers = new Set();

const safe = (f, now) => { try { f(now); } catch (e) { reportError(e); } };   // satu section gagal: yang lain tetap jalan
const request = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
const flush = (map, now) => { current = map; map.forEach(f => safe(f, now)); current = null; };

function run(now) {
  queued = false;
  if (chained) sample(now - last);
  last = now;
  let m = scrollJobs; scrollJobs = new Map(); flush(m, now);
  if (scrollY !== seenY) { seenY = scrollY; watchers.forEach(f => safe(f, now)); }
  m = jobs; jobs = new Map(); flush(m, now);
  chained = queued;
}

export const raf = f => { jobs.set(++id, f); request(); return id; };
export const rafScroll = f => { scrollJobs.set(++id, f); request(); return id; };
export const caf = i => { jobs.delete(i); scrollJobs.delete(i); current && current.delete(i); };

// dipanggil sekali per frame, hanya bila posisi scroll (atau ukuran layar) berubah
export const onFrame = { add: f => watchers.add(f), off: f => watchers.delete(f) };
addEventListener('scroll', request, { passive: true });

// ukuran layar berubah: semua section mengukur ulang dalam satu frame; late = setelah semuanya selesai
const sizers = [], lateSizers = []; let sizing = false;
export const onResize = (f, late) => { (late ? lateSizers : sizers).push(f); };
addEventListener('resize', () => {
  if (sizing) return; sizing = true;
  requestAnimationFrame(now => { sizing = false; [...sizers, ...lateSizers].forEach(f => safe(f, now)); seenY = -1; request(); });
});
