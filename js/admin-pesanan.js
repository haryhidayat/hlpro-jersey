// ============================================
// PANEL ADMIN: detail satu pesanan
// ============================================
const TAB = [['pemain', 'Pemain'], ['vendor', 'Vendor'], ['info', 'Info tim']];
const urlTim = (jenis, t) => `${location.origin}${location.pathname}#/${jenis === 'pj' ? 'tim' : 'sublim'}/${t}`;

function detailPesanan(id, tab) {
  const p = Admin.pesanan(id);
  if (!p) return h`<p class="kosong">Pesanan tidak ditemukan. <a href="#/admin/pesanan">Kembali ke daftar pesanan</a></p>`;
  const kepalaP = h`<a class="balik" href="#/admin/pesanan">${ikon('kembali')} Pesanan</a><section class="tim-kepala admin-tim">${kotakDesain(Admin.data.versi >= 4 && p.status !== 'BATAL' ? (p.kiper_sumber ? 'ADA' : 'TAMBAH') : p.kiper_sumber ? 'ADA' : '', p.id)}<div class="tim-info"><p class="kode-kecil">${p.kode}</p><h1>${p.nama_tim}</h1>${p.tgl_masuk_vendor ? h`<p class="tim-tgl">${ikon('kalender')} ${ketVendor(p)}</p>` : ''}`;
  if (p.status === 'BARU') return h`${kepalaP}${lencanaStatus('BARU')}</div></section><div class="dua-bidang"><section class="bidang"><h2>Data pemesan</h2><div class="kartu">${infoTim(p)}</div></section><section class="bidang"><h2>Setujui pesanan</h2><form class="kartu" data-f="setujui" novalidate><input type="hidden" name="id" value="${p.id}">${isianProduksi({})}<div class="baris-tombol"><button type="button" class="tombol sekunder" data-a="batalkan" data-id="${p.id}">Tolak</button><button class="tombol">Setujui pesanan</button></div></form></section></div>`;
  if (p.status === 'BATAL') return h`${kepalaP}${lencanaStatus('BATAL')}</div></section><section class="bidang"><div class="kartu">${infoTim(p)}<div class="baris-tombol kiri"><button class="tombol sekunder" data-a="setStatus" data-id="${p.id}" data-s="${p.vendor_id ? 'DESAIN' : 'BARU'}">Aktifkan lagi</button><button class="tombol" data-a="hapusPesanan" data-id="${p.id}">${ikon('hapus')} Hapus permanen</button></div></div></section>`;
  return h`${kepalaP}<div class="ubah-status" role="group" aria-label="Status pengerjaan">${TAHAP.map(s => h`<button data-a="setStatus" data-id="${p.id}" data-s="${s}" aria-pressed="${String(s === p.status)}">${STATUS[s]}</button>`)}</div></div></section>
  <div class="aksi-tim"><button class="tombol ${p.terkunci ? 'sekunder' : ''}" data-a="kunci" data-id="${p.id}">${ikon(p.terkunci ? 'buka' : 'kunci')} ${p.terkunci ? 'Buka kunci' : 'Kunci data'}</button><button class="tombol sekunder" data-a="link" data-id="${p.id}" data-jenis="pj">${ikon('tautan')} Link PJ</button><button class="tombol sekunder" data-a="link" data-id="${p.id}" data-jenis="sublim">${ikon('tautan')} Link sublim</button><a class="tombol sekunder" href="#/admin/bayar/${p.id}">${ikon('ceklis')} Pembayaran</a><a class="tombol sekunder" href="#/admin/keuangan/${p.id}">${ikon('dompet')} Keuangan</a></div>
  <nav class="tab" aria-label="Bagian pesanan">${TAB.map(t => h`<a href="#/admin/pesanan/${p.id}/${t[0]}" ${t[0] === tab ? mentah('aria-current="page"') : ''}>${t[1]}</a>`)}</nav>
  <div class="isi-tab">${(ISI_TAB[tab] || ISI_TAB.pemain)(p)}</div>`;
}
const infoTim = p => h`<dl class="info">${[['Penanggung jawab', p.pj_nama], ['WhatsApp', p.pj_wa ? h`<a href="https://wa.me/${p.pj_wa.replace(/\D/g, '').replace(/^0/, '62')}" target="_blank" rel="noopener">${p.pj_wa}</a>` : ''], ['Perkiraan jumlah', p.perkiraan_jumlah || ''], ['Desain', p.desain_sumber === 'KATALOG' ? Admin.nama('katalog', p.katalog_id) : p.desain_sumber ? 'Unggahan pemesan' : ''], ['Catatan', p.catatan], ['Masuk', tglIndo(p.dibuat_pada)]].map(([a, b]) => h`<div><dt>${a}</dt><dd>${b || '-'}</dd></div>`)}</dl>`;
const isianProduksi = p => { const D = Admin.data, ada = (d, id) => d.filter(x => x.aktif || x.id === id); return h`
  <div class="dua"><label class="isian"><span>Vendor</span><select name="vendor_id" required data-c="pilihVendor">${opsi(ada(D.vendor, p.vendor_id), p.vendor_id)}</select></label><label class="isian"><span>Panduan ukuran</span><select name="size_chart_id" required>${opsi(D.chart, p.size_chart_id, 'Ikut vendor')}</select></label></div>
  ${p.id ? '' : isianTambahan()}`; };
UBAH.pilihVendor = el => { const v = Admin.data.vendor.find(x => x.id === el.value); if (v) el.form.size_chart_id.value = v.size_chart_id; };
/** Ubah layar, kirim di belakang, lalu gambar ulang. */
const simpanCepat = (action, data, label, setelah) => { Admin.cepat(action, data, label, setelah); Admin.gambar(); };
FORM.setujui = (v, f) => { if (periksaForm(f)) simpanCepat('pesanan.setujui', rapikanHarga(v), 'Persetujuan'); };
AKSI.batalkan = async b => { if (await konfirmasi('Batalkan pesanan ini?', 'Link PJ dan sublim berhenti berlaku. Pesanan tidak dihitung di laporan, dan bisa diaktifkan lagi atau dihapus permanen nanti.', 'Batalkan pesanan', 'Kembali')) simpanCepat('pesanan.status', { id: b.dataset.id, status: 'BATAL' }, 'Status'); };
AKSI.hapusPesanan = async b => {
  if (Admin.data.versi < 5) return toast('Pasang Kode.gs terbaru dulu supaya pesanan bisa dihapus.', 'galat');
  const p = Admin.pesanan(b.dataset.id), n = Admin.pemain(p.id).length, bayar = ['bayarTim', 'bayarVendor', 'keluar'].some(t => Admin.data[t]?.some(x => x.pesanan_id === p.id && x.batal !== 'YA'));
  if (!await konfirmasi(`Hapus ${p.nama_tim}?`, `Pesanan${n ? `, ${n} pemain` : ''}${bayar ? ', dan catatan pembayaran serta pengeluarannya' : ''} dihapus permanen dan tidak bisa dikembalikan.${bayar ? ' Saldo ikut menyesuaikan.' : ''}`, 'Hapus permanen', 'Kembali')) return;
  Admin.cepat('pesanan.hapus', { id: p.id }, 'Penghapusan'); location.hash = '#/admin/pesanan';
};
AKSI.setStatus = b => { if (b.getAttribute('aria-pressed') === 'true') return; simpanCepat('pesanan.status', { id: b.dataset.id, status: b.dataset.s }, 'Status'); };

/** Pastikan isian tabel sudah terkirim sebelum aksi lain. */
async function simpanDulu() { if (!penyimpanAktif) return; await penyimpanAktif.jalan(); if (penyimpanAktif?.kotor) throw new Error('Perubahan daftar pemain belum tersimpan. Coba simpan lagi dulu.'); }

AKSI.kunci = async b => {
  const p = Admin.pesanan(b.dataset.id), kunci = !p.terkunci;
  if (kunci) {
    const pm = Admin.pemain(p.id), chart = Admin.chart(p.size_chart_id), salah = pm.map((x, i) => cariUkuran(chart, x.kelompok, x.ukuran) ? 0 : i + 1).filter(Boolean);
    if (!pm.length) return toast('Daftar pemain masih kosong.', 'galat');
    if (salah.length) return toast(`Ukuran belum benar pada baris ${salah.slice(0, 5).join(', ')}. Perbaiki dulu sebelum dikunci.`, 'galat');
  }
  if (!await konfirmasi(kunci ? 'Kunci data pemain?' : 'Buka kunci data?', kunci ? 'PJ tidak bisa mengubah daftar lagi, tetapi masih bisa menyalinnya. Halaman sublim akan bertanda "Data final".' : 'PJ bisa mengubah daftar pemain lagi, dan halaman sublim bertanda "Data belum final".', kunci ? 'Kunci data' : 'Buka kunci')) return;
  simpanCepat('pesanan.kunci', { id: p.id, kunci }, kunci ? 'Kunci data' : 'Buka kunci');
};
AKSI.link = b => {
  const { id, jenis } = b.dataset, p = Admin.pesanan(id); if (!p.token_pj) return toast('Pesanan masih disimpan. Tunggu sebentar lalu coba lagi.', 'galat');
  const url = urlTim(jenis, jenis === 'pj' ? p.token_pj : p.token_sublim);
  dialog(jenis === 'pj' ? 'Link untuk PJ' : 'Link untuk sublim', h`<p>${jenis === 'pj' ? 'Kirim ke penanggung jawab tim untuk mengisi daftar pemain. Harga tidak terlihat di link ini.' : 'Kirim ke pihak sublim. Harga, status lunas, vendor, dan kontak PJ tidak terlihat di link ini.'}</p>${jenis === 'sublim' && !p.terkunci ? h`<p class="catatan awas">${ikon('awas')} Data belum dikunci, jadi daftar masih bisa berubah.</p>` : ''}<input class="url" readonly value="${url}" aria-label="Link"><div class="baris-tombol"><button class="tombol sekunder" data-a="gantiLink" data-id="${id}" data-jenis="${jenis}">Buat link baru</button><a class="tombol sekunder" href="${url}" target="_blank" rel="noopener">Buka</a><button class="tombol" data-a="salinLink" data-url="${url}">${ikon('salin')} Salin link</button></div>`);
};
AKSI.salinLink = b => salin(b.dataset.url, null, 'Link tersalin.');
AKSI.gantiLink = async b => { const d = b.closest('dialog'), { id, jenis } = b.dataset; if (!await konfirmasi('Buat link baru?', 'Link yang lama langsung tidak berlaku.', 'Buat link baru')) return; proses(b, async () => { await simpanDulu(); await Admin.kirim('pesanan.gantiLink', { id, jenis }); d.close(); AKSI.link({ dataset: { id, jenis } }); }); };
AKSI.nota = b => proses(b, async () => { await simpanDulu(); const p = Admin.pesanan(b.dataset.id), pm = Admin.pemain(p.id); if (!pm.length) throw new Error('Daftar pemain masih kosong, jadi nota belum bisa dibuat.'); await notaPdf(p, pm, Admin.data.bayarTim.filter(x => x.pesanan_id === p.id && x.batal !== 'YA').sort((a, c) => a.tanggal.localeCompare(c.tanggal)), Admin.hitung(p)); toast('Nota diunduh.'); });

// ============================================
// ISI TAB
// ============================================
const ISI_TAB = {
  pemain: p => h`<section class="kartu bidang"><div class="bidang-kepala"><div><h2>Daftar pemain</h2><button type="button" class="simpan" id="simpan" data-a="simpanPJ" aria-live="polite"></button></div><div class="alat"><button class="tombol sekunder" data-a="chartAdmin" data-id="${p.id}">${ikon('penggaris')} Panduan ukuran</button><button class="tombol sekunder" data-a="tempelAdmin">${ikon('tempel')} Tempel data</button><button class="tombol sekunder" data-a="salinAdmin">${ikon('salin')} Salin</button><button class="tombol sekunder" data-a="excelAdmin" data-id="${p.id}">${ikon('unduh')} Excel</button></div></div>${p.terkunci ? h`<p class="catatan">${ikon('kunci')} Terkunci untuk PJ. Anda masih bisa memperbaiki data di sini.</p>` : ''}<div id="grid"></div></section><section class="kartu bidang" id="statAdmin"></section>`,
  vendor: p => h`<section class="kartu bidang"><h2>Pengerjaan vendor</h2><form data-f="kerjaVendor" novalidate><input type="hidden" name="id" value="${p.id}"><div class="dua"><label class="isian"><span>Tanggal masuk vendor</span><input type="date" name="tgl_masuk_vendor" value="${p.tgl_masuk_vendor}"></label><label class="isian"><span>Tanggal selesai</span><input type="date" name="tgl_selesai_vendor" value="${p.tgl_selesai_vendor}"></label></div>
      ${p.tgl_masuk_vendor ? h`<p class="lama-kerja">${ketVendor(p)}</p>` : h`<p class="catatan">Tanggal masuk terisi otomatis saat status diubah ke Produksi, dan tanggal selesai saat diubah ke Selesai. Keduanya bisa dibetulkan di sini.</p>`}
      ${pilihan('nilai_vendor', 'Nilai hasil jersey (5 paling bagus)', [['0', 'Belum'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']], p.nilai_vendor)}<button class="tombol">Simpan pengerjaan</button></form></section>`,
  info: p => h`<div class="dua-bidang"><section class="kartu bidang"><h2>Info tim</h2>${infoTim(p)}</section><section class="kartu bidang"><h2>Produksi</h2><dl class="info">${[['Vendor', Admin.nama('vendor', p.vendor_id)], ['Panduan ukuran', Admin.nama('chart', p.size_chart_id)], ['Tambahan', daftarHarga(p) ? (p.tambahan || '').split(',').map(i => daftarHarga(p)[i]?.n).filter(Boolean).join(', ') : ''], ['Percepatan', p.cepat ? 'Ya' : 'Tidak']].map(([a, b]) => h`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></section></div><div class="baris-tombol kiri"><button class="tombol" data-a="pesananUbah" data-id="${p.id}">${ikon('ubah')} Ubah data pesanan</button><button class="tombol sekunder" data-a="batalkan" data-id="${p.id}">Batalkan pesanan</button></div>`
};
// Isi menu Keuangan untuk satu tim
const ISI_TAB_UANG = {
  harga: tabHarga,
  bayar(p, k) {
    const pm = Admin.pemain(p.id), riwayat = Admin.data.bayarTim.filter(b => b.pesanan_id === p.id && b.batal !== 'YA').sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    const semua = pm.length && k.lunasN === pm.length, pesan = k.sisa < 0 ? `Pembayaran lebih ${rp(-k.sisa)} dari tagihan.` : semua && k.sisa > 0 ? `Semua pemain sudah dicentang, tetapi tagihan masih kurang ${rp(k.sisa)}.` : pm.length && !semua && k.sisa === 0 && k.total ? 'Tagihan sudah tertutup, tetapi masih ada pemain yang belum dicentang.' : '';
    return h`${pesan ? h`<p class="catatan awas">${ikon('awas')} ${pesan}</p>` : ''}<div class="dua-bidang lebar-kiri"><section class="kartu bidang"><div class="bidang-kepala"><div><h2>Ceklis lunas</h2><p class="kecil">${k.lunasN} dari ${pm.length} pemain</p></div><button class="tombol" data-a="lunasSemua" data-id="${p.id}" ${!pm.length || (semua && k.sisa <= 0) ? 'disabled' : ''}>${ikon('cek')} Lunas semua</button></div>
      ${pm.length ? h`<div class="ceklis">${pm.map(x => h`<div class="cek-baris ${x.lunas ? 'sudah' : ''}"><label class="cek"><input type="checkbox" data-c="lunas" data-id="${x.id}" ${x.lunas ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><span><b>${x.nama_pemesan || x.nama_punggung || 'Tanpa nama'}</b><small>${[x.nama_punggung, x.nomor_punggung && 'No. ' + x.nomor_punggung, labelUkuran(x)].filter(Boolean).join(' · ')}</small></span></label><span class="cek-ket">${x.lunas ? h`<span class="lencana hijau">${x.metode_lunas === 'CASH' ? 'Cash' : 'TF'}</span><small>${tglIndo(x.tgl_lunas)}</small>` : ''}</span><button class="harga" data-a="ubahHarga" data-id="${x.id}" aria-label="Ubah harga ${x.nama_pemesan}">${rp(x.harga_jual)} ${ikon('ubah')}</button></div>`)}</div>` : h`<p class="kosong">Belum ada pemain. Isi daftar pemain dulu.</p>`}</section>
    <div><section class="kartu bidang"><h2>Catat pembayaran tim</h2><form data-f="bayar" novalidate><input type="hidden" name="id" value="${p.id}"><input type="hidden" name="untuk" value="tim">${pilihan('jenis', 'Jenis', [['DP', 'DP'], ['PELUNASAN', 'Pelunasan']])}${isianBayar(k.sisa)}<button class="tombol">Simpan pembayaran</button></form></section><section class="kartu bidang"><h2>Riwayat pembayaran</h2>${daftarBayar(riwayat, 'tim')}</section></div></div>`;
  },
  vendor(p, k) {
    const g = kelompokHarga(p, 'modal');
    const riwayat = Admin.data.bayarVendor.filter(b => b.pesanan_id === p.id && b.batal !== 'YA').sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    return h`<div class="dua-bidang lebar-kiri"><div><section class="kartu bidang"><h2>Tagihan ${Admin.nama('vendor', p.vendor_id)}</h2><table class="tabel tagihan"><thead><tr><th>Rincian</th><th class="n">Jumlah</th><th class="n">Subtotal</th></tr></thead><tbody>${g.map(x => h`<tr><td class="lipat">${x.nama}<small>${rp(x.harga)}</small></td><td class="n">${x.n} ${x.satuan || 'jersey'}</td><td class="n">${rp(x.harga * x.n)}</td></tr>`)}</tbody><tfoot><tr><th colspan="2">Total tagihan</th><td class="n">${rp(k.modal)}</td></tr><tr><th colspan="2">Sudah dibayar</th><td class="n">${rp(k.keVendor)}</td></tr><tr class="sisa"><th colspan="2">${k.sisaVendor < 0 ? 'Lebih bayar' : 'Sisa'}</th><td class="n">${rp(Math.abs(k.sisaVendor))}</td></tr></tfoot></table></section>
</div>
    <div><section class="kartu bidang"><h2>Catat bayar ke vendor</h2><form data-f="bayar" novalidate><input type="hidden" name="id" value="${p.id}"><input type="hidden" name="untuk" value="vendor">${isianBayar(k.sisaVendor)}<button class="tombol">Simpan pembayaran</button></form></section><section class="kartu bidang"><h2>Riwayat bayar vendor</h2>${daftarBayar(riwayat, 'vendor')}</section></div></div>`;
  }
};
const pilihan = (nama, judul, d, kini = d[0][0]) => h`<fieldset class="pilihan"><legend>${judul}</legend>${d.map(([v, l]) => h`<label><input type="radio" name="${nama}" value="${v}" ${v === String(kini || d[0][0]) ? 'checked' : ''}><span>${l}</span></label>`)}</fieldset>`;
const METODE = [['TF', 'Transfer'], ['CASH', 'Cash']];
const isianBayar = sisa => h`<label class="isian"><span>Jumlah</span>${isianRp('jumlah', '', 'required')}${sisa > 0 ? h`<button type="button" class="isi-sisa" data-a="isiSisa" data-n="${sisa}">Isi sisa ${rp(sisa)}</button>` : ''}</label>${pilihan('metode', 'Cara bayar', METODE)}<label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${hariIni()}" required></label><label class="isian"><span>Catatan <i>opsional</i></span><input name="catatan" maxlength="120"></label>`;
AKSI.isiSisa = b => { $('input[name=jumlah]', b.closest('form')).value = Number(b.dataset.n).toLocaleString('id-ID'); };
const daftarBayar = (d, jenis) => d.length ? h`<ul class="riwayat">${d.map(b => h`<li><span><b>${rp(b.jumlah)}</b><small>${tglIndo(b.tanggal)} · ${b.metode === 'CASH' ? 'Cash' : 'Transfer'}${b.jenis ? ' · ' + (b.jenis === 'DP' ? 'DP' : 'Pelunasan') : ''}${b.catatan ? ' · ' + b.catatan : ''}</small></span><button class="tombol-ikon" data-a="batalBayar" data-id="${b.id}" data-jenis="${jenis}" aria-label="Batalkan pembayaran ${rp(b.jumlah)}">${ikon('hapus')}</button></li>`)}</ul>` : h`<p class="kosong">Belum ada pembayaran.</p>`;

function pasangDetail(id, tab) {
  const p = Admin.pesanan(id); if (!p) return;
  muatDesainAdmin(p, false); if (p.kiper_sumber) muatDesainAdmin(p, true);
  penyimpanAktif = null;
  if (tab !== 'pemain' || p.status === 'BARU' || p.status === 'BATAL') return;
  const chart = Admin.chart(p.size_chart_id);
  const grid = Admin.grid = new Grid($('#grid'), { pemain: Admin.pemain(id).map(x => ({ id: x.id, nama_pemesan: x.nama_pemesan, nama_punggung: x.nama_punggung, nomor_punggung: x.nomor_punggung, kelompok: x.kelompok, ukuran: x.ukuran, setelan: x.setelan === 'YA', keterangan: x.keterangan, warna: x.warna, lunas: x.lunas === 'YA' })), chart, kunci: id, bisaWarna: Admin.data.versi >= 6, tampilLunas: false, saatUbah: () => { salinKeData(); penyimpanAktif.ubah(); segar(); } });
  const segar = () => tampilkan($('#statAdmin'), h`<div class="bidang-kepala"><h2>Jumlah per ukuran</h2><button class="tombol sekunder" data-a="salinStatAdmin" data-id="${id}">${ikon('salin')} Salin statistik</button></div>${tampilStatistik(statistik(grid.data(), chart))}`);
  // Data di layar langsung ikut berubah supaya tab lain tidak menampilkan data lama
  const salinKeData = () => { const lama = Object.fromEntries(Admin.pemain(id).map(x => [x.id, x])), kini = Admin.pesanan(id), daftar = daftarHarga(kini); Admin.data.pemain = Admin.data.pemain.filter(x => x.pesanan_id !== id).concat(grid.data().map((x, i) => ({ pesanan_id: id, kategori_harga_id: kini.kategori_harga_id, harga_jual: kini.harga_jual_default, harga_modal: kini.harga_modal_default, lunas: '', ...lama[x.id], ...x, setelan: x.setelan ? 'YA' : '', urutan: i + 1 })).map(x => { const r = rincian(kini, x, daftar); return { ...x, harga_jual: r.jual, harga_modal: r.modal }; })); };
  segar();
  const pegang = { get revisi() { return Admin.pesanan(id).revisi; }, set revisi(v) { Admin.pesanan(id).revisi = v; } };
  penyimpanAktif = new Penyimpan(async () => {
    if (sedangDibuat[id]) await sedangDibuat[id];
    const r = await Antrean.giliran(() => Api.admin('pemain.simpan', { id, revisi: pegang.revisi, pemain: grid.data() }));
    pegang.revisi = r.data.pesanan.revisi; Admin.serap(r, true);
  }, (s, e) => {
    statusSimpan($('#simpan'), s);
    if (s !== 'gagal') return;
    if (e.kode === 'KONFLIK') { const pm = e.data.pemain.map(x => ({ ...x, setelan: x.setelan === 'YA', lunas: x.lunas === 'YA' })); return atasiKonflik(e.data.pesanan.revisi, pm, pegang, grid).then(() => { salinKeData(); segar(); }); }
    toast(e.message, 'galat');
  });
  penyimpanAktif.id = id;
}
const sedangDibuat = {}; // pesanan yang belum sampai ke server; isian pemainnya menunggu giliran
const cacheDesain = {};
function muatDesainAdmin(p, kiper) {
  const [sumber, kat, file] = kiper ? [p.kiper_sumber, p.kiper_katalog_id, p.kiper_file_id] : [p.desain_sumber, p.katalog_id, p.desain_file_id], k = Admin.data.katalog.find(x => x.id === kat);
  muatDesain($(kiper ? '#desainKiper' : '#desainTim'), sumber === 'KATALOG' && k ? { sumber: 'KATALOG', nama: k.nama, file_id: k.file_id } : { sumber: file ? 'UPLOAD' : '' }, () => cacheDesain[file] ||= Api.admin('admin.desain', { id: p.id, kiper }).catch(e => { delete cacheDesain[file]; throw e; }));
}
AKSI.chartAdmin = b => { const p = Admin.pesanan(b.dataset.id); dialogChart(Admin.chart(p.size_chart_id), Admin.data.chart.find(c => c.id === p.size_chart_id)?.toleransi); };
AKSI.tempelAdmin = () => Admin.grid.dialogTempel();
AKSI.salinAdmin = () => salinTabel([JUDUL_SALIN, ...barisSalin(Admin.grid.data())]);
AKSI.excelAdmin = b => { const p = Admin.pesanan(b.dataset.id); unduhPemain({ kode: p.kode, nama_tim: p.nama_tim, terkunci: p.terkunci }, Admin.grid.data(), Admin.chart(p.size_chart_id)); };
AKSI.salinStatAdmin = b => salinTabel(barisStatistik(statistik(Admin.grid.data(), Admin.chart(Admin.pesanan(b.dataset.id).size_chart_id))), 'Statistik tersalin.');

// ---------- pembayaran ----------
UBAH.lunas = async el => {
  const x = Admin.data.pemain.find(y => y.id === el.dataset.id), k = Admin.hitung(Admin.pesanan(x.pesanan_id)), nama = x.nama_pemesan || x.nama_punggung;
  if (!el.checked) {
    el.checked = true;
    const b = Admin.data.bayarTim.find(y => y.pemain_id === x.id && y.batal !== 'YA');
    if (await konfirmasi('Batalkan lunas?', `${nama} kembali ke status belum lunas.` + (b ? ` Catatan uang masuk ${rp(b.jumlah)} ikut dibatalkan.` : ''), 'Batalkan lunas', 'Kembali')) simpanCepat('lunas.set', { pemain_id: x.id, lunas: false }, 'Batal lunas');
    return;
  }
  el.checked = false;
  const usul = Math.max(0, Math.min(x.harga_jual, k.sisa));
  dialog('Tandai lunas', h`<form data-f="lunas"><input type="hidden" name="pemain_id" value="${x.id}"><p><b>${nama}</b>, harga ${rp(x.harga_jual)}</p>${pilihan('metode', 'Cara bayar', METODE)}<label class="isian"><span>Uang masuk</span>${isianRp('jumlah', usul)}<small>Kosongkan kalau sudah tertutup DP. Sisa tagihan tim ${rp(Math.max(0, k.sisa))}.</small></label><label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${hariIni()}" required></label><button class="tombol besar">Tandai lunas</button></form>`, 'kecil');
};
FORM.lunas = (v, f) => { f.closest('dialog').close(); simpanCepat('lunas.set', { ...v, lunas: true, jumlah: angka(v.jumlah) }, 'Lunas'); };
AKSI.lunasSemua = b => { const p = Admin.pesanan(b.dataset.id), k = Admin.hitung(p); dialog('Lunas semua', h`<form data-f="lunasSemua"><input type="hidden" name="id" value="${p.id}"><p>Semua ${k.jumlah} pemain ditandai lunas${k.sisa > 0 ? h`, dan sisa tagihan <b>${rp(k.sisa)}</b> dicatat sebagai uang masuk` : ''}.</p>${pilihan('metode', 'Cara bayar', METODE)}<label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${hariIni()}" required></label><button class="tombol besar">Tandai semua lunas</button></form>`, 'kecil'); };
FORM.lunasSemua = (v, f) => { f.closest('dialog').close(); simpanCepat('lunas.semua', v, 'Lunas semua'); };
FORM.bayar = (v, f) => { if (!periksaForm(f)) return; const jumlah = angka(v.jumlah); if (!jumlah) throw new Error('Jumlah pembayaran wajib diisi.'); simpanCepat(v.untuk === 'vendor' ? 'bayar.vendor' : 'bayar.tim', { ...v, jumlah }, 'Pembayaran'); };
AKSI.batalBayar = async b => { const { id, jenis } = b.dataset; if (id.startsWith('sementara')) return toast('Pembayaran masih disimpan. Tunggu sebentar.', 'galat'); const x = Admin.data[jenis === 'vendor' ? 'bayarVendor' : 'bayarTim'].find(y => y.id === id); if (await konfirmasi('Batalkan pembayaran?', `Catatan ${rp(x.jumlah)} tanggal ${tglIndo(x.tanggal)} tidak dihitung lagi.` + (x.pemain_id ? ' Centang lunas pemainnya ikut dibatalkan.' : ''), 'Batalkan pembayaran', 'Kembali')) simpanCepat('bayar.batal', { bayar_id: id, jenis }, 'Pembatalan'); };
FORM.kerjaVendor = v => {
  if (v.tgl_selesai_vendor && !v.tgl_masuk_vendor) throw new Error('Isi tanggal masuk vendor dulu.');
  if (v.tgl_selesai_vendor && v.tgl_selesai_vendor < v.tgl_masuk_vendor) throw new Error('Tanggal selesai tidak boleh sebelum tanggal masuk.');
  simpanCepat('pesanan.vendor', { ...v, nilai_vendor: Number(v.nilai_vendor) }, 'Pengerjaan vendor');
};

// ---------- tambah & ubah pesanan ----------
const isianDesain = (judul, kat, file, awalan) => h`<div class="dua"><label class="isian"><span>${judul} dari katalog <i>opsional</i></span><select name="${awalan}katalog_id">${opsi(Admin.data.katalog.filter(k => k.aktif || k.id === kat), kat, 'Tidak memakai katalog')}</select></label><label class="isian"><span>${file ? 'Ganti berkas' : 'Atau unggah'} <i>opsional</i></span><input type="file" name="${awalan}berkas" accept="image/jpeg,image/png,image/webp,application/pdf"></label></div>`;
const pilihDesainAdmin = p => h`${isianDesain('Jersey player', p.katalog_id, p.desain_file_id, '')}${Admin.data.versi >= 4 ? h`${isianDesain('Jersey kiper', p.kiper_katalog_id, p.kiper_file_id, 'kiper_')}${p.kiper_sumber ? h`<label class="cek"><input type="checkbox" name="kiper_hapus"><span class="kotak">${ikon('cek')}</span><span>Hapus desain kiper</span></label>` : ''}` : ''}`;
AKSI.pesananBaru = () => dialog('Pesanan baru', h`<form data-f="pesananSimpan" novalidate>${isianTim({}, false)}${pilihDesainAdmin({})}<hr>${isianProduksi({})}<button class="tombol besar">Buat pesanan</button></form>`);
AKSI.pesananUbah = b => { const p = Admin.pesanan(b.dataset.id); dialog('Ubah data pesanan', h`<form data-f="pesananSimpan" novalidate><input type="hidden" name="id" value="${p.id}">${isianTim(p, false)}${pilihDesainAdmin(p)}<hr>${isianProduksi(p)}<button class="tombol besar">Simpan perubahan</button></form>`); };
FORM.pesananSimpan = async (v, f) => {
  if (!periksaForm(f)) return;
  const { berkas, kiper_berkas, ...d } = rapikanHarga(v), lama = v.id && Admin.pesanan(v.id);
  if (berkas?.size) { d.file = await bacaFile(berkas); delete d.katalog_id; } else if (lama && lama.katalog_id === d.katalog_id) delete d.katalog_id;
  if (kiper_berkas?.size) { d.kiper_file = await bacaFile(kiper_berkas); delete d.kiper_katalog_id; } else if (lama && lama.kiper_katalog_id === d.kiper_katalog_id) delete d.kiper_katalog_id;
  // Gambar yang baru diunggah tidak perlu diambil lagi dari server
  const setelah = r => { const p = r.data.pesanan; if (d.file) cacheDesain[p.desain_file_id] = Promise.resolve({ data: d.file }); if (d.kiper_file) cacheDesain[p.kiper_file_id] = Promise.resolve({ data: d.kiper_file }); };
  if (lama) { f.closest('dialog').close(); return simpanCepat('pesanan.ubah', d, 'Data pesanan', setelah); }
  if (Admin.data.versi < 4) { await simpanDulu(); const r = await Admin.kirim('pesanan.buat', d); f.closest('dialog').close(); location.hash = '#/admin/pesanan/' + r.data.pesanan.id; return; }
  d.id_baru = idBaru(); f.closest('dialog').close();
  const id = d.id_baru, janji = sedangDibuat[id] = Admin.cepat('pesanan.buat', d, 'Pesanan ' + d.nama_tim, setelah);
  janji.then(() => { delete sedangDibuat[id]; }, () => { if (location.hash.includes(id)) location.hash = '#/admin/pesanan'; });
  location.hash = '#/admin/pesanan/' + id;
};
