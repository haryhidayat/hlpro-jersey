// Jalankan: node --test
const { test } = require('node:test'), assert = require('node:assert'), buat = require('./gas-tiruan');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64').toString('base64');
const TIM = { nama_tim: 'Garuda FC', pj_nama: 'Budi', pj_wa: '0812-3456-7890', file: { mime: 'image/png', b64: PNG } };
function siap() {
  const g = buat(); g.jalankan('setupAppEnvironment()');
  const sandi = g.log.find(l => l.startsWith('KATA SANDI')).split(': ')[1], token = g.api('auth.masuk', { sandi }).data.token;
  const adm = (a, d) => g.api(a, d, token), boot = () => adm('admin.boot').data, kat = boot().kategori[0].id;
  const setuju = (id, v = 'vendorxraparel', jual = 200000, modal = 150000) => adm('pesanan.setujui', { id, vendor_id: v, kategori_harga_id: kat, harga_jual: jual, harga_modal: modal });
  const pesan = (x = {}) => { const r = g.api('publik.pesan', { ...TIM, nonce: 'n'.repeat(20) + Math.random().toString(36).slice(2, 10), ...x }); assert.ok(r.success, r.message); return boot().pesanan.find(p => p.kode === r.data.kode); };
  return { g, sandi, token, adm, boot, kat, setuju, pesan };
}
const orang = (n, x = {}) => ({ id: 'pemain' + String(n).padStart(4, '0'), nama_pemesan: 'Orang ' + n, nama_punggung: 'P' + n, nomor_punggung: '0' + n, kelompok: 'DEWASA', ukuran: 'L', setelan: true, keterangan: '', ...x });

test('setup aman dijalankan dua kali', () => { const { g, sandi } = siap(), h = { ...g.props }; g.jalankan('setupAppEnvironment()'); assert.equal(g.props.ADMIN_HASH, h.ADMIN_HASH); assert.equal(g.props.SPREADSHEET_ID, h.SPREADSHEET_ID); assert.ok(g.api('auth.masuk', { sandi }).success); });
test('semua rute admin menolak tanpa sesi', () => { const { g } = siap(); const rute = JSON.parse(g.jalankan('JSON.stringify(Object.keys(RUTE).filter(k=>RUTE[k].admin))')); assert.ok(rute.length > 15); for (const r of rute) for (const t of [undefined, 'admin.9999999999999.x.y']) assert.equal(g.api(r, {}, t).code, 'AUTH', r); const buka = JSON.parse(g.jalankan('JSON.stringify(Object.keys(RUTE).filter(k=>!RUTE[k].admin))')); assert.deepEqual(buka.sort(), ['auth.masuk', 'desain.unduh', 'pj.ambil', 'pj.simpan', 'publik.pesan', 'sublim.ambil']); });
test('login terkunci setelah lima kali salah', () => { const { g, sandi } = siap(); for (let i = 0; i < 5; i++) assert.ok(!g.api('auth.masuk', { sandi: 'salah' }).success); assert.match(g.api('auth.masuk', { sandi }).message, /Terlalu banyak/); });
test('ganti sandi mengakhiri sesi lama', () => { const { g, sandi, token } = siap(); const r = g.api('auth.gantiSandi', { lama: sandi, baru: 'jerseymerah2027' }, token); assert.ok(r.success); assert.equal(g.api('admin.boot', {}, token).code, 'AUTH'); assert.ok(g.api('admin.boot', {}, r.data.token).success); });
test('pesanan publik tersimpan sekali dan mengirim email', () => { const { g, boot } = siap(), d = { ...TIM, nama_tim: '<b>Tim</b>', nonce: 'abcdefghij1234567890' }; const a = g.api('publik.pesan', d), b = g.api('publik.pesan', d); assert.equal(a.data.kode, b.data.kode); assert.equal(boot().pesanan.length, 1); assert.equal(g.email.length, 1); assert.ok(!g.email[0].htmlBody.includes('<b>Tim')); assert.ok(!Object.values(g.berkas).some(f => f.publik), 'desain pemesan tidak boleh publik'); });
test('email gagal tidak membatalkan pesanan; berkas palsu ditolak', () => { const { g, pesan, boot } = siap(); g.email.push = () => { throw new Error('kuota'); }; pesan(); assert.equal(boot().pesanan.length, 1); const r = g.api('publik.pesan', { ...TIM, nonce: 'x'.repeat(20), file: { mime: 'image/png', b64: Buffer.from('<script>').toString('base64') } }); assert.ok(!r.success); });
test('link PJ baru aktif setelah disetujui', () => { const { g, pesan, setuju } = siap(), p = pesan(); assert.match(g.api('pj.ambil', { t: p.token_pj }).message, /menunggu persetujuan/); assert.ok(setuju(p.id).success); assert.ok(g.api('pj.ambil', { t: p.token_pj }).success); assert.equal(g.api('pj.ambil', { t: p.token_sublim }).code, 'LINK'); assert.equal(g.api('sublim.ambil', { t: p.token_pj }).code, 'LINK'); assert.equal(g.api('pj.ambil', { t: '' }).code, 'LINK'); });
test('nomor 07 dan isian rumus tetap teks; harga dari PJ diabaikan', () => { const { g, pesan, setuju, boot } = siap(), p = pesan(); setuju(p.id); const r = g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(7, { nama_pemesan: '=1+1', harga_jual: 1, lunas: 'YA' })] }); assert.ok(r.success, r.message); const x = boot().pemain[0]; assert.equal(x.nomor_punggung, '07'); assert.equal(x.nama_pemesan, '=1+1'); assert.equal(x.harga_jual, 200000); assert.equal(x.lunas, ''); });
test('balasan PJ dan sublim tidak memuat data terlarang', () => {
  const { g, adm, pesan, setuju } = siap(), p = pesan({ catatan: 'rahasia-catatan' }); setuju(p.id, 'vendorxraparel', 217000, 143000); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1)] }); adm('lunas.semua', { id: p.id, metode: 'TF' });
  const pj = JSON.stringify(g.api('pj.ambil', { t: p.token_pj })), sb = JSON.stringify(g.api('sublim.ambil', { t: p.token_sublim }));
  for (const s of ['217000', '143000', 'harga', 'XR Aparel', 'vendor', 'metode', 'token', p.token_sublim]) assert.ok(!pj.includes(s), 'PJ memuat ' + s);
  for (const s of ['217000', '143000', 'harga', 'XR Aparel', 'vendor', 'lunas', 'token', 'Budi', '081234567890', 'rahasia-catatan', 'pj_']) assert.ok(!sb.includes(s), 'Sublim memuat ' + s);
  assert.match(pj, /"lunas":true/);
});
test('kunci data: PJ ditolak, ukuran salah menolak kunci', () => { const { g, adm, pesan, setuju } = siap(), p = pesan(); setuju(p.id); assert.ok(!adm('pesanan.kunci', { id: p.id, kunci: true }).success); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1, { ukuran: '4XL' })] }); assert.match(adm('pesanan.kunci', { id: p.id, kunci: true }).message, /baris 1/); g.api('pj.simpan', { t: p.token_pj, revisi: 2, pemain: [orang(1, { ukuran: '2XL' })] }); const r = adm('pesanan.kunci', { id: p.id, kunci: true }); assert.ok(r.success, r.message); assert.equal(r.data.pemain[0].ukuran, 'XXL'); assert.equal(g.api('pj.simpan', { t: p.token_pj, revisi: 3, pemain: [] }).code, 'KUNCI'); assert.equal(g.api('pj.ambil', { t: p.token_pj }).data.pemain.length, 1); });
test('perubahan bersamaan terdeteksi, dan tim lain tidak tersentuh', () => { const { g, pesan, setuju, boot } = siap(), a = pesan(), b = pesan(); setuju(a.id); setuju(b.id); g.api('pj.simpan', { t: a.token_pj, revisi: 1, pemain: [orang(1), orang(2), orang(3)] }); g.api('pj.simpan', { t: b.token_pj, revisi: 1, pemain: [orang(1, { nama_pemesan: 'Tim B' })] }); const r = g.api('pj.simpan', { t: a.token_pj, revisi: 1, pemain: [] }); assert.equal(r.code, 'KONFLIK'); assert.equal(r.data.pemain.length, 3); g.api('pj.simpan', { t: a.token_pj, revisi: 2, pemain: [orang(2)] }); const pm = boot().pemain; assert.deepEqual(pm.map(x => x.nama_pemesan).sort(), ['Orang 2', 'Tim B']); });
test('DP lalu lunas semua tidak terhitung dua kali; vendor dan pembatalan benar', () => {
  const { g, adm, pesan, setuju } = siap(), p = pesan(); setuju(p.id); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: Array.from({ length: 10 }, (_, i) => orang(i + 1)) });
  const masuk = r => r.data.bayarTim.filter(b => b.batal !== 'YA').reduce((a, b) => a + b.jumlah, 0);
  adm('bayar.tim', { id: p.id, jumlah: 500000, jenis: 'DP', metode: 'CASH' });
  let r = adm('lunas.set', { pemain_id: 'pemain0001', lunas: true, jumlah: 200000, metode: 'TF' }); assert.equal(masuk(r), 700000);
  assert.equal(g.api('pj.simpan', { t: p.token_pj, revisi: 2, pemain: [orang(2)] }).code, 'LUNAS');
  r = adm('lunas.set', { pemain_id: 'pemain0001', lunas: false }); assert.equal(masuk(r), 500000); assert.equal(r.data.pemain[0].lunas, '');
  r = adm('lunas.semua', { id: p.id, metode: 'TF' }); assert.equal(masuk(r), 2000000); assert.ok(r.data.pemain.every(x => x.lunas === 'YA'));
  r = adm('bayar.vendor', { id: p.id, jumlah: 1000000 }); assert.equal(r.data.pemain.reduce((a, x) => a + x.harga_modal, 0) - r.data.bayarVendor[0].jumlah, 500000);
  assert.match(adm('pesanan.ubah', { ...TIM, file: undefined, id: p.id, vendor_id: 'vendorlosco' }).message, /tidak bisa diganti/);
});
test('ganti vendor menyesuaikan nama ukuran', () => { const { g, adm, kat, pesan, setuju } = siap(), p = pesan(); setuju(p.id); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1, { ukuran: 'XXL' })] }); const r = adm('pesanan.ubah', { ...TIM, file: undefined, id: p.id, vendor_id: 'vendorlosco', kategori_harga_id: kat, harga_jual: 1, harga_modal: 1 }); assert.ok(r.success, r.message); assert.equal(r.data.pemain[0].ukuran, '2XL'); assert.ok(g.api('pj.ambil', { t: p.token_pj }).data.chart.some(c => c.ukuran === '4XL')); });
test('ganti link mematikan link lama; pesanan batal menutup link', () => { const { g, adm, pesan, setuju } = siap(), p = pesan(); setuju(p.id); const r = adm('pesanan.gantiLink', { id: p.id, jenis: 'pj' }); assert.equal(g.api('pj.ambil', { t: p.token_pj }).code, 'LINK'); assert.ok(g.api('pj.ambil', { t: r.data.pesanan.token_pj }).success); adm('pesanan.status', { id: p.id, status: 'BATAL' }); assert.match(g.api('pj.ambil', { t: r.data.pesanan.token_pj }).message, /dibatalkan/); });
test('katalog, kategori, dan panduan ukuran', () => { const { g, adm } = siap(); let r = adm('katalog.unggah', { nama: 'Merah', file: { mime: 'image/png', b64: PNG } }); assert.ok(r.success, r.message); r = adm('master.simpan', { tabel: 'Katalog', baris: { id: r.data.katalog[0].id, aktif: '' } }); assert.equal(r.data.katalog[0].aktif, ''); assert.ok(!adm('master.simpan', { tabel: 'Log', baris: {} }).success); assert.ok(!adm('chart.simpan', { nama: 'A', detail: [{ ukuran: 'XXL' }, { ukuran: '2XL' }] }).success); });
test('lebih dari 1000 baris pemain tetap tersimpan', () => { const { g, pesan, setuju, boot } = siap(); for (let t = 0; t < 4; t++) { const p = pesan(); setuju(p.id); const r = g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: Array.from({ length: 300 }, (_, i) => orang(t * 300 + i)) }); assert.ok(r.success, r.message); } assert.equal(boot().pemain.length, 1200); });
test('pesanan tanpa desain diterima', () => { const { pesan } = siap(); assert.equal(pesan({ file: undefined }).desain_sumber, ''); });
test('tanggal vendor terisi otomatis, bisa dibetulkan, dan divalidasi', () => {
  const { g, adm, pesan, setuju } = siap(), p = pesan(), isi = (a, b, n) => adm('pesanan.vendor', { id: p.id, tgl_masuk_vendor: a, tgl_selesai_vendor: b, nilai_vendor: n }); setuju(p.id);
  let r = adm('pesanan.status', { id: p.id, status: 'PRODUKSI' }); assert.match(r.data.pesanan.tgl_masuk_vendor, /^\d{4}-/); assert.equal(r.data.pesanan.tgl_selesai_vendor, '');
  r = isi('2026-12-01', '2026-12-09', 4); assert.ok(r.success, r.message); assert.equal(r.data.pesanan.nilai_vendor, 4);
  r = adm('pesanan.status', { id: p.id, status: 'SELESAI' }); assert.equal(r.data.pesanan.tgl_selesai_vendor, '2026-12-09');
  assert.ok(!isi('2026-12-09', '2026-12-01', 4).success); assert.ok(!isi('', '2026-12-01', 4).success); assert.ok(!isi('2026-12-01', '', 9).success);
  assert.ok(!JSON.stringify([g.api('pj.ambil', { t: p.token_pj }), g.api('sublim.ambil', { t: p.token_sublim })]).includes('2026-12-09'));
});
test('spreadsheet versi lama ditambah kolom tanpa mengubah data', () => {
  const { g, pesan, boot } = siap(), p = pesan(), sh = g.buku.ss1.getSheetByName('Pesanan');
  sh.d.forEach(b => b.splice(24)); sh.f.forEach(b => b.splice(24)); sh.kolom = 26; sh.d[1][5] = '2027-02-01'; delete g.props.SKEMA_VERSI;
  const q = boot().pesanan[0]; assert.equal(q.kode, p.kode); assert.equal(q.dibuat_pada, p.dibuat_pada); assert.equal(q.tgl_masuk_vendor, ''); assert.equal(sh.kolom, 27); assert.equal(sh.d[0][26], 'nilai_vendor');
  assert.ok(pesan().kode !== p.kode); assert.equal(boot().pesanan[0].tgl_dipakai, '2027-02-01');
});
