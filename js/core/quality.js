/* Mode ringan: hanya untuk laptop yang lemah, atau saat halaman terukur tersendat. Sequence memakai separuh frame dan
   blur kaca dikurangi (css/lite.css). Di perangkat lain tampilan tetap penuh. Coba paksa dengan ?lite=1 */
const root = document.documentElement;
const cores = navigator.hardwareConcurrency || 8, memory = navigator.deviceMemory || 8;

export const quality = { lite: false };
const goLite = () => { quality.lite = true; root.classList.add('is-lite'); };

if (new URLSearchParams(location.search).get('lite') === '1' || cores <= 2 || (cores <= 4 && memory <= 4)) goLite();

// 90 frame beruntun: bila lebih dari separuhnya di bawah 25 fps, pindah ke mode ringan (sekali, tidak bolak-balik)
const SLOW = 40, N = 90;
let count = 0, slow = 0;
export const sample = dt => {
  if (quality.lite || dt > 400 || document.hidden || root.classList.contains('is-loading')) return;
  count++; if (dt > SLOW) slow++;
  if (count < N) return;
  if (slow > N / 2) goLite();
  count = slow = 0;
};
