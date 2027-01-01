import { EASES, CFG } from '../config.js';
import { raf, onResize } from '../core/ticker.js';
import { L } from '../core/scroll.js';
import { stickySteps } from '../core/sticky.js';
import { REDUCED, setVars, fit, timeline, asButton, handwriting } from '../core/utils.js';

/* ===== Steering Systems: intro kokpit (cincin 0→100% otomatis, terkunci), lalu 5 fitur mengikuti posisi scroll (sticky) ===== */
export default function steering() {
  const sec = document.querySelector('.option-4');
  if (!sec) return;
  const $ = q => sec.querySelector(q);
  const FEAT = [
    ['Overtake Button (Button [OT])', 'The adrenaline switch boosts the hybrid engine’s power, giving extra energy for swift maneuvers and confident overtaking during competition.'],
    ['Differential Dials (Rotary Switches)', 'Cornering calibration thumbwheels let drivers adjust power between rear wheels, customizing stability during turns.'],
    ['Brake Balance Toggle (BBAL ±)', 'Stopping power distribution adjusts front or rear brake grip, preventing lockups during high speed to tight chicane transitions.'],
    ['Central LED Display (PU508 Screen)', 'The digital dashboard shows live telemetry, gear shifts, lap time deltas, and engine temperatures in the driver’s view.'],
    ['Engine Mode Dial (RT Switch)', 'The strategy dial switches engine maps for qualifying, race, or energy saving modes, tuning power delivery to the moment.']
  ];
  // sementara (belum ada image sequence putaran setir): sudut setir per fitur
  // kemiringan setir per fitur (diukur dari video; aset setir tunggal, tanpa image sequence)
  // ukuran dari video (diukur per piksel, 1440×900): state 1 setir ±874×519 berpusat (720, 468) → kotak dasar 674×400 di
  // (383, 128) digeser 140px & skala 1.2967; state 2 kembali ke kotak dasar (720, 328) lalu miring per fitur
  const WHEEL = 'translateY(var(--swy, 140px)) scale(calc(1.2967 * var(--swk, 1))) rotate(0deg)';
  // state 2: skala & posisi dari fitPose() supaya setir yang miring tidak pernah menyentuh garis progres
  const POSE = [-27, -8, 2, 12, 18].map(a => `translateY(var(--sw2y, 0px)) scale(var(--sw2s, 1)) rotate(${a}deg)`);
  const COCKPIT = 'assets/7c79d5f20fa9.avif';   // aset State 1 (Figma sizing guide Steering): kokpit 1440×900, setir di foto pas dengan setir overlay
  const wheel = $('[class^="magnific-generate-gambar-setirnya"]'); wheel.classList.add('sw-wheel');
  wheel.src = 'assets/2f72531108af.avif';   // aset setir baru (transparan)
  const ref = $('.overtake-button-button-ot'), rcs = getComputedStyle(ref);
  // judul 5 fitur dalam satu baris (carousel)
  const track = document.createElement('div'); track.className = 'sw-track sw-fade';
  FEAT.forEach(([t]) => { const h = document.createElement('h1'); h.textContent = t;
    h.style.cssText = `font:${rcs.fontWeight} ${rcs.fontSize}/${rcs.lineHeight} ${rcs.fontFamily};text-transform:${rcs.textTransform};letter-spacing:${rcs.letterSpacing}`; track.appendChild(h); });
  ref.before(track);
  const titles = [...track.children];
  const segs = [...$('.frame-2095586563').children], thumbs = [...$('.frame-2095586483').children];
  const bar = document.createElement('div'); bar.className = 'sw-progress'; $('.frame-2095586563').appendChild(bar);
  const desc = $('[class^="the-adrenaline-switch"]'), num = $('.node-152815');
  [desc, num].forEach(e => e.classList.add('sw-swap'));
  const hands = handwriting($('.steering-systems'), 'sw-hand', [[0, .35], [.3, .4]]);
  const ui = [track, $('.frame-2095586563'), $('.frame-2095586569'), num];
  ui.forEach(e => e.classList.add('sw-fade'));
  // intro: latar kokpit (sementara: setir yang sama di-blur), cincin progres, "Scroll now", (0%)
  const cock = document.createElement('div'); cock.className = 'sw-cockpit'; cock.innerHTML = `<img src="${COCKPIT}" alt="">`; sec.prepend(cock);
  const NS = 'http://www.w3.org/2000/svg', ring = document.createElementNS(NS, 'svg');
  ring.setAttribute('class', 'sw-ring'); ring.setAttribute('viewBox', '0 0 900 900');   // video: jari-jari ±418px, pusat (720, 448)
  let ticks = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ticks += `<line data-a="${i * 30}" x1="${(450 + Math.sin(a) * 375).toFixed(1)}" y1="${(450 - Math.cos(a) * 375).toFixed(1)}" x2="${(450 + Math.sin(a) * 353).toFixed(1)}" y2="${(450 - Math.cos(a) * 353).toFixed(1)}"/>`; }
  ring.innerHTML = `<circle class="sw-ring-bg" cx="450" cy="450" r="418"/><circle class="sw-ring-fg" cx="450" cy="450" r="418" pathLength="1" transform="rotate(-90 450 450)"/>${ticks}`;
  const fg = ring.querySelector('.sw-ring-fg'), tickEls = [...ring.querySelectorAll('line')];   // 8 garis tiap 45°, ±28px memotong lingkaran
  sec.appendChild(ring);
  const hint = document.createElement('div'); hint.className = 'sw-label sw-hint'; hint.textContent = 'Scroll now';
  const pct = document.createElement('div'); pct.className = 'sw-label sw-pct'; pct.textContent = '(0%)';
  sec.append(hint, pct);
  // urutan: geser → cincin → jeda 0,35 → kokpit memudar → setir berputar (S) → judul/garis/thumbnail/teks → tulisan tangan
  const plan = () => {
    const c = CFG.steering, g = c.gerak, S = c.cincin + 0.35 + c.kokpit;
    const p = fit(c.total, c.geser, [[S, c.putar], [S + 0.25 + 3 * c.jarak, 0.7 * g], [S + 0.7, 0.4 * g]]);
    p.S = S; p.lock = Math.max(c.geser + (S + 0.4) * p.tk, p.end - c.awal); return p;
  };
  { const c = CFG.steering; setVars(sec, { '--fs': c.gerak, '--ez': EASES[c.ease] }); setVars(sec.parentElement, { '--layar': c.layar }); }
  let cur = -1;
  function setFeature(i, first) {
    cur = i;
    const t = titles[i];
    track.style.transform = `translateX(${(170 - t.offsetLeft).toFixed(1)}px)`;   // video: judul aktif rata kiri di x ±170, sebelumnya terlihat di kiri
    titles.forEach((h, k) => h.classList.toggle('is-on', k === i));
    segs.forEach((g, k) => g.classList.toggle('is-on', k === i));
    bar.style.width = (i / (FEAT.length - 1) * 100).toFixed(2) + '%';
    thumbs.forEach((g, k) => g.classList.toggle('is-on', k === i));
    if (!sec.classList.contains('sw-intro')) wheel.style.transform = POSE[i];   // saat intro: setir tetap zoom (kelas sw-intro)
    const swap = () => { desc.textContent = FEAT[i][1]; num.textContent = `(0${i + 1})`; };
    if (first) swap();
    else { [desc, num].forEach(e => e.classList.add('is-out')); setTimeout(() => { swap(); [desc, num].forEach(e => e.classList.remove('is-out')); }, 350); }
  }
  // menu: klik / Enter pada thumbnail → fitur itu (aktif setelah intro selesai)
  // komposisi state 2: garis progres & judul mengikuti tinggi layar, dulu setir tetap 674×400 di y 328 →
  // menabrak garis. Tinggi setir pada kemiringan terbesar (−27°) = 535px (diukur dari piksel aset, ±267 dari pusat).
  // Setir diskalakan & dipusatkan di antara 9% tinggi layar (tulisan tangan hanya menimpa tepi atas setir) dan 28px di atas garis
  const fitPose = () => {
    const H = sec.offsetHeight, y0 = H * 0.09, y1 = H * 0.66667 - 28;
    sec.style.setProperty('--sw2s', Math.min(1, (y1 - y0) / 535).toFixed(4));
    sec.style.setProperty('--sw2y', ((y0 + y1) / 2 - 328).toFixed(1) + 'px');
  };
  fitPose(); onResize(fitPose);
  const steps = stickySteps({ sec, n: FEAT.length, get: () => cur, set: setFeature, enterAt: 0.6, intro: playIntro, skip: showFeatures, perScroll: true });
  thumbs.forEach((g, k) => asButton(g, () => steps.goTo(k), FEAT[k][0]));
  const finish = () => { steps.ready(); sec.classList.remove('sw-intro'); ui.forEach(e => e.classList.remove('sw-hidden')); hands.forEach(h => h.classList.add('is-in')); setFeature(0, true); };
  if (REDUCED || sec.getBoundingClientRect().top < innerHeight * 0.6) { finish(); return; }
  sec.classList.add('sw-intro'); ui.forEach(e => e.classList.add('sw-hidden'));
  setFeature(0, true); track.style.transform += ' translateX(160px)';
  // cincin kokpit bukan scroll animation lagi. Begitu user tiba, cincin terisi 0→100% sendiri selama 3 detik
  // (2 detik; scroll tetap terkunci), lalu lanjut ke fitur steering (pinned)
  const renderRing = p => { fg.style.strokeDashoffset = (1 - p).toFixed(4); tickEls.forEach(t => t.classList.toggle('is-on', p > 0 && +t.dataset.a <= p * 360 + 0.5)); pct.textContent = `(${Math.round(p * 100)}%)`; };
  const fillRing = ms => new Promise(res => {
    if (L.ff || L.up()) { renderRing(1); return res(); }
    const DUR = ms, t0 = performance.now(), ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    hint.classList.add('is-gone');
    let up = false; const off = L.onUp(() => { up = true; });     // scroll ke atas: cincin langsung penuh
    (function tick(now) { const t = up ? 1 : Math.min(1, (now - t0) / DUR); renderRing(ease(t)); if (t < 1) raf(tick); else { off(); res(); } })(t0);
  });
  // cincin + label dalam bingkai 900px yang diskalakan agar muat tinggi section (layar besar: dulu terpotong atas/bawah)
  const ringWrap = document.createElement('div'); ringWrap.className = 'sw-ringwrap'; sec.appendChild(ringWrap); ringWrap.append(ring, hint, pct);
  // seluruh komposisi state 1 (cincin, setir, kokpit) diskalakan k dari pusat section → layar pendek (mis. 1920×1080 = tinggi
  // 810px desain) tetap sama seperti video: setir 18px·k di bawah pusat cincin, lebar 874px·k
  const fitRing = () => {
    const H = sec.offsetHeight, k = Math.min(1, H / 900), yc = H / 2 + 18 * k;
    sec.style.setProperty('--swk', k.toFixed(4));
    sec.style.setProperty('--swy', (yc - 328).toFixed(1) + 'px');      // pusat kotak dasar setir di y 328
    sec.style.setProperty('--scy', (yc - 450).toFixed(1) + 'px');      // pusat setir di foto kokpit di y 450
  };
  fitRing(); onResize(fitRing);
  // alur (video): masuk & terkunci → cincin 0→100% (3 dtk) → cincin hilang → kokpit blur & memudar (setir diam) → setir naik ke
  // tengah (ukuran sama, tanpa putar) → setir miring ke pose fitur 01 + judul/konten → kunci dilepas, fitur mengikuti posisi scroll
  async function playIntro() {
    const c = CFG.steering, p = plan(), { tk, S } = p, R = c.cincin;
    sec.style.setProperty('--tk', tk.toFixed(4));
    await L.to(steps.lockY(), c.geser * 1000, sec);              // masuk: terkunci, tampilan kokpit
    await fillRing(R * tk * 1000);      // cincin 0% → 100% (otomatis)
    const t = S - R;                                           // dihitung sejak cincin penuh
    await timeline([
      [0, () => sec.classList.add('sw-out')],                  // video 2.6s: cincin & label hilang
      [0.35, () => {
        sec.classList.remove('sw-intro');                      // video 2.8–3.4s: kokpit blur + memudar
        sec.querySelector('.sw-cockpit').style.opacity = '0';
        wheel.style.transform = WHEEL;                         // video 2.6–4.2s: setir diam di posisi intro selama kokpit hilang
      }],
      [t, () => {
        wheel.style.transition = `transform ${c.putar}s cubic-bezier(.45, 0, .25, 1)`;
        wheel.style.transform = POSE[0];                       // video 4.2–4.7s: setir miring ke pose fitur 01 (ukuran tetap)
      }],
      [t + 0.25, () => { setFeature(0, true); ui.forEach((e, k) => setTimeout(() => e.classList.remove('sw-hidden'), k * c.jarak * tk * 1000)); }],   // video 4.5s: judul, garis, thumbnail, teks
      [t + 0.4, () => hands.forEach(h => h.classList.add('is-in'))],   // video 4.6s: "Steering Systems" ditulis
      [(p.lock - p.base) / tk - R, () => { wheel.style.transition = ''; sec.style.removeProperty('--tk'); }],   // scroll dibuka
    ], tk, L.wait);
  }
  function showFeatures() {                                    // belum pernah masuk, datang dari bawah: tanpa intro
    sec.classList.add('sw-out'); sec.classList.remove('sw-intro'); sec.querySelector('.sw-cockpit').style.opacity = '0';
    hands.forEach(h => h.classList.add('is-in')); ui.forEach(e => e.classList.remove('sw-hidden'));
    setFeature(FEAT.length - 1, true);
  }
  steps.start();
}
