/* Helper bersama. Desain 1440px diperbesar / diperkecil (CSS zoom) mengikuti lebar layar; --z diset di <head> index.html */
export const ZM = () => window.__amgZ || 1;
export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar']);
// tombol ditekan di kolom isian, atau Spasi di tombol / link: bukan perintah scroll
export const isTyping = e => !!(e.target.closest && e.target.closest(e.key === ' ' || e.key === 'Spacebar' ? 'input, textarea, select, button, a, [role="button"]' : 'input, textarea, select'));
// kehalusan k per frame 60 fps → sama cepat di layar 120 / 144 Hz
export const ease60 = (k, dt) => 1 - Math.pow(1 - k, Math.min(100, dt) / 16.7);
export const clamp01 = v => Math.min(1, Math.max(0, v));
export const smooth = t => t * t * (3 - 2 * t);
export const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const setVars = (el, o) => { if (el) for (const k in o) el.style.setProperty(k, o[k]); };
// items: [mulai (tempo asli), lama gerak (detik)] → tk supaya elemen terakhir selesai tepat di total
export const fit = (total, base, items) => {
  const tk = Math.min(3, Math.max(0.15, Math.min(...items.filter(i => i[0] > 0).map(([d, dur]) => (total - base - dur) / d))));
  return { tk, base, end: Math.max(...items.map(([d, dur]) => base + d * tk + dur)) };
};
// jalankan langkah [waktu (tempo asli), fungsi] berurutan
export const timeline = async (steps, tk, wait) => {
  const t0 = performance.now();
  for (const [t, f] of steps.sort((a, b) => a[0] - b[0])) { await wait(Math.max(0, t * tk - (performance.now() - t0) / 1000)); f(); }
};
export const sleep = t => new Promise(r => setTimeout(r, t * 1000));

// baris teks yang dipisah <br> (tag Figma di dalamnya dibuang)
export const linesOf = el => el.innerHTML.split(/<br\s*\/?>/i).map(t => t.replace(/<[^>]+>/g, '').trim()).filter(Boolean);
// ulang animasi CSS: lepas class, paksa layout, pasang lagi
export const replay = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
// elemen biasa → tombol (klik, Enter, Spasi)
export const asButton = (el, fn, label) => {
  el.setAttribute('role', 'button'); el.tabIndex = 0; if (label) el.setAttribute('aria-label', label);
  el.addEventListener('click', fn);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
};

/* ===== helper: pecah teks besar per huruf untuk animasi masuk dari balik mask kotaknya (SILVER/ARROWS di hero, RACE/PODIUM di podium).
   Huruf terdepan bergerak duluan supaya tidak saling tumpuk; restore() mengembalikan teks asli (kerning tetap). ===== */
export const splitLetters = (el, box, d0, fromRight, gap = 0.06) => {
  if (!el || !box) return null;
  const t = el.textContent, n = t.length;
  el.textContent = '';
  [...t].forEach((ch, i) => {
    const s = document.createElement('span'); s.className = 'hl-ch'; s.textContent = ch;
    s.style.setProperty('--d', (d0 + (fromRight ? i : n - 1 - i) * gap).toFixed(2) + 's'); el.appendChild(s);
  });
  const measure = () => box.style.setProperty('--w', (fromRight ? 1 : -1) * Math.ceil(box.offsetWidth + 8) + 'px');
  measure();
  return { measure, restore: () => { el.textContent = t; box.style.removeProperty('--w'); } };
};

/* ===== helper: pecah tulisan tangan per baris (ditulis kiri → kanan) ===== */
export const handwriting = (el, cls, times) => {
  if (!el) return [];
  const lines = linesOf(el);
  el.setAttribute('aria-label', lines.join(' '));
  el.innerHTML = lines.map((t, i) => { const [d, sd] = times[i] || [i * 0.4, 0.4]; return `<span class="${cls}" aria-hidden="true" style="--d:${d}s;--sd:${sd}s">${t}</span>`; }).join('<br>');
  return [...el.querySelectorAll('.' + cls)];
};
