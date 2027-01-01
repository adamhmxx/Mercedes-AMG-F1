import { EASES, CFG } from '../config.js';
import { raf, onResize } from '../core/ticker.js';
import { L } from '../core/scroll.js';
import { ZM, REDUCED, isTyping, ease60, setVars, fit, linesOf, splitLetters } from '../core/utils.js';

/* Konfigurasi animasi & interaksi stack card (lift diukur dari video: kartu hover naik ±92px) */
const RC = {
  lift: 92, spreadLeft: 172, spreadRight: 177, driftLeft: 0.29, driftRight: 0.1,
  hoverIn: 0.5, hoverOut: 0.45,
  easeIn: 'cubic-bezier(.25, .8, .25, 1)', easeOut: 'cubic-bezier(.45, 0, .25, 1)'
};
// kartu masuk: jarak antar kartu dari CFG, lama gerak tiap kartu = sisa dari total (5 kartu)
export const cardPlan = () => { const c = CFG.kartu, dur = Math.max(0.3, c.total - 4 * c.jarak), end = dur + 4 * c.jarak; return { dur, end, lock: Math.max(0.3, end - c.awal) }; };

/* Podium section: 3 fase berurutan
   1) roda 320px berputar -> mengecil; garis gradient memanjang dari roda ke kiri/kanan + bendera & negara muncul
   2) mobil naik, RACE/PODIUM masuk di antara layer mobil, "Latest Races" digambar
   3) kartu race masuk dari kanan satu per satu (menunggu kartu terlihat), lalu hover interaction aktif */
export default function podium() {
  const row = document.querySelector('.frame-2095586528');
  const tire = row && row.querySelector('.magnific-generate-gambar-ban-dari-uyvj8blwny-1');
  if (!row || !tire || !('IntersectionObserver' in window)) return;
  const line = row.querySelector('.line-10');
  const deck = document.querySelector('.frame-2095586604');
  const cards = ['.frame-2095586505', '.frame-2095586506', '.frame-2095586507', '.frame-2095586508', '.frame-2095586509']
    .map(q => deck && deck.querySelector(':scope > ' + q)).filter(Boolean);
  const viewBtn = deck && deck.querySelector(':scope > .frame-2095586574-2');   // tombol View Details milik kartu Monza

  // posisi tengah roda -> titik neon garis (default state, juga tanpa animasi)
  function placeLine() {
    if (!line) return 0;
    const rr = row.getBoundingClientRect(), tr = tire.getBoundingClientRect();
    const cx = (tr.left + tr.width * (153.5 / 308) - rr.left) / ZM();
    line.style.setProperty('--cx', cx.toFixed(1) + 'px');
    return cx;
  }
  placeLine();
  setupHover();
  if (REDUCED) return;

  // ---------- Fase 1: roda ----------
  // PNG 308x308: ban ada di x 68-239, y 46-218 -> poros (153.5, 132); sisanya bayangan bawaan (dipotong lewat CSS)
  const origin = `${(153.5 / 308 * 100).toFixed(2)}% ${(132 / 308 * 100).toFixed(2)}%`;
  const TIRE_RATIO = 172 / 308;                        // diameter ban yang terlihat / lebar PNG
  const tcs = getComputedStyle(tire);
  const wheel = document.createElement('div');         // pembungkus: skala; gambar ban: rotasi di porosnya
  wheel.className = 'pi-wheel-wrap pi-wheel';
  Object.assign(wheel.style, { left: tcs.left, top: tcs.top, width: tcs.width, height: tcs.height,
    zIndex: tcs.zIndex, transformOrigin: origin });
  tire.parentNode.insertBefore(wheel, tire);
  wheel.appendChild(tire);
  tire.style.transformOrigin = origin;
  tire.classList.add('pi-spin');

  const items = ['.frame-2095586530', '.frame-2095586531', '.frame-2095586524-3', '.frame-2095586533', '.frame-2095586534']
    .map(q => row.querySelector(q)).filter(Boolean);
  const car = document.querySelector('.frame-2095586473');
  const latest = car && car.querySelector('.latest-races');
  const splitRace = () => car ? [['.race', false], ['.podium', true]].map(([q, r]) => splitLetters(car.querySelector(q), car.querySelector(q), 0, r, CFG.podium2.jarak)).filter(Boolean) : [];
  let raceTxt = splitRace();
  if (car) car.classList.add('car-ready');
  if (latest) buildLatestRaces(latest);
  const plan2 = () => {
    const c = CFG.podium2, lr = latest ? [...latest.querySelectorAll('.lr-line')].map(l => [c.tulisan + parseFloat(l.style.getPropertyValue('--lr-off')), parseFloat(l.style.getPropertyValue('--lr-dur'))]) : [];
    const p = fit(c.total, 0, [[c.teks + 5 * c.jarak, c.huruf], [c.mobil, 0], ...lr]); p.lock = Math.max(0.3, p.end - c.awal); return p;
  };
  {
    const a = CFG.podium1, b = CFG.podium2, k = CFG.kartu;
    setVars(row, { '--wd': a.roda + 's', '--pj': a.jarak + 's', '--idle': a.putar + 's' });
    setVars(car, { '--cd': b.mobil + 's', '--lt': b.teks + 's', '--ld': b.huruf + 's', '--ez': EASES[b.ease] });
    setVars(deck, { '--rcd': cardPlan().dur + 's', '--rcs': k.jarak + 's', '--ez': EASES[k.ease] });
  }
  row.classList.add('pi-ready');
  if (line) line.classList.add('pi-line');
  items.forEach(i => {
    i.classList.add('pi-item');
    const flag = i.querySelector('img:not(.magnific-generate-gambar-ban-dari-uyvj8blwny-1)');
    if (flag) flag.parentElement.classList.add('pi-flag');
    // titik (outline) di garis ikut tersembunyi sampai garis melewatinya (dulu terlihat saat roda masih berputar)
    const dot = i.firstElementChild; if (dot && !dot.children.length && dot.tagName === 'DIV') dot.classList.add('pi-dot');
    i.querySelectorAll('h1, h6').forEach((t, k) => { t.classList.add('pi-txt'); t.style.setProperty('--k', k); });
  });
  if (deck && cards.length) {
    deck.classList.add('rc-ready');
    // tiap kartu mulai tepat di luar batas kanan layar
    const dl = deck.getBoundingClientRect().left;
    cards.forEach((c, i) => {
      c.style.setProperty('--i', i);
      c.style.setProperty('--from', Math.ceil((innerWidth - dl) / ZM() - c.offsetLeft + 40) + 'px');
    });
  }

  function setupPhase1(scrollAhead = 0) {          // scrollAhead: sisa scroll otomatis yang sedang berjalan
    const rr = row.getBoundingClientRect(), W = row.offsetWidth;
    const cx = placeLine(), { total: PHASE1, roda: WHEEL_END, garis: LINE_DUR, jarak } = CFG.podium1;
    wheel.style.setProperty('--ws', (320 / (wheel.offsetWidth * TIRE_RATIO)).toFixed(3));
    // roda masuk dari bawah layar, berputar besar di tengah layar, lalu mengecil sambil naik ke garis
    const wr = wheel.getBoundingClientRect(), wc = wr.top + wr.height * (132 / 308) - scrollAhead;
    wheel.style.setProperty('--wy', Math.round((innerHeight / 2 - wc) / ZM()) + 'px');
    wheel.style.setProperty('--wy0', Math.round((innerHeight - wc) / ZM() + 180) + 'px');
    if (line) line.style.setProperty('--d', WHEEL_END + 's'), line.style.setProperty('--dur', LINE_DUR + 's');
    items.forEach(i => {
      const r = i.getBoundingClientRect(), x = (r.left + r.width / 2 - rr.left) / ZM();
      const side = x < cx ? cx : W - cx;
      i.style.setProperty('--d', (WHEEL_END + Math.abs(x - cx) / side * LINE_DUR).toFixed(3) + 's');
    });
    const raw = Math.max(WHEEL_END + LINE_DUR, ...items.map(i => parseFloat(i.style.getPropertyValue('--d')) + 0.92 + 2 * jarak));   // bendera + 3 teks bertahap
    row.style.setProperty('--tk', (PHASE1 / raw).toFixed(4));
    return PHASE1;
  }

  // "Latest Races": tiap baris dibungkus span supaya bisa "ditulis" kiri -> kanan, baris demi baris
  function buildLatestRaces(h) {
    const LR_SPEED = 440;                              // px per detik, kecepatan pena (video)
    const lines = linesOf(h);
    h.setAttribute('aria-label', lines.join(' '));
    h.innerHTML = lines.map(t => `<span class="lr-line" aria-hidden="true">${t}</span>`).join('<br>');
    let off = 0;
    h.querySelectorAll('.lr-line').forEach(sp => {
      const dur = Math.max(0.6, sp.offsetWidth / LR_SPEED);
      sp.style.setProperty('--lr-off', off.toFixed(2) + 's');
      sp.style.setProperty('--lr-dur', dur.toFixed(2) + 's');
      off += dur * 0.75;                                 // baris 2 mulai sebelum baris 1 selesai
    });
    h.dataset.dur = off.toFixed(2);
  }

  // ---------- Urutan fase: tiap fase harus selesai dulu sebelum fase berikutnya ----------
  // Selama fase berjalan scroll dikunci (kunci bersama L); fase berikutnya baru mulai setelah elemennya terlihat.
  const section = row.parentElement, wait = L.wait;
  const unlock = () => L.release(section);
  // selesai saat bagian atas elemen sudah melewati garis pemicu (juga kalau user scroll cepat melewatinya)
  const whenReached = (el, line) => new Promise(r => {
    const check = () => {
      if (el.getBoundingClientRect().top >= line(el)) return false;
      removeEventListener('scroll', check); removeEventListener('resize', check); r(); return true;
    };
    if (!check()) { addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); }
  });
  // kunci scroll, lalu geser pelan (easing) sampai elemen fase berada di tengah layar
  function targetY(el, padTop = 40, padBottom = 40, alignTop = false) {
    const r = el.getBoundingClientRect(), z = ZM();
    padTop *= z; padBottom *= z;
    const room = innerHeight - padTop - padBottom;
    const y = scrollY + r.top - padTop - (!alignTop && r.height < room ? (room - r.height) / 2 : 0);
    return Math.max(0, Math.min(Math.round(y), document.documentElement.scrollHeight - innerHeight));
  }
  function focusAndLock(el, padTop = 40, padBottom = 40, alignTop = false, fast = false) {
    if (L.ff || L.up()) return Promise.resolve();
    const y = targetY(el, padTop, padBottom, alignTop), dist = y - scrollY;
    if (Math.abs(dist) < 2) { L.y = y; L.owner = section; return Promise.resolve(); }
    const dur = fast ? 600 : Math.min(1100, Math.max(700, 500 + Math.abs(dist) * 0.6));   // ms
    return L.to(y, dur, section).then(() => wait(fast ? 0 : 0.15));                                // jeda kecil sebelum fase main
  }
  // fase berikutnya baru jalan saat user scroll ke bawah lagi (wheel / swipe / tombol / scrollbar)
  // hanya bereaksi selama section podium memang di layar. Dulu listener ini global: user naik ke hero lalu
  // scroll turun → gerakan itu dimakan (freeze) dan halaman ditarik paksa ke kartu podium (jump scroll)
  function waitScrollDown() {
    const here = () => { const r = section.getBoundingClientRect(); return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5; };
    return new Promise(res => {
      if (L.ff) return res();
      const y0 = scrollY;
      let ty = null;
      const done = e => {
        if (e && e.cancelable) e.preventDefault();
        removeEventListener('wheel', onWheel); removeEventListener('touchstart', onTS);
        removeEventListener('touchmove', onTM); removeEventListener('keydown', onKey);
        removeEventListener('scroll', onScroll); offP();
        res();
      };
      const offP = L.phase(() => done());                // menu melompat: kartu langsung tampil (tidak tertinggal kosong)
      const onWheel = e => { if (e.deltaY > 0 && here()) done(e); };
      const onTS = e => { ty = e.touches[0].clientY; };
      const onTM = e => { if (ty !== null && ty - e.touches[0].clientY > 8 && here()) done(e); };
      const onKey = e => { if (!isTyping(e) && ['ArrowDown', 'PageDown', ' ', 'Spacebar', 'End'].includes(e.key) && here()) done(e); };
      const onScroll = () => { if (scrollY > y0 + 4 && here()) done(); };
      addEventListener('wheel', onWheel, { passive: false });
      addEventListener('touchstart', onTS, { passive: true });
      addEventListener('touchmove', onTM, { passive: false });
      addEventListener('keydown', onKey);
      addEventListener('scroll', onScroll, { passive: true });
    });
  }

  const ahead = () => targetY(section, 100, 0, true) - scrollY;
  let rt = 0;
  // Fase 1: roda -> garis -> bendera & negara. Roda langsung jalan bersamaan dengan scroll otomatis ke posisi section (100px dari atas layar)
  async function phase1() {
    const p1 = setupPhase1(ahead());
    row.classList.add('pi-play');
    await Promise.all([focusAndLock(section, 100, 0, true, true), wait(p1)]);
  }
  // Fase 2: mobil, RACE/PODIUM, Latest Races (langsung setelah fase 1, seperti video; scroll tetap terkunci)
  async function phase2() {
    if (!car) return;
    await focusAndLock(section, 100, 0, true);         // posisi sama dengan fase 1 (tidak bergeser)
    raceTxt.forEach(s => s.measure());                  // ukur ulang lebar teks (font sudah ter-load)
    // gradient teks (background-clip: text) tidak menembus huruf inline-block → tiap huruf membawa potongan gradient-nya
    ['.race', '.podium'].forEach(q => { const t = car.querySelector(q); if (!t) return; t.style.setProperty('--bw', t.offsetWidth + 'px');
      t.querySelectorAll('.hl-ch').forEach(s => s.style.setProperty('--bx', -s.offsetLeft + 'px')); });
    const c = CFG.podium2, p = plan2();
    car.style.setProperty('--tk', p.tk.toFixed(4));
    car.style.setProperty('--car-d', '0s'); car.classList.add('car-play');
    clearTimeout(rt); rt = setTimeout(() => raceTxt.forEach(s => s.restore()), ((c.teks + 5 * c.jarak) * p.tk + c.huruf) * 1000 + 100);
    if (latest) { latest.style.setProperty('--lr-d', c.tulisan + 's'); latest.classList.add('lr-play'); }
    await wait(p.lock);
  }
  // Fase 3: kartu race masuk dari kanan, lalu hover aktif
  async function phase3() {
    const p = cardPlan(); setVars(deck, { '--rcd': p.dur + 's' });
    deck.classList.add('rc-play');                      // tanpa jeda – kartu langsung masuk begitu user scroll
    await Promise.all([focusAndLock(cards[0], 122, 0, true), wait(p.lock)]);   // bagian atas kartu ~158px dari atas layar
    unlock();
    await wait(p.end - p.lock);
    deck.classList.add('rc-live');
  }

  (async () => {
    // dipicu begitu section podium masuk layar (tidak perlu melewati area hitam kosong dulu)
    await whenReached(section, () => innerHeight * 0.9);
    await phase1(); await phase2();
    unlock();
    if (deck && cards.length) { await waitScrollDown(); await phase3(); }   // kartu dipicu scroll berikutnya
  })();

  // ---------- Hover kartu (sesuai video) ----------
  // Default: semua kartu sama, tidak ada yang aktif. Hover kartu k:
  //   1) kartu di kiri bergeser ke kiri-atas, kartu di kanan ke kanan (merenggang) sampai k tidak tertutup
  //   2) k pindah ke lapisan paling depan, naik sedikit, kaca berubah teal
  // Mouse keluar / pindah kartu: dibalik dulu sampai default, baru kartu berikutnya aktif (diantrekan).
  function setupHover() {
    if (!deck || cards.length < 2) return;
    const { lift: LIFT, hoverIn: T_SPREAD, hoverOut: T_RISE, spreadRight: RIGHT_SHIFT, easeIn: EASE_OUT, easeOut: EASE_IN_OUT } = RC;
    const LEFT_SHIFT = [1, 0.58, 0.29, 0.145].map(k => -RC.spreadLeft * k);
    const baseZ = cards.map(c => parseInt(getComputedStyle(c).zIndex, 10) || 0);
    const topZ = Math.max(...baseZ) + 1;
    let raised = -1, busy = false, pending = null, layoutK = -1;
    const pause = sec => new Promise(r => setTimeout(r, sec * 1000));
    const set = (c, tx, ty, dur) => {
      c.style.setProperty('--delay', '0s'); c.style.setProperty('--zdelay', '0s'); c.style.setProperty('--dur', dur + 's');
      c.style.setProperty('--tx', tx.toFixed(1) + 'px'); c.style.setProperty('--ty', ty.toFixed(1) + 'px');
    };
    // Tata letak hover k (kartu kiri berada DI ATAS kartu kanan: z 5→1).
    //  - tetangga kiri (k-1) menyingkir ke kiri, kartu k bergeser ke kanan di atas kartu-kartu kanan (yang memang di bawahnya)
    //    sampai k benar-benar tidak tertutup → baru k naik ke lapisan depan (tidak menembus kartu lain)
    //  - semua kartu tetap di dalam layar (EDGE px dari tepi); kartu boleh menyelip di bawah kartu yang lebih atas
    const EDGE = 24, GAP = 12;
    let layout = cards.map(() => 0);
    const computeLayout = k => {
      const out = cards.map(() => 0);
      if (k < 0) return out;
      const dl = deck.getBoundingClientRect().left / ZM(), vw = document.documentElement.clientWidth / ZM();
      const W = geo[0].w * SKEW_X;
      const rest = geo.map(g => dl + g.l);
      const roomL = i => Math.max(0, rest[i] - EDGE);                 // seberapa jauh kartu i boleh ke kiri
      const roomR = i => Math.max(0, vw - EDGE - (rest[i] + W));      // seberapa jauh kartu i boleh ke kanan
      if (k > 0) {
        const need = rest[k - 1] + W - rest[k] + GAP;                 // tumpang tindih k-1 di atas k (+ jarak)
        const left = Math.min(need, RC.spreadLeft, roomL(k - 1));
        out[k - 1] = -left;
        out[k] = Math.min(need - left, roomR(k));
        if (need - left > roomR(k)) out[k - 1] = -Math.min(need - out[k], roomL(k - 1));
        for (let i = k - 2; i >= 0; i--) out[i] = -Math.min(-LEFT_SHIFT[k - 1 - i], roomL(i));
      }
      for (let j = k + 1; j < cards.length; j++) out[j] = Math.min(RIGHT_SHIFT, roomR(j));   // kartu kanan di bawah k
      return out;
    };
    const clear = k => {                                              // k sudah tidak tertutup kartu kiri mana pun?
      const r = cards[k].querySelector('.card-shape').getBoundingClientRect();
      for (let i = 0; i < k; i++) { const q = cards[i].querySelector('.card-shape').getBoundingClientRect(); if (q.right > r.left + 1) return false; }
      return true;
    };
    const waitClear = (k, maxSec) => new Promise(res => {
      const t0 = performance.now();
      (function tick() { if (clear(k) || performance.now() - t0 > maxSec * 1000) res(); else raf(tick); })();
    });
    const drift = dx => dx * (dx < 0 ? RC.driftLeft : RC.driftRight);    // ikut arah miring deck
    // Urutan hover (sesuai video):
    //  1) kartu lain merenggang + kartu k naik → k pindah ke paling depan begitu tidak tertutup
    //  2) kartu-kartu lain merapat lagi ke posisi awal (di bawah k), k tetap terangkat di depan
    //  keluar / pindah kartu: merenggang sebentar sambil k turun → k kembali ke lapisannya (tanpa menembus) → merapat
    async function transition(k) {
      if (raised >= 0) {
        const j = raised; raised = -1;
        layout = computeLayout(j);
        cards[j].classList.remove('is-active');
        cards.forEach((c, i) => { c.style.setProperty('--ease', EASE_IN_OUT); set(c, layout[i], drift(layout[i]), T_RISE); });
        await pause(T_RISE);
        cards[j].style.zIndex = baseZ[j];
        layoutK = j;
      }
      if (k < 0) {                                     // merapat kembali ke default
        if (layoutK !== -1) {
          cards.forEach(c => { c.style.setProperty('--ease', EASE_IN_OUT); set(c, 0, 0, T_SPREAD); });
          layoutK = -1; layout = computeLayout(-1); await pause(T_SPREAD);
        }
        return;
      }
      // 1) merenggang + naik; lapisan depan diambil saat k sudah tidak tertutup (dicek tiap frame)
      layout = computeLayout(k);
      cards.forEach((c, i) => {
        c.style.setProperty('--ease', EASE_OUT);
        if (i !== k) set(c, layout[i], drift(layout[i]), T_SPREAD);
      });
      layoutK = k;
      set(cards[k], layout[k], drift(layout[k]) - LIFT, T_SPREAD);
      cards[k].classList.add('is-active');
      const t0 = performance.now();
      await waitClear(k, T_SPREAD + 1.5);           // cadangan kalau frame tertahan
      cards[k].style.zIndex = topZ;
      raised = k;
      const left = T_SPREAD - (performance.now() - t0) / 1000;
      if (left > 0) await pause(left);
      if (pending !== null && pending !== k) return;   // mouse sudah pindah: langsung lanjut
      // 2) kartu lain merapat lagi ke posisi awal, k tetap di depan & terangkat
      cards.forEach((c, i) => {
        c.style.setProperty('--ease', EASE_IN_OUT);
        set(c, 0, i === k ? -LIFT : 0, T_SPREAD);
      });
      layoutK = -1;
      await pause(T_SPREAD);
    }
    const settled = p => p < 0 ? raised === -1 && layoutK === -1 : raised === p;
    function request(k) {
      pending = k;
      if (busy) return;
      busy = true;
      (async () => {
        while (pending !== null && !settled(pending)) {
          const k = pending; pending = null; await transition(k);
        }
        pending = null; busy = false;
      })();
    }
    const live = () => deck.classList.contains('rc-live') || !deck.classList.contains('rc-ready');
    const reset = () => { if (live()) request(-1); };
    // kursor "View Details" mengikuti mouse dengan sedikit delay (lerp)
    let cx = 0, cy = 0, tx = 0, ty = 0, rafId = 0;
    let followT = 0, halfW = 0, halfH = 0;
    function follow(now) {
      const k = ease60(0.25, followT ? now - followT : 16.7); followT = now;
      cx += (tx - cx) * k; cy += (ty - cy) * k;
      viewBtn.style.setProperty('--px', (cx - halfW).toFixed(1) + 'px');
      viewBtn.style.setProperty('--py', (cy - halfH).toFixed(1) + 'px');
      rafId = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? raf(follow) : 0;
    }
    function cursorTo(x, y, show) {
      if (!viewBtn) return;
      if (!viewBtn.classList.contains('is-shown') && show) { cx = x; cy = y; halfW = viewBtn.offsetWidth / 2; halfH = viewBtn.offsetHeight / 2; }
      tx = x; ty = y;
      viewBtn.classList.toggle('is-shown', show);
      deck.classList.toggle('rc-cursor', show);
      if (!rafId) { followT = 0; rafId = raf(follow); }
    }
    // area hover = bentuk kartu (jajar genjang miring) di posisi awalnya; kartu aktif juga di posisi naiknya
    const SKEW_X = 0.9613, SKEW_Y = 0.2756;
    const order = cards.map((_, i) => i).sort((a, b) => baseZ[b] - baseZ[a]);   // paling depan dulu
    let geo = [];
    const measure = () => { geo = cards.map(c => ({ l: c.offsetLeft, t: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight })); };
    const inside = (g, x, y, ty = 0, tx = 0) => {
      const u = (x - g.l - tx) / SKEW_X, v = y - g.t - ty - SKEW_Y * u;
      return u >= 0 && u <= g.w && v >= 0 && v <= g.h;
    };
    function hitTest(x, y) {
      if (raised >= 0) {
        const ty = parseFloat(cards[raised].style.getPropertyValue('--ty')) || 0;
        const tx = parseFloat(cards[raised].style.getPropertyValue('--tx')) || 0;
        if (inside(geo[raised], x, y, ty, tx) || inside(geo[raised], x, y)) return raised;
      }
      const k = order.find(i => inside(geo[i], x, y));
      return k === undefined ? -1 : k;
    }
    measure();
    onResize(measure);
    deck.addEventListener('pointermove', e => {
      if (!live()) return;
      const dr = deck.getBoundingClientRect();
      const x = (e.clientX - dr.left) / ZM(), y = (e.clientY - dr.top) / ZM();
      const k = hitTest(x, y);
      cursorTo(x, y, k >= 0);
      k < 0 ? reset() : request(k);
    });
    deck.addEventListener('pointerleave', () => { cursorTo(tx, ty, false); reset(); });
  }
}
