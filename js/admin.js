// ============================================
// PANEL ADMIN: kerangka, ringkasan, vendor, laporan, pengaturan
// ============================================
const Admin = {
  data: null, rute: [], saring: { status: 'AKTIF', cari: '' }, lap: { dari: '', sampai: '', vendor: '', lunas: '', cari: '' },
  nama(tabel, id) { return Admin.data[tabel].find(x => x.id === id)?.nama || '-'; },
  pesanan(id) { return Admin.data.pesanan.find(p => p.id === id); },
  pemain(id) { return Admin.data.pemain.filter(x => x.pesanan_id === id).sort((a, b) => a.urutan - b.urutan); },
  chart(id) { return Admin.data.chartDetail.filter(c => c.size_chart_id === id).sort((a, b) => a.urutan - b.urutan); },
  hitung(p) {
    const jml = (a, f) => a.reduce((n, x) => n + f(x), 0), sah = t => (Admin.data[t] || []).filter(b => b.pesanan_id === p.id && b.batal !== 'YA');
    const pemain = Admin.pemain(p.id), cepat = p.cepat ? nCepat(p) : 0, total = jml(pemain, x => x.harga_jual) + cepat * p.cepat_jual, modal = jml(pemain, x => x.harga_modal) + cepat * p.cepat_modal, masuk = jml(sah('bayarTim'), b => b.jumlah), keVendor = jml(sah('bayarVendor'), b => b.jumlah), keluar = jml(sah('keluar'), b => b.jumlah);
    return { jumlah: pemain.length, total, modal, masuk, keVendor, keluar, sisa: total - masuk, sisaVendor: modal - keVendor, untung: total - modal - keluar, lunasN: pemain.filter(x => x.lunas === 'YA').length };
  },
  resmi() { return Admin.data.pesanan.filter(p => p.status !== 'BARU' && p.status !== 'BATAL'); },
  /** Gabungkan balasan server (data satu pesanan) ke data di layar. */
  terima(r) {
    const { pesanan, pemain, bayarTim, bayarVendor } = r.data, D = Admin.data, ganti = (t, baru) => { D[t] = D[t].filter(x => x.pesanan_id !== pesanan.id).concat(baru); };
    const i = D.pesanan.findIndex(p => p.id === pesanan.id); if (i < 0) D.pesanan.push(pesanan); else D.pesanan[i] = pesanan;
    ganti('pemain', pemain); ganti('bayarTim', bayarTim); ganti('bayarVendor', bayarVendor); Admin.simpanCache();
  },
  simpanCache() { try { localStorage.setItem(CACHE, JSON.stringify(Admin.data)); } catch { localStorage.removeItem(CACHE); } },
  /** Kirim perubahan, gabungkan hasilnya, lalu gambar ulang. */
  async kirim(action, data) { await Antrean.kosong(); const r = await Antrean.giliran(() => Api.admin(action, data)); if (Admin.data) { Admin.terima(r); Admin.gambar(); } if (r.message) toast(r.message); return r; }
};
const MENU = [['', 'Ringkasan', 'beranda'], ['pesanan', 'Pesanan', 'tas'], ['bayar', 'Pembayaran', 'ceklis'], ['vendor', 'Vendor', 'toko'], ['keuangan', 'Keuangan', 'dompet'], ['pengaturan', 'Pengaturan', 'setelan']];

async function halamanAdmin(r) {
  // Alamat lama sebelum keuangan dipisah ke menunya sendiri
  if (r[0] === 'laporan') r = ['keuangan', 'laporan'];
  if (r[0] === 'keuangan' && r[1] === 'harga') r = ['pengaturan', 'harga'];
  if (r[0] === 'pesanan' && ['harga', 'bayar'].includes(r[2])) r = ['keuangan', r[1], r[2]];
  Admin.rute = r;
  if (!localStorage.getItem(SESI)) return halamanMasuk();
  if (Admin.data) return Admin.gambar();
  try { Admin.data = JSON.parse(localStorage.getItem(CACHE)); } catch { /* cache rusak diabaikan */ }
  if (Admin.data && !(Admin.data.versi >= 3)) Admin.data = null; // cache dari versi lama
  if (Admin.data) Admin.gambar(); else tampilkan($('#app'), kerangka());
  await segarkanAdmin();
}
async function segarkanAdmin() {
  try {
    const n = Antrean.n, r = await Api.admin('admin.boot');
    if (!localStorage.getItem(SESI) || Antrean.n !== n) return;
    Admin.data = r.data; Admin.simpanCache();
    if (location.hash.startsWith('#/admin') && !penyimpanAktif && !$('dialog[open]') && !document.activeElement?.matches('#utama input, #utama textarea, #utama select')) Admin.gambar();
  } catch (e) {
    if (e.kode === 'AUTH') return toast(e.message, 'galat');
    if (Admin.data) toast(e.message, 'galat'); else tampilkan($('#utama'), h`<section class="berhasil"><h1>Data belum bisa dimuat</h1><p>${e.message}</p><button class="tombol" data-a="muatUlang">Coba lagi</button></section>`);
  }
}
function halamanMasuk() {
  document.title = 'Masuk admin - HLPRO JERSEY';
  tampilkan($('#app'), h`<div class="masuk"><form class="kartu" data-f="masuk"><div class="masuk-logo">${mentah(LOGO_MARK)}${mentah(LOGO_WORD)}</div><h1>Masuk admin</h1>
    <input type="text" name="pengguna" value="admin" autocomplete="username" hidden><label class="isian"><span>Kata sandi</span><input name="sandi" type="password" autocomplete="current-password" required autofocus></label><button class="tombol besar">Masuk</button><a href="#/">Kembali ke halaman pemesanan</a></form></div>`);
}
FORM.masuk = async v => {
  const r = await Api.panggil('auth.masuk', { sandi: v.sandi, url: location.origin + location.pathname });
  localStorage.setItem(SESI, r.data.token); Admin.data = null; halamanAdmin(Admin.rute);
};

Admin.gambar = () => {
  if (!(Admin.data.versi >= 3)) return tampilkan($('#app'), h`<div class="admin">${kepala()}<main id="utama"><section class="berhasil"><h1>Server perlu diperbarui</h1><p>Tampilan admin sudah versi baru, tetapi server masih versi lama. Tempel Kode.gs terbaru di Apps Script, lalu pilih Deploy > Manage deployments > New version. Data Anda aman.</p><button class="tombol" data-a="muatUlang">Sudah, muat ulang</button></section></main></div>`);
  const [hal = '', id, tab] = Admin.rute, isi = hal === 'pesanan' && id ? detailPesanan(id, tab || 'pemain') : hal === 'bayar' && id ? detailBayar(id) : hal === 'keuangan' && id && !ISI_UANG[id] ? detailKeuangan(id, tab || 'bayar') : (HALAMAN[hal] || HALAMAN[''])();
  const baru = Admin.data.pesanan.filter(p => p.status === 'BARU').length;
  document.title = (MENU.find(m => m[0] === hal)?.[1] || 'Admin') + ' - HLPRO JERSEY';
  if (!$('.admin')) tampilkan($('#app'), h`<div class="admin">${kepala(h`<button class="tombol-kepala" data-a="segarkan" aria-label="Muat ulang data">${ikon('putar')}</button><button class="tombol-kepala" data-a="keluar" aria-label="Keluar">${ikon('keluar')}</button>`)}<nav class="menu" aria-label="Menu admin"></nav><main id="utama"></main></div>`);
  tampilkan($('.menu'), MENU.map(m => h`<a href="#/admin${m[0] ? '/' + m[0] : ''}" ${m[0] === hal ? mentah('aria-current="page"') : ''}>${ikon(m[2])}<span>${m[0] === 'bayar' ? h`<span class="menu-penuh">Pembayaran</span><span class="menu-singkat">Bayar</span>` : m[1]}</span>${m[0] === 'pesanan' && baru ? h`<b class="angka" aria-label="${baru} menunggu persetujuan">${baru}</b>` : ''}</a>`));
  tampilkan($('#utama'), h`${Admin.data.setelan.sandiAwal ? h`<p class="catatan awas">${ikon('awas')}<span>Anda masih memakai kata sandi awal. <a href="#/admin/pengaturan">Ganti sekarang</a></span></p>` : ''}${Admin.data.versi < 10 ? h`<p class="catatan awas">${ikon('awas')}<span>Server masih versi lama. Pasang Kode.gs terbaru supaya semua fitur baru bisa dipakai, termasuk desain kiper, harga anak/dewasa, hapus pesanan, warna di daftar pemain, simpan pembayaran sekaligus, ukuran anak yang dihargai dewasa, catatan pengeluaran, dan tarik saldo.</span></p>` : ''}${isi}`);
  if (hal === 'pesanan' && id) pasangDetail(id, tab || 'pemain');
  if (hal === 'bayar' && id) segarkanBayar();
};
AKSI.segarkan = b => proses(b, async () => { if (penyimpanAktif) await penyimpanAktif.jalan(); await Antrean.kosong(); const r = await Api.admin('admin.boot'); Admin.data = r.data; Admin.simpanCache(); Admin.gambar(); toast('Data terbaru dimuat.'); });
AKSI.keluar = async () => { if (await konfirmasi('Keluar dari admin?', 'Anda perlu memasukkan kata sandi lagi untuk masuk.', 'Keluar')) keluarAdmin(); };

// ---------- potongan tampilan ----------
const lencanaStatus = s => h`<span class="lencana ${{ BARU: 'merah', DESAIN: 'biru', PRODUKSI: 'kuning', SELESAI: 'hijau', DIAMBIL: 'hitam', BATAL: '' }[s]}">${STATUS[s]}</span>`;
const kartuAngka = (judul, nilai, ket, kelas = '') => h`<div class="angka-kartu ${kelas}"><span>${judul}</span><b>${nilai}</b>${ket ? h`<small>${ket}</small>` : ''}</div>`;
const tglBeda = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
/** Lama pengerjaan dalam hari; null bila tanggalnya belum lengkap. */
const lamaVendor = p => p.tgl_masuk_vendor && p.tgl_selesai_vendor ? tglBeda(p.tgl_masuk_vendor, p.tgl_selesai_vendor) : null;
const diVendor = p => !!p.tgl_masuk_vendor && !p.tgl_selesai_vendor && ['DESAIN', 'PRODUKSI'].includes(p.status);
const ketVendor = p => p.tgl_selesai_vendor ? `Masuk vendor ${tglIndo(p.tgl_masuk_vendor)}, selesai ${tglIndo(p.tgl_selesai_vendor)}` + (lamaVendor(p) === null ? '' : ` (${lamaVendor(p)} hari)`) : `Masuk vendor ${tglIndo(p.tgl_masuk_vendor)}` + (diVendor(p) ? `, sudah ${Math.max(0, tglBeda(p.tgl_masuk_vendor, hariIni()))} hari` : ', tanggal selesai belum diisi');
const satuDes = n => n.toLocaleString('id-ID', { maximumFractionDigits: 1 });
/** Kecepatan dan nilai hasil satu vendor dari daftar pesanannya. */
function kinerja(ps) {
  const rata = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, beres = ps.filter(p => lamaVendor(p) !== null), selesai = beres.filter(p => !p.cepat), cepat = beres.filter(p => p.cepat).map(lamaVendor), hari = selesai.map(lamaVendor), nilai = ps.map(p => +p.nilai_vendor || 0).filter(Boolean);
  // Pesanan yang dipercepat dipisah supaya rata-rata waktunya adil
  return { nCepat: cepat.length, rataCepat: rata(cepat), beres: beres.length, n: hari.length, rata: rata(hari), cepat: Math.min(...hari), lama: Math.max(...hari), jersey: rata(selesai.map(p => Admin.hitung(p).jumlah)), nilai: rata(nilai), nNilai: nilai.length, jalan: ps.filter(diVendor).length };
}
function bandingVendor(daftar) {
  const d = Admin.data.vendor.map(v => ({ v, k: kinerja(daftar.filter(p => p.vendor_id === v.id)) })).filter(x => x.v.aktif || x.k.n || x.k.jalan).sort((a, b) => (a.k.rata ?? 1e9) - (b.k.rata ?? 1e9));
  const punya = d.filter(x => x.k.n), dinilai = d.filter(x => x.k.nNilai), maks = Math.max(1, ...punya.map(x => x.k.rata)), min = Math.min(...punya.map(x => x.k.rata)), top = Math.max(...dinilai.map(x => x.k.nilai));
  // Lencana juara hanya muncul bila ada pembanding
  return h`<div class="banding">${d.map(({ v, k }) => h`<div class="kartu"><div class="banding-kepala"><h3>${v.nama}</h3>${punya.length > 1 && k.n && k.rata === min ? h`<span class="lencana hijau">Tercepat</span>` : ''}${dinilai.length > 1 && k.nNilai && k.nilai === top ? h`<span class="lencana hitam">Hasil terbaik</span>` : ''}</div>
    ${k.n ? h`<p class="banding-hari"><b>${satuDes(k.rata)}</b> hari rata-rata</p><span class="batang tebal"><i style="width:${Math.max(3, k.rata / maks * 100)}%"></i></span>` : h`<p class="kecil">${k.nCepat ? 'Baru ada pesanan yang dipercepat, jadi rata-rata normalnya belum ada.' : 'Belum ada pesanan yang tanggal masuk dan selesainya lengkap.'}</p>`}
    <dl class="info">${[k.n && ['Tercepat / terlama', `${k.cepat} / ${k.lama} hari`], k.nCepat && ['Kalau dipercepat', `${satuDes(k.rataCepat)} hari (${k.nCepat} pesanan)`], k.beres && ['Pesanan selesai', k.beres], k.n && ['Rata-rata isi', satuDes(k.jersey) + ' jersey'], ['Nilai hasil', k.nNilai ? `${satuDes(k.nilai)} dari 5 (${k.nNilai} pesanan)` : 'Belum dinilai'], ['Sedang dikerjakan', k.jalan + ' pesanan']].filter(Boolean).map(([a, b]) => h`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></div>`)}</div>`;
}
function barisPesanan(p) {
  const n = Admin.pemain(p.id).length;
  return h`<a class="baris-pesanan" href="#/admin/pesanan/${p.id}"><span class="bp-nama"><b>${p.nama_tim}</b><small>${p.kode}${p.vendor_id ? ' · ' + Admin.nama('vendor', p.vendor_id) : ''}</small></span>
    <span class="bp-status">${lencanaStatus(p.status)}${p.cepat ? h`<span class="lencana kuning">Dipercepat</span>` : ''}${p.terkunci ? h`<span class="terkunci" title="Data dikunci">${ikon('kunci')}</span>` : ''}</span>
    <span class="bp-tgl">${diVendor(p) ? h`<b>${Math.max(0, tglBeda(p.tgl_masuk_vendor, hariIni()))} hari</b><small>di vendor</small>` : lamaVendor(p) !== null ? h`<b>${lamaVendor(p)} hari</b><small>selesai ${tglIndo(p.tgl_selesai_vendor)}</small>` : h`<b>${tglIndo(p.dibuat_pada)}</b><small>tanggal pesan</small>`}</span>
    <span class="bp-uang"><b>${p.status === 'BARU' ? p.pj_nama : n ? n + ' pemain' : 'Belum ada pemain'}</b></span>${ikon('kanan')}</a>`;
}
function grafikUntung(daftar, umum = []) {
  const per = {}; umum.forEach(x => { const b = x.tanggal.slice(0, 7); per[b] = (per[b] || 0) - x.jumlah; }); daftar.forEach(p => { const b = p.dibuat_pada.slice(0, 7); per[b] = (per[b] || 0) + Admin.hitung(p).untung; });
  const ada = Object.keys(per).sort(), akhir = ada.at(-1) || hariIni().slice(0, 7);
  let [th, bl] = akhir.split('-').map(Number); const bulan = [];
  const awal = ada[0] || akhir, jarak = (th - +awal.slice(0, 4)) * 12 + bl - +awal.slice(5), n = Math.min(12, Math.max(6, jarak + 1));
  for (let i = 0; i < n; i++) { bulan.unshift(`${th}-${String(bl).padStart(2, '0')}`); if (!--bl) { bl = 12; th--; } }
  const nilai = bulan.map(b => per[b] || 0), maks = Math.max(1, ...nilai.map(Math.abs)), min = Math.min(0, ...nilai), rentang = maks - (min < 0 ? -maks : 0), L = 640, T = 200, w = L / n;
  const nol = min < 0 ? 24 + (T - 24) / 2 : T;
  return h`<figure class="grafik"><svg viewBox="0 0 ${L} ${T + (min < 0 ? 50 : 30)}" role="img" aria-label="Keuntungan per bulan: ${bulan.map((b, i) => BULAN[b.slice(5) - 1] + ' ' + b.slice(0, 4) + ' ' + rp(nilai[i])).join(', ')}"><line x1="0" x2="${L}" y1="${nol}" y2="${nol}" class="sumbu"/>
    ${bulan.map((b, i) => { const t = Math.abs(nilai[i]) / rentang * (T - 24), neg = nilai[i] < 0; return h`<g><title>${BULAN[b.slice(5) - 1]} ${b.slice(0, 4)}: ${rp(nilai[i])}</title><rect x="${i * w}" y="0" width="${w}" height="${T}" fill="transparent"/>${nilai[i] ? h`<rect class="${neg ? 'rugi' : 'untung'}" x="${i * w + w * .2}" y="${neg ? nol : nol - t}" width="${w * .6}" height="${Math.max(2, t)}" rx="4"/><text class="nilai" x="${i * w + w / 2}" y="${neg ? nol + t + 14 : nol - t - 7}">${rpRingkas(nilai[i])}</text>` : ''}<text class="bulan" x="${i * w + w / 2}" y="${T + (min < 0 ? 44 : 20)}">${BULAN[b.slice(5) - 1]}${i === 0 || b.endsWith('-01') ? " '" + b.slice(2, 4) : ''}</text></g>`; })}</svg></figure>`;
}

// ============================================
// HALAMAN
// ============================================
const HALAMAN = {
  ''() {
    const resmi = Admin.resmi(), baru = Admin.data.pesanan.filter(p => p.status === 'BARU');
    const aktif = resmi.filter(p => p.status === 'DESAIN' || p.status === 'PRODUKSI'), dekat = [...aktif].sort((a, b) => (diVendor(a) ? a.tgl_masuk_vendor : '9' + a.dibuat_pada).localeCompare(diVendor(b) ? b.tgl_masuk_vendor : '9' + b.dibuat_pada)).slice(0, 6);
    return h`<div class="judul-hal"><h1>Ringkasan</h1><button class="tombol" data-a="pesananBaru">${ikon('tambah')} Pesanan baru</button></div>
    <div class="angka-kisi empat">${kartuAngka('Pesanan aktif', aktif.length)}${kartuAngka('Menunggu persetujuan', baru.length)}${kartuAngka('Sedang di vendor', aktif.filter(diVendor).length)}${kartuAngka('Jersey dikerjakan', aktif.reduce((a, p) => a + Admin.pemain(p.id).length, 0))}</div>
    ${baru.length ? h`<section class="bidang"><h2>Menunggu persetujuan</h2><div class="daftar">${baru.map(barisPesanan)}</div></section>` : ''}
    <section class="bidang"><h2>Sedang dikerjakan</h2>${dekat.length ? h`<div class="daftar">${dekat.map(barisPesanan)}</div>` : h`<p class="kosong">Belum ada pesanan yang sedang dikerjakan.</p>`}</section>`;
  },
  pesanan() {
    const pilih = [['AKTIF', 'Aktif'], ['BARU', 'Baru'], ['DESAIN', 'Desain'], ['PRODUKSI', 'Produksi'], ['SELESAI', 'Selesai'], ['DIAMBIL', 'Diambil'], ['BATAL', 'Batal'], ['', 'Semua']];
    return h`<div class="judul-hal"><h1>Pesanan</h1><button class="tombol" data-a="pesananBaru">${ikon('tambah')} Pesanan baru</button></div>
    <div class="penyaring"><label class="cari">${ikon('cari')}<input type="search" placeholder="Cari tim, kode, atau PJ" aria-label="Cari pesanan" value="${Admin.saring.cari}" data-cari="pesanan"></label><div class="keping" role="group" aria-label="Saring status">${pilih.map(([v, l]) => h`<button data-a="saringStatus" data-v="${v}" aria-pressed="${String(Admin.saring.status === v)}">${l}</button>`)}</div></div><div id="daftarPesanan">${isiDaftar()}</div>`;
  },
  vendor() {
    return h`<div class="judul-hal"><h1>Vendor</h1></div><section class="bidang"><h2>Perbandingan vendor</h2>${bandingVendor(Admin.resmi())}</section>${Admin.data.vendor.map(v => {
      const ps = Admin.resmi().filter(p => p.vendor_id === v.id);
      if (!ps.length && !v.aktif) return '';
      return h`<section class="bidang"><h2>${v.nama}</h2>${ps.length ? h`<div class="gulir kartu rapat"><table class="tabel"><thead><tr><th>Tim</th><th>Masuk</th><th>Selesai</th><th class="n">Lama</th><th class="n">Nilai</th><th class="n">Jersey</th><th></th></tr></thead><tbody>${ps.map(p => h`<tr><td><b>${p.nama_tim}</b><small>${p.kode}${p.cepat ? ', dipercepat' : ''}</small></td><td>${tglIndo(p.tgl_masuk_vendor)}</td><td>${tglIndo(p.tgl_selesai_vendor)}</td><td class="n">${lamaVendor(p) === null ? '-' : lamaVendor(p) + ' hari'}</td><td class="n">${+p.nilai_vendor || '-'}</td><td class="n">${Admin.pemain(p.id).length}</td><td class="n"><a class="tombol sekunder kecil" href="#/admin/pesanan/${p.id}/vendor">Buka</a></td></tr>`)}</tbody></table></div>` : h`<p class="kosong">Belum ada pesanan untuk vendor ini.</p>`}</section>`;
    })}`;
  },
  pengaturan() {
    if (Admin.rute[1] === 'harga') return halamanHarga();
    const D = Admin.data, aktif = (tabel, x) => h`<label class="saklar"><input type="checkbox" data-c="masterAktif" data-tabel="${tabel}" data-id="${x.id}" ${x.aktif ? 'checked' : ''}><span></span><em>${x.aktif ? 'Aktif' : 'Nonaktif'}</em></label>`;
    return h`<div class="judul-hal"><h1>Pengaturan</h1></div>
    <a class="baris-atur tautan-harga" href="#/admin/pengaturan/harga">${ikon('dompet')}<span><b>Harga default vendor</b><small>Full set dan jersey only, anak dan dewasa, serta biaya tambahan</small></span>${ikon('kanan')}</a>
    <section class="bidang"><div class="bidang-kepala"><h2>Katalog desain</h2><label class="tombol">${ikon('unggah')} Tambah gambar<input type="file" accept="image/jpeg,image/png,image/webp" multiple class="samar" data-c="katalogUnggah"></label></div>
      ${D.katalog.length ? h`<div class="katalog kecil">${[...D.katalog].sort((a, b) => a.urutan - b.urutan).map(k => h`<div class="kartu-desain ${k.aktif ? '' : 'mati'}"><span class="foto">${gambarKatalog(k.file_id, k.nama, 400)}</span><span class="nama">${k.nama}</span><div class="alat">${aktif('Katalog', k)}<button class="tombol-ikon" data-a="masterUbah" data-tabel="Katalog" data-id="${k.id}" aria-label="Ubah nama ${k.nama}">${ikon('ubah')}</button></div></div>`)}</div>` : h`<p class="kosong">Belum ada desain. Tambahkan gambar untuk dipasang ke pesanan tim. Katalog ini hanya terlihat oleh Anda.</p>`}</section>
    <div class="dua-bidang"><section class="bidang"><div class="bidang-kepala"><h2>Vendor</h2><button class="tombol sekunder" data-a="masterUbah" data-tabel="Vendor">${ikon('tambah')} Tambah</button></div>
      <div class="daftar">${D.vendor.map(k => h`<div class="baris-atur"><span><b>${k.nama}</b><small>Ukuran: ${Admin.nama('chart', k.size_chart_id)}</small></span>${aktif('Vendor', k)}<button class="tombol-ikon" data-a="masterUbah" data-tabel="Vendor" data-id="${k.id}" aria-label="Ubah ${k.nama}">${ikon('ubah')}</button></div>`)}</div></section>
    <section class="bidang"><div class="bidang-kepala"><h2>Panduan ukuran</h2><button class="tombol sekunder" data-a="chartUbah">${ikon('tambah')} Tambah</button></div>
      <div class="daftar">${D.chart.map(k => h`<div class="baris-atur"><span><b>${k.nama}</b><small>${Admin.chart(k.id).length} ukuran</small></span><button class="tombol-ikon" data-a="chartLihat" data-id="${k.id}" aria-label="Lihat ${k.nama}">${ikon('mata')}</button><button class="tombol-ikon" data-a="chartUbah" data-id="${k.id}" aria-label="Ubah ${k.nama}">${ikon('ubah')}</button></div>`)}</div></section>
    <section class="bidang"><h2>Email pesanan baru</h2><form class="kartu" data-f="setelan"><label class="isian"><span>Kirim pemberitahuan ke</span><input type="email" name="email" value="${D.setelan.email}"></label><button class="tombol sekunder">Simpan email</button></form></section>
    <section class="bidang"><h2>Kata sandi admin</h2><form class="kartu" data-f="gantiSandi"><input type="text" value="admin" autocomplete="username" hidden><label class="isian"><span>Kata sandi lama</span><input type="password" name="lama" required autocomplete="current-password"></label><label class="isian"><span>Kata sandi baru</span><input type="password" name="baru" required minlength="10" autocomplete="new-password"><small>Minimal 10 karakter, berisi huruf dan angka</small></label><button class="tombol sekunder">Ganti kata sandi</button></form></section>
    <section class="bidang"><h2>Perangkat</h2><div class="kartu"><p>Keluarkan semua HP dan laptop yang sedang masuk sebagai admin.</p><button class="tombol sekunder" data-a="keluarSemua">Keluarkan semua perangkat</button></div></section></div>`;
  }
};

// ---------- daftar pesanan ----------
function isiDaftar() {
  const { status, cari } = Admin.saring, q = cari.toLowerCase();
  const d = Admin.data.pesanan.filter(p => (status === 'AKTIF' ? ['BARU', 'DESAIN', 'PRODUKSI'].includes(p.status) : !status || p.status === status) && (!q || [p.nama_tim, p.kode, p.pj_nama].join(' ').toLowerCase().includes(q))).sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada));
  return d.length ? h`<div class="daftar">${d.map(barisPesanan)}</div>` : h`<p class="kosong">${q || status !== 'AKTIF' ? 'Tidak ada pesanan yang cocok.' : 'Belum ada pesanan aktif.'}</p>`;
}
AKSI.saringStatus = b => { Admin.saring.status = b.dataset.v; $$('[data-a=saringStatus]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); tampilkan($('#daftarPesanan'), isiDaftar()); };
document.addEventListener('input', e => {
  const j = e.target.dataset?.cari;
  if (j === 'pesanan') { Admin.saring.cari = e.target.value.trim(); tampilkan($('#daftarPesanan'), isiDaftar()); }
  if (j === 'laporan') { Admin.lap.cari = e.target.value.trim(); tampilkan($('#isiLaporan'), isiLaporan()); }
});

// ---------- laporan ----------
function halamanLaporan() {
  const f = Admin.lap;
  return h`<div class="bidang-kepala lap-kepala"><h2>Laporan</h2><div class="alat"><button class="tombol sekunder" data-a="lapSalin">${ikon('salin')} Salin</button><button class="tombol sekunder" data-a="lapPdf">${ikon('unduh')} PDF</button><button class="tombol" data-a="lapExcel">${ikon('unduh')} Excel</button></div></div>
  <div class="penyaring kartu lap"><label class="isian"><span>Dari</span><input type="date" data-c="lap" name="dari" value="${f.dari}"></label><label class="isian"><span>Sampai</span><input type="date" data-c="lap" name="sampai" value="${f.sampai}"></label>
    <label class="isian"><span>Vendor</span><select data-c="lap" name="vendor"><option value="">Semua</option>${Admin.data.vendor.map(v => h`<option value="${v.id}" ${v.id === f.vendor ? 'selected' : ''}>${v.nama}</option>`)}</select></label>
    <label class="isian"><span>Status bayar</span><select data-c="lap" name="lunas"><option value="">Semua</option><option value="YA" ${f.lunas === 'YA' ? 'selected' : ''}>Lunas</option><option value="TIDAK" ${f.lunas === 'TIDAK' ? 'selected' : ''}>Belum lunas</option></select></label>
    <label class="isian"><span>Cari tim</span><input type="search" value="${f.cari}" data-cari="laporan"></label></div><div id="isiLaporan">${isiLaporan()}</div>`;
}
function dataLaporan() {
  const f = Admin.lap, q = f.cari.toLowerCase();
  const tim = Admin.resmi().map(p => ({ p, k: Admin.hitung(p) })).filter(({ p, k }) => { const t = p.dibuat_pada.slice(0, 10), lunas = k.total > 0 && k.sisa <= 0; return (!f.dari || t >= f.dari) && (!f.sampai || t <= f.sampai) && (!f.vendor || p.vendor_id === f.vendor) && (!f.lunas || (f.lunas === 'YA') === lunas) && (!q || (p.nama_tim + ' ' + p.kode).toLowerCase().includes(q)); }).sort((a, b) => a.p.dibuat_pada.localeCompare(b.p.dibuat_pada));
  const vendor = Admin.data.vendor.map(v => { const d = tim.filter(x => x.p.vendor_id === v.id), j = g => d.reduce((a, x) => a + g(x.k), 0); return { v, kin: kinerja(d.map(x => x.p)), n: d.length, modal: j(k => k.modal), bayar: j(k => k.keVendor), sisa: j(k => k.sisaVendor) }; }).filter(x => x.n);
  // Pengeluaran tim ikut timnya. Yang umum hanya dihitung kalau laporan tidak disaring per vendor, status, atau nama
  const umum = f.vendor || f.lunas || q ? [] : keluarUmum().filter(x => (!f.dari || x.tanggal >= f.dari) && (!f.sampai || x.tanggal <= f.sampai)), id = new Set(tim.map(x => x.p.id));
  const jml = g => tim.reduce((a, x) => a + g(x.k), 0);
  return { tim, vendor, jml, umum, keluar: pengeluaran().filter(x => id.has(x.pesanan_id)).concat(umum).sort((a, b) => a.tanggal.localeCompare(b.tanggal)), bersih: jml(k => k.untung) - jmlKeluar(umum) };
}
function lembarLaporan() {
  const { tim, vendor, jml, umum, keluar, bersih } = dataLaporan();
  return [{ nama: 'Per tim', judul: ['Kode', 'Tanggal pesan', 'Nama tim', 'Vendor', 'Jersey', 'Total jual', 'Total modal', 'Pengeluaran', 'Untung', 'Sisa tagihan tim', 'Sisa utang vendor', 'Masuk vendor', 'Selesai vendor', 'Lama (hari)', 'Dipercepat', 'Nilai hasil'],
    baris: [...tim.map(({ p, k }) => [p.kode, tglIndo(p.dibuat_pada), p.nama_tim, Admin.nama('vendor', p.vendor_id), k.jumlah, k.total, k.modal, k.keluar, k.untung, k.sisa, k.sisaVendor, tglIndo(p.tgl_masuk_vendor), tglIndo(p.tgl_selesai_vendor), lamaVendor(p) ?? '', p.cepat ? 'Ya' : '', +p.nilai_vendor || '']), ...(tim.length ? [['TOTAL', '', '', '', jml(k => k.jumlah), jml(k => k.total), jml(k => k.modal), jml(k => k.keluar), jml(k => k.untung), jml(k => k.sisa), jml(k => k.sisaVendor), '', '', '', '', '']] : [])] },
  { nama: 'Per vendor', judul: ['Vendor', 'Pesanan', 'Total tagihan', 'Sudah dibayar', 'Sisa', 'Pesanan selesai', 'Rata-rata hari', 'Tercepat (hari)', 'Terlama (hari)', 'Rata-rata dipercepat (hari)', 'Nilai hasil'], baris: vendor.map(x => [x.v.nama, x.n, x.modal, x.bayar, x.sisa, x.kin.beres, ...(x.kin.n ? [+x.kin.rata.toFixed(1), x.kin.cepat, x.kin.lama] : ['', '', '']), x.kin.nCepat ? +x.kin.rataCepat.toFixed(1) : '', x.kin.nNilai ? +x.kin.nilai.toFixed(1) : '']) },
  ...(keluar.length ? [{ nama: 'Pengeluaran', judul: ['Tanggal', 'Jenis', 'Untuk', 'Cara bayar', 'Catatan', 'Jumlah'], baris: [...keluar.map(x => [tglIndo(x.tanggal), x.kategori, timKeluar(x), x.metode === 'CASH' ? 'Cash' : 'Transfer', x.catatan, x.jumlah]), ['TOTAL', '', '', '', '', jmlKeluar(keluar)]] }] : []),
  { nama: 'Rangkuman', judul: ['Keterangan', 'Jumlah'], baris: [['Total jual', jml(k => k.total)], ['Total modal vendor', jml(k => k.modal)], ['Pengeluaran untuk tim', jml(k => k.keluar)], ['Pengeluaran umum', jmlKeluar(umum)], ['Keuntungan bersih', bersih]] }];
}
function isiLaporan() {
  const { tim, vendor, jml, umum, keluar, bersih } = dataLaporan();
  if (!tim.length && !keluar.length) return h`<p class="kosong">Tidak ada pesanan pada saringan ini.</p>`;
  return h`${catatanKurang(tim.map(x => x.p))}<div class="angka-kisi empat">${kartuAngka('Keuntungan bersih', rp(bersih), tim.length + ' pesanan', 'utama')}${kartuAngka('Total jual', rp(jml(k => k.total)))}${kartuAngka('Total modal', rp(jml(k => k.modal)))}${kartuAngka('Pengeluaran lain', rp(jmlKeluar(keluar)), umum.length ? 'Umum ' + rp(jmlKeluar(umum)) : '')}</div>
  <section class="bidang"><h2>Keuntungan per bulan</h2><div class="kartu">${grafikUntung(tim.map(x => x.p), umum)}</div></section>${tim.length ? h`
  <section class="bidang"><h2>Perbandingan vendor</h2>${bandingVendor(tim.map(x => x.p))}</section>
  <section class="bidang"><h2>Per tim</h2><div class="gulir kartu rapat"><table class="tabel"><thead><tr><th>Tim</th><th>Vendor</th><th class="n">Jersey</th><th class="n">Total jual</th><th class="n">Total modal</th><th class="n">Pengeluaran</th><th class="n">Untung</th><th class="n">Sisa tim</th><th class="n">Sisa vendor</th></tr></thead>
    <tbody>${tim.map(({ p, k }) => h`<tr><td><a href="#/admin/keuangan/${p.id}"><b>${p.nama_tim}</b></a><small>${tglIndo(p.dibuat_pada)}</small></td><td>${Admin.nama('vendor', p.vendor_id)}</td><td class="n">${k.jumlah}</td><td class="n">${rp(k.total)}</td><td class="n">${rp(k.modal)}</td><td class="n">${rp(k.keluar)}</td><td class="n"><b>${rp(k.untung)}</b></td><td class="n">${rp(k.sisa)}</td><td class="n">${rp(k.sisaVendor)}</td></tr>`)}</tbody>
    <tfoot><tr><th colspan="2">Total</th><td class="n">${jml(k => k.jumlah)}</td><td class="n">${rp(jml(k => k.total))}</td><td class="n">${rp(jml(k => k.modal))}</td><td class="n">${rp(jml(k => k.keluar))}</td><td class="n">${rp(jml(k => k.untung))}</td><td class="n">${rp(jml(k => k.sisa))}</td><td class="n">${rp(jml(k => k.sisaVendor))}</td></tr></tfoot></table></div></section>
  <section class="bidang"><h2>Per vendor</h2><div class="gulir kartu rapat"><table class="tabel"><thead><tr><th>Vendor</th><th class="n">Pesanan</th><th class="n">Total tagihan</th><th class="n">Sudah dibayar</th><th class="n">Sisa</th></tr></thead><tbody>${vendor.map(x => h`<tr><td><b>${x.v.nama}</b></td><td class="n">${x.n}</td><td class="n">${rp(x.modal)}</td><td class="n">${rp(x.bayar)}</td><td class="n"><b>${rp(x.sisa)}</b></td></tr>`)}</tbody></table></div></section>` : ''}
  ${keluar.length ? h`<section class="bidang"><h2>Pengeluaran lain</h2><div class="gulir kartu rapat"><table class="tabel"><thead><tr><th>Jenis</th><th>Untuk</th><th>Catatan</th><th class="n">Jumlah</th></tr></thead><tbody>${keluar.map(x => h`<tr><td><b>${x.kategori}</b><small>${tglIndo(x.tanggal)}</small></td><td>${timKeluar(x)}</td><td>${x.catatan}</td><td class="n">${rp(x.jumlah)}</td></tr>`)}</tbody><tfoot><tr><th colspan="3">Total</th><td class="n">${rp(jmlKeluar(keluar))}</td></tr></tfoot></table></div></section>` : ''}`;
}
UBAH.lap = el => { Admin.lap[el.name] = el.value; tampilkan($('#isiLaporan'), isiLaporan()); };
const adaLaporan = () => { const l = lembarLaporan(); if (!l[0].baris.length && !l.some(x => x.nama === 'Pengeluaran')) throw new Error('Tidak ada data untuk diunduh.'); return l; };
AKSI.lapSalin = b => proses(b, async () => { const l = adaLaporan(); await salinTabel(l.flatMap((x, i) => [...(i ? [[]] : []), x.judul, ...x.baris]), 'Laporan tersalin.'); });
AKSI.lapExcel = b => proses(b, async () => unduhBlob(buatXlsx(adaLaporan()), `Laporan HLPRO ${hariIni()}.xlsx`));
AKSI.lapPdf = b => proses(b, async () => { const l = adaLaporan(), f = Admin.lap; await laporanPdf([(f.dari || f.sampai) ? `${f.dari ? tglIndo(f.dari) : 'Awal'} - ${f.sampai ? tglIndo(f.sampai) : 'sekarang'}` : 'Semua tanggal', f.vendor && Admin.nama('vendor', f.vendor), f.lunas && (f.lunas === 'YA' ? 'Lunas' : 'Belum lunas'), f.cari && 'Pencarian: ' + f.cari].filter(Boolean).join('  |  '), l); });

// ---------- pengaturan ----------
/** Pengaturan disimpan di belakang; layar langsung memakai isian baru. */
function kirimMaster(action, data, label = 'Pengaturan') { const j = Admin.cepat(action, data, label); Admin.gambar(); return j; }
UBAH.masterAktif = el => { kirimMaster('master.simpan', { tabel: el.dataset.tabel, baris: { id: el.dataset.id, aktif: el.checked ? 'YA' : '' } }); };
UBAH.katalogUnggah = async el => {
  const daftar = [...el.files], lb = el.closest('.tombol');
  await proses(lb, async () => { await Antrean.kosong(); let n = 0; for (const f of daftar) { toast(`Mengunggah ${++n} dari ${daftar.length}…`); const file = await bacaFile(f, false); const r = await Api.admin('katalog.unggah', { nama: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), file }); Admin.data = r.data; Admin.simpanCache(); } toast('Katalog diperbarui.'); });
  if (Admin.data) Admin.gambar();
};
AKSI.masterUbah = b => {
  const { tabel, id } = b.dataset, x = Admin.data[{ Katalog: 'katalog', Vendor: 'vendor' }[tabel]].find(y => y.id === id) || {}, sebut = { Katalog: 'desain', Vendor: 'vendor' }[tabel];
  dialog((id ? 'Ubah ' : 'Tambah ') + sebut, h`<form data-f="master"><input type="hidden" name="tabel" value="${tabel}"><input type="hidden" name="id" value="${id}"><label class="isian"><span>Nama</span><input name="nama" value="${x.nama}" required maxlength="80"></label>
    ${tabel === 'Vendor' ? h`<label class="isian"><span>Panduan ukuran</span><select name="size_chart_id" required>${opsi(Admin.data.chart, x.size_chart_id)}</select></label>` : ''}${tabel === 'Katalog' ? h`<label class="isian"><span>Urutan tampil</span><input name="urutan" type="number" value="${x.urutan}"></label>` : ''}<button class="tombol besar">Simpan</button></form>`, 'kecil');
};
const opsi = (d, pilih, kosong = 'Pilih') => h`<option value="">${kosong}</option>${d.map(x => h`<option value="${x.id}" ${x.id === pilih ? 'selected' : ''}>${x.nama}</option>`)}`;
FORM.master = ({ tabel, ...b }, f) => { if (!f.reportValidity()) return; f.closest('dialog').close(); kirimMaster('master.simpan', { tabel, baris: b }, b.nama); };
AKSI.chartLihat = b => dialogChart(Admin.chart(b.dataset.id), Admin.data.chart.find(c => c.id === b.dataset.id).toleransi);
const barisChart = (x = { kelompok: 'DEWASA' }) => h`<tr><td><select name="kelompok" aria-label="Kelompok"><option value="DEWASA">Dewasa</option><option value="ANAK" ${x.kelompok === 'ANAK' ? 'selected' : ''}>Anak</option></select></td><td><input name="ukuran" value="${x.ukuran}" aria-label="Ukuran" maxlength="10"></td><td><input name="lebar" type="number" step="any" value="${x.lebar}" aria-label="Lebar"></td><td><input name="panjang" type="number" step="any" value="${x.panjang}" aria-label="Panjang"></td><td><input name="usia" value="${x.usia}" aria-label="Usia" maxlength="20"></td><td><button type="button" class="tombol-ikon" data-a="hapusBarisChart" aria-label="Hapus ukuran">${ikon('silang')}</button></td></tr>`;
AKSI.chartUbah = b => { const id = b.dataset.id, x = Admin.data.chart.find(c => c.id === id) || {}; dialog(id ? 'Ubah panduan ukuran' : 'Tambah panduan ukuran', h`<form data-f="chart"><input type="hidden" name="id" value="${id}"><div class="dua"><label class="isian"><span>Nama</span><input name="nama" value="${x.nama}" required maxlength="60"></label><label class="isian"><span>Toleransi <i>opsional</i></span><input name="toleransi" value="${x.toleransi}" placeholder="1-3 cm"></label></div><div class="gulir"><table class="tabel-isi"><thead><tr><th>Kelompok</th><th>Ukuran</th><th>Lebar</th><th>Panjang</th><th>Usia</th><th></th></tr></thead><tbody>${(id ? Admin.chart(id) : [undefined, undefined, undefined]).map(c => barisChart(c))}</tbody></table></div><div class="baris-tombol"><button type="button" class="tombol sekunder" data-a="tambahBarisChart">${ikon('tambah')} Tambah ukuran</button><button class="tombol">Simpan</button></div></form>`, 'lebar'); };
AKSI.tambahBarisChart = b => $('tbody', b.closest('form')).insertAdjacentHTML('beforeend', String(barisChart()));
AKSI.hapusBarisChart = b => b.closest('tr').remove();
FORM.chart = async (v, f) => { const detail = $$('tbody tr', f).map(tr => Object.fromEntries($$('[name]', tr).map(i => [i.name, i.value]))); await Antrean.kosong(); const r = await Api.admin('chart.simpan', { id: v.id, nama: v.nama, toleransi: v.toleransi, detail }); f.closest('dialog').close(); Admin.data = r.data; Admin.simpanCache(); Admin.gambar(); toast('Tersimpan.'); };
FORM.setelan = async v => { const r = await Api.admin('setelan.simpan', v); Admin.data.setelan.email = r.data.email; Admin.simpanCache(); toast(r.message); };
FORM.gantiSandi = async v => { const r = await Api.admin('auth.gantiSandi', v); localStorage.setItem(SESI, r.data.token); Admin.data.setelan.sandiAwal = false; Admin.simpanCache(); Admin.gambar(); toast('Kata sandi diganti. Perangkat lain perlu masuk lagi.'); };
AKSI.keluarSemua = async b => { if (await konfirmasi('Keluarkan semua perangkat?', 'Perangkat ini juga akan keluar, jadi Anda perlu masuk lagi.', 'Keluarkan semua')) proses(b, async () => { await Api.admin('auth.keluarSemua'); keluarAdmin(); }); };
