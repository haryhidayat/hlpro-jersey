// ============================================
// PANEL ADMIN: pengeluaran lain (ongkir, komisi PJ, iklan, dan lainnya)
// Yang ditempel ke satu tim mengurangi untung tim itu. Yang umum mengurangi keuntungan keseluruhan.
// ============================================
const KATEGORI_KELUAR = ['Ongkir', 'Komisi PJ', 'Iklan'];
const pengeluaran = () => (Admin.data.keluar || []).filter(x => x.batal !== 'YA').reverse().sort((a, b) => b.tanggal.localeCompare(a.tanggal));
/** Pengeluaran yang belum ikut mengurangi untung tim mana pun, termasuk milik pesanan yang batal. */
const keluarUmum = () => { const resmi = new Set(Admin.resmi().map(p => p.id)); return pengeluaran().filter(x => !resmi.has(x.pesanan_id)); };
const jmlKeluar = d => d.reduce((a, x) => a + x.jumlah, 0);
const timKeluar = x => x.pesanan_id ? Admin.pesanan(x.pesanan_id)?.nama_tim || 'Pesanan dihapus' : 'Umum';
/** Jenis yang pernah ditulis sendiri ikut menjadi pilihan. */
const kategoriKeluar = () => { const ada = new Set(KATEGORI_KELUAR.map(k => k.toLowerCase())); return [...KATEGORI_KELUAR, ...pengeluaran().map(x => x.kategori).filter(k => !ada.has(k.toLowerCase()) && ada.add(k.toLowerCase())).slice(0, 7)]; };

function isianKeluar(x = {}, tim = null) {
  const jenis = kategoriKeluar(), kini = x.kategori ? jenis.find(k => k.toLowerCase() === x.kategori.toLowerCase()) || 'LAIN' : jenis[0];
  return h`<form data-f="keluar" class="form-keluar" novalidate><input type="hidden" name="keluar_id" value="${x.id}">${pilihan('kategori', 'Jenis pengeluaran', [...jenis.map(k => [k, k]), ['LAIN', 'Lainnya']], kini)}
    <label class="isian jenis-lain"><span>Nama pengeluaran</span><input name="kategori_lain" maxlength="40" value="${kini === 'LAIN' ? x.kategori : ''}" placeholder="Misalnya desain atau plastik"></label>
    ${tim ? h`<input type="hidden" name="pesanan_id" value="${tim}">` : h`<label class="isian"><span>Untuk</span><select name="pesanan_id"><option value="">Umum, bukan untuk satu tim</option>${Admin.data.pesanan.filter(p => p.id === x.pesanan_id || !['BARU', 'BATAL'].includes(p.status)).sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada)).map(p => h`<option value="${p.id}" ${p.id === x.pesanan_id ? 'selected' : ''}>${p.nama_tim} (${p.kode})</option>`)}</select></label>`}
    <label class="isian"><span>Jumlah</span>${isianRp('jumlah', x.jumlah ?? '', 'required')}</label>${pilihan('metode', 'Cara bayar', METODE, x.metode)}<label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${x.tanggal || hariIni()}" required></label><label class="isian"><span>Catatan <i>opsional</i></span><input name="catatan" maxlength="120" value="${x.catatan}"></label><button class="tombol">${x.id ? 'Simpan perubahan' : 'Simpan pengeluaran'}</button></form>`;
}
const formKeluar = tim => Admin.data.versi >= 9 ? isianKeluar({}, tim) : h`<p class="catatan awas">${ikon('awas')}<span>Pasang Kode.gs terbaru dulu supaya pengeluaran bisa dicatat.</span></p>`;
const daftarKeluar = (d, tampilTim) => d.length ? h`<ul class="riwayat keluar">${d.map(x => h`<li><span><b>${x.kategori}</b><small>${[tampilTim && timKeluar(x), tglIndo(x.tanggal), x.metode === 'CASH' ? 'Cash' : 'Transfer', x.catatan].filter(Boolean).join(' · ')}</small></span><b class="n">${rp(x.jumlah)}</b><button class="tombol-ikon" data-a="ubahKeluar" data-id="${x.id}" aria-label="Ubah ${x.kategori} ${rp(x.jumlah)}">${ikon('ubah')}</button><button class="tombol-ikon" data-a="hapusKeluar" data-id="${x.id}" aria-label="Hapus ${x.kategori} ${rp(x.jumlah)}">${ikon('hapus')}</button></li>`)}</ul>` : h`<p class="kosong">Belum ada pengeluaran.</p>`;

ISI_UANG.pengeluaran = () => {
  const d = pengeluaran(), bulan = hariIni().slice(0, 7), ini = d.filter(x => x.tanggal.startsWith(bulan)), per = {}, umum = d.filter(x => !x.pesanan_id);
  d.forEach(x => { (per[x.kategori] ||= []).push(x); });
  return h`<div class="angka-kisi tiga">${kartuAngka('Bulan ini', rp(jmlKeluar(ini)), ini.length + ' catatan', 'utama')}${kartuAngka('Untuk tim', rp(jmlKeluar(d) - jmlKeluar(umum)), 'Semua waktu')}${kartuAngka('Umum', rp(jmlKeluar(umum)), 'Semua waktu')}</div>
  <div class="dua-bidang lebar-kiri"><section class="kartu bidang"><h2>Daftar pengeluaran</h2>${daftarKeluar(d, true)}</section>
  <div><section class="kartu bidang"><h2>Catat pengeluaran</h2>${formKeluar()}</section>${d.length ? h`<section class="kartu bidang"><h2>Total per jenis</h2><dl class="info">${Object.entries(per).map(([k, a]) => [k, jmlKeluar(a)]).sort((a, b) => b[1] - a[1]).map(([k, n]) => h`<div><dt>${k}</dt><dd>${rp(n)}</dd></div>`)}</dl></section>` : ''}</div></div>`;
};
ISI_TAB_UANG.pengeluaran = (p, k) => h`<div class="dua-bidang lebar-kiri"><section class="kartu bidang"><h2>Pengeluaran tim ini</h2>${daftarKeluar(pengeluaran().filter(x => x.pesanan_id === p.id))}
  <table class="tabel tagihan"><tbody><tr><td>Total jual</td><td class="n">${rp(k.total)}</td></tr><tr><td>Tagihan vendor</td><td class="n">${rp(k.modal)}</td></tr><tr><td>Pengeluaran lain</td><td class="n">${rp(k.keluar)}</td></tr></tbody><tfoot><tr class="sisa"><th>Untung bersih</th><td class="n">${rp(k.untung)}</td></tr></tfoot></table></section>
  <div><section class="kartu bidang"><h2>Catat pengeluaran</h2>${formKeluar(p.id)}</section></div></div>`;

FORM.keluar = ({ kategori_lain, ...v }, f) => {
  if (v.kategori === 'LAIN') { v.kategori = kategori_lain.trim(); if (!v.kategori) { $('[name=kategori_lain]', f).focus(); throw new Error('Nama pengeluaran wajib diisi.'); } }
  if (!periksaForm(f)) return;
  const jumlah = angka(v.jumlah); if (!jumlah) throw new Error('Jumlah pengeluaran wajib diisi.');
  f.closest('dialog')?.close();
  simpanCepat('keluar.simpan', { ...v, keluar_id: v.keluar_id || idBaru(), jumlah }, 'Pengeluaran');
};
AKSI.ubahKeluar = b => dialog('Ubah pengeluaran', isianKeluar(Admin.data.keluar.find(x => x.id === b.dataset.id)), 'kecil');
AKSI.hapusKeluar = async b => { const x = Admin.data.keluar.find(y => y.id === b.dataset.id); if (await konfirmasi('Hapus pengeluaran?', `${x.kategori} ${rp(x.jumlah)} tanggal ${tglIndo(x.tanggal)} tidak dihitung lagi.`, 'Hapus pengeluaran', 'Kembali')) simpanCepat('keluar.hapus', { keluar_id: x.id }, 'Penghapusan'); };
Object.assign(LOKAL, {
  'keluar.simpan'(d) { const D = Admin.data, baru = { id: d.keluar_id, pesanan_id: d.pesanan_id, kategori: d.kategori, tanggal: d.tanggal, jumlah: d.jumlah, metode: d.metode, catatan: d.catatan.trim(), batal: '' }; D.keluar = (D.keluar || []).filter(x => x.id !== baru.id).concat(baru); },
  'keluar.hapus'(d) { Admin.data.keluar.find(x => x.id === d.keluar_id).batal = 'YA'; }
});
