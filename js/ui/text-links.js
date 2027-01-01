import { replay } from '../core/utils.js';

/* Link teks (footer + menu): hover → huruf dissolve blur, muncul lagi dari kiri ke kanan sampai utuh (arah dibalik) */
export default function textLinks() {
  const links = document.querySelectorAll('.option-6 .subscribe, .option-6 .frame-2095586584 > h5, .option-6 .frame-2095586438 > div > div > h5, .nm-list a');
  links.forEach(el => {
    const t = el.textContent;
    el.setAttribute('aria-label', t.trim());
    el.innerHTML = [...t].map((ch, i) => `<span class="lk-c" aria-hidden="true" style="--r:${i}">${ch}</span>`).join('');
    el.classList.add('ft-link');
    el.addEventListener('mouseenter', () => replay(el, 'lk-play'));
  });
}
