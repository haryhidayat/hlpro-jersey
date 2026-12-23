// ============================================
// PANEL ADMIN: daftar harga, harga tim, harga per pemain, percepatan
// ============================================
const daftarHarga = p => { try { return JSON.parse(p.daftar_harga || 'null'); } catch { return null; } };
const idTambahan = (p, x) => (x.tambahan_khusus === 'TANPA' ? '' : x.tambahan_khusus || p.tambahan || '').split(',').filter(Boolean);
/** Full set atau jersey only, anak atau dewasa. Pesanan lama hanya mengenal setelan dan atasan. */
const hargaAnak = (p, x) => x.kelompok === 'ANAK' && !(p.anak_dewasa || '').split(',').includes(normUkuran(x.ukuran) || '?'); // sebagian ukuran anak bisa dihargai dewasa
const idDasar = (p, d, x) => { const j = x.setelan ? 'setelan' : 'atasan', id = j + (hargaAnak(p, x) ? 'anak' : 'dewasa'); return d[id] ? id : j; };
/** Rincian harga satu pemain: nama item, harga, dan harga yang belum diisi. */
function rincian(p, x, d = daftarHarga(p)) {
  if (!d) return { nama: (p.kategori_harga_id ? Admin.nama('kategori', x.kategori_harga_id) : 'Jersey') + (x.setelan ? '' : ' (atasan saja)'), jual: +x.harga_jual || 0, modal: +x.harga_modal || 0, kurang: [] };
  const item = [idDasar(p, d, x), ...idTambahan(p, x)].map(i => d[i]).filter(Boolean), khusus = x.harga_manual === 'YA', jml = k => item.reduce((a, i) => a + (i[k] || 0), 0);
  return { nama: item.map(i => i.n).join(' + '), khusus, jual: khusus ? +x.harga_jual : jml('j'), modal: khusus ? +x.harga_modal : jml('m'), kurang: khusus ? [] : item.flatMap(i => [i.j === null && 'jual ' + i.n, i.m === null && 'modal ' + i.n].filter(Boolean)) };
}
const nCepat = p => p.cepat_per === 'JERSEY' ? Admin.pemain(p.id).length : 1;
/** Daftar harga yang belum diisi pada satu pesanan, supaya tidak dihitung Rp0 diam-diam. */
function hargaKurang(p) {
  if (['BARU', 'BATAL'].includes(p.status)) return [];
  const pm = Admin.pemain(p.id), d = daftarHarga(p);
  return [...new Set([...(pm.length ? pm : [{ setelan: 'YA' }]).flatMap(x => rincian(p, x, d).kurang), ...(p.cepat ? [p.cepat_modal === '' && 'percepatan dari vendor', p.cepat_jual === '' && 'percepatan ke tim'].filter(Boolean) : [])])];
}
/** Kelompokkan pemain dengan rincian dan harga yang sama, untuk nota dan tagihan vendor. */
function kelompokHarga(p, k) {
  const d = daftarHarga(p), g = {};
  Admin.pemain(p.id).forEach(x => { const r = rincian(p, x, d), n = +x['harga_' + k], kunci = r.nama + '|' + n; (g[kunci] ||= { nama: r.nama, harga: n, n: 0 }).n++; });
  const hasil = Object.values(g), cepat = Number(p['cepat_' + k]) || 0;
  if (p.cepat && cepat && nCepat(p)) hasil.push({ nama: 'Biaya percepatan', harga: cepat, n: nCepat(p), satuan: p.cepat_per === 'JERSEY' ? 'jersey' : 'kali' });
  return hasil;
}
const catatanKurang = ps => { const n = ps.filter(p => hargaKurang(p).length); return n.length ? h`<p class="catatan awas">${ikon('awas')}<span>Keuntungan belum akurat karena harga belum lengkap di: ${n.slice(0, 4).map((p, i) => h`${i ? ', ' : ''}<a href="#/admin/keuangan/${p.id}/harga">${p.nama_tim}</a>`)}${n.length > 4 ? ` dan ${n.length - 4} pesanan lain` : ''}.</span></p>` : ''; };

// ---------- harga di Pengaturan ----------
const hargaMaster = (item, untuk) => Admin.data.hargaItem.find(x => x.item_id === item && x.untuk === untuk)?.harga ?? null;
const itemUrut = () => [...Admin.data.item].sort((a, b) => a.urutan - b.urutan);
const vendorAktif = () => Admin.data.vendor.filter(v => v.aktif);
const barisDaftar = (i = { id: idBaru(), nama: '', jenis: 'TAMBAHAN', aktif: 'YA', baru: true }) => h`<tr data-id="${i.id}"><td>${i.jenis === 'DASAR' ? h`<b>${i.nama}</b><input type="hidden" name="nama" value="${i.nama}">` : h`<input name="nama" value="${i.nama}" maxlength="40" placeholder="Nama tambahan" aria-label="Nama tambahan">`}</td>${[...vendorAktif().map(v => v.id), 'JUAL'].map(u => h`<td data-l="${u === 'JUAL' ? 'Harga jual' : 'Modal ' + Admin.nama('vendor', u)}">${isianRp('h_' + u, hargaMaster(i.id, u), `aria-label="${u === 'JUAL' ? 'Harga jual' : 'Modal ' + esc(Admin.nama('vendor', u))} ${esc(i.nama)}" placeholder="Belum diisi"`)}</td>`)}
  <td>${i.jenis === 'DASAR' ? '' : i.baru ? h`<button type="button" class="tombol-ikon" data-a="hapusBarisChart" aria-label="Hapus baris">${ikon('silang')}</button>` : h`<label class="saklar" title="Dipakai atau tidak"><input type="checkbox" name="aktif" ${i.aktif ? 'checked' : ''} aria-label="Pakai ${i.nama}"><span></span></label>`}</td></tr>`;
/** Pilihan ukuran anak yang dihargai dewasa, diambil dari panduan ukurannya. */
function pilihAnakDewasa(chartId, pakai, awalan, judul) {
  const u = Admin.chart(chartId).filter(c => c.kelompok === 'ANAK'), p = (pakai || '').split(',');
  return h`<fieldset class="pilihan ukuran-anak"><legend>${judul}</legend>${u.length ? u.map(c => h`<label><input type="checkbox" name="${awalan}${normUkuran(c.ukuran)}" ${p.includes(normUkuran(c.ukuran)) ? 'checked' : ''}><span>${c.ukuran}</span></label>`) : h`<p class="kecil">Tidak ada ukuran anak di panduan ukurannya.</p>`}</fieldset>`;
}
function halamanHarga() {
  const semua = itemUrut(), kepalaT = judul => h`<thead><tr><th>${judul}</th>${vendorAktif().map(v => h`<th>Modal ${v.nama}</th>`)}<th>Harga jual</th><th></th></tr></thead>`;
  return h`<a class="balik" href="#/admin/pengaturan">${ikon('kembali')} Pengaturan</a><div class="judul-hal"><h1>Harga default vendor</h1></div>
  <form class="kartu" data-f="daftarHarga" novalidate><p class="kecil">Dipakai otomatis untuk pesanan baru sesuai vendornya. Pesanan yang sudah ada tidak ikut berubah. Kosongkan yang belum tahu.</p>
  <div class="gulir"><table class="tabel-isi daftar-harga">${kepalaT('Harga jersey')}<tbody>${semua.filter(i => i.jenis === 'DASAR').map(barisDaftar)}</tbody></table>
  <table class="tabel-isi daftar-harga tambahan">${kepalaT('Biaya tambahan per jersey')}<tbody>${semua.filter(i => i.jenis !== 'DASAR').map(barisDaftar)}</tbody></table></div>
  <button type="button" class="tombol sekunder" data-a="tambahItemHarga">${ikon('tambah')} Biaya tambahan lain</button>
  ${Admin.data.versi >= 8 ? h`<h2 class="judul-anak">Ukuran anak yang dihargai dewasa</h2><p class="kecil">Pilih ukuran anak yang oleh vendornya dihitung harga dewasa. Berlaku untuk modal dan harga jual.</p>${vendorAktif().map(v => h`<div data-anak="${v.id}">${pilihAnakDewasa(v.size_chart_id, v.anak_dewasa, 'u_', v.nama)}</div>`)}` : ''}
  <div class="baris-tombol kiri"><button class="tombol">Simpan harga</button></div></form>`;
}
AKSI.tambahItemHarga = b => { const t = $('.tambahan tbody', b.closest('form')); t.insertAdjacentHTML('beforeend', String(barisDaftar())); $('tr:last-child input', t).focus(); };
const barisHarga = f => {
  const baris = $$('tbody tr', f).map(tr => ({ id: tr.dataset.id, nama: $('[name=nama]', tr).value.trim(), aktif: $('[name=aktif]', tr)?.checked ?? true, harga: Object.fromEntries($$('[name^=h_]', tr).map(i => [i.name.slice(2), nilaiRp(i.value)])) })).filter(b => b.nama || Admin.data.item.some(i => i.id === b.id));
  const anak_dewasa = Object.fromEntries($$('[data-anak]', f).map(e => [e.dataset.anak, $$('input:checked', e).map(i => i.name.slice(2))]));
  return { baris, anak_dewasa };
};
FORM.daftarHarga = (v, f) => {
  const d = barisHarga(f), nama = d.baris.map(b => b.nama.toLowerCase()), dobel = d.baris.find((b, i) => nama.indexOf(nama[i]) !== i);
  if (dobel) throw new Error(`Nama "${dobel.nama}" tertulis dua kali.`);
  if (d.baris.some(b => !b.nama)) throw new Error('Nama biaya tambahan wajib diisi.');
  f.dataset.kotor = ''; kirimMaster('harga.daftar', d, 'Harga default');
};

// ---------- harga satu tim ----------
const LAMA_DASAR = { setelandewasa: 'setelan', setelananak: 'setelan', atasandewasa: 'atasan', atasananak: 'atasan' };
const barisBiaya = (id, i, dasar) => h`<div class="harga-baris" data-biaya="${id}">${dasar ? h`<b>${i.n}</b>` : h`<span class="nama-biaya"><input type="hidden" name="t_${id}" value="on"><input name="n_${id}" value="${i.n}" maxlength="40" placeholder="Nama biaya" aria-label="Nama biaya tambahan" required><button type="button" class="tombol-ikon" data-a="hapusBiaya" aria-label="Hapus ${i.n || 'biaya'}">${ikon('hapus')}</button></span>`}<label class="isian"><span>Jual</span>${isianRp('j_' + id, i.j, 'placeholder="Belum diisi"')}</label><label class="isian"><span>Modal</span>${isianRp('m_' + id, i.m, 'placeholder="Belum diisi"')}</label></div>`;
const vendorAnak = id => Admin.data.vendor.find(v => v.id === id)?.anak_dewasa || '-';
/** Harga tim: harga jersey di atas, biaya tambahan hanya muncul kalau ditambahkan. */
function isianHarga(p) {
  const d = daftarHarga(p) || {}, dasar = itemUrut().filter(i => i.jenis === 'DASAR' && i.aktif), pakai = (p.tambahan || '').split(',').filter(id => d[id]);
  const siap = { ...Object.fromEntries(itemUrut().filter(i => i.jenis !== 'DASAR' && i.aktif).map(i => [i.id, { n: i.nama, j: hargaMaster(i.id, 'JUAL'), m: hargaMaster(i.id, p.vendor_id) }])), ...Object.fromEntries(Object.entries(d).filter(([, i]) => !i.d)) };
  return h`<div class="harga-tim">${dasar.map(i => barisBiaya(i.id, d[i.id] || d[LAMA_DASAR[i.id]] ? { ...(d[i.id] || d[LAMA_DASAR[i.id]]), n: i.nama } : { n: i.nama, j: hargaMaster(i.id, 'JUAL'), m: hargaMaster(i.id, p.vendor_id) }, true))}</div>
  ${Admin.data.versi >= 8 ? h`<input type="hidden" name="a_" value="">${pilihAnakDewasa(p.size_chart_id, p.anak_dewasa || vendorAnak(p.vendor_id), 'a_', 'Ukuran anak yang dihargai dewasa')}${!p.anak_dewasa && vendorAnak(p.vendor_id) !== '-' ? h`<p class="catatan awas">${ikon('awas')}<span>Aturan ukuran ini belum dipakai di tim ini. Tekan Simpan harga tim untuk memakainya.</span></p>` : ''}` : ''}
  <h3>Biaya tambahan <small>per jersey, untuk seluruh tim</small></h3><div class="harga-tim" id="biayaTim">${pakai.map(id => barisBiaya(id, d[id]))}</div>
  <div class="keping biaya">${Object.entries(siap).map(([id, i]) => h`<button type="button" data-a="tambahBiaya" data-id="${id}" data-n="${i.n}" data-j="${i.j}" data-m="${i.m}" ${pakai.includes(id) ? 'hidden' : ''}>${ikon('tambah')} ${i.n}</button>`)}${Admin.data.versi >= 4 ? h`<button type="button" data-a="tambahBiaya">${ikon('tambah')} Biaya lain</button>` : ''}</div>`;
}
AKSI.tambahBiaya = b => { const { id = idBaru(), n = '', j = '', m = '' } = b.dataset, f = b.closest('form'); $('#biayaTim', f).insertAdjacentHTML('beforeend', String(barisBiaya(id, { n, j, m }))); if (b.dataset.id) b.hidden = true; f.dataset.kotor = 'YA'; $(n ? `[name=j_${id}]` : `[name=n_${id}]`, f).focus(); };
AKSI.hapusBiaya = b => { const r = b.closest('[data-biaya]'), f = b.closest('form'), k = $(`[data-a=tambahBiaya][data-id="${r.dataset.biaya}"]`, f); if (k) k.hidden = false; r.remove(); f.dataset.kotor = 'YA'; };
const nilaiRp = s => /\d/.test(s) ? angka(s) : '';
/** Ubah isian formulir j_, m_, t_ menjadi data harga untuk server. */
function rapikanHarga(v) {
  const hasil = { harga: {}, tambahan: [] };
  if ('a_' in v) hasil.anak_dewasa = Object.keys(v).filter(k => /^a_./.test(k)).map(k => k.slice(2));
  Object.entries(v).forEach(([k, n]) => { if (k.startsWith('a_')) return; const m = /^([jmtn])_(.+)$/.exec(k); if (!m) hasil[k] = n; else if (m[1] === 't') hasil.tambahan.push(m[2]); else (hasil.harga[m[2]] ||= {})[m[1]] = m[1] === 'n' ? n.trim() : nilaiRp(n); });
  return hasil;
}
const isiKolomHarga = (f, awalan, untuk) => $$(`[name^=${awalan}_]`, f).forEach(i => { const n = hargaMaster(i.name.slice(2), untuk); i.value = n === null ? '' : n.toLocaleString('id-ID'); });
/** Centang tambahan saat mencatat pesanan, tanpa menampilkan harga. */
const isianTambahan = () => { const t = itemUrut().filter(i => i.aktif && i.jenis !== 'DASAR'); return t.length ? h`<details class="biaya-lipat"><summary>${ikon('tambah')} Biaya tambahan</summary><fieldset class="pilih-tambahan"><legend class="samar">Biaya tambahan untuk seluruh tim</legend>${t.map(i => h`<label class="cek"><input type="checkbox" name="t_${i.id}"><span class="kotak">${ikon('cek')}</span><b>${i.nama}</b></label>`)}</fieldset></details>` : ''; };
AKSI.ambilHarga = b => { const f = b.form; isiKolomHarga(f, 'j', 'JUAL'); const vid = Admin.pesanan(b.dataset.id).vendor_id; isiKolomHarga(f, 'm', vid); $$('.ukuran-anak input', f).forEach(i => { i.checked = vendorAnak(vid).split(',').includes(i.name.slice(2)); }); f.dataset.kotor = 'YA'; toast('Harga default sudah diisikan. Tekan Simpan harga tim.'); };
const KIRIM_HARGA = {
  hargaTim: v => ['harga.simpan', rapikanHarga(v)],
  cepat: v => ['harga.cepat', { id: v.id, cepat: !!v.cepat, per: v.per, jual: nilaiRp(v.jual), modal: nilaiRp(v.modal) }]
};
// Halaman digambar ulang setiap selesai menyimpan, jadi formulir harga lain yang sudah diubah ikut disimpan dulu
['input', 'change'].forEach(n => document.addEventListener(n, e => { const f = e.target.closest?.('[data-f=hargaTim], [data-f=cepat], [data-f=daftarHarga]'); if (f) f.dataset.kotor = 'YA'; }));
const LABEL_HARGA = { hargaTim: 'Harga tim', cepat: 'Percepatan' };
function simpanForm(x) { Admin.cepat(...KIRIM_HARGA[x.dataset.f](Object.fromEntries(new FormData(x))), LABEL_HARGA[x.dataset.f]); x.dataset.kotor = ''; }
const simpanHargaLain = f => $$('form[data-kotor=YA]').forEach(x => { if (x !== f && KIRIM_HARGA[x.dataset.f]) simpanForm(x); });
FORM.hargaTim = (v, f) => { if ($$('[name^=n_]', f).some(i => !i.value.trim())) throw new Error('Nama biaya tambahan wajib diisi.'); simpanHargaLain(f); simpanForm(f); Admin.gambar(); };
FORM.cepat = (v, f) => { simpanHargaLain(f); simpanForm(f); Admin.gambar(); };

function tabHarga(p) {
  const d = daftarHarga(p), pm = Admin.pemain(p.id);
  return h`<div class="dua-bidang lebar-kiri"><div><section class="kartu bidang"><div class="bidang-kepala"><h2>Harga tim ini</h2><button type="button" class="tombol sekunder" data-a="ambilHarga" data-id="${p.id}" form="hargaTim">${ikon('putar')} Pakai harga default</button></div>
      <p class="kecil">${d && (d.setelandewasa || Admin.data.versi < 4) ? 'Terisi otomatis dari harga default vendor. Angkanya boleh diubah khusus untuk tim ini.' : 'Pesanan ini masih memakai harga lama. Simpan di sini kalau mau memakai harga anak dan dewasa.'}</p>
      <form id="hargaTim" data-f="hargaTim" novalidate><input type="hidden" name="id" value="${p.id}">${isianHarga(p)}<button class="tombol">Simpan harga tim</button></form></section></div>
    <div><section class="kartu bidang"><h2>Percepatan / potong antrean</h2><form class="cepat" data-f="cepat" novalidate><input type="hidden" name="id" value="${p.id}"><label class="cek"><input type="checkbox" name="cepat" ${p.cepat ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><b>Pesanan ini dipercepat</b></label>
      <div class="cepat-isi">${pilihan('per', 'Cara hitung', [['PESANAN', 'Sekali bayar'], ['JERSEY', 'Per jersey']], p.cepat_per)}<div class="dua"><label class="isian"><span>Biaya dari vendor</span>${isianRp('modal', p.cepat_modal, 'placeholder="Belum tahu"')}</label><label class="isian"><span>Ditagihkan ke tim</span>${isianRp('jual', p.cepat_jual, 'placeholder="Belum tahu"')}<small>Tulis 0 kalau Anda yang menanggung</small></label></div></div><button class="tombol">Simpan percepatan</button></form></section>
    <section class="kartu bidang"><h2>Harga per pemain</h2>${pm.length ? h`<div class="ceklis">${pm.map(x => { const r = rincian(p, x, d); return h`<div class="cek-baris harga-orang"><span><b>${x.nama_pemesan || x.nama_punggung || 'Tanpa nama'}</b><small>${r.nama}${r.khusus ? h` <em>harga khusus</em>` : x.tambahan_khusus ? h` <em>berbeda</em>` : ''}</small></span><button class="harga" data-a="ubahHarga" data-id="${x.id}" aria-label="Ubah harga ${x.nama_pemesan}"><span>${rp(x.harga_jual)}<small>modal ${rp(x.harga_modal)}</small></span> ${ikon('ubah')}</button></div>`; })}</div>` : h`<p class="kosong">Belum ada pemain. Harganya terisi otomatis setelah daftar pemain diisi.</p>`}</section></div></div>`;
}

// ---------- harga satu pemain ----------
AKSI.ubahHarga = b => {
  const x = Admin.data.pemain.find(y => y.id === b.dataset.id), p = Admin.pesanan(x.pesanan_id), d = daftarHarga(p), pakai = idTambahan(p, x), mode = !d || x.harga_manual ? 'MANUAL' : x.tambahan_khusus ? 'BEDA' : 'IKUT';
  const tim = d && rincian(p, { setelan: x.setelan, kelompok: x.kelompok, ukuran: x.ukuran }, d);
  dialog('Harga pemain', h`<form data-f="hargaPemain" class="harga-pemain" novalidate><input type="hidden" name="pemain_id" value="${x.id}"><p><b>${x.nama_pemesan || x.nama_punggung || 'Tanpa nama'}</b>, ${x.setelan ? 'full set' : 'jersey only'} ${labelUkuran(x)}</p>
    ${d ? pilihan('mode', 'Harga', [['IKUT', 'Ikut tim'], ['BEDA', 'Biaya tambahan beda'], ['MANUAL', 'Harga khusus']], mode) : h`<input type="hidden" name="mode" value="MANUAL">`}
    ${d ? h`<p class="saat-IKUT kecil">${tim.nama}: ${rp(tim.jual)}</p><div class="saat-BEDA">${Object.entries(d).filter(([, i]) => !i.d).map(([id, i]) => h`<label class="cek"><input type="checkbox" name="t_${id}" ${pakai.includes(id) ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><span><b>${i.n}</b> <small>${i.j === null ? 'harga belum diisi' : '+' + rp(i.j)}</small></span></label>`)}</div>` : ''}
    <div class="saat-MANUAL"><div class="dua"><label class="isian"><span>Harga jual</span>${isianRp('harga_jual', x.harga_jual)}</label><label class="isian"><span>Harga modal</span>${isianRp('harga_modal', x.harga_modal)}</label></div></div><button class="tombol besar">Simpan harga</button></form>`, 'kecil');
};
FORM.hargaPemain = (v, f) => {
  const { tambahan } = rapikanHarga(v), harga_jual = nilaiRp(v.harga_jual), harga_modal = nilaiRp(v.harga_modal);
  if (v.mode === 'MANUAL' && (harga_jual === '' || harga_modal === '')) throw new Error('Isi harga jual dan harga modal. Tulis 0 kalau memang gratis.');
  f.closest('dialog').close(); simpanHargaLain(); Admin.cepat('harga.pemain', { pemain_id: v.pemain_id, mode: v.mode, tambahan, harga_jual, harga_modal }, 'Harga pemain'); Admin.gambar();
};
