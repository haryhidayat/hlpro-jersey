// ============================================
// PANEL ADMIN: menu Pembayaran
// Hanya ceklis siapa yang sudah bayar. Tidak ada angka uang di sini, supaya aman dibuka di depan pemesan.
// Centang ditampung dulu di Bayar.ubah, lalu dikirim sekaligus.
// ============================================
const Bayar = { ubah: new Map(), saring: 'SEMUA', cari: '', metode: 'TF', tanggal: '' }; // ubah: id pemain -> sudah bayar atau tidak
const namaPemain = x => x.nama_pemesan || x.nama_punggung || 'Tanpa nama';
const sudahBayar = x => Bayar.ubah.has(x.id) ? Bayar.ubah.get(x.id) : x.lunas === 'YA';
const ubahanBayar = id => Admin.pemain(id).filter(x => sudahBayar(x) !== (x.lunas === 'YA'));

function barisBayar(p) {
  const pm = Admin.pemain(p.id), n = pm.filter(x => x.lunas === 'YA').length, persen = pm.length ? Math.round(n / pm.length * 100) : 0, tunda = ubahanBayar(p.id).length;
  return h`<a class="baris-pesanan bayar" href="#/admin/bayar/${p.id}"><span class="bp-nama"><b>${p.nama_tim}</b><small>${p.kode}</small></span>
    <span class="bp-uang"><b>${pm.length ? `${n} dari ${pm.length} sudah bayar` : 'Belum ada pemain'}</b><span class="batang" role="img" aria-label="${persen}% sudah bayar"><i style="width:${persen}%"></i></span>${tunda ? h`<span class="lencana kuning">${tunda} centang belum disimpan</span>` : ''}</span>${ikon('kanan')}</a>`;
}
HALAMAN.bayar = () => {
  const semua = [...Admin.resmi()].sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada)), beres = semua.filter(p => { const pm = Admin.pemain(p.id); return pm.length && pm.every(x => x.lunas === 'YA'); }), belum = semua.filter(p => !beres.includes(p));
  return h`<div class="judul-hal"><h1>Pembayaran</h1></div>
    <section class="bidang">${belum.length ? h`<div class="daftar">${belum.map(barisBayar)}</div>` : h`<p class="kosong">${semua.length ? 'Semua tim sudah bayar.' : 'Belum ada pesanan yang disetujui.'}</p>`}</section>
    ${beres.length ? h`<section class="bidang"><h2>Semua sudah bayar</h2><div class="daftar">${beres.map(barisBayar)}</div></section>` : ''}`;
};

function detailBayar(id) {
  const p = Admin.pesanan(id), balik = h`<a class="balik" href="#/admin/bayar">${ikon('kembali')} Pembayaran</a>`;
  if (!p || ['BARU', 'BATAL'].includes(p.status)) return h`${balik}<p class="kosong">${p ? 'Pesanan ini belum disetujui atau sudah dibatalkan.' : 'Pesanan tidak ditemukan.'}</p>`;
  const pm = Admin.pemain(id);
  return h`${balik}<div class="judul-hal"><div><p class="kode-kecil">${p.kode}</p><h1>${p.nama_tim}</h1></div></div>
  ${pm.some(x => !x.harga_jual) ? h`<p class="catatan awas">${ikon('awas')}<span>Harga tim ini belum lengkap. Centang tetap tersimpan, tetapi uangnya baru tercatat kalau harganya diisi lebih dulu.</span></p>` : ''}
  <section class="kartu bidang" id="ceklisBayar" data-id="${id}"><div class="bidang-kepala"><h2>${pm.filter(x => x.lunas === 'YA').length} dari ${pm.length} sudah bayar</h2>${pm.length ? h`<button type="button" class="tombol sekunder" data-a="centangSemua">Centang semua</button>` : ''}</div>
  ${pm.length ? h`<div class="alat-bayar"><label class="cari">${ikon('cari')}<input type="search" data-cari-bayar value="${Bayar.cari}" placeholder="Cari nama atau nomor" aria-label="Cari pemain"></label><div class="keping">${[['SEMUA', 'Semua'], ['BELUM', 'Belum bayar'], ['SUDAH', 'Sudah bayar']].map(([v, l]) => h`<button type="button" data-a="saringBayar" data-v="${v}" aria-pressed="${v === Bayar.saring}">${l}</button>`)}</div></div>
  <div class="ceklis bayar">${pm.map((x, i) => h`<div class="cek-baris" data-id="${x.id}"><label class="cek"><input type="checkbox" data-c="centangBayar" value="${x.id}" ${sudahBayar(x) ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><span><b>${i + 1}. ${namaPemain(x)}</b><small>${[x.nama_punggung, x.nomor_punggung && 'No. ' + x.nomor_punggung].filter(Boolean).join(' · ')}</small></span></label><span class="cek-ket"></span></div>`)}</div><p class="kosong" id="bayarKosong" hidden>Tidak ada pemain yang cocok.</p>`
    : h`<p class="kosong">Belum ada pemain di daftar tim ini.</p>`}</section>
  <form class="palang-bayar" data-f="simpanBayar" novalidate hidden><b aria-live="polite"></b><div class="pilihan rapat-pilihan" role="group" aria-label="Cara bayar">${METODE.map(([v, l]) => h`<label><input type="radio" name="metode" value="${v}" ${v === Bayar.metode ? 'checked' : ''}><span>${l}</span></label>`)}</div><input type="date" name="tanggal" value="${Bayar.tanggal || hariIni()}" aria-label="Tanggal bayar" required><button type="button" class="tombol sekunder" data-a="lepasCentang">Batal</button><button class="tombol">Simpan</button></form>`;
}
/** Segarkan keterangan baris, saringan, dan palang simpan tanpa menggambar ulang halaman. */
function segarkanBayar() {
  const kotak = $('#ceklisBayar'); if (!kotak) return;
  const id = kotak.dataset.id, ada = new Map(Admin.pemain(id).map(x => [x.id, x])), kata = Bayar.cari.trim().toLowerCase(); let tampak = 0;
  $$('.cek-baris', kotak).forEach(b => {
    const x = ada.get(b.dataset.id); if (!x) return;
    const kini = sudahBayar(x), dulu = x.lunas === 'YA', cocok = (Bayar.saring === 'SEMUA' || kini !== dulu || (Bayar.saring === 'SUDAH') === dulu) && [x.nama_pemesan, x.nama_punggung, x.nomor_punggung].join(' ').toLowerCase().includes(kata);
    $('input', b).checked = kini; b.hidden = !cocok; tampak += cocok; b.classList.toggle('sudah', kini); b.classList.toggle('berubah', kini !== dulu);
    tampilkan($('.cek-ket', b), kini !== dulu ? h`<span class="lencana kuning">${kini ? 'Belum disimpan' : 'Akan dibatalkan'}</span>` : dulu ? h`<span class="lencana hijau">${x.metode_lunas === 'CASH' ? 'Cash' : 'TF'}</span><small>${tglIndo(x.tgl_lunas)}</small>` : '');
  });
  if ($('#bayarKosong')) $('#bayarKosong').hidden = !!tampak;
  const u = ubahanBayar(id), masuk = u.filter(sudahBayar).length, batal = u.length - masuk, palang = $('.palang-bayar');
  palang.hidden = !u.length; $('b', palang).textContent = [masuk && `${masuk} orang bayar`, batal && `${batal} dibatalkan`].filter(Boolean).join(', ');
  $$('.pilihan, [type=date]', palang).forEach(e => { e.hidden = !masuk; });
}
UBAH.centangBayar = el => { Bayar.ubah.set(el.value, el.checked); segarkanBayar(); };
AKSI.centangSemua = () => { $$('#ceklisBayar .cek-baris:not([hidden]) input').forEach(i => Bayar.ubah.set(i.value, true)); segarkanBayar(); };
AKSI.saringBayar = b => { Bayar.saring = b.dataset.v; $$('[data-a=saringBayar]').forEach(x => x.setAttribute('aria-pressed', x === b)); segarkanBayar(); };
AKSI.lepasCentang = () => { ubahanBayar($('#ceklisBayar').dataset.id).forEach(x => Bayar.ubah.delete(x.id)); segarkanBayar(); };
document.addEventListener('input', e => { if (e.target.matches?.('[data-cari-bayar]')) { Bayar.cari = e.target.value; segarkanBayar(); } });
document.addEventListener('change', e => { if (e.target.closest?.('.palang-bayar')) Bayar[e.target.name] = e.target.value; });
addEventListener('beforeunload', e => { if (Admin.data?.pemain.some(x => sudahBayar(x) !== (x.lunas === 'YA'))) e.preventDefault(); });

FORM.simpanBayar = async v => {
  const id = $('#ceklisBayar').dataset.id, u = ubahanBayar(id), masuk = u.filter(sudahBayar).map(x => x.id), batal = u.filter(x => !sudahBayar(x)), tanggal = v.tanggal || hariIni();
  if (batal.length && !await konfirmasi('Batalkan pembayaran?', `${batal.map(namaPemain).slice(0, 5).join(', ')}${batal.length > 5 ? ` dan ${batal.length - 5} lainnya` : ''} kembali ke status belum bayar. Catatan pembayarannya ikut dibatalkan.`, 'Ya, simpan', 'Kembali')) return;
  const d = { id, bayar: masuk, batal: batal.map(x => x.id), metode: v.metode, tanggal };
  if (Admin.data.versi >= 7) Admin.cepat('lunas.banyak', d, `Pembayaran ${u.length} orang`);
  else satuPerSatu(d, Admin.pesanan(id), x => Admin.cepat('lunas.set', x, 'Pembayaran')); // server lama: tetap jalan, hanya lebih lama terkirim
  u.forEach(x => Bayar.ubah.delete(x.id)); Admin.gambar();
};
/** Uang tiap orang = harga jerseynya, dibatasi sisa tagihan tim supaya DP tidak terhitung dua kali. Sama dengan aturan di server. */
function satuPerSatu(d, p, fn) {
  const cari = i => Admin.data.pemain.find(x => x.id === i);
  d.batal.forEach(i => fn({ pemain_id: i, lunas: false }));
  d.bayar.forEach(i => fn({ pemain_id: i, lunas: true, metode: d.metode, tanggal: d.tanggal, jumlah: Math.max(0, Math.min(cari(i).harga_jual, Admin.hitung(p).sisa)) }));
}
LOKAL['lunas.banyak'] = (d, p) => satuPerSatu(d, p, x => LOKAL['lunas.set'](x, p));
