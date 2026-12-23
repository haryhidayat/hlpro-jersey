// ============================================
// PANEL ADMIN: detail satu pesanan
// ============================================
const TAB = [['pemain', 'Pemain'], ['bayar', 'Pembayaran'], ['vendor', 'Modal & vendor'], ['info', 'Info tim']];
const urlTim = (jenis, t) => `${location.origin}${location.pathname}#/${jenis === 'pj' ? 'tim' : 'sublim'}/${t}`;

function detailPesanan(id, tab) {
  const p = Admin.pesanan(id);
  if (!p) return h`<p class="kosong">Pesanan tidak ditemukan. <a href="#/admin/pesanan">Kembali ke daftar pesanan</a></p>`;
  const kepalaP = h`<a class="balik" href="#/admin/pesanan">${ikon('kembali')} Pesanan</a><section class="tim-kepala admin-tim"><div class="desain-kotak" id="desainTim"></div><div class="tim-info"><p class="kode-kecil">${p.kode}</p><h1>${p.nama_tim}</h1>${p.tgl_masuk_vendor ? h`<p class="tim-tgl">${ikon('kalender')} ${ketVendor(p)}</p>` : ''}`;
  if (p.status === 'BARU') return h`${kepalaP}${lencanaStatus('BARU')}</div></section><div class="dua-bidang"><section class="bidang"><h2>Data pemesan</h2><div class="kartu">${infoTim(p)}</div></section><section class="bidang"><h2>Setujui pesanan</h2><form class="kartu" data-f="setujui" novalidate><input type="hidden" name="id" value="${p.id}">${isianProduksi({})}<div class="baris-tombol"><button type="button" class="tombol sekunder" data-a="batalkan" data-id="${p.id}">Tolak</button><button class="tombol">Setujui pesanan</button></div></form></section></div>`;
  if (p.status === 'BATAL') return h`${kepalaP}${lencanaStatus('BATAL')}</div></section><section class="bidang"><div class="kartu">${infoTim(p)}<button class="tombol sekunder" data-a="setStatus" data-id="${p.id}" data-s="${p.vendor_id ? 'DESAIN' : 'BARU'}">Aktifkan lagi</button></div></section>`;
  const k = Admin.hitung(p);
  return h`${kepalaP}<div class="ubah-status" role="group" aria-label="Status pengerjaan">${TAHAP.map(s => h`<button data-a="setStatus" data-id="${p.id}" data-s="${s}" aria-pressed="${String(s === p.status)}">${STATUS[s]}</button>`)}</div></div></section>
  <div class="aksi-tim"><button class="tombol ${p.terkunci ? 'sekunder' : ''}" data-a="kunci" data-id="${p.id}">${ikon(p.terkunci ? 'buka' : 'kunci')} ${p.terkunci ? 'Buka kunci' : 'Kunci data'}</button><button class="tombol sekunder" data-a="link" data-id="${p.id}" data-jenis="pj">${ikon('tautan')} Link PJ</button><button class="tombol sekunder" data-a="link" data-id="${p.id}" data-jenis="sublim">${ikon('tautan')} Link sublim</button><button class="tombol sekunder" data-a="nota" data-id="${p.id}">${ikon('nota')} Nota PDF</button></div>
  <div class="uang-ringkas">${[['Total jual', k.total], ['Uang masuk', k.masuk], [k.sisa < 0 ? 'Lebih bayar' : 'Sisa tim', Math.abs(k.sisa), k.sisa !== 0 && 'penting'], ['Untung', k.untung]].map(([a, b, c]) => h`<div class="${c}"><span>${a}</span><b>${rp(b)}</b></div>`)}</div>
  <nav class="tab" aria-label="Bagian pesanan">${TAB.map(t => h`<a href="#/admin/pesanan/${p.id}/${t[0]}" ${t[0] === tab ? mentah('aria-current="page"') : ''}>${t[1]}</a>`)}</nav>
  <div class="isi-tab">${(ISI_TAB[tab] || ISI_TAB.pemain)(p, k)}</div>`;
}
const infoTim = p => h`<dl class="info">${[['Penanggung jawab', p.pj_nama], ['WhatsApp', p.pj_wa ? h`<a href="https://wa.me/${p.pj_wa.replace(/\D/g, '').replace(/^0/, '62')}" target="_blank" rel="noopener">${p.pj_wa}</a>` : ''], ['Perkiraan jumlah', p.perkiraan_jumlah || ''], ['Desain', p.desain_sumber === 'KATALOG' ? Admin.nama('katalog', p.katalog_id) : p.desain_sumber ? 'Unggahan pemesan' : ''], ['Catatan', p.catatan], ['Masuk', tglIndo(p.dibuat_pada)]].map(([a, b]) => h`<div><dt>${a}</dt><dd>${b || '-'}</dd></div>`)}</dl>`;
const isianProduksi = p => { const D = Admin.data, ada = (d, id) => d.filter(x => x.aktif || x.id === id); return h`
  <div class="dua"><label class="isian"><span>Vendor</span><select name="vendor_id" required data-c="pilihVendor">${opsi(ada(D.vendor, p.vendor_id), p.vendor_id)}</select></label><label class="isian"><span>Panduan ukuran</span><select name="size_chart_id" required>${opsi(D.chart, p.size_chart_id, 'Ikut vendor')}</select></label></div>
  <label class="isian"><span>Kategori harga</span><select name="kategori_harga_id" required data-c="pilihKategori">${opsi(ada(D.kategori, p.kategori_harga_id), p.kategori_harga_id)}</select></label>
  <div class="dua"><label class="isian"><span>Harga jual per jersey</span>${isianRp('harga_jual', p.harga_jual_default, 'required')}</label><label class="isian"><span>Harga modal per jersey</span>${isianRp('harga_modal', p.harga_modal_default, 'required')}<small>Hanya terlihat oleh Anda</small></label></div>`; };
UBAH.pilihVendor = el => { const v = Admin.data.vendor.find(x => x.id === el.value); if (v) el.form.size_chart_id.value = v.size_chart_id; };
UBAH.pilihKategori = el => { const k = Admin.data.kategori.find(x => x.id === el.value); if (k?.harga_jual) el.form.harga_jual.value = k.harga_jual.toLocaleString('id-ID'); };
const rapikanHarga = v => ({ ...v, harga_jual: angka(v.harga_jual), harga_modal: angka(v.harga_modal) });
FORM.setujui = async (v, f) => { if (periksaForm(f)) await Admin.kirim('pesanan.setujui', rapikanHarga(v)); };
AKSI.batalkan = async b => { if (await konfirmasi('Batalkan pesanan ini?', 'Link PJ dan sublim berhenti berlaku. Pesanan tidak dihitung di laporan, dan bisa diaktifkan lagi nanti.', 'Batalkan pesanan', 'Kembali')) proses(b, () => Admin.kirim('pesanan.status', { id: b.dataset.id, status: 'BATAL' })); };
AKSI.setStatus = b => { if (b.getAttribute('aria-pressed') === 'true') return; proses(b, async () => { await simpanDulu(); await Admin.kirim('pesanan.status', { id: b.dataset.id, status: b.dataset.s }); }); };

/** Pastikan isian tabel sudah terkirim sebelum aksi lain. */
async function simpanDulu() { if (!penyimpanAktif) return; await penyimpanAktif.jalan(); if (penyimpanAktif?.kotor) throw new Error('Perubahan daftar pemain belum tersimpan. Coba simpan lagi dulu.'); }

AKSI.kunci = async b => {
  const p = Admin.pesanan(b.dataset.id), kunci = !p.terkunci;
  if (!await konfirmasi(kunci ? 'Kunci data pemain?' : 'Buka kunci data?', kunci ? 'PJ tidak bisa mengubah daftar lagi, tetapi masih bisa menyalinnya. Halaman sublim akan bertanda "Data final".' : 'PJ bisa mengubah daftar pemain lagi, dan halaman sublim bertanda "Data belum final".', kunci ? 'Kunci data' : 'Buka kunci')) return;
  proses(b, async () => { await simpanDulu(); await Admin.kirim('pesanan.kunci', { id: p.id, kunci }); });
};
AKSI.link = b => {
  const { id, jenis } = b.dataset, p = Admin.pesanan(id), url = urlTim(jenis, jenis === 'pj' ? p.token_pj : p.token_sublim);
  dialog(jenis === 'pj' ? 'Link untuk PJ' : 'Link untuk sublim', h`<p>${jenis === 'pj' ? 'Kirim ke penanggung jawab tim untuk mengisi daftar pemain. Harga tidak terlihat di link ini.' : 'Kirim ke pihak sublim. Harga, status lunas, vendor, dan kontak PJ tidak terlihat di link ini.'}</p>${jenis === 'sublim' && !p.terkunci ? h`<p class="catatan awas">${ikon('awas')} Data belum dikunci, jadi daftar masih bisa berubah.</p>` : ''}<input class="url" readonly value="${url}" aria-label="Link"><div class="baris-tombol"><button class="tombol sekunder" data-a="gantiLink" data-id="${id}" data-jenis="${jenis}">Buat link baru</button><a class="tombol sekunder" href="${url}" target="_blank" rel="noopener">Buka</a><button class="tombol" data-a="salinLink" data-url="${url}">${ikon('salin')} Salin link</button></div>`);
};
AKSI.salinLink = b => salin(b.dataset.url, null, 'Link tersalin.');
AKSI.gantiLink = async b => { const d = b.closest('dialog'), { id, jenis } = b.dataset; if (!await konfirmasi('Buat link baru?', 'Link yang lama langsung tidak berlaku.', 'Buat link baru')) return; proses(b, async () => { await simpanDulu(); await Admin.kirim('pesanan.gantiLink', { id, jenis }); d.close(); AKSI.link({ dataset: { id, jenis } }); }); };
AKSI.nota = b => proses(b, async () => { await simpanDulu(); const p = Admin.pesanan(b.dataset.id), pm = Admin.pemain(p.id); if (!pm.length) throw new Error('Daftar pemain masih kosong, jadi nota belum bisa dibuat.'); await notaPdf(p, pm, Admin.data.bayarTim.filter(x => x.pesanan_id === p.id && x.batal !== 'YA').sort((a, c) => a.tanggal.localeCompare(c.tanggal)), Admin.hitung(p)); toast('Nota diunduh.'); });

// ============================================
// ISI TAB
// ============================================
const ISI_TAB = {
  pemain: p => h`<section class="kartu bidang"><div class="bidang-kepala"><div><h2>Daftar pemain</h2><button type="button" class="simpan" id="simpan" data-a="simpanPJ" aria-live="polite"></button></div><div class="alat"><button class="tombol sekunder" data-a="chartAdmin" data-id="${p.id}">${ikon('penggaris')} Panduan ukuran</button><button class="tombol sekunder" data-a="tempelAdmin">${ikon('tempel')} Tempel data</button><button class="tombol sekunder" data-a="salinAdmin">${ikon('salin')} Salin</button></div></div>${p.terkunci ? h`<p class="catatan">${ikon('kunci')} Terkunci untuk PJ. Anda masih bisa memperbaiki data di sini.</p>` : ''}<div id="grid"></div></section><section class="kartu bidang" id="statAdmin"></section>`,
  bayar(p, k) {
    const pm = Admin.pemain(p.id), riwayat = Admin.data.bayarTim.filter(b => b.pesanan_id === p.id && b.batal !== 'YA').sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    const semua = pm.length && k.lunasN === pm.length, pesan = k.sisa < 0 ? `Pembayaran lebih ${rp(-k.sisa)} dari tagihan.` : semua && k.sisa > 0 ? `Semua pemain sudah dicentang, tetapi tagihan masih kurang ${rp(k.sisa)}.` : pm.length && !semua && k.sisa === 0 && k.total ? 'Tagihan sudah tertutup, tetapi masih ada pemain yang belum dicentang.' : '';
    return h`${pesan ? h`<p class="catatan awas">${ikon('awas')} ${pesan}</p>` : ''}<div class="dua-bidang lebar-kiri"><section class="kartu bidang"><div class="bidang-kepala"><div><h2>Ceklis lunas</h2><p class="kecil">${k.lunasN} dari ${pm.length} pemain</p></div><button class="tombol" data-a="lunasSemua" data-id="${p.id}" ${!pm.length || (semua && k.sisa <= 0) ? 'disabled' : ''}>${ikon('cek')} Lunas semua</button></div>
      ${pm.length ? h`<div class="ceklis">${pm.map(x => h`<div class="cek-baris ${x.lunas ? 'sudah' : ''}"><label class="cek"><input type="checkbox" data-c="lunas" data-id="${x.id}" ${x.lunas ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><span><b>${x.nama_pemesan || x.nama_punggung || 'Tanpa nama'}</b><small>${[x.nama_punggung, x.nomor_punggung && 'No. ' + x.nomor_punggung, labelUkuran(x)].filter(Boolean).join(' · ')}</small></span></label><span class="cek-ket">${x.lunas ? h`<span class="lencana hijau">${x.metode_lunas === 'CASH' ? 'Cash' : 'TF'}</span><small>${tglIndo(x.tgl_lunas)}</small>` : ''}</span><button class="harga" data-a="ubahHarga" data-id="${x.id}" aria-label="Ubah harga ${x.nama_pemesan}">${rp(x.harga_jual)} ${ikon('ubah')}</button></div>`)}</div>` : h`<p class="kosong">Belum ada pemain. Isi daftar pemain dulu.</p>`}</section>
    <div><section class="kartu bidang"><h2>Catat pembayaran tim</h2><form data-f="bayar" novalidate><input type="hidden" name="id" value="${p.id}"><input type="hidden" name="untuk" value="tim">${pilihan('jenis', 'Jenis', [['DP', 'DP'], ['PELUNASAN', 'Pelunasan']])}${isianBayar(k.sisa)}<button class="tombol">Simpan pembayaran</button></form></section><section class="kartu bidang"><h2>Riwayat pembayaran</h2>${daftarBayar(riwayat, 'tim')}</section></div></div>`;
  },
  vendor(p, k) {
    const pm = Admin.pemain(p.id), g = {}; pm.forEach(x => { g[x.harga_modal] = (g[x.harga_modal] || 0) + 1; });
    const riwayat = Admin.data.bayarVendor.filter(b => b.pesanan_id === p.id && b.batal !== 'YA').sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    return h`<div class="dua-bidang lebar-kiri"><div><section class="kartu bidang"><h2>Tagihan ${Admin.nama('vendor', p.vendor_id)}</h2><table class="tabel tagihan"><thead><tr><th>Harga satuan</th><th class="n">Jumlah</th><th class="n">Subtotal</th></tr></thead><tbody>${Object.entries(g).map(([a, n]) => h`<tr><td>${rp(+a)}</td><td class="n">${n} jersey</td><td class="n">${rp(a * n)}</td></tr>`)}</tbody><tfoot><tr><th colspan="2">Total tagihan</th><td class="n">${rp(k.modal)}</td></tr><tr><th colspan="2">Sudah dibayar</th><td class="n">${rp(k.keVendor)}</td></tr><tr class="sisa"><th colspan="2">${k.sisaVendor < 0 ? 'Lebih bayar' : 'Sisa'}</th><td class="n">${rp(Math.abs(k.sisaVendor))}</td></tr></tfoot></table></section>
      <section class="kartu bidang"><h2>Pengerjaan vendor</h2><form data-f="kerjaVendor" novalidate><input type="hidden" name="id" value="${p.id}"><div class="dua"><label class="isian"><span>Tanggal masuk vendor</span><input type="date" name="tgl_masuk_vendor" value="${p.tgl_masuk_vendor}"></label><label class="isian"><span>Tanggal selesai</span><input type="date" name="tgl_selesai_vendor" value="${p.tgl_selesai_vendor}"></label></div>
      ${p.tgl_masuk_vendor ? h`<p class="lama-kerja">${ketVendor(p)}</p>` : h`<p class="catatan">Tanggal masuk terisi otomatis saat status diubah ke Produksi, dan tanggal selesai saat diubah ke Selesai. Keduanya bisa dibetulkan di sini.</p>`}
      ${pilihan('nilai_vendor', 'Nilai hasil jersey (5 paling bagus)', [['0', 'Belum'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']], p.nilai_vendor)}<button class="tombol">Simpan pengerjaan</button></form></section>
      <section class="kartu bidang"><h2>Harga modal per jersey</h2><form class="terap" data-f="modalSemua"><input type="hidden" name="id" value="${p.id}"><label class="isian"><span>Harga modal untuk semua</span>${isianRp('modal', p.harga_modal_default, 'required')}</label><button class="tombol sekunder">Terapkan ke semua</button></form>${pm.length ? h`<div class="ceklis">${pm.map(x => h`<div class="cek-baris"><span><b>${x.nama_pemesan || x.nama_punggung || 'Tanpa nama'}</b><small>${[labelUkuran(x), x.setelan ? 'Setelan' : 'Atasan saja'].filter(Boolean).join(' · ')}</small></span><button class="harga" data-a="ubahHarga" data-id="${x.id}" aria-label="Ubah harga modal ${x.nama_pemesan}">${rp(x.harga_modal)} ${ikon('ubah')}</button></div>`)}</div>` : ''}</section></div>
    <div><section class="kartu bidang"><h2>Catat bayar ke vendor</h2><form data-f="bayar" novalidate><input type="hidden" name="id" value="${p.id}"><input type="hidden" name="untuk" value="vendor">${isianBayar(k.sisaVendor)}<button class="tombol">Simpan pembayaran</button></form></section><section class="kartu bidang"><h2>Riwayat bayar vendor</h2>${daftarBayar(riwayat, 'vendor')}</section></div></div>`;
  },
  info: p => h`<div class="dua-bidang"><section class="kartu bidang"><h2>Info tim</h2>${infoTim(p)}</section><section class="kartu bidang"><h2>Produksi</h2><dl class="info">${[['Vendor', Admin.nama('vendor', p.vendor_id)], ['Panduan ukuran', Admin.nama('chart', p.size_chart_id)], ['Kategori harga', Admin.nama('kategori', p.kategori_harga_id)], ['Harga jual awal', rp(p.harga_jual_default)], ['Harga modal awal', rp(p.harga_modal_default)]].map(([a, b]) => h`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></section></div><div class="baris-tombol kiri"><button class="tombol" data-a="pesananUbah" data-id="${p.id}">${ikon('ubah')} Ubah data pesanan</button><button class="tombol sekunder" data-a="batalkan" data-id="${p.id}">Batalkan pesanan</button></div>`
};
const pilihan = (nama, judul, d, kini = d[0][0]) => h`<fieldset class="pilihan"><legend>${judul}</legend>${d.map(([v, l]) => h`<label><input type="radio" name="${nama}" value="${v}" ${v === String(kini || d[0][0]) ? 'checked' : ''}><span>${l}</span></label>`)}</fieldset>`;
const METODE = [['TF', 'Transfer'], ['CASH', 'Cash']];
const isianBayar = sisa => h`<label class="isian"><span>Jumlah</span>${isianRp('jumlah', '', 'required')}${sisa > 0 ? h`<button type="button" class="isi-sisa" data-a="isiSisa" data-n="${sisa}">Isi sisa ${rp(sisa)}</button>` : ''}</label>${pilihan('metode', 'Cara bayar', METODE)}<label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${hariIni()}" required></label><label class="isian"><span>Catatan <i>opsional</i></span><input name="catatan" maxlength="120"></label>`;
AKSI.isiSisa = b => { $('input[name=jumlah]', b.closest('form')).value = Number(b.dataset.n).toLocaleString('id-ID'); };
const daftarBayar = (d, jenis) => d.length ? h`<ul class="riwayat">${d.map(b => h`<li><span><b>${rp(b.jumlah)}</b><small>${tglIndo(b.tanggal)} · ${b.metode === 'CASH' ? 'Cash' : 'Transfer'}${b.jenis ? ' · ' + (b.jenis === 'DP' ? 'DP' : 'Pelunasan') : ''}${b.catatan ? ' · ' + b.catatan : ''}</small></span><button class="tombol-ikon" data-a="batalBayar" data-id="${b.id}" data-jenis="${jenis}" aria-label="Batalkan pembayaran ${rp(b.jumlah)}">${ikon('hapus')}</button></li>`)}</ul>` : h`<p class="kosong">Belum ada pembayaran.</p>`;

function pasangDetail(id, tab) {
  const p = Admin.pesanan(id); if (!p) return;
  muatDesainAdmin(p);
  penyimpanAktif = null;
  if (tab !== 'pemain' || p.status === 'BARU' || p.status === 'BATAL') return;
  const chart = Admin.chart(p.size_chart_id);
  const grid = Admin.grid = new Grid($('#grid'), { pemain: Admin.pemain(id).map(x => ({ id: x.id, nama_pemesan: x.nama_pemesan, nama_punggung: x.nama_punggung, nomor_punggung: x.nomor_punggung, kelompok: x.kelompok, ukuran: x.ukuran, setelan: x.setelan === 'YA', keterangan: x.keterangan, lunas: x.lunas === 'YA' })), chart, tampilLunas: true, saatUbah: () => { salinKeData(); penyimpanAktif.ubah(); segar(); } });
  const segar = () => tampilkan($('#statAdmin'), h`<div class="bidang-kepala"><h2>Jumlah per ukuran</h2><button class="tombol sekunder" data-a="salinStatAdmin" data-id="${id}">${ikon('salin')} Salin statistik</button></div>${tampilStatistik(statistik(grid.data(), chart))}`);
  // Data di layar langsung ikut berubah supaya tab lain tidak menampilkan data lama
  const salinKeData = () => { const lama = Object.fromEntries(Admin.pemain(id).map(x => [x.id, x])), kini = Admin.pesanan(id); Admin.data.pemain = Admin.data.pemain.filter(x => x.pesanan_id !== id).concat(grid.data().map((x, i) => ({ pesanan_id: id, kategori_harga_id: kini.kategori_harga_id, harga_jual: kini.harga_jual_default, harga_modal: kini.harga_modal_default, lunas: '', ...lama[x.id], ...x, setelan: x.setelan ? 'YA' : '', urutan: i + 1 }))); };
  segar();
  const pegang = { get revisi() { return Admin.pesanan(id).revisi; }, set revisi(v) { Admin.pesanan(id).revisi = v; } };
  penyimpanAktif = new Penyimpan(async () => {
    const r = await Api.admin('pemain.simpan', { id, revisi: pegang.revisi, pemain: grid.data() });
    if (!penyimpanAktif?.kotor) Admin.terima(r); else pegang.revisi = r.data.pesanan.revisi;
    const k = Admin.hitung(Admin.pesanan(id)), u = $$('.uang-ringkas b'); if ($('#grid') && u.length) [k.total, k.masuk, Math.abs(k.sisa), k.untung].forEach((n, i) => { u[i].textContent = rp(n); });
  }, (s, e) => {
    statusSimpan($('#simpan'), s);
    if (s !== 'gagal') return;
    if (e.kode === 'KONFLIK') { const pm = e.data.pemain.map(x => ({ ...x, setelan: x.setelan === 'YA', lunas: x.lunas === 'YA' })); return atasiKonflik(e.data.pesanan.revisi, pm, pegang, grid).then(() => { salinKeData(); segar(); }); }
    toast(e.message, 'galat');
  });
}
const cacheDesain = {};
function muatDesainAdmin(p) {
  const k = Admin.data.katalog.find(x => x.id === p.katalog_id);
  muatDesain($('#desainTim'), p.desain_sumber === 'KATALOG' && k ? { sumber: 'KATALOG', nama: k.nama, file_id: k.file_id } : { sumber: p.desain_file_id ? 'UPLOAD' : '' }, () => cacheDesain[p.desain_file_id] ||= Api.admin('admin.desain', { id: p.id }).catch(e => { delete cacheDesain[p.desain_file_id]; throw e; }));
}
AKSI.chartAdmin = b => { const p = Admin.pesanan(b.dataset.id); dialogChart(Admin.chart(p.size_chart_id), Admin.data.chart.find(c => c.id === p.size_chart_id)?.toleransi); };
AKSI.tempelAdmin = () => Admin.grid.dialogTempel();
AKSI.salinAdmin = () => salinTabel([JUDUL_SALIN, ...barisSalin(Admin.grid.data())]);
AKSI.salinStatAdmin = b => salinTabel(barisStatistik(statistik(Admin.grid.data(), Admin.chart(Admin.pesanan(b.dataset.id).size_chart_id))), 'Statistik tersalin.');

// ---------- pembayaran ----------
UBAH.lunas = async el => {
  const x = Admin.data.pemain.find(y => y.id === el.dataset.id), k = Admin.hitung(Admin.pesanan(x.pesanan_id)), nama = x.nama_pemesan || x.nama_punggung;
  if (!el.checked) {
    el.checked = true;
    const b = Admin.data.bayarTim.find(y => y.pemain_id === x.id && y.batal !== 'YA');
    if (await konfirmasi('Batalkan lunas?', `${nama} kembali ke status belum lunas.` + (b ? ` Catatan uang masuk ${rp(b.jumlah)} ikut dibatalkan.` : ''), 'Batalkan lunas', 'Kembali')) proses(el, () => Admin.kirim('lunas.set', { pemain_id: x.id, lunas: false }));
    return;
  }
  el.checked = false;
  const usul = Math.max(0, Math.min(x.harga_jual, k.sisa));
  dialog('Tandai lunas', h`<form data-f="lunas"><input type="hidden" name="pemain_id" value="${x.id}"><p><b>${nama}</b>, harga ${rp(x.harga_jual)}</p>${pilihan('metode', 'Cara bayar', METODE)}<label class="isian"><span>Uang masuk</span>${isianRp('jumlah', usul)}<small>Kosongkan kalau sudah tertutup DP. Sisa tagihan tim ${rp(Math.max(0, k.sisa))}.</small></label><label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${hariIni()}" required></label><button class="tombol besar">Tandai lunas</button></form>`, 'kecil');
};
FORM.lunas = async (v, f) => { await Admin.kirim('lunas.set', { ...v, lunas: true, jumlah: angka(v.jumlah) }); f.closest('dialog').close(); };
AKSI.lunasSemua = b => { const p = Admin.pesanan(b.dataset.id), k = Admin.hitung(p); dialog('Lunas semua', h`<form data-f="lunasSemua"><input type="hidden" name="id" value="${p.id}"><p>Semua ${k.jumlah} pemain ditandai lunas${k.sisa > 0 ? h`, dan sisa tagihan <b>${rp(k.sisa)}</b> dicatat sebagai uang masuk` : ''}.</p>${pilihan('metode', 'Cara bayar', METODE)}<label class="isian"><span>Tanggal</span><input type="date" name="tanggal" value="${hariIni()}" required></label><button class="tombol besar">Tandai semua lunas</button></form>`, 'kecil'); };
FORM.lunasSemua = async (v, f) => { await Admin.kirim('lunas.semua', v); f.closest('dialog').close(); };
FORM.bayar = async (v, f) => { if (!periksaForm(f)) return; await Admin.kirim(v.untuk === 'vendor' ? 'bayar.vendor' : 'bayar.tim', { ...v, jumlah: angka(v.jumlah) }); };
AKSI.batalBayar = async b => { const { id, jenis } = b.dataset, x = Admin.data[jenis === 'vendor' ? 'bayarVendor' : 'bayarTim'].find(y => y.id === id); if (await konfirmasi('Batalkan pembayaran?', `Catatan ${rp(x.jumlah)} tanggal ${tglIndo(x.tanggal)} tidak dihitung lagi.` + (x.pemain_id ? ' Centang lunas pemainnya ikut dibatalkan.' : ''), 'Batalkan pembayaran', 'Kembali')) proses(b, () => Admin.kirim('bayar.batal', { bayar_id: id, jenis })); };
AKSI.ubahHarga = b => { const x = Admin.data.pemain.find(y => y.id === b.dataset.id); dialog('Ubah harga', h`<form data-f="harga"><input type="hidden" name="id" value="${x.pesanan_id}"><input type="hidden" name="pemain" value="${x.id}"><p><b>${x.nama_pemesan || x.nama_punggung}</b></p><label class="isian"><span>Kategori harga</span><select name="kategori_harga_id" data-c="pilihKategori">${opsi(Admin.data.kategori.filter(k => k.aktif || k.id === x.kategori_harga_id), x.kategori_harga_id)}</select></label><label class="isian"><span>Harga jual</span>${isianRp('harga_jual', x.harga_jual)}</label><label class="isian"><span>Harga modal</span>${isianRp('harga_modal', x.harga_modal)}</label><button class="tombol besar">Simpan harga</button></form>`, 'kecil'); };
FORM.harga = async (v, f) => { await Admin.kirim('harga.simpan', { id: v.id, baris: [{ id: v.pemain, harga_jual: angka(v.harga_jual), harga_modal: angka(v.harga_modal), kategori_harga_id: v.kategori_harga_id }] }); f.closest('dialog').close(); };
FORM.kerjaVendor = v => Admin.kirim('pesanan.vendor', { ...v, nilai_vendor: Number(v.nilai_vendor) });
FORM.modalSemua = async v => { const n = angka(v.modal); if (!n) throw new Error('Isi harga modal dulu.'); await Admin.kirim('harga.simpan', { id: v.id, default_modal: n, baris: Admin.pemain(v.id).map(x => ({ id: x.id, harga_modal: n })) }); };

// ---------- tambah & ubah pesanan ----------
const pilihDesainAdmin = p => h`<label class="isian"><span>Desain dari katalog <i>opsional</i></span><select name="katalog_id">${opsi(Admin.data.katalog.filter(k => k.aktif || k.id === p.katalog_id), p.katalog_id, 'Tidak memakai katalog')}</select></label><label class="isian"><span>${p.desain_file_id ? 'Ganti berkas desain' : 'Atau unggah desain'} <i>opsional</i></span><input type="file" name="berkas" accept="image/jpeg,image/png,image/webp,application/pdf"></label>`;
AKSI.pesananBaru = () => dialog('Pesanan baru', h`<form data-f="pesananSimpan" novalidate>${isianTim({}, false)}${pilihDesainAdmin({})}<hr>${isianProduksi({})}<button class="tombol besar">Buat pesanan</button></form>`);
AKSI.pesananUbah = b => { const p = Admin.pesanan(b.dataset.id); dialog('Ubah data pesanan', h`<form data-f="pesananSimpan" novalidate><input type="hidden" name="id" value="${p.id}">${isianTim(p, false)}${pilihDesainAdmin(p)}<hr>${isianProduksi(p)}<p class="kecil">Harga di sini berlaku untuk pemain yang ditambahkan setelah ini. Harga pemain yang sudah ada diubah di tab Pembayaran atau Modal & vendor.</p><button class="tombol besar">Simpan perubahan</button></form>`); };
FORM.pesananSimpan = async (v, f) => {
  if (!periksaForm(f)) return;
  const { berkas, ...d } = rapikanHarga(v), lama = v.id && Admin.pesanan(v.id);
  if (berkas?.size) { d.file = await bacaFile(berkas); delete d.katalog_id; } else if (lama && lama.katalog_id === d.katalog_id) delete d.katalog_id;
  await simpanDulu();
  const r = await Admin.kirim(lama ? 'pesanan.ubah' : 'pesanan.buat', d);
  f.closest('dialog').close();
  if (!lama) location.hash = '#/admin/pesanan/' + r.data.pesanan.id;
};
