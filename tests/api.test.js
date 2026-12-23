// Jalankan: node --test
const { test } = require('node:test'), assert = require('node:assert'), buat = require('./gas-tiruan');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64').toString('base64');
const TIM = { nama_tim: 'Garuda FC', pj_nama: 'Budi', pj_wa: '0812-3456-7890', file: { mime: 'image/png', b64: PNG } };
function siap() {
  const g = buat(); g.jalankan('setupAppEnvironment()');
  const sandi = g.log.find(l => l.startsWith('KATA SANDI')).split(': ')[1], token = g.api('auth.masuk', { sandi }).data.token;
  const adm = (a, d) => g.api(a, d, token), boot = () => adm('admin.boot').data, hrg = (j, m) => ({ setelandewasa: { j, m }, setelananak: { j: j - 20000, m: m - 20000 }, atasandewasa: { j: j - 50000, m: m - 40000 }, atasananak: { j: j - 70000, m: m - 60000 }, kerahpolo: { j: 15000, m: 10000 }, bordir01: { n: 'Bordir', j: 20000, m: 12000 } });
  const setuju = (id, v = 'vendorxraparel', jual = 200000, modal = 150000, tambahan = []) => adm('pesanan.setujui', { id, vendor_id: v, harga: hrg(jual, modal), tambahan });
  const pesan = (x = {}) => { const r = g.api('publik.pesan', { ...TIM, nonce: 'n'.repeat(20) + Math.random().toString(36).slice(2, 10), ...x }); assert.ok(r.success, r.message); return boot().pesanan.find(p => p.kode === r.data.kode); };
  return { g, sandi, token, adm, boot, hrg, setuju, pesan };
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
test('ganti vendor menyesuaikan nama ukuran', () => { const { g, adm, pesan, setuju } = siap(), p = pesan(); setuju(p.id); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1, { ukuran: 'XXL' })] }); const r = adm('pesanan.ubah', { ...TIM, file: undefined, id: p.id, vendor_id: 'vendorlosco' }); assert.ok(r.success, r.message); assert.equal(r.data.pemain[0].ukuran, '2XL'); assert.ok(g.api('pj.ambil', { t: p.token_pj }).data.chart.some(c => c.ukuran === '4XL')); });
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
  const q = boot().pesanan[0]; assert.equal(q.kode, p.kode); assert.equal(q.dibuat_pada, p.dibuat_pada); assert.equal(q.tgl_masuk_vendor, ''); assert.equal(sh.kolom, 37); assert.equal(sh.d[0][32], 'cepat_modal');
  assert.ok(pesan().kode !== p.kode); assert.equal(boot().pesanan[0].tgl_dipakai, '2027-02-01');
});
test('harga dasar + tambahan, pemain berbeda, dan harga khusus', () => {
  const { g, adm, pesan, setuju, boot, hrg } = siap(), p = pesan(); setuju(p.id, 'vendorxraparel', 185000, 130000, ['kerahpolo', 'kerahpolo', 'ngawur', 'setelandewasa']);
  const simpan = (rev, ...pm) => { const r = g.api('pj.simpan', { t: p.token_pj, revisi: rev, pemain: pm }); assert.ok(r.success, r.message); }, uang = () => boot().pemain.map(x => [x.harga_jual, x.harga_modal]);
  simpan(1, orang(1), orang(2, { setelan: false }), orang(3)); assert.deepEqual(uang(), [[200000, 140000], [150000, 100000], [200000, 140000]]);
  adm('harga.pemain', { pemain_id: 'pemain0001', mode: 'BEDA', tambahan: ['kerahpolo', 'bordir01'] }); adm('harga.pemain', { pemain_id: 'pemain0002', mode: 'BEDA', tambahan: [] });
  assert.ok(!adm('harga.pemain', { pemain_id: 'pemain0003', mode: 'MANUAL', harga_jual: 1000, harga_modal: '' }).success); adm('harga.pemain', { pemain_id: 'pemain0003', mode: 'MANUAL', harga_jual: 0, harga_modal: 99000 });
  assert.deepEqual(uang(), [[220000, 152000], [135000, 90000], [0, 99000]]);
  simpan(2, orang(1, { setelan: false }), orang(2), orang(3, { setelan: false })); assert.deepEqual(uang(), [[170000, 112000], [185000, 130000], [0, 99000]]);
  adm('harga.simpan', { id: p.id, harga: hrg(190000, 130000), tambahan: ['bordir01'] }); assert.deepEqual(uang(), [[175000, 112000], [190000, 130000], [0, 99000]]);
  adm('harga.pemain', { pemain_id: 'pemain0003', mode: 'IKUT' }); assert.deepEqual(uang()[2], [160000, 102000]);
});
test('mengubah daftar harga tidak mengubah pesanan lama; ganti vendor memakai modal vendor baru', () => {
  const { g, adm, pesan, boot } = siap(), baris = (j, x, l) => [{ id: 'setelandewasa', nama: 'Full set dewasa', harga: { JUAL: j, vendorxraparel: x, vendorlosco: l } }], p = pesan();
  assert.ok(adm('harga.daftar', { baris: baris(185000, 130000, '') }).success); adm('pesanan.setujui', { id: p.id, vendor_id: 'vendorxraparel' }); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1)] });
  adm('harga.daftar', { baris: baris(250000, 170000, 125000) }); assert.deepEqual([boot().pemain[0].harga_jual, boot().pemain[0].harga_modal], [185000, 130000]);
  const r = adm('pesanan.ubah', { ...TIM, file: undefined, id: p.id, vendor_id: 'vendorlosco' }); assert.deepEqual([r.data.pemain[0].harga_jual, r.data.pemain[0].harga_modal], [185000, 125000]);
  let q = adm('harga.daftar', { baris: [{ id: 'itembaru01', nama: 'Bordir', aktif: true, harga: { JUAL: 0 } }, ...baris(1, '', '')] }).data; assert.equal(q.item.find(i => i.id === 'itembaru01').jenis, 'TAMBAHAN');
  assert.deepEqual(q.hargaItem.map(h => [h.item_id, h.untuk, h.harga]).sort(), [['itembaru01', 'JUAL', 0], ['setelandewasa', 'JUAL', 1]]);
  assert.match(adm('harga.daftar', { baris: [{ id: 'itembaru02', nama: 'bordir', aktif: true }] }).message, /dua kali/); assert.equal(boot().item.length, 6);
});
test('percepatan ikut tagihan tim, per pesanan atau per jersey', () => {
  const { g, adm, pesan, setuju } = siap(), p = pesan(); setuju(p.id); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1), orang(2)] });
  let r = adm('harga.cepat', { id: p.id, cepat: true, per: 'JERSEY', jual: 25000, modal: '' }); assert.equal(r.data.pesanan.cepat_modal, ''); assert.equal(r.data.pesanan.cepat_jual, '25000');
  r = adm('lunas.semua', { id: p.id, metode: 'TF' }); assert.equal(r.data.bayarTim[0].jumlah, 450000);
  r = adm('harga.cepat', { id: p.id, cepat: true, per: 'PESANAN', jual: 100000, modal: 0 }); assert.equal(r.data.pesanan.cepat_modal, '0'); r = adm('lunas.semua', { id: p.id }); assert.equal(r.data.bayarTim[1].jumlah, 50000);
  assert.ok(!/cepat|100000/.test(JSON.stringify([g.api('pj.ambil', { t: p.token_pj }), g.api('sublim.ambil', { t: p.token_sublim })]))); assert.equal(adm('harga.cepat', { id: p.id, cepat: false }).data.pesanan.cepat_jual, '');
});
test('pesanan dari versi 2: harga lama tetap, lalu bisa pindah ke daftar harga', () => {
  const { g, adm, pesan, setuju, boot, hrg } = siap(), p = pesan(); setuju(p.id); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1), orang(2)] });
  const buku = g.buku.ss1, ps = buku.getSheetByName('Pesanan'), pm = buku.getSheetByName('Pemain'); ps.d[1][14] = 180000; ps.d[1][15] = 120000;
  ps.d.forEach(b => b.splice(27)); ps.f.forEach(b => b.splice(27)); pm.d.forEach(b => b.splice(16)); pm.f.forEach(b => b.splice(16));
  pm.d[1][11] = 180000; pm.d[1][12] = 120000; pm.d[2][11] = 210000; pm.d[2][12] = 120000;
  buku.getSheetByName('ItemHarga').d.splice(1); buku.getSheetByName('HargaItem').d.splice(1); buku.getSheetByName('KategoriHarga').d.push(['kat1', 'Fullset', 195000, 'YA']); delete g.props.SKEMA_VERSI;
  const b = boot(); assert.deepEqual(b.hargaItem, ['setelandewasa', 'setelananak'].map(i => ({ item_id: i, untuk: 'JUAL', harga: 195000 }))); assert.deepEqual(b.pemain.map(x => x.harga_jual), [180000, 210000]);
  g.api('pj.simpan', { t: p.token_pj, revisi: 2, pemain: [orang(1), orang(2), orang(3)] }); assert.deepEqual(boot().pemain.map(x => x.harga_jual), [180000, 210000, 180000]);
  adm('harga.simpan', { id: p.id, harga: hrg(190000, 130000) }); assert.deepEqual(boot().pemain.map(x => x.harga_jual), [190000, 210000, 190000]);
});
test('empat harga jersey: anak dan dewasa, full set dan jersey only', () => {
  const { g, pesan, setuju, boot } = siap(), p = pesan(); setuju(p.id, 'vendorlosco', 200000, 150000, ['kerahpolo']);
  g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1), orang(2, { kelompok: 'ANAK' }), orang(3, { setelan: false }), orang(4, { kelompok: 'ANAK', setelan: false })] });
  assert.deepEqual(boot().pemain.map(x => [x.harga_jual, x.harga_modal]), [[215000, 160000], [195000, 140000], [165000, 120000], [145000, 100000]]);
});
test('dari versi 3: harga disalin ke dewasa dan anak, pesanan lama tetap memakai harganya', () => {
  const { g, pesan, setuju, boot, adm } = siap(), p = pesan(); setuju(p.id); const b = g.buku.ss1, ps = b.getSheetByName('Pesanan'), it = b.getSheetByName('ItemHarga'), hi = b.getSheetByName('HargaItem');
  ps.d[1][27] = JSON.stringify({ setelan: { n: 'Setelan', d: 1, j: 1000, m: 700 }, atasan: { n: 'Atasan saja', d: 1, j: 500, m: 300 } }); ps.d.forEach(x => x.splice(33)); ps.f.forEach(x => x.splice(33));
  it.d.splice(1); it.d.push(['setelan', 'Setelan', 'DASAR', 1, 'YA'], ['atasan', 'Atasan saja', 'DASAR', 2, 'YA'], ['kerahpolo', 'Kerah polo', 'TAMBAHAN', 3, 'YA'], ['embos', 'Embos', 'TAMBAHAN', 4, 'YA'], ['punyaku1', 'Bordir', 'TAMBAHAN', 5, 'YA']);
  hi.d.splice(1); hi.d.push(['setelan', 'JUAL', 185000], ['setelan', 'vendorlosco', 1], ['punyaku1', 'JUAL', 9000]); g.props.SKEMA_VERSI = '3';
  const q = boot(); assert.deepEqual(q.item.map(i => i.nama), ['Full set dewasa', 'Full set anak', 'Jersey only dewasa', 'Jersey only anak', 'Kerah', 'Bordir']);
  assert.equal(q.hargaItem.find(h => h.item_id === 'setelananak' && h.untuk === 'JUAL').harga, 185000); assert.equal(q.hargaItem.length, 5);
  g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1, { kelompok: 'ANAK' }), orang(2, { setelan: false })] }); assert.deepEqual(boot().pemain.map(x => x.harga_jual), [1000, 500]);
  assert.equal(adm('pesanan.ubah', { ...TIM, file: undefined, id: p.id, vendor_id: 'vendorlosco' }).data.pemain[0].harga_modal, 1);
});
test('biaya tambahan sendiri bertahan saat vendor diganti', () => {
  const { g, adm, pesan, setuju } = siap(), p = pesan(); setuju(p.id, 'vendorxraparel', 200000, 150000, ['bordir01']); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(1)] });
  const d = JSON.parse(adm('pesanan.ubah', { ...TIM, file: undefined, id: p.id, vendor_id: 'vendorlosco' }).data.pesanan.daftar_harga); assert.deepEqual([d.bordir01.n, d.bordir01.m, d.setelandewasa.m], ['Bordir', 12000, null]);
});
test('desain kiper opsional, bisa diunduh lewat link dan dihapus', () => {
  const { g, adm, pesan, setuju } = siap(), a = pesan(), p = pesan({ kiper_file: TIM.file }); setuju(a.id); setuju(p.id);
  assert.equal(g.api('pj.ambil', { t: a.token_pj }).data.desain_kiper.sumber, ''); assert.ok(!g.api('desain.unduh', { t: a.token_pj, kiper: true }).success);
  for (const [j, t] of [['pj', p.token_pj], ['sublim', p.token_sublim]]) { assert.equal(g.api(j + '.ambil', { t }).data.desain_kiper.sumber, 'UPLOAD'); assert.ok(g.api('desain.unduh', { t, jenis: j, kiper: true }).data.b64); }
  assert.ok(adm('admin.desain', { id: p.id, kiper: true }).success); const r = adm('pesanan.ubah', { ...TIM, file: undefined, id: p.id, vendor_id: 'vendorxraparel', kiper_hapus: true }).data.pesanan; assert.equal(r.kiper_file_id, ''); assert.ok(r.desain_file_id);
});
test('simpanan yang terkirim ulang tidak tercatat dua kali', () => {
  const { g, token, boot, pesan, setuju } = siap(), p = pesan(); setuju(p.id); const kirim = (action, data, nonce) => g.minta(JSON.stringify({ action, data, token, nonce }));
  const n = 'a'.repeat(20); assert.ok(!kirim('bayar.tim', { id: p.id, jumlah: 0 }, n).success); assert.ok(kirim('bayar.tim', { id: p.id, jumlah: 5000 }, n).success); assert.equal(kirim('bayar.tim', { id: p.id, jumlah: 5000 }, n).code, 'SUDAH'); assert.equal(boot().bayarTim.length, 1);
  const r = kirim('pesanan.buat', { nama_tim: 'Kilat', vendor_id: 'vendorlosco', id_baru: 'abcdef1234567890' }, 'b'.repeat(20)); assert.equal(r.data.pesanan.id, 'abcdef1234567890');
  assert.notEqual(kirim('pesanan.buat', { nama_tim: 'Lain', vendor_id: 'vendorlosco', id_baru: 'abcdef1234567890' }, 'c'.repeat(20)).data.pesanan.id, 'abcdef1234567890');
});
test('hapus permanen hanya untuk pesanan batal, dan tim lain tidak tersentuh', () => {
  const { g, adm, pesan, setuju, boot } = siap(), a = pesan({ kiper_file: TIM.file }), b = pesan();
  [a, b].forEach((p, i) => { setuju(p.id); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [orang(i + 1)] }); adm('bayar.tim', { id: p.id, jumlah: 1000 }); adm('bayar.vendor', { id: p.id, jumlah: 500 }); });
  assert.match(adm('pesanan.hapus', { id: a.id }).message, /Batalkan/); assert.equal(boot().pesanan.length, 2);
  adm('pesanan.status', { id: a.id, status: 'BATAL' }); assert.ok(adm('pesanan.hapus', { id: a.id }).success);
  const d = boot(); assert.deepEqual([d.pesanan, d.pemain, d.bayarTim, d.bayarVendor].map(t => t.map(x => x.pesanan_id || x.id)), [[b.id], [b.id], [b.id], [b.id]]);
  assert.equal(Object.values(g.berkas).filter(f => f.sampah).length, 2); assert.equal(g.api('pj.ambil', { t: a.token_pj }).code, 'LINK'); assert.ok(!adm('pesanan.hapus', { id: a.id }).success);
});
test('warna sel tersimpan, terlihat PJ dan sublim, dan isian ngawur ditolak', () => {
  const { g, adm, pesan, setuju, boot } = siap(), p = pesan(); setuju(p.id);
  const kirim = pemain => g.api('pj.simpan', { t: p.token_pj, revisi: boot().pesanan[0].revisi, pemain });
  assert.ok(kirim([orang(1, { warna: 'kkkkkk' }), orang(2, { warna: '=SUM(1)' }), orang(3, { warna: 'oooooo' })]).success);
  const { token_sublim } = boot().pesanan[0], lihat = () => g.api('sublim.ambil', { t: token_sublim }).data.pemain.map(x => x.warna);
  assert.deepEqual(lihat(), ['kkkkkk', '', '']); assert.equal(g.api('pj.ambil', { t: p.token_pj }).data.pemain[0].warna, 'kkkkkk');
  kirim([orang(1), orang(2)]); assert.deepEqual(lihat(), ['kkkkkk', '']); kirim([orang(1, { warna: '' })]); assert.deepEqual(lihat(), ['']);
});
test('banyak centang sekali simpan: DP tidak dobel, bisa membatalkan, dan tidak bisa memakai pemain tim lain', () => {
  const { g, adm, pesan, setuju, boot } = siap(), a = pesan(), b = pesan(); [a, b].forEach((p, i) => { setuju(p.id, 'vendorlosco', 200000, 100000); g.api('pj.simpan', { t: p.token_pj, revisi: 1, pemain: [1, 2, 3, 4].map(n => orang(n + i * 10)) }); });
  const uang = r => r.data.bayarTim.filter(x => x.batal !== 'YA').map(x => x.jumlah), lunas = r => r.data.pemain.map(x => x.lunas).join(), id = n => 'pemain' + String(n).padStart(4, '0');
  adm('bayar.tim', { id: a.id, jumlah: 500000 });
  let r = adm('lunas.banyak', { id: a.id, bayar: [id(1), id(2), id(3)], metode: 'CASH', tanggal: '2026-12-20' });
  assert.deepEqual(uang(r), [500000, 200000, 100000]); assert.equal(lunas(r), 'YA,YA,YA,'); assert.equal(r.data.pemain[0].tgl_lunas, '2026-12-20'); assert.equal(r.data.pemain[0].metode_lunas, 'CASH');
  r = adm('lunas.banyak', { id: a.id, bayar: [id(1), id(4)], batal: [id(2)] }); assert.deepEqual(uang(r), [500000, 200000, 100000]); assert.equal(lunas(r), 'YA,,YA,YA');
  assert.ok(!adm('lunas.banyak', { id: a.id, bayar: [id(11)] }).success); assert.ok(!adm('lunas.banyak', { id: a.id }).success);
  assert.ok(boot().pemain.filter(x => x.pesanan_id === b.id).every(x => !x.lunas)); assert.ok(!g.api('lunas.banyak', { id: a.id, bayar: [id(2)] }).success);
});
test('ukuran anak tertentu dihargai dewasa: default vendor, per tim, pesanan lama tetap, dan ikut ganti vendor', () => {
  const { g, adm, pesan, setuju, boot } = siap(), isi = [orang(1, { kelompok: 'ANAK', ukuran: 'XXL' }), orang(2, { kelompok: 'ANAK', ukuran: 'XL' }), orang(3)];
  const buat = () => { const p = pesan(); setuju(p.id); return p; }, tulis = p => g.api('pj.simpan', { t: p.token_pj, revisi: boot().pesanan.find(x => x.id === p.id).revisi, pemain: isi.map(x => ({ ...x, id: x.id + p.id.slice(0, 4) })) });
  const modal = p => boot().pemain.filter(x => x.pesanan_id === p.id).map(x => x.harga_modal), jual = p => boot().pemain.filter(x => x.pesanan_id === p.id).map(x => x.harga_jual);
  const a = buat(); tulis(a); assert.deepEqual(modal(a), [130000, 130000, 150000]);
  assert.ok(adm('harga.daftar', { baris: [], anak_dewasa: { vendorxraparel: ['XXL', '=1'] } }).success); assert.equal(boot().vendor[0].anak_dewasa, '2XL'); assert.deepEqual(modal(a), [130000, 130000, 150000]);
  const b = buat(); tulis(b); assert.deepEqual(modal(b), [150000, 130000, 150000]); assert.deepEqual(jual(b), [200000, 180000, 200000]);
  const { harga_modal: _, ...x } = boot().pesanan.find(y => y.id === a.id), harga = JSON.parse(x.daftar_harga);
  const kirim = anak => adm('harga.simpan', { id: a.id, harga: Object.fromEntries(Object.entries(harga).map(([k, v]) => [k, { n: v.n, j: v.j, m: v.m }])), tambahan: [], anak_dewasa: anak });
  kirim(['2XL', 'XL']); assert.deepEqual(modal(a), [150000, 150000, 150000]); kirim([]); assert.deepEqual(modal(a), [130000, 130000, 150000]); assert.equal(boot().pesanan.find(y => y.id === a.id).anak_dewasa, '-');
  adm('master.simpan', { tabel: 'Vendor', baris: { id: 'vendorxraparel', nama: 'XR' } }); assert.equal(boot().vendor[0].anak_dewasa, '2XL');
  adm('pesanan.ubah', { id: b.id, nama_tim: 'B', pj_nama: 'B', pj_wa: '081234567890', vendor_id: 'vendorlosco' }); assert.equal(boot().pesanan.find(y => y.id === b.id).anak_dewasa, '-');
});
test('pengeluaran lain: catat, ubah, hapus, tidak bocor, dan ikut terhapus bersama pesanan', () => {
  const { g, adm, boot, pesan, setuju } = siap(), a = pesan(), b = pesan(); [a, b].forEach(p => setuju(p.id));
  const isi = (n, x) => ({ keluar_id: 'keluar0000' + n, pesanan_id: a.id, kategori: 'Ongkir', jumlah: 25000, tanggal: '2026-12-01', metode: 'CASH', catatan: 'JNE', ...x }), kirim = (n, x) => adm('keluar.simpan', isi(n, x));
  assert.ok(kirim(1).success); assert.ok(kirim(1, { jumlah: 30000 }).success); assert.ok(kirim(2, { pesanan_id: '', kategori: '=Iklan' }).success); assert.ok(kirim(3, { pesanan_id: b.id, kategori: 'Komisi PJ' }).success);
  assert.deepEqual(boot().keluar.map(x => [x.pesanan_id, x.kategori, x.jumlah]), [[a.id, 'Ongkir', 30000], ['', '=Iklan', 25000], [b.id, 'Komisi PJ', 25000]]);
  [{ jumlah: 0 }, { jumlah: -5 }, { kategori: ' ' }, { pesanan_id: 'tidakada' }, { keluar_id: '../x' }].forEach(x => assert.ok(!kirim(4, x).success)); assert.equal(boot().keluar.length, 3);
  assert.ok(!g.api('keluar.simpan', isi(5)).success); assert.ok(!/Ongkir|Komisi|keluar/.test(JSON.stringify([g.api('pj.ambil', { t: a.token_pj }), g.api('sublim.ambil', { t: a.token_sublim })])));
  assert.ok(adm('keluar.hapus', { keluar_id: 'keluar00001' }).success); assert.equal(boot().keluar[0].batal, 'YA'); assert.ok(!kirim(1).success);
  adm('pesanan.status', { id: b.id, status: 'BATAL' }); adm('pesanan.hapus', { id: b.id }); assert.deepEqual(boot().keluar.map(x => x.pesanan_id), [a.id, '']);
});
test('saldo: tarik, tambah, ubah, hapus, dan tidak bisa diakses tanpa sesi', () => {
  const { g, adm, boot } = siap(), isi = (n, x) => ({ saldo_id: 'saldo00000' + n, jenis: 'TARIK', jumlah: 300, tanggal: '2026-12-01', metode: 'CASH', catatan: 'gaji', ...x }), kirim = (n, x) => adm('saldo.simpan', isi(n, x));
  assert.ok(kirim(1).success); assert.ok(kirim(1, { jumlah: 200 }).success); assert.ok(kirim(2, { jenis: 'TAMBAH', metode: 'TF' }).success);
  assert.deepEqual(boot().saldo.map(x => [x.jenis, x.jumlah, x.metode]), [['TARIK', 200, 'CASH'], ['TAMBAH', 300, 'TF']]);
  [{ jumlah: 0 }, { jumlah: -1 }, { jenis: 'LAIN' }, { saldo_id: 'x' }].forEach(x => assert.ok(!kirim(3, x).success)); assert.ok(!g.api('saldo.simpan', isi(4)).success);
  assert.ok(adm('saldo.hapus', { saldo_id: 'saldo000001' }).success); assert.ok(!kirim(1).success); assert.deepEqual(boot().saldo.map(x => x.batal), ['YA', '']);
});
