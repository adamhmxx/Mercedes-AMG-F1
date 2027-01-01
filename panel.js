/* ===== Control panel animasi (hanya lewat ?panel=1) =====
   Mengubah angka CFG di script.js secara langsung dan memutar ulang tiap section. Perubahan tersimpan di browser ini saja;
   supaya berlaku untuk semua pengunjung, angka dari tombol "Salin perubahan" ditulis ke CFG0 di script.js.
   Panel berada di iframe: CSS, scroll dan keyboard panel tidak tercampur dengan halaman. */
(() => {
  const { CFG, CFG0, EASES, PLAY, INFO, L, apply } = window.__amg;
  const KEY = 'amg-anim', VIEW = 'amg-panel';
  // jenis: d = detik • r = detik tempo asli (dikali tk) • x = kali • px • n = angka biasa
  const total = (max, min = 0.5) => ['total', 'Total durasi', 'Waktu sampai elemen terakhir berhenti bergerak. Jeda antar elemen menyesuaikan sendiri supaya pas dengan angka ini.', min, max, 0.1, 'd'];
  const awal = ['awal', 'Scroll dibuka lebih awal', 'Scroll tidak lagi terkunci sekian detik sebelum total habis. Makin besar, user makin cepat bisa lanjut. 0 berarti menunggu semuanya selesai.', 0, 1.5, 0.05, 'd'];
  const geser = ['geser', 'Geser masuk ke section', 'Lama halaman bergeser sendiri sampai section pas di layar. Makin besar makin lembut.', 0.2, 1.5, 0.05, 'd'];
  const gerak = ['gerak', 'Lama gerak tiap elemen', 'Pengali lama fade, blur dan tulisan tangan. 1 adalah ukuran asli, 1,5 lebih pelan dan halus, 0,5 lebih cepat dan tegas.', 0.3, 2, 0.05, 'x'];
  const ease = ['ease', 'Karakter gerakan', 'Cara elemen melambat saat sampai di posisinya.', 'ease'];
  const layar = ['layar', 'Panjang scroll', 'Berapa layar user harus scroll untuk melewati section ini. Makin besar makin pelan pergantiannya.', 1, 6, 0.25, 'layar'];
  const EASE_NAMES = { lembut: 'Lembut (standar)', cepat: 'Cepat di awal, lama melambat', dua: 'Pelan di awal dan akhir', pantul: 'Sedikit memantul', rata: 'Kecepatan rata' };
  const SECTIONS = [
    ['umum', 'Scroll halaman', 'Rasa scroll di seluruh halaman. Play menggulir halaman hampir satu layar dari posisi sekarang.', [
      ['halus', 'Respons scroll', 'Seberapa cepat halaman mengejar gerakan scroll. Kecil terasa licin dan halus, besar terasa langsung.', 0.04, 0.3, 0.01, 'n']]],
    ['loader', 'Loading screen', 'Lima jajargenjang menyala, lalu layar terbuka ke hero.', [
      ['total', 'Total durasi', 'Dari halaman dibuka sampai hero terlihat.', 2.5, 8, 0.1, 'd'],
      ['potongan', 'Jeda antar potongan', 'Jarak waktu tiap potongan layar hitam naik saat loader keluar. 0 berarti naik bersamaan.', 0, 0.2, 0.004, 'd']]],
    ['hero', 'Hero', 'Kemunculan awal hero, lalu sequence mobil yang mengikuti scroll. Play memutar kemunculan awal, setelah itu scroll sendiri untuk melihat sequence.', [
      ['huruf', 'Lama huruf masuk', 'Lama tiap huruf SILVER dan ARROWS bergerak sampai ke tempatnya.', 0.3, 2.5, 0.05, 'd'],
      ['jarak', 'Jeda antar huruf', 'Selisih waktu mulai antara satu huruf dan huruf berikutnya.', 0, 0.2, 0.01, 'd'],
      ['zoom', 'Lama mobil mengecil', 'Mobil mulai sedikit lebih besar lalu mengecil ke ukuran aslinya selama waktu ini.', 0.5, 4, 0.1, 'd'],
      ['nav', 'Navbar mulai muncul', 'Detik ke berapa logo dan ikon menu muncul.', 0, 3, 0.05, 'd'],
      ['kartu', 'Kartu Closest Races mulai muncul', 'Detik ke berapa kartu sirkuit di hero muncul.', 0, 3, 0.05, 'd'],
      ['hilang', 'Titik teks menghilang', 'Di bagian mana dari sequence teks dan navbar memudar. 0,3 berarti setelah 30 persen scroll hero.', 0.05, 0.95, 0.05, 'n'],
      layar, ease]],
    ['podium1', 'Podium Races, fase 1', 'Ban berputar besar, mengecil ke garis, lalu garis dan daftar negara muncul. Play lanjut otomatis ke fase 2 seperti aslinya. Scroll terkunci selama fase ini.', [
      total(6, 1),
      ['roda', 'Porsi ban berputar', 'Bagian waktu untuk ban sebelum garis mulai ditarik. Makin besar, ban makin lama dan garis makin singkat.', 0.8, 3, 0.05, 'r'],
      ['garis', 'Porsi garis memanjang', 'Bagian waktu garis memanjang dari ban ke kiri dan kanan. Bendera muncul saat garis melewatinya.', 0.2, 2, 0.05, 'r'],
      ['jarak', 'Jeda antar teks negara', 'Selisih muncul antara tanggal, sirkuit dan lokasi di tiap bendera.', 0, 0.4, 0.01, 'r'],
      ['putar', 'Satu putaran ban pelan', 'Setelah diam di garis, ban terus berputar. Ini waktu untuk satu putaran penuh.', 4, 40, 1, 'd']]],
    ['podium2', 'Podium Races, fase 2', 'Mobil muncul, huruf RACE dan PODIUM masuk, lalu Latest Races ditulis.', [
      total(5), awal,
      ['mobil', 'Mobil muncul', 'Lama mobil memudar masuk.', 0.1, 2, 0.05, 'r'],
      ['teks', 'RACE dan PODIUM mulai', 'Kapan huruf mulai masuk, dihitung dari awal fase 2.', 0, 2, 0.05, 'r'],
      ['jarak', 'Jeda antar huruf', 'Selisih waktu mulai antar huruf.', 0, 0.2, 0.01, 'r'],
      ['huruf', 'Lama huruf masuk', 'Lama tiap huruf bergerak ke tempatnya.', 0.3, 2.5, 0.05, 'd'],
      ['tulisan', 'Latest Races mulai ditulis', 'Kapan tulisan tangan mulai, dihitung dari awal fase 2.', 0, 3, 0.05, 'r'], ease]],
    ['kartu', 'Podium Races, 5 kartu', 'Lima kartu race masuk bergantian dari kanan.', [
      ['total', 'Total durasi', 'Dari kartu pertama mulai sampai kartu kelima berhenti. Lama gerak tiap kartu menyesuaikan sendiri.', 0.8, 5, 0.1, 'd'], awal,
      ['jarak', 'Jeda antar kartu', 'Selisih waktu mulai tiap kartu. Besar berarti masuk satu per satu, kecil berarti hampir bersamaan.', 0, 0.6, 0.01, 'd'], ease]],
    ['next', 'Next Races', 'Kartu sirkuit membesar, countdown menghitung mundur, lalu info balapan muncul. Scroll selalu bebas.', [
      total(7, 1),
      ['besar', 'Lama kartu membesar', 'Lama kartu sirkuit tumbuh ke ukuran penuh.', 0.3, 2.5, 0.05, 'd'],
      ['hitung', 'Countdown mulai', 'Kapan angka hari dan jam mulai muncul.', 0, 3, 0.05, 'r'],
      ['angka', 'Lama angka menghitung', 'Lama angka berputar turun sampai nilai aslinya.', 0.2, 3, 0.05, 'd'],
      ['teks', 'Info balapan mulai', 'Kapan JEDDAH, Length dan Distance muncul.', 0.1, 4, 0.05, 'r'],
      ['tulisan', 'Closest Race ditulis', 'Jeda tulisan tangan setelah info balapan mulai muncul.', 0, 2, 0.05, 'r'], gerak]],
    ['statement', 'Statement', 'Teks besar masuk dari kiri dan kanan saat helm sudah utuh.', [
      total(5, 0.8), awal,
      ['tahan', 'Jeda sebelum teks masuk', 'Halaman diam sebentar di helm sebelum teks bergerak.', 0.05, 1.5, 0.05, 'd'],
      ['jarak', 'Jarak teks bergeser', 'Seberapa jauh teks datang dari samping.', 0, 400, 10, 'px'],
      ['blur', 'Kekuatan blur', 'Seberapa buram teks di awal sebelum menjadi tajam.', 0, 30, 1, 'px'], layar]],
    ['anatomy', 'Anatomy of Speed', 'Mobil naik, lalu info tiap bagian mobil muncul mengikuti posisi scroll. Play memutar info pertama, sisanya muncul saat kamu scroll.', [
      ['mobil', 'Lama mobil naik', 'Info pertama baru muncul setelah mobil sampai.', 0.3, 3, 0.05, 'd'],
      ['garis', 'Garis penunjuk mulai', 'Kapan garis dari mobil ke kotak mulai ditarik.', 0, 1.5, 0.05, 'd'],
      ['kotak', 'Kotak info mulai', 'Kapan kotak dan nomornya muncul.', 0, 2, 0.05, 'd'],
      ['teks', 'Judul dan deskripsi mulai', 'Kapan teks di dalam kotak muncul.', 0, 2, 0.05, 'd'],
      ['gambar', 'Ilustrasi mulai digambar', 'Kapan garis ilustrasi di kotak mulai digambar.', 0, 3, 0.05, 'd'],
      ['putar', 'Satu putaran cahaya', 'Waktu cahaya mengitari bagian mobil yang sedang disorot.', 1, 15, 0.5, 'd'], gerak, ease]],
    ['teams', 'Teams Line Up', 'Judul muncul, lalu George dan Kimi beserta tanda tangannya.', [
      total(8, 1.5), awal, geser,
      ['pembalap', 'Foto pembalap mulai', 'Jeda setelah judul sebelum foto muncul.', 0, 3, 0.05, 'r'],
      ['selisih', 'Kimi setelah George', 'Seberapa telat foto dan nama Kimi dibanding George.', 0, 1.5, 0.05, 'r'],
      ['ttd', 'Tanda tangan mulai', 'Jeda setelah foto sebelum tanda tangan George ditulis. Milik Kimi menyusul setelahnya.', 0, 2, 0.05, 'r'], gerak, ease]],
    ['steering', 'Steering Systems', 'Cincin terisi 0 sampai 100 persen, kokpit memudar, lalu setir berputar ke fitur pertama.', [
      total(8, 1.5), awal, geser,
      ['cincin', 'Cincin terisi', 'Lama cincin berjalan dari 0 sampai 100 persen.', 0.3, 5, 0.1, 'r'],
      ['kokpit', 'Kokpit memudar', 'Jeda selama latar kokpit menghilang sebelum setir berputar.', 0.2, 3, 0.05, 'r'],
      ['putar', 'Lama setir berputar', 'Lama setir berputar dari posisi lurus ke posisi fitur pertama.', 0.2, 2.5, 0.05, 'd'],
      ['jarak', 'Jeda antar elemen', 'Selisih muncul antara judul, garis, thumbnail dan teks.', 0, 0.4, 0.01, 'r'], gerak,
      [...layar.slice(0, 2), 'Berapa layar user harus scroll untuk melewati kelima fitur.', ...layar.slice(3)], ease]],
    ['aero', 'Aero', 'Mobil mengecil, lalu AERO 12, tulisan tangan, busur dan angka muncul. Saat Play, scroll untuk mengecilkan mobil dijalankan otomatis.', [
      ['total', 'Total durasi', 'Waktu geser masuk ditambah urutan setelah mobil mengecil. Waktu mobil mengecil tidak dihitung karena mengikuti scroll user.', 1.2, 7, 0.1, 'd'], awal, geser,
      ['kecil', 'Scroll untuk mengecilkan mobil', 'Berapa banyak user harus scroll sampai mobil mencapai ukuran akhir.', 200, 2500, 50, 'px'],
      ['judul', 'Judul AERO 12 mulai', 'Jeda setelah mobil selesai mengecil.', 0, 2, 0.05, 'r'],
      ['tulisan', 'Tulisan tangan mulai', 'Kapan Aerodynamic Mechanism ditulis.', 0, 3, 0.05, 'r'],
      ['busur', 'Busur mulai digambar', 'Kapan garis busur di kiri mulai tergambar.', 0.1, 4, 0.05, 'r'],
      ['jarak', 'Jeda antar angka', 'Selisih muncul tiap angka di sepanjang busur.', 0, 0.4, 0.01, 'r'],
      ['angka', 'Angka pertama menyala', 'Kapan 5.0G dan deskripsinya menyala.', 0.1, 5, 0.05, 'r'], gerak,
      [...layar.slice(0, 2), 'Berapa layar user harus scroll untuk melewati kelima angka.', ...layar.slice(3)], ease]],
    ['driven', 'Driven Ecosystem', 'Judul, angka, teks, lalu dua kolom logo masuk dari atas dan bawah. Scroll selalu bebas.', [
      total(7, 1.5),
      ['tulisan', 'Our Partner ditulis', 'Kapan tulisan tangan mulai.', 0, 3, 0.05, 'r'],
      ['angka', 'Angka statistik mulai', 'Kapan angka muncul dan mengacak.', 0, 3, 0.05, 'r'],
      ['teks', 'Deskripsi mulai', 'Kapan paragraf muncul.', 0, 3, 0.05, 'r'],
      ['logo', 'Logo mulai masuk', 'Kapan kedua kolom logo mulai bergerak masuk.', 0.1, 4, 0.05, 'r'],
      ['lamaLogo', 'Lama logo masuk', 'Lama kolom logo bergerak sampai ke tempatnya.', 0.4, 3, 0.05, 'd'],
      ['kiri', 'Kecepatan kolom kiri', 'Kecepatan logo kolom kiri turun terus menerus.', 0, 120, 2, 'px per dtk'],
      ['kanan', 'Kecepatan kolom kanan', 'Kecepatan logo kolom kanan naik terus menerus.', 0, 120, 2, 'px per dtk'], gerak, ease]],
    ['footer', 'Footer', 'Mobil melaju dari kanan, lalu PUSHING MOVEMENT, tulisan tangan dan form muncul.', [
      total(9, 2), awal,
      [...geser.slice(0, 2), 'Lama halaman bergeser sendiri sampai footer pas di layar.', 0.2, 2, 0.05, 'r'],
      ['mobil', 'Mobil melaju', 'Lama mobil bergerak dari kanan sampai berhenti.', 1, 6, 0.1, 'r'],
      ['konten', 'Teks mulai saat mobil', 'Di bagian mana dari perjalanan mobil teks mulai muncul. 0,9 berarti saat perjalanan mencapai 90 persen.', 0.2, 1, 0.05, 'n'],
      ['tulisan', 'Join our community ditulis', 'Jeda setelah teks besar mulai muncul.', 0, 2, 0.05, 'r'],
      ['form', 'Form newsletter muncul', 'Jeda setelah teks besar mulai muncul.', 0, 3, 0.05, 'r'], gerak, ease]],
  ];

  // ---------- simpan ----------
  const diff = () => { const o = {}; for (const a in CFG) for (const b in CFG[a]) if (CFG[a][b] !== CFG0[a][b]) (o[a] = o[a] || {})[b] = CFG[a][b]; return o; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(diff())); } catch (e) {} };
  let view = { hide: true, open: 'podium1' };
  try { Object.assign(view, JSON.parse(localStorage.getItem(VIEW) || '{}')); } catch (e) {}
  const saveView = () => { try { localStorage.setItem(VIEW, JSON.stringify(view)); } catch (e) {} };
  const nf = (v, d = 2) => (+v).toFixed(d).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');

  // ---------- putar ulang satu section ----------
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const cover = document.querySelector('.nav-cover'), root = document.documentElement;
  const first = document.querySelector('.hero-pin').nextElementSibling;   // acuan jarak: tidak terpengaruh pin hero yang dilipat
  const depth = () => -first.getBoundingClientRect().top;
  let deep = depth(), playing = null, jump = false;
  addEventListener('scroll', () => { deep = Math.max(deep, depth()); }, { passive: true });
  const jumpTo = y => scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  async function play(id) {
    if (playing || root.classList.contains('is-loading')) return;
    playing = id; render.state();
    const P = PLAY[id];
    try {
      if (id === 'umum') { dispatchEvent(new WheelEvent('wheel', { deltaY: innerHeight * 0.9 * (scrollY + innerHeight * 1.5 > root.scrollHeight ? -1 : 1), cancelable: true, bubbles: true })); await wait(1400); return; }
      cover.classList.add('is-on'); await wait(320);
      // section yang sedang berjalan diselesaikan dulu, lalu section yang belum pernah dilewati ikut diselesaikan (sama seperti menu)
      L.cancel(); L.ff = true;
      for (let i = 0; i < 6; i++) { L.flush(); await wait(40); }
      const goal = () => P.y() + innerHeight * 0.3;
      for (let i = 0; i < 90 && deep < goal() + depth() - scrollY - 2 && scrollY < Math.min(goal(), root.scrollHeight - innerHeight) - 2; i++) {
        jumpTo(Math.min(scrollY + innerHeight * 0.6, goal())); await wait(80); L.flush();
      }
      L.ff = false; L.release(); L.auto = false;
      jumpTo(P.y() - innerHeight * (P.from || 0)); await wait(80);
      P.reset(); await wait(60);
      jumpTo(P.y() - innerHeight * (P.from || 0)); await wait(40);
      cover.classList.remove('is-on'); await wait(P.from ? 200 : 300);
      L.demo = true; await P.run();
      const i = INFO[id](); await wait(Math.max(0, ((i.end || 0) - (i.lock || i.end || 0)) * 1000) + 300);
    } finally { L.ff = L.demo = false; cover.classList.remove('is-on'); playing = null; render.state(); }
  }

  // ---------- tampilan ----------
  const frame = document.createElement('iframe');
  frame.title = 'Control panel animasi'; frame.className = 'amg-panel';
  frame.style.cssText = 'position:fixed;right:0;bottom:0;border:0;z-index:9500;background:transparent;color-scheme:dark';
  document.body.appendChild(frame);
  const D = frame.contentDocument; D.open();
  D.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><style>
    :root{color-scheme:dark;--teal:#00F5D0}*{box-sizing:border-box}html,body{margin:0;height:100%;background:transparent;overflow:hidden}
    body{font:400 13px/1.45 "Geist","Helvetica Neue",Arial,sans-serif;color:#f2f2f2}
    button,select{font:inherit;color:inherit}button{cursor:pointer;border:1px solid #ffffff2e;background:#ffffff0f;border-radius:6px;min-height:32px;padding:0 12px}
    button:hover{background:#ffffff24}button:disabled{opacity:.45;cursor:default}:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
    .play{background:var(--teal);border-color:var(--teal);color:#04110f;font-weight:600}.play:hover{background:#6ffbe5}
    .wrap{position:absolute;inset:12px;display:flex;flex-direction:column;background:#101212f5;border:1px solid #ffffff24;border-radius:10px;overflow:hidden}
    header{padding:14px 16px 12px;border-bottom:1px solid #ffffff1f}header h1{margin:0;font-size:15px;font-weight:600}header .top{display:flex;justify-content:space-between;align-items:center}
    header label{display:flex;gap:8px;align-items:center;margin-top:10px;color:#c9cccc;cursor:pointer}input[type=checkbox]{accent-color:var(--teal);width:16px;height:16px;margin:0}
    main{flex:1;overflow-y:auto;overscroll-behavior:contain}
    .sec{border-bottom:1px solid #ffffff17}.head{display:flex;align-items:center;gap:8px;padding:8px 16px 8px 8px}
    .name{flex:1;display:flex;align-items:center;gap:8px;text-align:left;border:0;background:none;padding:0 8px;font-weight:500}.name::before{content:"";width:6px;height:6px;border-right:1.5px solid #aaa;border-bottom:1.5px solid #aaa;transform:rotate(-45deg);flex:none}
    .name[aria-expanded=true]::before{transform:rotate(45deg)}.name .dot{width:7px;height:7px;border-radius:50%;background:var(--teal);visibility:hidden;flex:none}.is-diff .dot{visibility:visible}
    .time{color:#a9adad;font-variant-numeric:tabular-nums;white-space:nowrap}.body{padding:0 16px 16px}.body[hidden]{display:none}.body p{margin:0;color:#b4b8b8}
    .info{margin:10px 0 4px!important;color:#f2f2f2!important}.info.warn{color:#ffc46b!important}
    .set{padding:12px 0 0}.set .row{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.set label{font-weight:500}.set output{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--teal)}.set output small{color:#a9adad;font-size:12px}
    .set p{font-size:12px;margin-top:2px}input[type=range]{width:100%;margin:6px 0 0;accent-color:var(--teal);height:20px}select{width:100%;margin-top:6px;height:32px;background:#1b1e1e;border:1px solid #ffffff2e;border-radius:6px;padding:0 8px}
    .acts{display:flex;gap:8px;margin-top:16px}footer{display:flex;gap:8px;padding:12px 16px;border-top:1px solid #ffffff1f}footer button{flex:1}
    .pill{position:absolute;right:16px;bottom:16px;display:none;background:#101212f5;min-height:40px;padding:0 16px}.mini .wrap{display:none}.mini .pill{display:block}
  </style></head><body><div class="wrap"><header><div class="top"><h1>Control panel animasi</h1><button class="min" type="button">Tutup</button></div>
    <label><input type="checkbox" class="hide"> Sembunyikan panel saat Play</label></header><main></main>
    <footer><button class="copy" type="button">Salin perubahan</button><button class="all" type="button">Reset semua</button></footer></div>
    <button class="pill" type="button"></button></body></html>`);
  D.close();
  const $ = q => D.querySelector(q), el = (t, c, x) => { const e = D.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  let mini = false;
  const layout = () => {
    const m = mini || (playing && view.hide && !jump);
    D.body.classList.toggle('mini', !!m);
    frame.style.width = m ? '300px' : '392px'; frame.style.height = m ? '72px' : '100%';
  };
  const UNIT = { d: ' dtk', r: '', x: '×', px: ' px', n: '', layar: ' layar' };
  const rows = [];
  const render = {
    state() {
      layout();
      $('.pill').textContent = playing ? `Memutar ${SECTIONS.find(s => s[0] === playing)[1]}` : 'Control panel animasi';
      rows.forEach(r => r.plays.forEach(b => { b.disabled = !!playing; }));
    },
    values() {
      const d = diff();
      rows.forEach(r => {
        const i = INFO[r.id](), c = CFG[r.id];
        r.root.classList.toggle('is-diff', !!d[r.id]);
        r.time.textContent = i.end ? nf(i.end) + ' dtk' : '';
        const short = c.total && i.end > c.total + 0.02;
        r.info.textContent = !i.end ? '' : short ? `Total terlalu singkat untuk gerakan ini, jadi baru selesai di ${nf(i.end)} dtk.`
          : `Selesai di ${nf(i.end)} dtk` + (i.lock ? `, scroll terkunci ${nf(i.lock)} dtk.` : '.');
        r.info.classList.toggle('warn', !!short);
        r.sets.forEach(({ k, t, out, inp }) => {
          const v = c[k]; inp.value = v; if (!out) return;
          out.textContent = nf(v, 3) + (UNIT[t] ?? ' ' + t);
          // waktu dalam urutan dikali tk: tampilkan detik sebenarnya di layar
          const tk = t === 'r' && (i.tk || (r.id === 'podium1' && c.total / (c.roda + c.garis + 0.92 + 2 * c.jarak)));
          if (tk) { out.textContent = nf(v * tk) + ' dtk '; out.append(el('small', '', `(nilai ${nf(v, 3)})`)); }
        });
      });
      $('.copy').disabled = $('.all').disabled = !Object.keys(d).length;
    },
  };
  const changed = () => { apply(); save(); render.values(); };
  SECTIONS.forEach(([id, name, about, sets]) => {
    const box = el('section', 'sec'), head = el('div', 'head'), b = el('button', 'name', name), time = el('span', 'time'), p1 = el('button', 'play', 'Play'), body = el('div', 'body');
    b.type = p1.type = 'button'; b.append(el('i', 'dot')); b.setAttribute('aria-expanded', 'false'); body.hidden = true; body.id = 's-' + id; b.setAttribute('aria-controls', body.id);
    p1.setAttribute('aria-label', 'Play ' + name);
    head.append(b, time, p1); const info = el('p', 'info'); body.append(el('p', '', about), info);
    const r = { id, root: box, time, info, sets: [], plays: [p1], body, b };
    sets.forEach(([k, label, desc, min, max, step, t]) => {
      const w = el('div', 'set'), top = el('div', 'row'), lb = el('label', '', label); lb.htmlFor = `${id}-${k}`; top.append(lb); let inp, out;
      if (min === 'ease') { inp = el('select'); Object.keys(EASES).forEach(e => { const o = el('option', '', EASE_NAMES[e]); o.value = e; inp.append(o); }); inp.onchange = () => { CFG[id][k] = inp.value; changed(); }; }
      else { inp = el('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; out = el('output'); top.append(out); inp.oninput = () => { CFG[id][k] = +inp.value; changed(); }; }
      inp.id = lb.htmlFor; const ds = el('p', '', desc); ds.id = inp.id + '-d'; inp.setAttribute('aria-describedby', ds.id);
      w.append(top, ds, inp); body.append(w); r.sets.push({ k, t, out, inp });
    });
    const acts = el('div', 'acts'), p2 = el('button', 'play', 'Play section ini'), rs = el('button', '', 'Reset section ini'); p2.type = rs.type = 'button';
    acts.append(p2, rs); body.append(acts); r.plays.push(p2);
    p1.onclick = p2.onclick = () => play(id);
    rs.onclick = () => { Object.assign(CFG[id], CFG0[id]); changed(); };
    b.onclick = () => { view.open = view.open === id ? '' : id; saveView(); openOne(); };
    box.append(head, body); $('main').append(box); rows.push(r);
  });
  const openOne = () => rows.forEach(r => { const on = r.id === view.open; r.body.hidden = !on; r.b.setAttribute('aria-expanded', String(on)); });
  $('.hide').checked = view.hide; $('.hide').onchange = e => { view.hide = e.target.checked; saveView(); };
  $('.min').onclick = () => { mini = true; jump = false; layout(); };
  $('.pill').onclick = () => { mini = false; jump = !!playing; layout(); };
  const tell = (b, t) => { const o = b.dataset.t || (b.dataset.t = b.textContent); b.textContent = t; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = o; }, 1800); };
  $('.copy').onclick = async e => {
    const b = e.currentTarget, text = JSON.stringify(diff(), null, 2);
    try { await frame.contentWindow.navigator.clipboard.writeText(text); tell(b, 'Tersalin'); }
    catch (err) { const t = el('textarea'); t.value = text; D.body.append(t); t.select(); const ok = D.execCommand('copy'); t.remove(); tell(b, ok ? 'Tersalin' : 'Gagal menyalin'); }
  };
  $('.all').onclick = e => { for (const a in CFG) Object.assign(CFG[a], CFG0[a]); changed(); tell(e.currentTarget, 'Kembali ke awal'); };
  openOne(); render.values(); render.state();
  addEventListener('load', render.values);
  window.__amg.play = play; window.__amg.diff = diff;
})();
