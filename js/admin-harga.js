// ============================================
// PANEL ADMIN: daftar harga, harga tim, harga per pemain, percepatan
// ============================================
const daftarHarga = p => { try { return JSON.parse(p.daftar_harga || 'null'); } catch { return null; } };
const idTambahan = (p, x) => (x.tambahan_khusus === 'TANPA' ? '' : x.tambahan_khusus || p.tambahan || '').split(',').filter(Boolean);
/** Rincian harga satu pemain: nama item, harga, dan harga yang belum diisi. */
function rincian(p, x, d = daftarHarga(p)) {
  if (!d) return { nama: (p.kategori_harga_id ? Admin.nama('kategori', x.kategori_harga_id) : 'Jersey') + (x.setelan ? '' : ' (atasan saja)'), jual: +x.harga_jual || 0, modal: +x.harga_modal || 0, kurang: [] };
  const item = [x.setelan ? 'setelan' : 'atasan', ...idTambahan(p, x)].map(i => d[i]).filter(Boolean), khusus = x.harga_manual === 'YA', jml = k => item.reduce((a, i) => a + (i[k] || 0), 0);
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
const barisDaftar = (i = { id: idBaru(), nama: '', jenis: 'TAMBAHAN', aktif: 'YA', baru: true }) => h`<tr data-id="${i.id}"><td>${i.jenis === 'DASAR' ? h`<b>${i.nama}</b><input type="hidden" name="nama" value="${i.nama}">` : h`<input name="nama" value="${i.nama}" maxlength="40" placeholder="Nama tambahan" aria-label="Nama tambahan">`}</td>${['JUAL', ...vendorAktif().map(v => v.id)].map(u => h`<td data-l="${u === 'JUAL' ? 'Harga jual' : 'Modal ' + Admin.nama('vendor', u)}">${isianRp('h_' + u, hargaMaster(i.id, u), `aria-label="${u === 'JUAL' ? 'Harga jual' : 'Modal ' + esc(Admin.nama('vendor', u))} ${esc(i.nama)}" placeholder="Belum diisi"`)}</td>`)}
  <td>${i.jenis === 'DASAR' ? '' : i.baru ? h`<button type="button" class="tombol-ikon" data-a="hapusBarisChart" aria-label="Hapus baris">${ikon('silang')}</button>` : h`<label class="saklar" title="Dipakai atau tidak"><input type="checkbox" name="aktif" ${i.aktif ? 'checked' : ''} aria-label="Pakai ${i.nama}"><span></span></label>`}</td></tr>`;
const bagianDaftarHarga = () => h`<section class="bidang"><h2>Daftar harga</h2><form class="kartu" data-f="daftarHarga" novalidate><p class="kecil">Harga jersey = Setelan atau Atasan, ditambah semua tambahan yang dicentang. Kosongkan yang belum tahu, dan tulis 0 kalau gratis. Pesanan yang sudah ada tidak ikut berubah.</p>
  <div class="gulir"><table class="tabel-isi daftar-harga"><thead><tr><th>Item</th><th>Harga jual</th>${vendorAktif().map(v => h`<th>Modal ${v.nama}</th>`)}<th>Dipakai</th></tr></thead><tbody>${itemUrut().map(barisDaftar)}</tbody></table></div>
  <div class="baris-tombol kiri"><button type="button" class="tombol sekunder" data-a="tambahItemHarga">${ikon('tambah')} Tambah item</button><button class="tombol">Simpan daftar harga</button></div></form></section>`;
AKSI.tambahItemHarga = b => { const t = $('tbody', b.closest('form')); t.insertAdjacentHTML('beforeend', String(barisDaftar())); $('tr:last-child input', t).focus(); };
const barisHarga = f => {
  const baris = $$('tbody tr', f).map(tr => ({ id: tr.dataset.id, nama: $('[name=nama]', tr).value.trim(), aktif: $('[name=aktif]', tr)?.checked ?? true, harga: Object.fromEntries($$('[name^=h_]', tr).map(i => [i.name.slice(2), nilaiRp(i.value)])) })).filter(b => b.nama || Admin.data.item.some(i => i.id === b.id));
  return { baris };
};
FORM.daftarHarga = (v, f) => kirimMaster('harga.daftar', barisHarga(f), 'Daftar harga tersimpan.');

// ---------- harga satu tim ----------
/** Item untuk formulir: salinan di pesanan, ditambah item aktif yang lebih baru. */
function itemTim(p) {
  const d = daftarHarga(p) || {};
  return itemUrut().filter(i => i.aktif || d[i.id]).map(i => ({ id: i.id, nama: i.nama, dasar: i.jenis === 'DASAR', j: d[i.id] ? d[i.id].j : hargaMaster(i.id, 'JUAL'), m: d[i.id] ? d[i.id].m : hargaMaster(i.id, p.vendor_id) }));
}
const isianHarga = p => { const pilih = (p.tambahan || '').split(','); return h`<div class="harga-tim">${itemTim(p).map(i => h`<div class="harga-baris ${i.dasar ? '' : 'tambahan'}">${i.dasar ? h`<b>${i.nama}</b>` : h`<label class="cek"><input type="checkbox" name="t_${i.id}" ${pilih.includes(i.id) ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><b>${i.nama}</b></label>`}<label class="isian"><span>Jual</span>${isianRp('j_' + i.id, i.j, 'placeholder="Belum diisi"')}</label><label class="isian"><span>Modal</span>${isianRp('m_' + i.id, i.m, 'placeholder="Belum diisi"')}</label></div>`)}</div>`; };
const nilaiRp = s => /\d/.test(s) ? angka(s) : '';
/** Ubah isian formulir j_, m_, t_ menjadi data harga untuk server. */
function rapikanHarga(v) {
  const hasil = { harga: {}, tambahan: [] };
  Object.entries(v).forEach(([k, n]) => { const m = /^([jmt])_(.+)$/.exec(k); if (!m) hasil[k] = n; else if (m[1] === 't') hasil.tambahan.push(m[2]); else (hasil.harga[m[2]] ||= {})[m[1]] = nilaiRp(n); });
  return hasil;
}
const isiKolomHarga = (f, awalan, untuk) => $$(`[name^=${awalan}_]`, f).forEach(i => { const n = hargaMaster(i.name.slice(2), untuk); i.value = n === null ? '' : n.toLocaleString('id-ID'); });
/** Centang tambahan saat mencatat pesanan, tanpa menampilkan harga. */
const isianTambahan = () => { const t = itemUrut().filter(i => i.aktif && i.jenis !== 'DASAR'); return t.length ? h`<fieldset class="pilih-tambahan"><legend>Tambahan untuk seluruh tim <i>opsional</i></legend>${t.map(i => h`<label class="cek"><input type="checkbox" name="t_${i.id}"><span class="kotak">${ikon('cek')}</span><b>${i.nama}</b></label>`)}</fieldset>` : ''; };
AKSI.ambilHarga = b => { const f = b.form; isiKolomHarga(f, 'j', 'JUAL'); isiKolomHarga(f, 'm', Admin.pesanan(b.dataset.id).vendor_id); f.dataset.kotor = 'YA'; toast('Harga terbaru sudah diisikan. Tekan Simpan harga tim.'); };
const KIRIM_HARGA = {
  hargaTim: v => ['harga.simpan', rapikanHarga(v)],
  cepat: v => ['harga.cepat', { id: v.id, cepat: !!v.cepat, per: v.per, jual: nilaiRp(v.jual), modal: nilaiRp(v.modal) }]
};
// Halaman digambar ulang setiap selesai menyimpan, jadi formulir harga lain yang sudah diubah ikut disimpan dulu
['input', 'change'].forEach(n => document.addEventListener(n, e => { const f = e.target.closest?.('[data-f=hargaTim], [data-f=cepat], [data-f=daftarHarga]'); if (f) f.dataset.kotor = 'YA'; }));
async function simpanHargaLain(f) {
  for (const x of $$('form[data-kotor=YA]')) {
    if (x === f || !KIRIM_HARGA[x.dataset.f]) continue;
    Admin.terima(await Api.admin(...KIRIM_HARGA[x.dataset.f](Object.fromEntries(new FormData(x)))));
    x.dataset.kotor = '';
  }
}
FORM.hargaTim = async (v, f) => { await simpanHargaLain(f); await Admin.kirim(...KIRIM_HARGA.hargaTim(v)); };
FORM.cepat = async (v, f) => { await simpanHargaLain(f); await Admin.kirim(...KIRIM_HARGA.cepat(v)); };

function tabHarga(p) {
  const d = daftarHarga(p), pm = Admin.pemain(p.id);
  return h`<div class="dua-bidang lebar-kiri"><div><section class="kartu bidang"><div class="bidang-kepala"><h2>Harga tim ini</h2><button type="button" class="tombol sekunder" data-a="ambilHarga" data-id="${p.id}" form="hargaTim">${ikon('putar')} Ambil harga terbaru</button></div>
      <p class="kecil">${d ? 'Centang tambahan yang dipakai seluruh tim. Angkanya boleh diubah khusus untuk tim ini.' : 'Pesanan ini dibuat sebelum ada daftar harga, jadi harga lamanya masih dipakai. Simpan di sini kalau mau memakai daftar harga.'}</p>
      <form id="hargaTim" data-f="hargaTim" novalidate><input type="hidden" name="id" value="${p.id}">${isianHarga(p)}<button class="tombol">Simpan harga tim</button></form></section></div>
    <div><section class="kartu bidang"><h2>Percepatan / potong antrean</h2><form class="cepat" data-f="cepat" novalidate><input type="hidden" name="id" value="${p.id}"><label class="cek"><input type="checkbox" name="cepat" ${p.cepat ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><b>Pesanan ini dipercepat</b></label>
      <div class="cepat-isi">${pilihan('per', 'Cara hitung', [['PESANAN', 'Sekali bayar'], ['JERSEY', 'Per jersey']], p.cepat_per)}<div class="dua"><label class="isian"><span>Biaya dari vendor</span>${isianRp('modal', p.cepat_modal, 'placeholder="Belum tahu"')}</label><label class="isian"><span>Ditagihkan ke tim</span>${isianRp('jual', p.cepat_jual, 'placeholder="Belum tahu"')}<small>Tulis 0 kalau Anda yang menanggung</small></label></div></div><button class="tombol">Simpan percepatan</button></form></section>
    <section class="kartu bidang"><h2>Harga per pemain</h2>${pm.length ? h`<div class="ceklis">${pm.map(x => { const r = rincian(p, x, d); return h`<div class="cek-baris harga-orang"><span><b>${x.nama_pemesan || x.nama_punggung || 'Tanpa nama'}</b><small>${r.nama}${r.khusus ? h` <em>harga khusus</em>` : x.tambahan_khusus ? h` <em>berbeda</em>` : ''}</small></span><button class="harga" data-a="ubahHarga" data-id="${x.id}" aria-label="Ubah harga ${x.nama_pemesan}"><span>${rp(x.harga_jual)}<small>modal ${rp(x.harga_modal)}</small></span> ${ikon('ubah')}</button></div>`; })}</div>` : h`<p class="kosong">Belum ada pemain. Harganya terisi otomatis setelah daftar pemain diisi.</p>`}</section></div></div>`;
}

// ---------- harga satu pemain ----------
AKSI.ubahHarga = b => {
  const x = Admin.data.pemain.find(y => y.id === b.dataset.id), p = Admin.pesanan(x.pesanan_id), d = daftarHarga(p), pakai = idTambahan(p, x), mode = !d || x.harga_manual ? 'MANUAL' : x.tambahan_khusus ? 'BEDA' : 'IKUT';
  const tim = d && rincian(p, { setelan: x.setelan }, d);
  dialog('Harga pemain', h`<form data-f="hargaPemain" class="harga-pemain" novalidate><input type="hidden" name="pemain_id" value="${x.id}"><p><b>${x.nama_pemesan || x.nama_punggung || 'Tanpa nama'}</b>, ${x.setelan ? 'setelan' : 'atasan saja'}</p>
    ${d ? pilihan('mode', 'Harga', [['IKUT', 'Ikut tim'], ['BEDA', 'Tambahan beda'], ['MANUAL', 'Harga khusus']], mode) : h`<input type="hidden" name="mode" value="MANUAL">`}
    ${d ? h`<p class="saat-IKUT kecil">${tim.nama}: ${rp(tim.jual)}</p><div class="saat-BEDA">${Object.entries(d).filter(([, i]) => !i.d).map(([id, i]) => h`<label class="cek"><input type="checkbox" name="t_${id}" ${pakai.includes(id) ? 'checked' : ''}><span class="kotak">${ikon('cek')}</span><span><b>${i.n}</b> <small>${i.j === null ? 'harga belum diisi' : '+' + rp(i.j)}</small></span></label>`)}</div>` : ''}
    <div class="saat-MANUAL"><div class="dua"><label class="isian"><span>Harga jual</span>${isianRp('harga_jual', x.harga_jual)}</label><label class="isian"><span>Harga modal</span>${isianRp('harga_modal', x.harga_modal)}</label></div></div><button class="tombol besar">Simpan harga</button></form>`, 'kecil');
};
FORM.hargaPemain = async (v, f) => { const { tambahan } = rapikanHarga(v); await simpanHargaLain(f); await Admin.kirim('harga.pemain', { pemain_id: v.pemain_id, mode: v.mode, tambahan, harga_jual: nilaiRp(v.harga_jual), harga_modal: nilaiRp(v.harga_modal) }); f.closest('dialog').close(); };
