/**
 * HLPRO JERSEY - Backend REST API (Google Apps Script)
 * -----------------------------------------------------
 * 1. Jalankan setupAppEnvironment() sekali dari editor.
 * 2. Deploy sebagai Web App: Execute as Me, akses Anyone.
 * Tidak ada rahasia di berkas ini. Semuanya di Script Properties.
 */

const APP_NAME = 'HLPRO JERSEY';
const VERSI = 10; // naikkan setiap kali SKEMA berubah; kolom baru selalu ditaruh paling akhir
const ZONA = 'Asia/Jakarta';
const SESI_JAM = 6;
const MAKS_FILE = 5 * 1024 * 1024;
const MAKS_PEMAIN = 300;
const STATUS = ['BARU', 'DESAIN', 'PRODUKSI', 'SELESAI', 'DIAMBIL', 'BATAL'];

// Kolom bertanda # disimpan sebagai angka. Selain itu teks, supaya "07" tidak menjadi 7.
const SKEMA = {
  Pesanan: ['id', 'kode', 'nama_tim', 'pj_nama', 'pj_wa', 'tgl_dipakai', '#perkiraan_jumlah', 'catatan', 'desain_sumber', 'katalog_id',
    'desain_file_id', 'vendor_id', 'size_chart_id', 'kategori_harga_id', '#harga_jual_default', '#harga_modal_default', 'status',
    'terkunci', 'token_pj', 'token_sublim', 'sumber', '#revisi', 'dibuat_pada', 'diperbarui_pada',
    'tgl_masuk_vendor', 'tgl_selesai_vendor', '#nilai_vendor',
    'daftar_harga', 'tambahan', 'cepat', 'cepat_per', 'cepat_jual', 'cepat_modal',
    'kiper_sumber', 'kiper_katalog_id', 'kiper_file_id', 'anak_dewasa'],
  Pemain: ['id', 'pesanan_id', '#urutan', 'nama_pemesan', 'nama_punggung', 'nomor_punggung', 'kelompok', 'ukuran', 'setelan', 'keterangan',
    'kategori_harga_id', '#harga_jual', '#harga_modal', 'lunas', 'metode_lunas', 'tgl_lunas',
    'tambahan_khusus', 'harga_manual', 'warna'],
  PembayaranTim: ['id', 'pesanan_id', 'pemain_id', 'jenis', 'tanggal', '#jumlah', 'metode', 'catatan', 'batal'],
  PembayaranVendor: ['id', 'pesanan_id', 'vendor_id', 'tanggal', '#jumlah', 'metode', 'catatan', 'batal'],
  Pengeluaran: ['id', 'pesanan_id', 'kategori', 'tanggal', '#jumlah', 'metode', 'catatan', 'batal'], // pesanan_id kosong = pengeluaran umum
  Saldo: ['id', 'jenis', 'tanggal', '#jumlah', 'metode', 'catatan', 'batal'], // jenis: TARIK atau TAMBAH
  Vendor: ['id', 'nama', 'size_chart_id', 'aktif', 'anak_dewasa'], // anak_dewasa: ukuran anak yang dihargai dewasa, misalnya 2XL
  SizeChart: ['id', 'nama', 'toleransi'],
  SizeChartDetail: ['size_chart_id', 'kelompok', 'ukuran', '#lebar', '#panjang', 'usia', '#urutan'],
  KategoriHarga: ['id', 'nama', '#harga_jual', 'aktif'],
  ItemHarga: ['id', 'nama', 'jenis', '#urutan', 'aktif'],
  HargaItem: ['item_id', 'untuk', '#harga'], // untuk: JUAL atau ID vendor. Tidak ada baris = belum diisi
  Katalog: ['id', 'nama', 'file_id', '#urutan', 'aktif'],
  Log: ['waktu', 'peran', 'aksi', 'pesanan_id', 'ringkasan']
};

// ============================================================
// PINTU MASUK
// ============================================================
function doGet() {
  return kirim_({ success: true, message: 'API ' + APP_NAME + ' aktif.' });
}

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    const rute = RUTE[String(p.action || '')];
    if (!rute) return kirim_(gagal_('Aksi tidak dikenal.'));
    if (rute.admin && !sesiSah_(p.token)) return kirim_(gagal_('Sesi berakhir. Silakan masuk lagi.', 'AUTH'));
    const data = p.data || {};
    return kirim_(rute.tulis ? denganKunci_(function () { return sekali_(p.nonce, function () { return rute.fn(data); }); }) : rute.fn(data));
  } catch (err) {
    if (err && err.ramah) return kirim_(gagal_(err.message, err.kode));
    console.error(err && err.stack ? err.stack : String(err));
    return kirim_(gagal_('Terjadi gangguan di server. Coba lagi sebentar.'));
  }
}

const RUTE = {
  'publik.pesan': { fn: publikPesan_ },
  'pj.ambil': { fn: pjAmbil_ },
  'pj.simpan': { fn: pjSimpan_, tulis: true },
  'sublim.ambil': { fn: sublimAmbil_ },
  'desain.unduh': { fn: desainUnduh_ },
  'auth.masuk': { fn: authMasuk_ },
  'auth.gantiSandi': { fn: authGantiSandi_, admin: true, tulis: true },
  'auth.keluarSemua': { fn: authKeluarSemua_, admin: true, tulis: true },
  'admin.boot': { fn: adminBoot_, admin: true },
  'admin.desain': { fn: adminDesain_, admin: true },
  'pesanan.buat': { fn: pesananBuat_, admin: true, tulis: true },
  'pesanan.setujui': { fn: pesananSetujui_, admin: true, tulis: true },
  'pesanan.ubah': { fn: pesananUbah_, admin: true, tulis: true },
  'pesanan.vendor': { fn: pesananVendor_, admin: true, tulis: true },
  'pesanan.status': { fn: pesananStatus_, admin: true, tulis: true },
  'pesanan.hapus': { fn: pesananHapus_, admin: true, tulis: true },
  'pesanan.kunci': { fn: pesananKunci_, admin: true, tulis: true },
  'pesanan.gantiLink': { fn: pesananGantiLink_, admin: true, tulis: true },
  'pemain.simpan': { fn: pemainSimpanAdmin_, admin: true, tulis: true },
  'harga.simpan': { fn: hargaSimpan_, admin: true, tulis: true },
  'harga.pemain': { fn: hargaPemainSimpan_, admin: true, tulis: true },
  'harga.cepat': { fn: hargaCepat_, admin: true, tulis: true },
  'harga.daftar': { fn: hargaDaftar_, admin: true, tulis: true },
  'lunas.set': { fn: lunasSet_, admin: true, tulis: true },
  'lunas.banyak': { fn: lunasBanyak_, admin: true, tulis: true },
  'lunas.semua': { fn: lunasSemua_, admin: true, tulis: true },
  'bayar.tim': { fn: bayarTim_, admin: true, tulis: true },
  'bayar.vendor': { fn: bayarVendor_, admin: true, tulis: true },
  'bayar.batal': { fn: bayarBatal_, admin: true, tulis: true },
  'keluar.simpan': { fn: keluarSimpan_, admin: true, tulis: true },
  'keluar.hapus': { fn: keluarHapus_, admin: true, tulis: true },
  'saldo.simpan': { fn: saldoSimpan_, admin: true, tulis: true },
  'saldo.hapus': { fn: saldoHapus_, admin: true, tulis: true },
  'master.simpan': { fn: masterSimpan_, admin: true, tulis: true },
  'chart.simpan': { fn: chartSimpan_, admin: true, tulis: true },
  'katalog.unggah': { fn: katalogUnggah_, admin: true, tulis: true },
  'setelan.simpan': { fn: setelanSimpan_, admin: true, tulis: true }
};

function ok_(data, message) { return { success: true, data: data, message: message || '' }; }
function gagal_(message, code) { return { success: false, message: message, code: code || '' }; }
function tolak_(pesan, kode) { const e = new Error(pesan); e.ramah = true; e.kode = kode || ''; throw e; }
function kirim_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Simpanan yang dikirim ulang karena internet putus tidak dijalankan dua kali. */
function sekali_(nonce, fn) {
  if (!/^[\w-]{16,64}$/.test(String(nonce || ''))) return fn();
  const c = CacheService.getScriptCache(), kunci = 'opr_' + nonce;
  if (c.get(kunci)) return gagal_('Perubahan ini sudah tersimpan.', 'SUDAH');
  const r = fn();
  if (r.success) c.put(kunci, '1', 21600);
  return r;
}
function denganKunci_(fn) {
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(20000)) tolak_('Server sedang sibuk. Coba lagi sebentar.', 'BUSY');
  try { _MEMO = {}; const r = fn(); SpreadsheetApp.flush(); return r; } finally { kunci.releaseLock(); }
}

// ============================================================
// SCRIPT PROPERTIES - satu pintu
// ============================================================
const PROPS = PropertiesService.getScriptProperties();
function prop_(k) { return PROPS.getProperty(k) || ''; }
function setProp_(k, v) { PROPS.setProperty(k, String(v)); }

// ============================================================
// LAPISAN DATA (Google Sheets)
// ============================================================
let _SS = null;
let _MEMO = {};
function ss_() {
  if (_SS) return _SS;
  const id = prop_('SPREADSHEET_ID');
  if (!id) tolak_('Aplikasi belum disiapkan. Jalankan setupAppEnvironment() di Apps Script.');
  _SS = SpreadsheetApp.openById(id);
  if (Number(prop_('SKEMA_VERSI')) !== VERSI) { siapkanLembar_(_SS); isiHarga_(); setProp_('SKEMA_VERSI', VERSI); }
  return _SS;
}
/** Buat lembar yang belum ada dan tambahkan kolom baru di ujung kanan. Data lama tidak diubah. */
function siapkanLembar_(ss) {
  Object.keys(SKEMA).forEach(function (n) {
    const sh = ss.getSheetByName(n) || ss.insertSheet(n), k = kolom_(n), kurang = k.length - sh.getMaxColumns();
    if (kurang > 0) sh.insertColumnsAfter(sh.getMaxColumns(), kurang);
    sh.getRange(1, 1, 1, k.length).setValues([k]).setFontWeight('bold').setBackground('#E5181F').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
  });
}
// Harga modal awal per vendor: [item, vendor, harga]. Sengaja kosong di sini karena kode ini publik.
const HARGA_AWAL = [];

/** Empat harga jersey per tim. Harga Setelan/Atasan versi lama disalin ke dewasa dan anak. */
function isiHarga_() {
  const item = baca_('ItemHarga');
  if (item.some(function (x) { return x.id === 'setelandewasa'; })) return;
  const harga = {}, taruh = function (id, untuk, n) { harga[id + '|' + untuk] = { item_id: id, untuk: untuk, harga: n }; };
  if (!item.length) {
    const lama = baca_('KategoriHarga').filter(function (k) { return k.aktif === 'YA' && k.harga_jual; })[0];
    if (lama) ['setelandewasa', 'setelananak'].forEach(function (id) { taruh(id, 'JUAL', lama.harga_jual); });
  }
  baca_('HargaItem').forEach(function (h) {
    if (h.item_id === 'setelan' || h.item_id === 'atasan') ['dewasa', 'anak'].forEach(function (k) { taruh(h.item_id + k, h.untuk, h.harga); });
    else taruh(h.item_id, h.untuk, h.harga);
  });
  HARGA_AWAL.forEach(function (x) { taruh(x[0], x[1], x[2]); });
  const berharga = function (id) { return Object.keys(harga).some(function (k) { return k.indexOf(id + '|') === 0; }); };
  const kerah = item.filter(function (x) { return x.id === 'kerahpolo'; })[0] || { id: 'kerahpolo', nama: 'Kerah', jenis: 'TAMBAHAN', aktif: 'YA' };
  if (kerah.nama === 'Kerah polo') kerah.nama = 'Kerah';
  // Embos sudah termasuk harga jersey. Tambahan bawaan yang belum pernah diberi harga tidak dibawa
  const lain = item.filter(function (x) { return x.jenis !== 'DASAR' && x.id !== 'kerahpolo' && (['embos', 'lenganpanjang'].indexOf(x.id) < 0 || berharga(x.id)); });
  const dasar = [['setelandewasa', 'Full set dewasa'], ['setelananak', 'Full set anak'], ['atasandewasa', 'Jersey only dewasa'], ['atasananak', 'Jersey only anak']]
    .map(function (x) { return { id: x[0], nama: x[1], jenis: 'DASAR', aktif: 'YA' }; });
  const semua = dasar.concat([kerah], lain);
  semua.forEach(function (x, i) { x.urutan = i + 1; });
  tulisSemua_('HargaItem', Object.keys(harga).map(function (k) { return harga[k]; }));
  tulisSemua_('ItemHarga', semua);
}
function kolom_(nama) { return SKEMA[nama].map(function (k) { return k.replace('#', ''); }); }

function baca_(nama) {
  if (_MEMO[nama]) return _MEMO[nama];
  const sh = ss_().getSheetByName(nama), n = sh.getLastRow() - 1, kol = SKEMA[nama];
  const hasil = n < 1 ? [] : sh.getRange(2, 1, n, kol.length).getValues().map(function (r) {
    const o = {};
    kol.forEach(function (k, i) {
      if (k[0] === '#') o[k.slice(1)] = Number(r[i]) || 0;
      else o[k] = r[i] instanceof Date ? Utilities.formatDate(r[i], ZONA, 'yyyy-MM-dd') : String(r[i]).replace(/^'(?=[=+\-@'])/, '');
    });
    return o;
  }).filter(function (o) { return o[kolom_(nama)[0]] !== ''; });
  _MEMO[nama] = hasil;
  return hasil;
}

function keBaris_(nama, o) {
  return SKEMA[nama].map(function (k) {
    if (k[0] === '#') return Number(o[k.slice(1)]) || 0;
    const v = o[k] === undefined || o[k] === null ? '' : String(o[k]);
    return /^[=+\-@']/.test(v) ? "'" + v : v; // cegah isian berjalan sebagai rumus
  });
}
function formatKolom_(nama) { return SKEMA[nama].map(function (k) { return k[0] === '#' ? '0' : '@'; }); }

/** Tulis ulang seluruh tabel dalam satu blok, lalu bersihkan sisa baris lama. */
function tulisSemua_(nama, data) {
  const sh = ss_().getSheetByName(nama), lebar = SKEMA[nama].length, lama = sh.getLastRow() - 1;
  if (data.length) {
    const kurang = data.length + 1 - sh.getMaxRows();
    if (kurang > 0) sh.insertRowsAfter(sh.getMaxRows(), kurang + 50);
    const r = sh.getRange(2, 1, data.length, lebar), f = formatKolom_(nama);
    r.setNumberFormats(data.map(function () { return f; }));
    r.setValues(data.map(function (o) { return keBaris_(nama, o); }));
  }
  if (lama > data.length) sh.getRange(data.length + 2, 1, lama - data.length, lebar).clearContent();
  _MEMO[nama] = data;
}
function tambah_(nama, o) {
  const lama = baca_(nama), sh = ss_().getSheetByName(nama), baris = sh.getLastRow() + 1;
  if (baris > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  const r = sh.getRange(baris, 1, 1, SKEMA[nama].length);
  r.setNumberFormats([formatKolom_(nama)]);
  r.setValues([keBaris_(nama, o)]);
  lama.push(o);
  return o;
}
function simpan_(nama) { tulisSemua_(nama, baca_(nama)); }
function cari_(nama, id) { return baca_(nama).filter(function (o) { return o.id === id; })[0] || null; }

// ============================================================
// ALAT BANTU
// ============================================================
function id_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 16); }
function token_() { return acak_(32); }
function acak_(n) {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  while (s.length < n) {
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid())
      .forEach(function (b) { if (s.length < n) s += huruf[(b & 0xff) % huruf.length]; });
  }
  return s;
}
function kini_() { return Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd'T'HH:mm:ss"); }
function hariIni_() { return kini_().slice(0, 10); }
function teks_(v, maks) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, maks || 120); }
function uang_(v) { const n = Math.round(Number(v)); return isFinite(n) && n > 0 ? Math.min(n, 1e11) : 0; }
function tgl_(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : ''; }
function metode_(v) { return v === 'CASH' ? 'CASH' : 'TF'; }
function log_(peran, aksi, pesananId, ringkasan) {
  try { tambah_('Log', { waktu: kini_(), peran: peran, aksi: aksi, pesanan_id: pesananId || '', ringkasan: teks_(ringkasan, 200) }); } catch (e) { console.error('Log gagal: ' + e.message); }
}
function normUkuran_(u) {
  u = String(u || '').toUpperCase().replace(/[\s.\-]/g, '');
  const m = u.match(/^(X{2,})L$/);
  return m ? m[1].length + 'XL' : u;
}
/** Kembalikan nama ukuran sesuai size chart, atau '' bila tidak tersedia. */
function cocokUkuran_(chartId, kelompok, ukuran) {
  const n = normUkuran_(ukuran);
  const d = baca_('SizeChartDetail').filter(function (x) { return x.size_chart_id === chartId && x.kelompok === kelompok && normUkuran_(x.ukuran) === n; })[0];
  return n && d ? d.ukuran : '';
}
function chartDetail_(chartId) {
  return baca_('SizeChartDetail').filter(function (x) { return x.size_chart_id === chartId; })
    .map(function (x) { return { kelompok: x.kelompok, ukuran: x.ukuran, lebar: x.lebar, panjang: x.panjang, usia: x.usia }; });
}
function pemainDari_(pesananId) {
  return baca_('Pemain').filter(function (x) { return x.pesanan_id === pesananId; }).sort(function (a, b) { return a.urutan - b.urutan; });
}
function pesananWajib_(id) { return cari_('Pesanan', String(id || '')) || tolak_('Pesanan tidak ditemukan.'); }

// ============================================================
// BERKAS (Google Drive)
// ============================================================
function simpanFile_(f, propFolder, awalan, bolehPdf) {
  const jenis = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  if (bolehPdf) jenis['application/pdf'] = 'pdf';
  const mime = String(f.mime || '');
  if (!jenis[mime]) tolak_('Berkas harus berupa JPG, PNG' + (bolehPdf ? ', atau PDF.' : '.'));
  const b64 = String(f.b64 || '');
  if (!b64 || b64.length > MAKS_FILE * 1.4) tolak_('Ukuran berkas maksimal 5 MB.');
  const bytes = Utilities.base64Decode(b64);
  if (bytes.length > MAKS_FILE) tolak_('Ukuran berkas maksimal 5 MB.');
  const awal = bytes.slice(0, 4).map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
  const tanda = { 'image/jpeg': 'ffd8ff', 'image/png': '89504e47', 'image/webp': '52494646', 'application/pdf': '25504446' };
  if (awal.indexOf(tanda[mime]) !== 0) tolak_('Isi berkas tidak sesuai jenisnya.');
  const nama = teks_(awalan, 60).replace(/[\\/:*?"<>|]/g, '-') + '.' + jenis[mime];
  return DriveApp.getFolderById(prop_(propFolder)).createFile(Utilities.newBlob(bytes, mime, nama));
}
function isiFile_(fileId) {
  const b = DriveApp.getFileById(fileId).getBlob();
  return { mime: b.getContentType(), nama: b.getName(), b64: Utilities.base64Encode(b.getBytes()) };
}
// Tiap tim punya desain player, dan desain kiper bila ada
const KOLOM_DESAIN = { player: ['desain_sumber', 'katalog_id', 'desain_file_id'], kiper: ['kiper_sumber', 'kiper_katalog_id', 'kiper_file_id'] };
/** Desain untuk ditampilkan: katalog memakai ID gambar publik, unggahan cukup ditandai. */
function infoDesain_(p, siapa) {
  const k = KOLOM_DESAIN[siapa || 'player'];
  if (p[k[0]] === 'KATALOG') {
    const x = cari_('Katalog', p[k[1]]);
    return x ? { sumber: 'KATALOG', nama: x.nama, file_id: x.file_id } : { sumber: '' };
  }
  return p[k[2]] ? { sumber: 'UPLOAD', nama: 'Desain dari pemesan' } : { sumber: '' };
}
function berkasDesain_(p, kiper) {
  const id = p[KOLOM_DESAIN[kiper ? 'kiper' : 'player'][2]];
  if (!id) tolak_('Desain belum tersedia.');
  const f = isiFile_(id);
  return ok_({ mime: f.mime, b64: f.b64 });
}

// ============================================================
// PUBLIK
// ============================================================
function dataTim_(d, wajib) {
  const o = {
    nama_tim: teks_(d.nama_tim, 80), pj_nama: teks_(d.pj_nama, 80), pj_wa: teks_(d.pj_wa, 20).replace(/[^\d+]/g, ''),
    perkiraan_jumlah: Math.min(uang_(d.perkiraan_jumlah), 5000), catatan: teks_(d.catatan, 600)
  };
  if (!o.nama_tim) tolak_('Nama tim wajib diisi.');
  if (wajib) {
    if (!o.pj_nama) tolak_('Nama penanggung jawab wajib diisi.');
    if (!/^\+?\d{9,15}$/.test(o.pj_wa)) tolak_('Nomor WhatsApp belum benar.');
  }
  return o;
}
function kodeBaru_() {
  const awal = 'HL-' + hariIni_().slice(0, 4) + '-';
  const maks = baca_('Pesanan').reduce(function (m, p) { return p.kode.indexOf(awal) === 0 ? Math.max(m, Number(p.kode.slice(awal.length)) || 0) : m; }, 0);
  return awal + ('00' + (maks + 1)).slice(-Math.max(3, String(maks + 1).length));
}
function pesananKosong_(o) {
  const dasar = {
    id: id_(), kode: kodeBaru_(), status: 'BARU', terkunci: '', token_pj: token_(), token_sublim: token_(), revisi: 1,
    desain_sumber: '', katalog_id: '', desain_file_id: '', vendor_id: '', size_chart_id: '', kategori_harga_id: '',
    harga_jual_default: 0, harga_modal_default: 0, dibuat_pada: kini_(), diperbarui_pada: kini_()
  };
  Object.keys(o).forEach(function (k) { dasar[k] = o[k]; });
  return dasar;
}
function pasangDesain_(o, d) {
  pasangSatu_(o, 'player', d.katalog_id, d.file);
  if (d.kiper_hapus) KOLOM_DESAIN.kiper.forEach(function (k) { o[k] = ''; });
  else pasangSatu_(o, 'kiper', d.kiper_katalog_id, d.kiper_file);
}
function pasangSatu_(o, siapa, katalogId, file) {
  const kol = KOLOM_DESAIN[siapa];
  if (katalogId) {
    const k = cari_('Katalog', String(katalogId));
    if (!k || k.aktif !== 'YA') tolak_('Desain yang dipilih sudah tidak tersedia. Pilih desain lain.');
    o[kol[0]] = 'KATALOG'; o[kol[1]] = k.id; o[kol[2]] = '';
  } else if (file) {
    o[kol[2]] = simpanFile_(file, 'FOLDER_DESAIN', o.nama_tim + (siapa === 'kiper' ? ' - Kiper' : '') + ' - ' + hariIni_(), true).getId();
    o[kol[0]] = 'UPLOAD'; o[kol[1]] = '';
  }
}

function publikPesan_(d) {
  if (d.situs) return ok_({ kode: 'HL-0000-000' }); // jebakan bot: kolom tersembunyi terisi
  const nonce = teks_(d.nonce, 40);
  if (!/^[\w-]{16,40}$/.test(nonce)) tolak_('Permintaan tidak lengkap. Muat ulang halaman.');
  const c = CacheService.getScriptCache();
  const hasil = denganKunci_(function () {
    const sudah = c.get('nonce_' + nonce);
    if (sudah) return { ulang: true, kode: sudah };
    const jam = 'laju_' + Utilities.formatDate(new Date(), ZONA, 'yyyyMMddHH'), n = Number(c.get(jam) || 0);
    if (n >= 20) tolak_('Pesanan yang masuk sedang sangat banyak. Coba lagi satu jam lagi.');
    const o = dataTim_(d, true);
    pasangDesain_(o, { file: d.file, kiper_file: d.kiper_file });
    o.sumber = 'PUBLIK';
    const p = tambah_('Pesanan', pesananKosong_(o));
    c.put(jam, String(n + 1), 3700);
    c.put('nonce_' + nonce, p.kode, 21600);
    log_('PEMESAN', 'PESANAN_BARU', p.id, p.kode + ' ' + p.nama_tim);
    return { kode: p.kode, pesanan: p };
  });
  if (!hasil.ulang) emailPesanan_(hasil.pesanan);
  return ok_({ kode: hasil.kode });
}

function emailPesanan_(p) {
  try {
    const ke = prop_('EMAIL_ADMIN');
    if (!ke) return;
    const esc = function (s) { return String(s || '-').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    const baris = [['Kode', p.kode], ['Nama tim', p.nama_tim], ['Penanggung jawab', p.pj_nama], ['WhatsApp', p.pj_wa],
      ['Perkiraan jumlah', p.perkiraan_jumlah || '-'], ['Desain player', infoDesain_(p).nama], ['Desain kiper', infoDesain_(p, 'kiper').nama], ['Catatan', p.catatan]];
    const url = prop_('FRONTEND_URL');
    const html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #eadfdf;border-radius:14px;overflow:hidden">'
      + '<div style="background:#E5181F;padding:20px 24px;color:#fff;font-size:20px;font-weight:bold;font-style:italic">HLPRO JERSEY</div><div style="padding:22px 24px">'
      + '<p style="margin:0 0 14px;font-size:16px"><b>Ada pesanan baru yang menunggu persetujuan.</b></p><table style="width:100%;border-collapse:collapse;font-size:14px">'
      + baris.map(function (b) { return '<tr><td style="padding:7px 0;color:#6b6363;width:42%">' + b[0] + '</td><td style="padding:7px 0"><b>' + esc(b[1]) + '</b></td></tr>'; }).join('')
      + '</table>' + (url ? '<p style="margin:20px 0 0"><a href="' + esc(url) + '#/admin/pesanan/' + p.id + '" style="background:#E5181F;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Buka pesanan</a></p>' : '')
      + '</div></div>';
    MailApp.sendEmail({ to: ke, subject: 'Pesanan baru: ' + p.nama_tim + ' (' + p.kode + ')', htmlBody: html, name: APP_NAME });
  } catch (e) { console.error('Email gagal: ' + e.message); } // pesanan tetap tersimpan
}

// ============================================================
// LINK PJ & SUBLIM - hanya kolom yang diizinkan yang dikirim
// ============================================================
function pesananToken_(t, jenis) {
  t = String(t || '');
  const p = t.length < 20 ? null : baca_('Pesanan').filter(function (x) { return x['token_' + jenis] === t; })[0];
  if (!p) tolak_('Link tidak berlaku. Minta link terbaru ke HLPRO.', 'LINK');
  if (p.status === 'BARU') tolak_('Pesanan ini masih menunggu persetujuan HLPRO.', 'LINK');
  if (p.status === 'BATAL') tolak_('Pesanan ini sudah dibatalkan.', 'LINK');
  return p;
}
function kolomPemain_(x, tambahan) {
  const o = {};
  ['nama_pemesan', 'nama_punggung', 'nomor_punggung', 'kelompok', 'ukuran', 'keterangan', 'warna'].concat(tambahan || []).forEach(function (k) { o[k] = x[k]; });
  o.setelan = x.setelan === 'YA';
  return o;
}
function pjData_(p) {
  return {
    kode: p.kode, nama_tim: p.nama_tim, pj_nama: p.pj_nama, status: p.status, terkunci: p.terkunci === 'YA', revisi: p.revisi, bisa_warna: true,
    desain: infoDesain_(p), desain_kiper: infoDesain_(p, 'kiper'), chart: chartDetail_(p.size_chart_id), toleransi: (cari_('SizeChart', p.size_chart_id) || {}).toleransi || '',
    pemain: pemainDari_(p.id).map(function (x) { const o = kolomPemain_(x, ['id']); o.lunas = x.lunas === 'YA'; return o; })
  };
}
function pjAmbil_(d) { return ok_(pjData_(pesananToken_(d.t, 'pj'))); }
function pjSimpan_(d) {
  const p = pesananToken_(d.t, 'pj');
  if (p.terkunci === 'YA') tolak_('Data sudah dikunci oleh HLPRO, jadi tidak bisa diubah lagi.', 'KUNCI');
  if (Number(d.revisi) !== p.revisi) return { success: false, code: 'KONFLIK', message: 'Data sudah diubah pihak lain.', data: pjData_(p) };
  simpanPemain_(p, d.pemain, false);
  return ok_({ revisi: p.revisi });
}
function sublimAmbil_(d) {
  const p = pesananToken_(d.t, 'sublim');
  return ok_({
    kode: p.kode, nama_tim: p.nama_tim, terkunci: p.terkunci === 'YA', desain: infoDesain_(p), desain_kiper: infoDesain_(p, 'kiper'),
    urutan_ukuran: chartDetail_(p.size_chart_id).map(function (x) { return { kelompok: x.kelompok, ukuran: x.ukuran }; }),
    pemain: pemainDari_(p.id).map(function (x) { return kolomPemain_(x); })
  });
}
function desainUnduh_(d) {
  return berkasDesain_(pesananToken_(d.t, d.jenis === 'sublim' ? 'sublim' : 'pj'), d.kiper);
}
function adminDesain_(d) { return berkasDesain_(pesananWajib_(d.id), d.kiper); }

/** Simpan daftar pemain satu pesanan. Harga dan status lunas selalu diambil dari server. */
function simpanPemain_(p, baris, olehAdmin) {
  if (!Array.isArray(baris)) tolak_('Data pemain tidak terbaca.');
  if (baris.length > MAKS_PEMAIN) tolak_('Maksimal ' + MAKS_PEMAIN + ' pemain per tim.');
  const semua = baca_('Pemain'), lama = {}, milikLain = {}, dipakai = {};
  semua.forEach(function (x) { if (x.pesanan_id === p.id) lama[x.id] = x; else milikLain[x.id] = 1; });
  const baru = [], daftar = daftarHarga_(p);
  baris.forEach(function (b) {
    const isi = {
      nama_pemesan: teks_(b.nama_pemesan, 60), nama_punggung: teks_(b.nama_punggung, 40), nomor_punggung: teks_(b.nomor_punggung, 10),
      kelompok: b.kelompok === 'ANAK' ? 'ANAK' : b.kelompok === 'DEWASA' ? 'DEWASA' : '', ukuran: teks_(b.ukuran, 20), setelan: b.setelan ? 'YA' : '', keterangan: teks_(b.keterangan, 200)
    };
    // Penanda warna: satu huruf per kolom, o = tanpa warna. Tampilan lama yang belum mengirimnya tidak menghapus warna
    if (b.warna !== undefined) isi.warna = /^[okhbmju]{6}$/.test(b.warna) && b.warna !== 'oooooo' ? b.warna : '';
    if (!isi.nama_pemesan && !isi.nama_punggung && !isi.nomor_punggung && !isi.ukuran && !isi.keterangan) return;
    isi.ukuran = cocokUkuran_(p.size_chart_id, isi.kelompok, isi.ukuran) || isi.ukuran;
    let id = String(b.id || '');
    if (!/^[a-z0-9]{8,32}$/i.test(id) || milikLain[id] || dipakai[id]) id = id_();
    dipakai[id] = 1;
    const x = lama[id] || {
      id: id, pesanan_id: p.id, kategori_harga_id: p.kategori_harga_id, harga_jual: p.harga_jual_default, harga_modal: p.harga_modal_default,
      lunas: '', metode_lunas: '', tgl_lunas: ''
    };
    const o = {};
    Object.keys(x).forEach(function (k) { o[k] = x[k]; });
    Object.keys(isi).forEach(function (k) { o[k] = isi[k]; });
    o.urutan = baru.length + 1;
    if (daftar) hitungHarga_(p, daftar, o);
    baru.push(o);
  });
  const adaBayar = {};
  baca_('PembayaranTim').forEach(function (b) { if (b.pemain_id && b.batal !== 'YA') adaBayar[b.pemain_id] = 1; });
  Object.keys(lama).forEach(function (id) {
    if (!dipakai[id] && (lama[id].lunas === 'YA' || adaBayar[id])) {
      tolak_((lama[id].nama_pemesan || lama[id].nama_punggung || 'Pemain') + ' sudah lunas, jadi tidak bisa dihapus.' + (olehAdmin ? ' Batalkan centang lunasnya dulu.' : ' Hubungi HLPRO.'), 'LUNAS');
    }
  });
  if (p.terkunci === 'YA') cekUkuran_(p, baru);
  tulisSemua_('Pemain', semua.filter(function (x) { return x.pesanan_id !== p.id; }).concat(baru));
  p.revisi += 1; p.diperbarui_pada = kini_();
  simpan_('Pesanan');
}
function cekUkuran_(p, daftar) {
  if (!daftar.length) tolak_('Daftar pemain masih kosong.');
  const salah = daftar.filter(function (x) { return !cocokUkuran_(p.size_chart_id, x.kelompok, x.ukuran); });
  if (salah.length) {
    tolak_('Ukuran belum benar pada baris ' + salah.slice(0, 5).map(function (x) { return x.urutan; }).join(', ') + (salah.length > 5 ? ' dan ' + (salah.length - 5) + ' lainnya' : '') + '. Perbaiki dulu sebelum dikunci.');
  }
}

// ============================================================
// LOGIN ADMIN
// ============================================================
function hashSandi_(sandi, salt) {
  let h = String(sandi);
  for (let i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h + salt, salt));
  return h;
}
function samaAman_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function hmac_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, prop_('SESSION_SECRET'))).replace(/=+$/, ''); }
function buatSesi_() {
  const isi = 'admin.' + (Date.now() + SESI_JAM * 3600e3) + '.' + acak_(12);
  return isi + '.' + hmac_(isi);
}
function sesiSah_(t) {
  const m = String(t || '').match(/^(admin\.(\d+)\.\w+)\.([\w-]+)$/);
  return !!(m && prop_('SESSION_SECRET') && samaAman_(hmac_(m[1]), m[3]) && Number(m[2]) > Date.now());
}
function authMasuk_(d) {
  return denganKunci_(function () {
    const c = CacheService.getScriptCache(), sampai = Number(prop_('KUNCI_SAMPAI') || 0);
    if (sampai > Date.now()) tolak_('Terlalu banyak percobaan. Coba lagi ' + Math.ceil((sampai - Date.now()) / 60000) + ' menit lagi.');
    if (!prop_('ADMIN_HASH')) tolak_('Aplikasi belum disiapkan. Jalankan setupAppEnvironment() di Apps Script.');
    if (!samaAman_(hashSandi_(String(d.sandi || '').slice(0, 200), prop_('ADMIN_SALT')), prop_('ADMIN_HASH'))) {
      const n = Number(c.get('gagal') || 0) + 1;
      c.put('gagal', String(n), 900);
      if (n >= 5) { setProp_('KUNCI_SAMPAI', Date.now() + 15 * 60000); c.remove('gagal'); }
      tolak_('Kata sandi salah.' + (n >= 3 && n < 5 ? ' Sisa percobaan: ' + (5 - n) + '.' : ''));
    }
    c.remove('gagal');
    if (/^https:\/\/[^\s"'<>#?]+$/.test(String(d.url || '')) && String(d.url).length < 200) setProp_('FRONTEND_URL', d.url);
    return ok_({ token: buatSesi_() });
  });
}
function authGantiSandi_(d) {
  const baru = String(d.baru || '');
  if (!samaAman_(hashSandi_(String(d.lama || ''), prop_('ADMIN_SALT')), prop_('ADMIN_HASH'))) tolak_('Kata sandi lama salah.');
  if (baru.length < 10 || !/\d/.test(baru) || !/[A-Za-z]/.test(baru)) tolak_('Kata sandi baru minimal 10 karakter, berisi huruf dan angka.');
  pasangSandi_(baru);
  setProp_('SANDI_AWAL', '');
  setProp_('SESSION_SECRET', acak_(64)); // semua sesi lama berakhir
  return ok_({ token: buatSesi_() }, 'Kata sandi diganti.');
}
function authKeluarSemua_() { setProp_('SESSION_SECRET', acak_(64)); return ok_({}, 'Semua perangkat sudah dikeluarkan.'); }
function pasangSandi_(sandi) { const salt = acak_(32); PROPS.setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hashSandi_(sandi, salt) }); }

// ============================================================
// ADMIN - PESANAN
// ============================================================
function adminBoot_() {
  return ok_({
    versi: VERSI, pesanan: baca_('Pesanan'), pemain: baca_('Pemain'), bayarTim: baca_('PembayaranTim'), bayarVendor: baca_('PembayaranVendor'), keluar: baca_('Pengeluaran'), saldo: baca_('Saldo'),
    vendor: baca_('Vendor'), chart: baca_('SizeChart'), chartDetail: baca_('SizeChartDetail'), kategori: baca_('KategoriHarga'), item: baca_('ItemHarga'), hargaItem: baca_('HargaItem'), katalog: baca_('Katalog'),
    setelan: { email: prop_('EMAIL_ADMIN'), sandiAwal: prop_('SANDI_AWAL') === '1' }
  });
}
/** Potongan data satu pesanan, dikirim balik setelah setiap perubahan. */
function irisan_(p, message) {
  const milik = function (x) { return x.pesanan_id === p.id; };
  return ok_({ pesanan: p, pemain: pemainDari_(p.id), bayarTim: baca_('PembayaranTim').filter(milik), bayarVendor: baca_('PembayaranVendor').filter(milik) }, message);
}
function pasangProduksi_(p, d) {
  const v = cari_('Vendor', String(d.vendor_id || '')) || tolak_('Pilih vendor dulu.');
  const s = cari_('SizeChart', String(d.size_chart_id || v.size_chart_id)) || tolak_('Pilih panduan ukuran dulu.');
  p.vendor_id = v.id; p.size_chart_id = s.id;
}
function pesananBuat_(d) {
  const o = dataTim_(d, false);
  const p = pesananKosong_(o), idKlien = String(d.id_baru || '');
  if (/^[a-z0-9]{8,32}$/i.test(idKlien) && !cari_('Pesanan', idKlien)) p.id = idKlien; // halaman sudah dibuka sebelum server menjawab
  pasangProduksi_(p, d);
  pasangHarga_(p, d);
  pasangDesain_(p, d);
  p.sumber = 'ADMIN'; p.status = 'DESAIN';
  tambah_('Pesanan', p);
  log_('ADMIN', 'PESANAN_BUAT', p.id, p.kode + ' ' + p.nama_tim);
  return irisan_(p, 'Pesanan dibuat.');
}
function pesananSetujui_(d) {
  const p = pesananWajib_(d.id);
  if (p.status !== 'BARU') tolak_('Pesanan ini sudah disetujui.');
  pasangProduksi_(p, d);
  pasangHarga_(p, d);
  p.status = 'DESAIN'; p.diperbarui_pada = kini_();
  simpan_('Pesanan');
  log_('ADMIN', 'PESANAN_SETUJUI', p.id, p.kode);
  return irisan_(p, 'Pesanan disetujui. Link PJ sudah aktif.');
}
function pesananUbah_(d) {
  const p = pesananWajib_(d.id), o = dataTim_(d, false);
  let pesan = 'Perubahan tersimpan.';
  Object.keys(o).forEach(function (k) { p[k] = o[k]; });
  pasangDesain_(p, d);
  if (p.status !== 'BARU') {
    const chartLama = p.size_chart_id, vendorLama = p.vendor_id;
    if (d.vendor_id && d.vendor_id !== vendorLama && baca_('PembayaranVendor').some(function (b) { return b.pesanan_id === p.id && b.batal !== 'YA'; })) {
      tolak_('Vendor tidak bisa diganti karena sudah ada pembayaran ke vendor ini. Batalkan pembayarannya dulu.');
    }
    pasangProduksi_(p, d);
    if (p.size_chart_id !== chartLama) {
      pemainDari_(p.id).forEach(function (x) { x.ukuran = cocokUkuran_(p.size_chart_id, x.kelompok, x.ukuran) || x.ukuran; });
      if (p.terkunci === 'YA') cekUkuran_(p, pemainDari_(p.id));
      simpan_('Pemain');
      p.revisi += 1;
    }
    const daftar = daftarHarga_(p);
    if (daftar && p.vendor_id !== vendorLama) {
      Object.keys(daftar).forEach(function (id) { 
        const h = hargaItem_(id, p.vendor_id);
        // Biaya yang ditulis sendiri di pesanan ini tidak punya harga default, jadi angkanya dipertahankan
        if (daftar[id].d || cari_('ItemHarga', id)) daftar[id].m = h === null && (id === 'setelan' || id === 'atasan') ? hargaItem_(id + 'dewasa', p.vendor_id) : h;
      });
      p.daftar_harga = JSON.stringify(daftar); p.anak_dewasa = anakDewasaVendor_(p.vendor_id);
      hitungUlang_(p);
      const khusus = pemainDari_(p.id).filter(function (x) { return x.harga_manual === 'YA'; }).length;
      pesan = 'Vendor diganti dan harga modal disesuaikan.' + (khusus ? ' Cek lagi ' + khusus + ' pemain dengan harga khusus.' : '') + (p.cepat === 'YA' ? ' Cek juga biaya percepatannya.' : '');
    }
  }
  p.diperbarui_pada = kini_();
  simpan_('Pesanan');
  log_('ADMIN', 'PESANAN_UBAH', p.id, p.kode);
  return irisan_(p, pesan);
}
function pesananStatus_(d) {
  const p = pesananWajib_(d.id), s = String(d.status);
  if (STATUS.indexOf(s) < 0) tolak_('Status tidak dikenal.');
  if (!p.vendor_id && s !== 'BATAL' && s !== 'BARU') tolak_('Setujui pesanan dan pilih vendornya dulu.');
  if (p.vendor_id && s === 'BARU') tolak_('Pesanan yang sudah disetujui tidak bisa kembali ke Baru.');
  p.status = s; p.diperbarui_pada = kini_();
  // Tanggal vendor terisi otomatis bila masih kosong, dan tetap bisa dibetulkan
  if (s === 'PRODUKSI' && !p.tgl_masuk_vendor) p.tgl_masuk_vendor = hariIni_();
  if (s === 'SELESAI' && !p.tgl_selesai_vendor) p.tgl_selesai_vendor = hariIni_();
  simpan_('Pesanan');
  log_('ADMIN', 'STATUS', p.id, s);
  return irisan_(p, 'Status diperbarui.');
}
/** Hapus permanen, hanya untuk pesanan yang sudah dibatalkan. Berkas desainnya masuk Sampah Drive. */
function pesananHapus_(d) {
  const p = pesananWajib_(d.id);
  if (p.status !== 'BATAL') tolak_('Batalkan pesanan ini dulu sebelum dihapus.');
  ['Pemain', 'PembayaranTim', 'PembayaranVendor', 'Pengeluaran'].forEach(function (t) {
    const semua = baca_(t), sisa = semua.filter(function (x) { return x.pesanan_id !== p.id; });
    if (sisa.length !== semua.length) tulisSemua_(t, sisa);
  });
  tulisSemua_('Pesanan', baca_('Pesanan').filter(function (x) { return x.id !== p.id; }));
  [p.desain_file_id, p.kiper_file_id].filter(Boolean).forEach(function (id) {
    try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.error('Berkas desain gagal dibuang: ' + e.message); }
  });
  log_('ADMIN', 'PESANAN_HAPUS', p.id, p.kode + ' ' + p.nama_tim);
  return ok_({ hapus: p.id }, 'Pesanan dihapus.');
}
function pesananVendor_(d) {
  const p = pesananWajib_(d.id), masuk = tgl_(d.tgl_masuk_vendor), selesai = tgl_(d.tgl_selesai_vendor), nilai = Number(d.nilai_vendor) || 0;
  if (!p.vendor_id) tolak_('Pilih vendor dulu.');
  if (selesai && !masuk) tolak_('Isi tanggal masuk vendor dulu.');
  if (selesai && selesai < masuk) tolak_('Tanggal selesai tidak boleh sebelum tanggal masuk.');
  if ([0, 1, 2, 3, 4, 5].indexOf(nilai) < 0) tolak_('Nilai hasil harus 1 sampai 5.');
  p.tgl_masuk_vendor = masuk; p.tgl_selesai_vendor = selesai; p.nilai_vendor = nilai; p.diperbarui_pada = kini_();
  simpan_('Pesanan');
  log_('ADMIN', 'TANGGAL_VENDOR', p.id, (masuk || '-') + ' s.d. ' + (selesai || '-'));
  return irisan_(p, 'Pengerjaan vendor tersimpan.');
}
function pesananKunci_(d) {
  const p = pesananWajib_(d.id);
  if (d.kunci) cekUkuran_(p, pemainDari_(p.id));
  p.terkunci = d.kunci ? 'YA' : ''; p.diperbarui_pada = kini_();
  simpan_('Pesanan');
  log_('ADMIN', d.kunci ? 'KUNCI' : 'BUKA_KUNCI', p.id, p.kode);
  return irisan_(p, d.kunci ? 'Data dikunci.' : 'Kunci dibuka.');
}
function pesananGantiLink_(d) {
  const p = pesananWajib_(d.id);
  p[d.jenis === 'sublim' ? 'token_sublim' : 'token_pj'] = token_();
  simpan_('Pesanan');
  log_('ADMIN', 'GANTI_LINK', p.id, d.jenis);
  return irisan_(p, 'Link baru dibuat. Link lama tidak berlaku lagi.');
}
function pemainSimpanAdmin_(d) {
  const p = pesananWajib_(d.id);
  if (Number(d.revisi) !== p.revisi) { const r = irisan_(p); r.success = false; r.code = 'KONFLIK'; r.message = 'Data sudah diubah pihak lain.'; return r; }
  simpanPemain_(p, d.pemain, true);
  return irisan_(p);
}

// ============================================================
// ADMIN - KEUANGAN
// ============================================================
// Tiap pesanan menyimpan salinan daftar harganya sendiri di kolom daftar_harga:
// { idItem: { n: nama, d: 1 bila dasar, j: harga jual, m: harga modal } }. null = belum diisi.
// Karena itu perubahan daftar harga di Pengaturan tidak mengubah pesanan lama.
function daftarHarga_(p) { try { return p.daftar_harga ? JSON.parse(p.daftar_harga) : null; } catch (e) { return null; } }
function uangKosong_(v) { return v === '' || v === null || v === undefined ? null : uang_(v); }
function hargaItem_(item, untuk) {
  const h = baca_('HargaItem').filter(function (x) { return x.item_id === item && x.untuk === untuk; })[0];
  return h ? h.harga : null;
}
function idTambahan_(daftar, ids) {
  return (Array.isArray(ids) ? ids : []).map(String).filter(function (id, i, a) { return daftar[id] && !daftar[id].d && a.indexOf(id) === i; });
}
/**
 * Pasang harga tim dari formulir. Item yang tidak dikirim memakai harga default di Pengaturan.
 * Biaya tambahan yang ditulis sendiri hanya hidup di pesanan ini.
 */
function pasangHarga_(p, d) {
  const lama = daftarHarga_(p) || {}, masuk = d.harga || {}, daftar = {};
  baca_('ItemHarga').slice().sort(function (a, b) { return a.urutan - b.urutan; }).forEach(function (i) {
    if (i.aktif === 'YA') daftar[i.id] = { n: i.nama, d: i.jenis === 'DASAR' ? 1 : 0, j: hargaItem_(i.id, 'JUAL'), m: hargaItem_(i.id, p.vendor_id) };
  });
  Object.keys(lama).forEach(function (id) { if (!lama[id].d && !daftar[id]) daftar[id] = lama[id]; });
  Object.keys(masuk).slice(0, 60).forEach(function (id) {
    const b = masuk[id] || {}, nama = teks_(b.n, 40);
    if (!daftar[id]) { if (!nama || !/^[a-z0-9]{4,32}$/i.test(id)) return; daftar[id] = { n: nama, d: 0 }; }
    if (!daftar[id].d && nama) daftar[id].n = nama;
    daftar[id].j = uangKosong_(b.j); daftar[id].m = uangKosong_(b.m);
  });
  p.daftar_harga = JSON.stringify(daftar);
  p.tambahan = idTambahan_(daftar, d.tambahan).join(',');
  if (d.anak_dewasa !== undefined) p.anak_dewasa = ukuranAnakDewasa_(d.anak_dewasa) || '-';
  else if (!Object.keys(lama).length) p.anak_dewasa = anakDewasaVendor_(p.vendor_id);
}
/** Daftar ukuran anak yang dihargai dewasa. Di pesanan: kosong = belum pernah diatur, '-' = tidak ada. */
function ukuranAnakDewasa_(a) {
  return (Array.isArray(a) ? a : []).slice(0, 20).map(normUkuran_).filter(function (u, i, s) { return /^[A-Z0-9]{1,10}$/.test(u) && s.indexOf(u) === i; }).join(',');
}
function anakDewasaVendor_(id) { return (cari_('Vendor', id) || {}).anak_dewasa || '-'; }
/** Full set atau jersey only, anak atau dewasa. Pesanan lama hanya mengenal setelan dan atasan. */
function idDasar_(p, daftar, x) {
  const anak = x.kelompok === 'ANAK' && String(p.anak_dewasa || '').split(',').indexOf(normUkuran_(x.ukuran) || '?') < 0;
  const jenis = x.setelan === 'YA' ? 'setelan' : 'atasan', id = jenis + (anak ? 'anak' : 'dewasa');
  return daftar[id] ? id : jenis;
}
function hitungHarga_(p, daftar, x) {
  if (x.harga_manual === 'YA') return;
  const khusus = x.tambahan_khusus || '', ids = khusus === 'TANPA' ? '' : khusus || p.tambahan || '';
  x.harga_jual = 0; x.harga_modal = 0;
  [idDasar_(p, daftar, x)].concat(ids.split(',')).forEach(function (id) {
    if (daftar[id]) { x.harga_jual += daftar[id].j || 0; x.harga_modal += daftar[id].m || 0; }
  });
}
function hitungUlang_(p) {
  const daftar = daftarHarga_(p);
  if (!daftar) return;
  pemainDari_(p.id).forEach(function (x) { hitungHarga_(p, daftar, x); });
  simpan_('Pemain');
}
function hargaSimpan_(d) {
  const p = pesananWajib_(d.id);
  if (!p.vendor_id) tolak_('Setujui pesanan dan pilih vendornya dulu.');
  if (!daftarHarga_(p)) {
    // Pesanan sebelum ada daftar harga: harga pemain yang pernah diubah sendiri tetap dipertahankan
    pemainDari_(p.id).forEach(function (x) { if (x.harga_jual !== p.harga_jual_default || x.harga_modal !== p.harga_modal_default) x.harga_manual = 'YA'; });
  }
  pasangHarga_(p, d);
  hitungUlang_(p);
  p.diperbarui_pada = kini_();
  simpan_('Pesanan');
  log_('ADMIN', 'HARGA_TIM', p.id, p.kode);
  return irisan_(p, 'Harga tim tersimpan.');
}
function hargaPemainSimpan_(d) {
  const x = cari_('Pemain', String(d.pemain_id)) || tolak_('Pemain tidak ditemukan. Muat ulang data.');
  const p = pesananWajib_(x.pesanan_id), daftar = daftarHarga_(p);
  if (d.mode === 'MANUAL') {
    const j = uangKosong_(d.harga_jual), m = uangKosong_(d.harga_modal);
    if (j === null || m === null) tolak_('Isi harga jual dan harga modal. Tulis 0 kalau memang gratis.');
    x.harga_manual = 'YA'; x.harga_jual = j; x.harga_modal = m;
  } else {
    if (!daftar) tolak_('Simpan harga tim dulu di tab Harga.');
    x.harga_manual = '';
    x.tambahan_khusus = d.mode === 'BEDA' ? idTambahan_(daftar, d.tambahan).join(',') || 'TANPA' : '';
    hitungHarga_(p, daftar, x);
  }
  simpan_('Pemain');
  log_('ADMIN', 'HARGA_PEMAIN', p.id, x.nama_pemesan || x.nama_punggung);
  return irisan_(p, 'Harga pemain tersimpan.');
}
/** Biaya percepatan dicatat per pesanan, terpisah dari harga jersey. Kosong = belum tahu, 0 = gratis. */
function hargaCepat_(d) {
  const p = pesananWajib_(d.id), teks = function (v) { const n = uangKosong_(v); return n === null ? '' : String(n); };
  if (!p.vendor_id) tolak_('Setujui pesanan dan pilih vendornya dulu.');
  p.cepat = d.cepat ? 'YA' : '';
  p.cepat_per = d.cepat ? (d.per === 'JERSEY' ? 'JERSEY' : 'PESANAN') : '';
  p.cepat_jual = d.cepat ? teks(d.jual) : ''; p.cepat_modal = d.cepat ? teks(d.modal) : '';
  p.diperbarui_pada = kini_();
  simpan_('Pesanan');
  log_('ADMIN', 'PERCEPATAN', p.id, d.cepat ? 'tim ' + (p.cepat_jual || '-') + ', vendor ' + (p.cepat_modal || '-') : 'dihapus');
  return irisan_(p, d.cepat ? 'Biaya percepatan tersimpan.' : 'Percepatan dihapus.');
}
function hargaDaftar_(d) {
  const items = baca_('ItemHarga'), vendor = baca_('Vendor').map(function (v) { return v.id; }), nama = {};
  const harga = {};
  baca_('HargaItem').forEach(function (h) { harga[h.item_id + '|' + h.untuk] = h; });
  if (!Array.isArray(d.baris) || d.baris.length > 60) tolak_('Daftar harga tidak terbaca.');
  d.baris.forEach(function (b) {
    const id = String(b.id || '');
    if (!/^[a-z0-9]{4,32}$/i.test(id)) tolak_('Daftar harga tidak terbaca. Muat ulang halaman.');
    let x = items.filter(function (i) { return i.id === id; })[0];
    if (!x) { x = { id: id, jenis: 'TAMBAHAN', urutan: items.reduce(function (m, i) { return Math.max(m, i.urutan); }, 0) + 1 }; items.push(x); }
    x.nama = teks_(b.nama, 40) || tolak_('Nama tambahan wajib diisi.');
    x.aktif = x.jenis === 'DASAR' || b.aktif ? 'YA' : '';
    ['JUAL'].concat(vendor).forEach(function (u) {
      if (!b.harga || b.harga[u] === undefined) return;
      const n = uangKosong_(b.harga[u]);
      if (n === null) delete harga[id + '|' + u]; else harga[id + '|' + u] = { item_id: id, untuk: u, harga: n };
    });
  });
  items.forEach(function (x) { const n = x.nama.toLowerCase(); if (nama[n]) tolak_('Nama "' + x.nama + '" tertulis dua kali.'); nama[n] = 1; });
  if (d.anak_dewasa) {
    baca_('Vendor').forEach(function (v) { if (d.anak_dewasa[v.id]) v.anak_dewasa = ukuranAnakDewasa_(d.anak_dewasa[v.id]); });
    simpan_('Vendor');
  }
  simpan_('ItemHarga');
  tulisSemua_('HargaItem', Object.keys(harga).map(function (k) { return harga[k]; }));
  log_('ADMIN', 'DAFTAR_HARGA', '', items.length + ' item');
  return adminBoot_();
}
function sisaTim_(p) {
  const pemain = pemainDari_(p.id), cepat = p.cepat === 'YA' ? (Number(p.cepat_jual) || 0) * (p.cepat_per === 'JERSEY' ? pemain.length : 1) : 0;
  const total = pemain.reduce(function (a, x) { return a + x.harga_jual; }, cepat);
  return total - baca_('PembayaranTim').reduce(function (a, b) { return b.pesanan_id === p.id && b.batal !== 'YA' ? a + b.jumlah : a; }, 0);
}
function lunasSet_(d) {
  const x = cari_('Pemain', String(d.pemain_id)) || tolak_('Pemain tidak ditemukan. Muat ulang data.');
  const p = pesananWajib_(x.pesanan_id);
  if (d.lunas) {
    if (x.lunas === 'YA') return irisan_(p);
    const jumlah = uang_(d.jumlah);
    x.lunas = 'YA'; x.metode_lunas = metode_(d.metode); x.tgl_lunas = tgl_(d.tanggal) || hariIni_();
    if (jumlah) {
      tambah_('PembayaranTim', { id: id_(), pesanan_id: p.id, pemain_id: x.id, jenis: 'PELUNASAN', tanggal: x.tgl_lunas, jumlah: jumlah, metode: x.metode_lunas,
        catatan: x.nama_pemesan || x.nama_punggung, batal: '' });
    }
  } else {
    x.lunas = ''; x.metode_lunas = ''; x.tgl_lunas = '';
    baca_('PembayaranTim').forEach(function (b) { if (b.pemain_id === x.id) b.batal = 'YA'; });
    simpan_('PembayaranTim');
  }
  simpan_('Pemain');
  log_('ADMIN', d.lunas ? 'LUNAS' : 'BATAL_LUNAS', p.id, x.nama_pemesan || x.nama_punggung);
  return irisan_(p, d.lunas ? 'Ditandai lunas.' : 'Centang lunas dibatalkan.');
}
/** Banyak centang dalam sekali simpan. Uang tiap orang = harganya, dibatasi sisa tagihan supaya DP tidak terhitung dua kali. */
function lunasBanyak_(d) {
  const p = pesananWajib_(d.id), pemain = {}, m = metode_(d.metode), t = tgl_(d.tanggal) || hariIni_(), batal = {}, tim = [];
  pemainDari_(p.id).forEach(function (x) { pemain[x.id] = x; });
  const ambil = function (daftar) {
    return (Array.isArray(daftar) ? daftar : []).map(function (i) { return pemain[String(i)] || tolak_('Ada pemain yang sudah tidak ada di daftar. Muat ulang data.'); });
  };
  const masuk = ambil(d.bayar), keluar = ambil(d.batal);
  if (!masuk.length && !keluar.length) tolak_('Belum ada yang dicentang.');
  keluar.forEach(function (x) { x.lunas = ''; x.metode_lunas = ''; x.tgl_lunas = ''; batal[x.id] = 1; });
  baca_('PembayaranTim').forEach(function (b) { if (batal[b.pemain_id]) b.batal = 'YA'; });
  let sisa = sisaTim_(p);
  masuk.forEach(function (x) {
    if (x.lunas === 'YA') return;
    x.lunas = 'YA'; x.metode_lunas = m; x.tgl_lunas = t;
    const jumlah = Math.max(0, Math.min(x.harga_jual, sisa)); sisa -= jumlah;
    if (jumlah) tim.push({ id: id_(), pesanan_id: p.id, pemain_id: x.id, jenis: 'PELUNASAN', tanggal: t, jumlah: jumlah, metode: m, catatan: x.nama_pemesan || x.nama_punggung, batal: '' });
  });
  if (tim.length || keluar.length) tulisSemua_('PembayaranTim', baca_('PembayaranTim').concat(tim));
  simpan_('Pemain');
  log_('ADMIN', 'LUNAS_BANYAK', p.id, masuk.length + ' bayar, ' + keluar.length + ' batal');
  return irisan_(p, 'Pembayaran disimpan.');
}
function lunasSemua_(d) {
  const p = pesananWajib_(d.id), daftar = pemainDari_(p.id), sisa = sisaTim_(p), m = metode_(d.metode), t = tgl_(d.tanggal) || hariIni_();
  if (!daftar.length) tolak_('Daftar pemain masih kosong.');
  daftar.forEach(function (x) { if (x.lunas !== 'YA') { x.lunas = 'YA'; x.metode_lunas = m; x.tgl_lunas = t; } });
  if (sisa > 0) tambah_('PembayaranTim', { id: id_(), pesanan_id: p.id, pemain_id: '', jenis: 'PELUNASAN', tanggal: t, jumlah: sisa, metode: m, catatan: 'Lunas semua', batal: '' });
  simpan_('Pemain');
  log_('ADMIN', 'LUNAS_SEMUA', p.id, 'Rp' + Math.max(sisa, 0));
  return irisan_(p, 'Semua pemain ditandai lunas.');
}
function bayarTim_(d) {
  const p = pesananWajib_(d.id), jumlah = uang_(d.jumlah) || tolak_('Jumlah pembayaran wajib diisi.');
  tambah_('PembayaranTim', { id: id_(), pesanan_id: p.id, pemain_id: '', jenis: d.jenis === 'PELUNASAN' ? 'PELUNASAN' : 'DP', tanggal: tgl_(d.tanggal) || hariIni_(), jumlah: jumlah,
    metode: metode_(d.metode), catatan: teks_(d.catatan, 120), batal: '' });
  log_('ADMIN', 'BAYAR_TIM', p.id, 'Rp' + jumlah);
  return irisan_(p, 'Pembayaran dicatat.');
}
function bayarVendor_(d) {
  const p = pesananWajib_(d.id), jumlah = uang_(d.jumlah) || tolak_('Jumlah pembayaran wajib diisi.');
  if (!p.vendor_id) tolak_('Vendor belum dipilih.');
  tambah_('PembayaranVendor', { id: id_(), pesanan_id: p.id, vendor_id: p.vendor_id, tanggal: tgl_(d.tanggal) || hariIni_(), jumlah: jumlah, metode: metode_(d.metode), catatan: teks_(d.catatan, 120), batal: '' });
  log_('ADMIN', 'BAYAR_VENDOR', p.id, 'Rp' + jumlah);
  return irisan_(p, 'Pembayaran vendor dicatat.');
}
function bayarBatal_(d) {
  const tabel = d.jenis === 'vendor' ? 'PembayaranVendor' : 'PembayaranTim';
  const b = cari_(tabel, String(d.bayar_id)) || tolak_('Catatan pembayaran tidak ditemukan.');
  b.batal = 'YA';
  if (b.pemain_id) {
    const x = cari_('Pemain', b.pemain_id);
    if (x) { x.lunas = ''; x.metode_lunas = ''; x.tgl_lunas = ''; simpan_('Pemain'); }
  }
  simpan_(tabel);
  log_('ADMIN', 'BATAL_BAYAR', b.pesanan_id, 'Rp' + b.jumlah);
  return irisan_(pesananWajib_(b.pesanan_id), 'Pembayaran dibatalkan.');
}
/** Pengeluaran di luar tagihan vendor, misalnya ongkir atau komisi PJ. ID dari halaman, jadi kiriman ulang tidak tercatat dua kali. */
function keluarSimpan_(d) {
  const id = String(d.keluar_id || ''), jumlah = uang_(d.jumlah) || tolak_('Jumlah pengeluaran wajib diisi.');
  if (!/^[a-z0-9]{8,32}$/i.test(id)) tolak_('Pengeluaran tidak terbaca. Muat ulang halaman.');
  const pesananId = d.pesanan_id ? pesananWajib_(d.pesanan_id).id : '';
  let x = cari_('Pengeluaran', id);
  if (x && x.batal === 'YA') tolak_('Pengeluaran ini sudah dihapus.');
  if (!x) { x = { id: id, batal: '' }; baca_('Pengeluaran').push(x); }
  x.pesanan_id = pesananId; x.kategori = teks_(d.kategori, 40) || tolak_('Nama pengeluaran wajib diisi.');
  x.tanggal = tgl_(d.tanggal) || hariIni_(); x.jumlah = jumlah; x.metode = metode_(d.metode); x.catatan = teks_(d.catatan, 120);
  simpan_('Pengeluaran');
  log_('ADMIN', 'PENGELUARAN', pesananId, x.kategori + ' Rp' + jumlah);
  return ok_({ keluar: x }, 'Pengeluaran dicatat.');
}
function keluarHapus_(d) {
  const x = cari_('Pengeluaran', String(d.keluar_id)) || tolak_('Pengeluaran tidak ditemukan.');
  x.batal = 'YA'; simpan_('Pengeluaran');
  log_('ADMIN', 'HAPUS_PENGELUARAN', x.pesanan_id, x.kategori + ' Rp' + x.jumlah);
  return ok_({ keluar: x }, 'Pengeluaran dihapus.');
}
/** Uang yang diambil pemilik atau ditambahkan ke kas. Tidak memengaruhi keuntungan. */
function saldoSimpan_(d) {
  const id = String(d.saldo_id || ''), jumlah = uang_(d.jumlah) || tolak_('Jumlah wajib diisi.');
  if (!/^[a-z0-9]{8,32}$/i.test(id) || ['TARIK', 'TAMBAH'].indexOf(d.jenis) < 0) tolak_('Catatan saldo tidak terbaca. Muat ulang halaman.');
  let x = cari_('Saldo', id);
  if (x && x.batal === 'YA') tolak_('Catatan saldo ini sudah dihapus.');
  if (!x) { x = { id: id, batal: '' }; baca_('Saldo').push(x); }
  x.jenis = d.jenis; x.tanggal = tgl_(d.tanggal) || hariIni_(); x.jumlah = jumlah; x.metode = metode_(d.metode); x.catatan = teks_(d.catatan, 120);
  simpan_('Saldo');
  log_('ADMIN', 'SALDO_' + x.jenis, '', 'Rp' + jumlah);
  return ok_({ saldo: x }, 'Saldo diperbarui.');
}
function saldoHapus_(d) {
  const x = cari_('Saldo', String(d.saldo_id)) || tolak_('Catatan saldo tidak ditemukan.');
  x.batal = 'YA'; simpan_('Saldo');
  log_('ADMIN', 'HAPUS_SALDO', '', x.jenis + ' Rp' + x.jumlah);
  return ok_({ saldo: x }, 'Catatan saldo dihapus.');
}

// ============================================================
// ADMIN - PENGATURAN
// ============================================================
function masterSimpan_(d) {
  const izin = { Vendor: ['nama', 'size_chart_id', 'aktif'], Katalog: ['nama', 'urutan', 'aktif'] };
  const kolom = izin[d.tabel] || tolak_('Tabel tidak dikenal.'), masuk = d.baris || {};
  let x = masuk.id ? cari_(d.tabel, String(masuk.id)) : null;
  if (masuk.id && !x) tolak_('Data tidak ditemukan.');
  if (!x) {
    if (d.tabel === 'Katalog') tolak_('Unggah gambar untuk menambah katalog.');
    x = { id: id_(), aktif: 'YA' };
    baca_(d.tabel).push(x);
  }
  kolom.forEach(function (k) {
    if (masuk[k] === undefined) return;
    if (k === 'aktif') x[k] = masuk[k] === 'YA' ? 'YA' : '';
    else if (k === 'urutan') x[k] = Number(masuk[k]) || 0;
    else x[k] = teks_(masuk[k], 80);
  });
  if (!x.nama) tolak_('Nama wajib diisi.');
  if (d.tabel === 'Vendor' && !cari_('SizeChart', x.size_chart_id)) tolak_('Pilih panduan ukuran untuk vendor ini.');
  simpan_(d.tabel);
  return adminBoot_();
}
function chartSimpan_(d) {
  let s = d.id ? cari_('SizeChart', String(d.id)) : null;
  if (d.id && !s) tolak_('Panduan ukuran tidak ditemukan.');
  const nama = teks_(d.nama, 60) || tolak_('Nama panduan ukuran wajib diisi.');
  if (!s) { s = { id: id_() }; baca_('SizeChart').push(s); }
  s.nama = nama; s.toleransi = teks_(d.toleransi, 60);
  const ada = {}, detail = (d.detail || []).slice(0, 60).map(function (x, i) {
    return { size_chart_id: s.id, kelompok: x.kelompok === 'ANAK' ? 'ANAK' : 'DEWASA', ukuran: teks_(x.ukuran, 10).toUpperCase(), lebar: Number(x.lebar) || 0, panjang: Number(x.panjang) || 0, usia: teks_(x.usia, 20), urutan: i + 1 };
  }).filter(function (x) { return x.ukuran; });
  if (!detail.length) tolak_('Isi minimal satu ukuran.');
  detail.forEach(function (x) { const k = x.kelompok + normUkuran_(x.ukuran); if (ada[k]) tolak_('Ukuran ' + x.ukuran + ' tertulis dua kali.'); ada[k] = 1; });
  tulisSemua_('SizeChartDetail', baca_('SizeChartDetail').filter(function (x) { return x.size_chart_id !== s.id; }).concat(detail));
  simpan_('SizeChart');
  return adminBoot_();
}
function katalogUnggah_(d) {
  const nama = teks_(d.nama, 80) || 'Desain HLPRO';
  const f = simpanFile_(d.file || {}, 'FOLDER_KATALOG', nama, false);
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const urut = baca_('Katalog').reduce(function (m, k) { return Math.max(m, k.urutan); }, 0) + 1;
  tambah_('Katalog', { id: id_(), nama: nama, file_id: f.getId(), urutan: urut, aktif: 'YA' });
  return adminBoot_();
}
function setelanSimpan_(d) {
  const e = teks_(d.email, 120);
  if (e && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(e)) tolak_('Alamat email belum benar.');
  setProp_('EMAIL_ADMIN', e);
  return ok_({ email: e }, 'Pengaturan tersimpan.');
}

// ============================================================
// SETUP - jalankan sekali dari editor. Aman bila terjalankan lagi.
// ============================================================
function setupAppEnvironment() {
  let root;
  if (prop_('ROOT_FOLDER_ID')) root = DriveApp.getFolderById(prop_('ROOT_FOLDER_ID'));
  else { root = DriveApp.createFolder(APP_NAME); setProp_('ROOT_FOLDER_ID', root.getId()); }
  [['FOLDER_KATALOG', 'Katalog'], ['FOLDER_DESAIN', 'Desain Pemesan']].forEach(function (f) { if (!prop_(f[0])) setProp_(f[0], root.createFolder(f[1]).getId()); });

  if (!prop_('SPREADSHEET_ID')) {
    const s = SpreadsheetApp.create('HLPRO_DB');
    DriveApp.getFileById(s.getId()).moveTo(root);
    setProp_('SPREADSHEET_ID', s.getId());
  }
  _SS = null; _MEMO = {};
  const ss = ss_();
  ['Sheet1', 'Sheet 1'].forEach(function (n) { const s = ss.getSheetByName(n); if (s && ss.getSheets().length > 1) ss.deleteSheet(s); });
  isiAwal_();

  if (!prop_('SESSION_SECRET')) setProp_('SESSION_SECRET', acak_(64));
  if (!prop_('EMAIL_ADMIN')) setProp_('EMAIL_ADMIN', Session.getEffectiveUser().getEmail());
  if (!prop_('ADMIN_HASH')) resetSandiAdmin();
  Logger.log('SELESAI. Spreadsheet: ' + ss.getUrl());
  Logger.log('Berikutnya: Deploy > New deployment > Web app (Execute as: Me, akses: Anyone).');
}

/** Lupa kata sandi? Jalankan fungsi ini dari editor, lalu lihat Execution log. */
function resetSandiAdmin() {
  let s;
  do { s = acak_(14); } while (!/\d/.test(s) || !/[A-Za-z]/.test(s));
  pasangSandi_(s);
  setProp_('SANDI_AWAL', '1');
  setProp_('KUNCI_SAMPAI', '0');
  setProp_('SESSION_SECRET', acak_(64));
  Logger.log('KATA SANDI ADMIN (catat, lalu ganti setelah masuk): ' + s);
}

function isiAwal_() {
  if (baca_('SizeChart').length) return;
  const D = 'DEWASA', A = 'ANAK';
  const chart = [
    ['chartxraparel', 'XR Aparel', '1-3 cm', [[D, 'XS', 47, 64], [D, 'S', 49, 66], [D, 'M', 51, 68], [D, 'L', 53, 70], [D, 'XL', 55, 72], [D, 'XXL', 57, 74],
      [A, 'XS', 36, 46, '2-3 th'], [A, 'S', 38, 48, '4-5 th'], [A, 'M', 40, 50, '6-7 th'], [A, 'L', 42, 52, '8-9 th'], [A, 'XL', 44, 54, '10-11 th'], [A, 'XXL', 46, 56, '12-13 th']]],
    ['chartlosco', 'Losco', '', [[D, 'XS', 46, 66], [D, 'S', 48, 68], [D, 'M', 50, 70], [D, 'L', 52, 72], [D, 'XL', 54, 74], [D, '2XL', 56, 76], [D, '3XL', 58, 78], [D, '4XL', 60, 80],
      [A, 'S', 36, 50], [A, 'M', 38, 52], [A, 'L', 41, 55], [A, 'XL', 44, 58]]]
  ];
  const detail = [];
  chart.forEach(function (c) { c[3].forEach(function (x, i) { detail.push({ size_chart_id: c[0], kelompok: x[0], ukuran: x[1], lebar: x[2], panjang: x[3], usia: x[4] || '', urutan: i + 1 }); }); });
  tulisSemua_('SizeChartDetail', detail);
  tulisSemua_('Vendor', [{ id: 'vendorxraparel', nama: 'XR Aparel', size_chart_id: 'chartxraparel', aktif: 'YA' }, { id: 'vendorlosco', nama: 'Losco', size_chart_id: 'chartlosco', aktif: 'YA' }]);
  tulisSemua_('SizeChart', chart.map(function (c) { return { id: c[0], nama: c[1], toleransi: c[2] }; }));
}
