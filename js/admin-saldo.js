// ============================================
// PANEL ADMIN: saldo, yaitu uang yang seharusnya ada sekarang
// Dihitung dari semua uang yang benar-benar berpindah, termasuk milik pesanan yang batal.
// Penarikan dan penambahan saldo tidak mengubah keuntungan.
// ============================================
const mutasiSaldo = () => (Admin.data.saldo || []).filter(x => x.batal !== 'YA').reverse().sort((a, b) => b.tanggal.localeCompare(a.tanggal));
function hitungSaldo() {
  const sah = t => (Admin.data[t] || []).filter(x => x.batal !== 'YA'), jenis = j => sah('saldo').filter(x => x.jenis === j);
  const arus = { masuk: sah('bayarTim'), tambah: jenis('TAMBAH'), vendor: sah('bayarVendor'), keluar: sah('keluar'), tarik: jenis('TARIK') };
  const total = cocok => { const j = k => arus[k].filter(cocok).reduce((a, x) => a + x.jumlah, 0); return j('masuk') + j('tambah') - j('vendor') - j('keluar') - j('tarik'); };
  const hasil = Object.fromEntries(Object.entries(arus).map(([k, d]) => [k, d.reduce((a, x) => a + x.jumlah, 0)]));
  return { ...hasil, saldo: total(() => true), cash: total(x => x.metode === 'CASH'), rekening: total(x => x.metode !== 'CASH') };
}
const rpMinus = n => n < 0 ? '-' + rp(-n) : rp(n);
const isianSaldo = (x = {}, s = null) => h`<form data-f="saldo" novalidate><input type="hidden" name="saldo_id" value="${x.id}">${pilihan('jenis', 'Jenis', [['TARIK', 'Tarik saldo'], ['TAMBAH', 'Tambah saldo']], x.jenis)}
  <label class="isian"><span>Jumlah</span>${isianRp('jumlah', x.jumlah ?? '', 'required')}${s ? [['TF', 'rekening', s.rekening], ['CASH', 'cash', s.cash]].map(([m, l, n]) => { const isi = Math.min(n, s.saldo); return isi > 0 ? h`<button type="button" class="isi-sisa" data-a="isiSaldo" data-m="${m}" data-n="${isi}">Isi semua ${l} ${rp(isi)}</button> ` : ''; }) : ''}</label>${pilihan('metode', 'Dari / ke', [['TF', 'Rekening'], ['CASH', 'Cash']], x.metode)}
  <label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${x.tanggal || hariIni()}" required></label><label class="isian"><span>Catatan <i>opsional</i></span><input name="catatan" maxlength="120" value="${x.catatan}" placeholder="Misalnya ambil keuntungan"></label><button class="tombol">${x.id ? 'Simpan perubahan' : 'Simpan'}</button></form>`;

ISI_UANG.saldo = () => {
  const s = hitungSaldo(), d = mutasiSaldo(), utang = Admin.resmi().reduce((a, p) => a + Math.max(0, Admin.hitung(p).sisaVendor), 0);
  return h`<div class="angka-kisi tiga">${kartuAngka('Saldo saat ini', rpMinus(s.saldo), 'Uang yang seharusnya ada', 'utama')}${kartuAngka('Di rekening', rpMinus(s.rekening))}${kartuAngka('Cash', rpMinus(s.cash))}</div>
  ${utang > 0 ? h`<p class="catatan awas">${ikon('awas')}<span>Masih ada utang vendor ${rp(utang)}. Sisihkan dulu sebelum menarik saldo.</span></p>` : ''}
  <div class="dua-bidang lebar-kiri"><div><section class="kartu bidang"><h2>Asal saldo</h2><table class="tabel tagihan"><tbody>${[['Uang masuk dari tim', s.masuk], ['Tambah saldo', s.tambah], ['Dibayar ke vendor', -s.vendor], ['Pengeluaran lain', -s.keluar], ['Sudah ditarik', -s.tarik]].map(([a, n]) => h`<tr><td>${a}</td><td class="n">${rpMinus(n)}</td></tr>`)}</tbody><tfoot><tr class="sisa"><th>Saldo saat ini</th><td class="n">${rpMinus(s.saldo)}</td></tr></tfoot></table></section>
  <section class="kartu bidang"><h2>Riwayat tarik dan tambah saldo</h2>${d.length ? h`<ul class="riwayat keluar">${d.map(x => { const nama = x.jenis === 'TAMBAH' ? 'Tambah saldo' : 'Tarik saldo'; return h`<li><span><b>${nama}</b><small>${[tglIndo(x.tanggal), x.metode === 'CASH' ? 'Cash' : 'Rekening', x.catatan].filter(Boolean).join(' · ')}</small></span><b class="n">${rpMinus(x.jenis === 'TAMBAH' ? x.jumlah : -x.jumlah)}</b><button class="tombol-ikon" data-a="ubahSaldo" data-id="${x.id}" aria-label="Ubah ${nama} ${rp(x.jumlah)}">${ikon('ubah')}</button><button class="tombol-ikon" data-a="hapusSaldo" data-id="${x.id}" aria-label="Hapus ${nama} ${rp(x.jumlah)}">${ikon('hapus')}</button></li>`; })}</ul>` : h`<p class="kosong">Belum ada penarikan.</p>`}</section></div>
  <div class="isian-dulu"><section class="kartu bidang"><h2>Tarik atau tambah saldo</h2>${Admin.data.versi >= 10 ? isianSaldo({}, s) : h`<p class="catatan awas">${ikon('awas')}<span>Pasang Kode.gs terbaru dulu supaya saldo bisa ditarik.</span></p>`}</section></div></div>`;
};

FORM.saldo = async (v, f) => {
  if (!periksaForm(f)) return;
  const jumlah = angka(v.jumlah); if (!jumlah) throw new Error('Jumlah wajib diisi.');
  const lama = Admin.data.saldo.find(x => x.id === v.saldo_id), arah = x => x ? (x.jenis === 'TAMBAH' ? x.jumlah : -x.jumlah) : 0, nanti = hitungSaldo().saldo - arah(lama) + arah({ jenis: v.jenis, jumlah });
  if (v.jenis === 'TARIK' && nanti < 0 && !await konfirmasi('Saldo tidak cukup', `Setelah ditarik, saldo menjadi ${rpMinus(nanti)}. Tetap simpan?`, 'Tetap simpan', 'Kembali')) return;
  f.closest('dialog')?.close();
  simpanCepat('saldo.simpan', { ...v, saldo_id: v.saldo_id || idBaru(), jumlah }, v.jenis === 'TAMBAH' ? 'Tambah saldo' : 'Penarikan saldo');
};
AKSI.isiSaldo = b => { AKSI.isiSisa(b); $(`[name=metode][value=${b.dataset.m}]`, b.closest('form')).checked = true; };
AKSI.ubahSaldo = b => dialog('Ubah catatan saldo', isianSaldo(Admin.data.saldo.find(x => x.id === b.dataset.id)), 'kecil');
AKSI.hapusSaldo = async b => { const x = Admin.data.saldo.find(y => y.id === b.dataset.id); if (await konfirmasi('Hapus catatan ini?', `${x.jenis === 'TAMBAH' ? 'Tambah' : 'Tarik'} saldo ${rp(x.jumlah)} tanggal ${tglIndo(x.tanggal)} tidak dihitung lagi.`, 'Hapus catatan', 'Kembali')) simpanCepat('saldo.hapus', { saldo_id: x.id }, 'Penghapusan'); };
Object.assign(LOKAL, {
  'saldo.simpan'(d) { const D = Admin.data, baru = { id: d.saldo_id, jenis: d.jenis, tanggal: d.tanggal, jumlah: d.jumlah, metode: d.metode, catatan: d.catatan.trim(), batal: '' }; D.saldo = (D.saldo || []).filter(x => x.id !== baru.id).concat(baru); },
  'saldo.hapus'(d) { Admin.data.saldo.find(x => x.id === d.saldo_id).batal = 'YA'; }
});
