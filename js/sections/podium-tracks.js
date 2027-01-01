import { CFG } from '../config.js';
import { onResize } from '../core/ticker.js';
import { REDUCED, replay } from '../core/utils.js';
import { cardPlan } from './podium.js';

/* Podium cards: animasi draw line sirkuit – saat entrance (berurutan) dan setiap kartu di-hover */
export default function tracks() {
  const deck = document.querySelector('.frame-2095586604');
  if (!deck) return;
  const svgs = [...deck.querySelectorAll('.track-line')];
  // tebal garis tetap 3px tanpa non-scaling-stroke (supaya dash/draw akurat): stroke dibagi skala viewBox
  const prep = () => svgs.forEach(svg => {
    const vb = svg.viewBox.baseVal, path = svg.querySelector('path');
    if (!vb || !vb.width || !svg.clientWidth) return;
    const k = Math.min(svg.clientWidth / vb.width, svg.clientHeight / vb.height);
    path.style.strokeWidth = (3 / k).toFixed(3);
    path.style.setProperty('--len', path.getTotalLength().toFixed(1));
    svg.classList.add('tl-ready');
  });
  const draw = (svg, delay = 0, dur = 1.4) => {
    if (REDUCED) return;
    svg.style.setProperty('--tl-delay', delay + 's'); svg.style.setProperty('--tl-dur', dur + 's');
    replay(svg, 'is-drawing');
  };
  prep(); addEventListener('load', prep); onResize(prep);
  // entrance: ikut urutan & jeda kartu masuk
  let inn = false;
  const mo = new MutationObserver(() => {
    const on = deck.classList.contains('rc-play'); if (on === inn) return;
    inn = on; if (!on) return;
    const order = ['.frame-2095586505', '.frame-2095586506', '.frame-2095586507', '.frame-2095586508', '.frame-2095586509'];
    // garis tiap kartu selesai tepat saat kartunya selesai menumpuk (mulai & durasi = entrance kartu)
    order.forEach((sel, i) => { const svg = deck.querySelector(sel + ' .track-line'); if (svg) draw(svg, i * CFG.kartu.jarak, cardPlan().dur); });
  });
  mo.observe(deck, { attributes: true, attributeFilter: ['class'] });
  // hover: kartu yang jadi aktif menggambar ulang lintasannya
  svgs.forEach(svg => {
    const card = svg.closest('.frame-2095586604 > div');
    let was = false;
    new MutationObserver(() => {
      const on = card.classList.contains('is-active');
      if (on && !was) draw(svg, 0, 1.2);
      was = on;
    }).observe(card, { attributes: true, attributeFilter: ['class'] });
  });
}
