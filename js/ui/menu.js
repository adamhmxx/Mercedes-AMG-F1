import { L } from '../core/scroll.js';
import { asButton } from '../core/utils.js';

/* Menu navbar: buka/tutup panel kanan, klik menu → tutup lalu geser ke section */
export default function menu() {
  const nav = document.querySelector('.site-nav'), btn = nav && nav.querySelector('.frame-2095586474');
  const menu = document.getElementById('nav-menu');
  if (!btn || !menu) return;
  const links = [...menu.querySelectorAll('.nm-list a')];
  const cover = document.createElement('div'); cover.className = 'nav-cover'; cover.setAttribute('aria-hidden', 'true'); document.body.appendChild(cover);
  links.forEach((a, i) => a.style.setProperty('--i', i));
  let open = false;
  let closeT = 0;
  function set(v) {
    if (open && !v) { nav.classList.add('menu-closing'); clearTimeout(closeT); closeT = setTimeout(() => nav.classList.remove('menu-closing'), 500); }
    open = v;
    menu.classList.toggle('is-open', v); nav.classList.toggle('menu-open', v);
    menu.setAttribute('aria-hidden', String(!v));
    btn.setAttribute('aria-expanded', String(v)); btn.setAttribute('aria-label', v ? 'Close menu' : 'Open menu');
    if (v) { nav.classList.remove('is-hidden', 'nav-gone'); setTimeout(() => links[0] && links[0].focus({ preventScroll: true }), 400); }
  }
  asButton(btn, () => set(!open));
  menu.addEventListener('click', e => { if (e.target === menu) set(false); });                 // klik di luar panel
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { set(false); btn.focus(); } });
  const block = e => { if (open && e.cancelable) e.preventDefault(); };                         // halaman tidak ikut scroll saat menu terbuka
  addEventListener('wheel', block, { passive: false }); addEventListener('touchmove', block, { passive: false });
  const target = k => {
    const el = k === 'aero' ? document.querySelector('.nerve-system') : document.querySelector(k);
    return el && (el.closest('.sw-pin, .ae-pin') || el);  // section sticky: tujuan = awal pin, bukan posisi menempelnya saat ini
  };
  let jumping = false;                                  // klik menu lagi saat lompatan masih berjalan: diabaikan
  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const el = target(a.dataset.go); set(false);
    if (!el || jumping) return;
    jumping = true;
    // Lompat ke section: layar ditutup hitam sebentar, halaman di-fast-forward melewati section di tengah
    // (urutan animasi & kunci scroll mereka selesai seketika), lalu berhenti tepat di section tujuan yang diputar normal
    const frame = () => new Promise(r => setTimeout(r, 40));
    const scrolled = () => new Promise(r => { const t = setTimeout(r, 400); addEventListener('scroll', () => { clearTimeout(t); setTimeout(r, 0); }, { once: true }); });
    const destY = () => el.getBoundingClientRect().top + scrollY;
    setTimeout(async () => {
      cover.classList.add('is-on'); await new Promise(r => setTimeout(r, 320));
      {
        // section yang sedang aktif (intro otomatis / menunggu scroll) diselesaikan dulu di balik layar hitam,
        // supaya tidak ada yang tertinggal mendengarkan scroll setelah lompat (lihat L.flush)
        L.cancel(); L.ff = true;
        for (let i = 0; i < 6; i++) { L.flush(); await frame(); }
        L.ff = false; L.release(); L.auto = false;
      }
      if (destY() > scrollY + innerHeight) {
        L.ff = true;
        // berhenti saat tepi atas tujuan tepat di bawah layar: section sebelumnya sudah terpicu & selesai, tujuan belum
        for (let i = 0; i < 80 && scrollY < destY() - innerHeight - 2; i++) {
          scrollTo({ top: Math.min(scrollY + innerHeight * 0.6, destY() - innerHeight), behavior: 'instant' });
          await scrolled(); await frame();               // tunggu event scroll benar-benar terkirim ke semua section
        }
        for (let i = 0; i < 4; i++) await frame();
        L.ff = false; L.release();
      } else if (destY() < scrollY) {
        // ke atas: berhenti satu layar di atas tujuan dulu, supaya tujuan dimasuki dari atas (mulai dari awal)
        L.ff = true;
        scrollTo({ top: Math.max(0, destY() - innerHeight), behavior: 'instant' });
        await scrolled(); for (let i = 0; i < 4; i++) await frame();
        L.ff = false; L.release();
      }
      for (let i = 0; i < 3; i++) { scrollTo({ top: destY(), behavior: 'instant' }); await frame(); await frame(); }
      cover.classList.remove('is-on'); jumping = false;
    }, 380);
  }));
}
