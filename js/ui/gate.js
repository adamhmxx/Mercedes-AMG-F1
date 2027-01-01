import { raf, onResize } from '../core/ticker.js';

/* ===== Tablet & mobile: layar "desktop only". Tiap kunjungan dapat 1 dari 3 animasi secara acak; CTA kirim link ke desktop ===== */
export default function gate() {
  const mg = document.querySelector('.mg');
  if (!mg) return;
  const kinds = ['steer', 'helmet', 'tire'];
  mg.dataset.anim = kinds[Math.floor(Math.random() * kinds.length)];
  // animasi helm hanya dimuat & digambar saat layar "desktop only" benar-benar tampil. Dulu ikut berjalan di
  // desktop (tersembunyi): 61 frame terunduh dan canvas digambar terus selama halaman terbuka, pada 1 dari 3 kunjungan
  const gate = matchMedia('(max-width: 1024px), (hover: none) and (pointer: coarse)'), wasGate = gate.matches;
  let resume = null;                                   // lanjutkan animasi saat jendela dikecilkan lagi
  const enter = () => { if (mg.dataset.anim === 'helmet') resume ? resume() : (resume = gateHelmet(mg)); };
  if (wasGate) enter();
  // halaman dibuka di jendela sempit lalu dilebarkan: skrip desktop belum berjalan → muat ulang
  gate.addEventListener('change', () => { if (gate.matches) enter(); else if (wasGate) location.reload(); });
  // helm: sama dengan statement desktop. Frame helmet/ (titik → wireframe) diputar di canvas, crossfade ke helmet −15°,
  // tahan, crossfade balik ke wireframe, sequence mundur ke titik, ulang. Tiap frame ke-3 saja (60 frame) supaya ringan di HP
  function gateHelmet(mg) {
    const box = mg.querySelector('.mg-helmet'), hd = box.querySelector('.mg-hd'), cv = box.querySelector('.mg-cv'), hl = box.querySelector('.mg-hl');
    const g = cv.getContext('2d');
    // lebar helmet (px desktop, setelah diputar) = 900 → diskalakan selebar stage (25vw)
    const fit = () => hd.style.setProperty('--hsc', (box.clientWidth / 900).toFixed(4));
    fit(); onResize(fit);
    const ids = []; for (let i = 1; i <= 180; i += 3) ids.push(i); ids.push(180);
    const frames = ids.map(i => { const im = new Image(); im.decoding = 'async'; im.src = `helmet/frame_${String(i).padStart(4, '0')}.avif`; return im; });
    const N = frames.length;
    let last = -1;
    const draw = i => { for (let k = i; k >= 0; k--) { const im = frames[k]; if (im.complete && im.naturalWidth) { if (k !== last) { g.drawImage(im, 0, 0, 1280, 720); last = k; } return; } } };
    const smooth = t => t * t * (3 - 2 * t), clamp = v => Math.min(1, Math.max(0, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { hl.style.opacity = 1; cv.style.opacity = 0; return () => {}; }
    // linimasa (detik), rasio sama dengan desktop: wireframe selesai di 0.3, crossfade 0.28 → 0.4
    const SEQ = 3, X0 = SEQ * .28 / .3, X1 = SEQ * .4 / .3, HOLD = 2, BACK = .9, REV = 2.4, GAP = .5;
    const T1 = X1 + HOLD, T2 = T1 + BACK, T3 = T2 + REV, LOOP = T3 + GAP;
    let t0 = 0, frame = 0;
    const tick = now => {
      frame = 0; if (!gate.matches) return;              // tersembunyi: berhenti
      if (!t0) t0 = now;
      const t = ((now - t0) / 1000) % LOOP;
      let f, x;
      if (t < T1) { f = seg(t, 0, SEQ); x = smooth(seg(t, X0, X1)); }
      else if (t < T2) { f = 1; x = 1 - smooth(seg(t, T1, T2)); }
      else { f = 1 - seg(t, T2, T3); x = 0; }
      draw(Math.round(f * (N - 1)));
      cv.style.opacity = (1 - x).toFixed(3); hl.style.opacity = x.toFixed(3);
      frame = raf(tick);
    };
    // mulai setelah frame pertama dimuat supaya canvas tidak kosong
    let go = false;
    const start = () => { if (go) return; go = true; frame = raf(tick); };
    frames[0].onload = start;
    if (frames[0].complete && frames[0].naturalWidth) start();
    return () => { fit(); if (go && !frame) frame = raf(tick); };
  }
  const btn = mg.querySelector('.mg-cta'), txt = btn.querySelector('.mg-cta-t'), label = txt.textContent;
  let tm = 0;
  const done = s => { txt.textContent = s; clearTimeout(tm); tm = setTimeout(() => { txt.textContent = label; }, 2400); };
  btn.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    // share sheet bawaan HP (AirDrop, email, chat ke diri sendiri); kalau tidak ada / gagal → salin link
    if (navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); }
    catch (e) { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    done('Link copied');
  });
}
