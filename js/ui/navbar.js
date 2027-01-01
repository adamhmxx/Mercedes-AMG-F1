import { CFG } from '../config.js';
import { onFrame } from '../core/ticker.js';
import { clamp01 } from '../core/utils.js';

/* Navbar: sembunyi saat scroll ke bawah setelah hero selesai, muncul saat scroll ke atas */
export default function navbar() {
  const nav = document.querySelector('.site-nav');
  const pin = document.querySelector('.hero-pin');
  if (!nav || !pin) return;
  let lastY = scrollY;
  const heroEnd = () => pin.getBoundingClientRect().bottom + scrollY - innerHeight;
  // progres sequence hero (0–1), sama dengan perhitungan di script hero
  const heroP = () => { const r = pin.getBoundingClientRect(), t = r.height - innerHeight; return t > 0 ? clamp01(-r.top / t) : 0; };
  // selama Aero menempel di layar navbar tetap tersembunyi (logo & ikon menu menimpa 5.0G dan AERO-12)
  const aero = document.querySelector('.nerve-system');
  const aeroPinned = () => !!aero && Math.abs(aero.getBoundingClientRect().top) < 2;
  // di hero navbar dissolve saat sequence ≥ 30%; setelah itu navbar hanya muncul saat scroll ke atas
  function onScroll() {
    const y = scrollY, dy = y - lastY;
    if (nav.classList.contains('menu-open')) { lastY = y; return; }
    if (y <= heroEnd() && heroP() < CFG.hero.hilang) nav.classList.remove('is-hidden', 'nav-gone');   // awal hero: selalu tampil
    else if (y <= heroEnd()) { if (dy > 4) nav.classList.add('nav-gone'); else if (dy < -4) nav.classList.remove('nav-gone', 'is-hidden'); }
    else if (dy > 4 || aeroPinned()) nav.classList.add('is-hidden');   // scroll ke bawah: sembunyi
    else if (dy < -4) nav.classList.remove('is-hidden', 'nav-gone');   // scroll ke atas: muncul
    if (Math.abs(dy) > 4) lastY = y;
  }
  onFrame.add(onScroll);
  onScroll();
}
