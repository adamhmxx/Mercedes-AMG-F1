/* ===== Angka semua animasi (detik, kecuali disebut lain)
   total = elemen TERAKHIR selesai bergerak • awal = scroll dibuka sekian detik sebelum total • geser = halaman digeser ke section.
   Waktu mulai tiap elemen ditulis dalam tempo asli video, lalu dikali tk (dihitung fit()) supaya totalnya tepat; lama gerak tiap
   elemen tidak ikut dipadatkan, jadi tetap halus. gerak = pengali lama gerak elemen ===== */
export const EASES = { lembut: 'cubic-bezier(.2, .75, .25, 1)', cepat: 'cubic-bezier(.16, 1, .3, 1)', dua: 'cubic-bezier(.45, 0, .25, 1)', pantul: 'cubic-bezier(.34, 1.3, .64, 1)', rata: 'linear' };
export const CFG = {
  umum: { halus: 0.1, trackpad: 0.28 },   // kehalusan scroll per frame (makin besar makin langsung). trackpad sudah halus dari macOS
  loader: { total: 3.6, potongan: 0.1 },
  hero: { huruf: 1.2, jarak: 0.08, zoom: 2.4, nav: 1.1, kartu: 1.1, layar: 2, hilang: 0.25, ease: 'cepat' },
  podium1: { total: 3, roda: 1.45, garis: 0.7, jarak: 0.18, putar: 14 },
  podium2: { total: 1.7, awal: 0.25, mobil: 0.65, teks: 0.5, jarak: 0.07, huruf: 1.1, tulisan: 1.05, ease: 'lembut' },
  kartu: { total: 2, awal: 0.3, jarak: 0.25, ease: 'lembut' },
  next: { total: 3, besar: 0.8, hitung: 1, angka: 0.7, teks: 1.85, tulisan: 0.5, gerak: 1 },
  statement: { total: 1, awal: 0.25, tahan: 0.3, jarak: 80, blur: 4, layar: 2.5 },
  anatomy: { mobil: 1, garis: 0.15, kotak: 0.5, teks: 0.6, gambar: 0.8, gerak: 0.95, putar: 3.5, ease: 'cepat' },
  teams: { total: 3.2, awal: 0.35, geser: 0.6, pembalap: 0.8, selisih: 0.1, ttd: 0.75, gerak: 0.95, ease: 'lembut' },
  steering: { total: 3.4, awal: 0.4, geser: 0.5, cincin: 2.2, kokpit: 1.45, putar: 0.85, jarak: 0.1, gerak: 1, layar: 1, ease: 'lembut' },   // satu scroll = satu poin
  aero: { total: 3, awal: 0.5, geser: 0.45, kecil: 0.9, judul: 0.4, tulisan: 0.8, busur: 1.6, jarak: 0.07, angka: 2.35, gerak: 0.95, layar: 2, ease: 'lembut' },
  driven: { total: 2.9, tulisan: 0.7, angka: 1.4, teks: 1.4, logo: 0.8, lamaLogo: 1.5, kiri: 32, kanan: 32, gerak: 1, ease: 'lembut' },
  footer: { total: 4, awal: 0.5, geser: 0.75, mobil: 3.7, konten: 0.85, tulisan: 0.6, form: 1.05, gerak: 0.95, ease: 'lembut' },
};
