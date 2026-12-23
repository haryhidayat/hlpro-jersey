// ============================================
// HALAMAN PEMESANAN
// ============================================
const Publik = { katalog: null, pilih: null, file: null, nonce: null };

const jerseySvg = `<svg class="jersey" viewBox="0 0 400 440" role="img" aria-label="Ilustrasi jersey hitam dengan motif segitiga HLPRO"><defs>
<clipPath id="jk"><path d="M142 34c18 26 98 26 116 0l44 17c31 12 50 32 61 60l30 82-62 24-19-46v240c-52 16-172 16-224 0V171l-19 46-62-24 30-82c11-28 30-48 61-60Z"/></clipPath>
<linearGradient id="jg" x1="0" x2="1"><stop stop-color="#000" stop-opacity=".55"/><stop offset=".22" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset=".8" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
<linearGradient id="jm" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E5181F"/><stop offset="1" stop-color="#7d0a0f"/></linearGradient></defs>
<g clip-path="url(#jk)"><path fill="#17171a" d="M0 0h400v440H0z"/>
<g fill="url(#jm)"><path d="M60 440 200 198l140 242h-52L200 288l-88 152Z"/><path d="M148 440l52-90 52 90h-34l-18-31-18 31Z"/><path d="M-10 172 84 206l-8 22-94-34ZM410 172l-94 34 8 22 94-34Z"/></g>
<g fill="#fff" opacity=".05"><path d="M60 0h30l160 440h-30ZM130 0h12l160 440h-12Z"/></g>
<path fill="none" stroke="#000" stroke-opacity=".5" stroke-width="3" d="M88 171c2-40 6-74 18-120M312 171c-2-40-6-74-18-120"/>
<path fill="url(#jg)" d="M0 0h400v440H0z"/></g>
<path d="M142 34c18 26 98 26 116 0" transform="translate(0 4)" fill="none" stroke="#E5181F" stroke-width="11"/>
<g transform="translate(226 96) scale(.062)" style="--logo2:#fff" fill="#fff">${LOGO_MARK.replace(/<svg[^>]*>|<\/svg>/g, '')}</g></svg>`;

async function halamanPublik() {
  document.title = 'HLPRO JERSEY - Pesan Jersey Tim';
  Object.assign(Publik, { pilih: null, file: null, nonce: idBaru() + idBaru() });
  tampilkan($('#app'), h`<div class="publik">${kepala(h`<a class="tombol gelap" href="#pesan" data-a="mulaiPesan">Pesan jersey</a>`)}
  <main id="utama"><section class="hero"><div class="hero-isi"><h1>Jersey tim, dari desain sampai jadi</h1><p>Pilih desain, isi data tim, lalu kirim. HLPRO menghubungi Anda lewat WhatsApp untuk langkah berikutnya.</p><button class="tombol gelap besar" data-a="mulaiPesan">Mulai pesan ${ikon('kanan')}</button></div>
    <div class="hero-jersey">${mentah(LOGO_MARK)}${mentah(jerseySvg)}</div></section>
  <form class="pesan" id="pesan" data-f="pesan" data-langkah="1" novalidate>
    <ol class="langkah" aria-label="Langkah pemesanan"><li data-l="1" aria-current="step"><b>1</b> Pilih desain</li><li data-l="2"><b>2</b> Data tim</li></ol>
    <section class="pesan-desain"><h2>Pilih desain</h2><div id="katalog" class="katalog">${[1, 2, 3, 4].map(() => h`<div class="kartu-desain rangka"></div>`)}</div>
      <label class="unggah" id="unggah"><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-c="fileDesain"><span class="unggah-ikon">${ikon('unggah')}</span><span><b>Tidak ada yang cocok? Unggah desain sendiri</b><small id="namaFile">JPG, PNG, atau PDF, maksimal 5 MB</small></span></label>
    </section>
    <section class="pesan-data kartu"><h2>Data tim</h2><div class="terpilih" id="terpilih">Belum ada desain yang dipilih.</div>${isianTim({}, true)}
      <input class="jebakan" name="situs" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="aksi-form"><button type="button" class="tombol sekunder hanya-hp" data-a="langkahDesain">${ikon('kembali')} Desain</button><button class="tombol besar">Kirim pesanan</button></div></section>
    <div class="lanjut-hp hanya-hp"><button type="button" class="tombol besar" data-a="langkahData">Lanjut isi data tim ${ikon('kanan')}</button></div>
  </form></main><footer class="kaki"><span>HLPRO JERSEY</span><a href="#/admin">Masuk admin</a></footer></div>`);
  try { Publik.katalog = (await Api.panggil('publik.boot')).data.katalog; gambarKatalogPublik(); } catch (e) {
    const k = $('#katalog'); if (k) tampilkan(k, h`<p class="kosong">${e.message}</p>`);
  }
}
const isianTim = (p, wajib) => h`
  <label class="isian"><span>Nama tim</span><input name="nama_tim" maxlength="80" value="${p.nama_tim}" required autocomplete="organization"></label>
  <div class="dua"><label class="isian"><span>Nama penanggung jawab</span><input name="pj_nama" maxlength="80" value="${p.pj_nama}" ${wajib ? 'required' : ''} autocomplete="name"></label>
  <label class="isian"><span>Nomor WhatsApp</span><input name="pj_wa" type="tel" inputmode="tel" maxlength="20" value="${p.pj_wa}" placeholder="0812 3456 7890" ${wajib ? 'required' : ''} autocomplete="tel"></label></div>
  <div class="dua"><label class="isian"><span>Tanggal dipakai</span><input name="tgl_dipakai" type="date" ${wajib ? mentah(`min="${hariIni()}" required`) : ''} value="${p.tgl_dipakai}"></label>
  <label class="isian"><span>Perkiraan jumlah <i>opsional</i></span><input name="perkiraan_jumlah" type="number" inputmode="numeric" min="1" max="5000" value="${p.perkiraan_jumlah || ''}"></label></div>
  <label class="isian"><span>Catatan <i>opsional</i></span><textarea name="catatan" rows="3" maxlength="600">${p.catatan}</textarea></label>`;

/** Tampilkan pesan galat di bawah isian. Mengembalikan true bila semua benar. */
function periksaForm(f) {
  $$('.galat-isian', f).forEach(x => x.remove());
  const pesan = el => el.validity.valueMissing ? ($('span', el.closest('.isian'))?.firstChild.textContent.trim() || 'Isian ini') + ' wajib diisi.' : el.validity.rangeUnderflow && el.type === 'date' ? 'Tanggal tidak boleh sudah lewat.' : el.name === 'pj_wa' && el.value && !/^\+?\d{9,15}$/.test(el.value.replace(/[\s().-]/g, '')) ? 'Nomor WhatsApp belum benar.' : el.validity.valid ? '' : 'Isian belum benar.';
  const salah = $$('input,select,textarea', f).filter(el => { const t = pesan(el), w = el.closest('.isian'); el.setAttribute('aria-invalid', !!t); if (t && w) w.insertAdjacentHTML('beforeend', String(h`<small class="galat-isian" role="alert">${t}</small>`)); return t; });
  salah[0]?.focus();
  return !salah.length;
}
function gambarKatalogPublik() {
  const el = $('#katalog'); if (!el) return;
  tampilkan(el, Publik.katalog.length ? Publik.katalog.map(k => h`<button type="button" class="kartu-desain" data-a="pilihDesain" data-id="${k.id}" aria-pressed="${String(Publik.pilih === k.id)}"><span class="foto">${gambarKatalog(k.file_id, k.nama)}</span><span class="nama">${k.nama}</span><span class="tanda">${ikon('cek')}</span></button>`) : h`<p class="kosong">Katalog sedang disiapkan. Silakan unggah desain Anda di bawah.</p>`);
}
function gambarPilihan() {
  $$('[data-a=pilihDesain]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === Publik.pilih));
  $('#unggah').classList.toggle('aktif', !!Publik.file);
  $('#namaFile').textContent = Publik.file ? Publik.file.name : 'JPG, PNG, atau PDF, maksimal 5 MB';
  const k = Publik.katalog?.find(x => x.id === Publik.pilih), t = $('#terpilih');
  t.classList.toggle('ada', !!(k || Publik.file)); t.classList.remove('salah');
  tampilkan(t, k ? h`${gambarKatalog(k.file_id, k.nama, 200)}<span>Desain <b>${k.nama}</b></span>` : Publik.file ? h`${ikon('gambar')}<span>Desain sendiri: <b>${Publik.file.name}</b></span>` : 'Belum ada desain yang dipilih.');
}
const keLangkah = n => { const f = $('#pesan'); f.dataset.langkah = n; $$('.langkah li', f).forEach(l => l.toggleAttribute('aria-current', l.dataset.l == n)); f.scrollIntoView({ behavior: 'smooth' }); };
AKSI.mulaiPesan = () => $('#pesan').scrollIntoView({ behavior: 'smooth' });
AKSI.pilihDesain = b => { Publik.pilih = Publik.pilih === b.dataset.id ? null : b.dataset.id; Publik.file = null; $('#unggah input').value = ''; gambarPilihan(); };
UBAH.fileDesain = el => { if (!el.files[0]) return; Publik.file = el.files[0]; Publik.pilih = null; gambarPilihan(); };
AKSI.langkahData = () => { if (!Publik.pilih && !Publik.file) return toast('Pilih desain atau unggah desain Anda dulu.', 'galat'); keLangkah(2); };
AKSI.langkahDesain = () => keLangkah(1);
FORM.pesan = async (v, f) => {
  if (!Publik.pilih && !Publik.file) { $('#terpilih').classList.add('salah'); keLangkah(1); throw new Error('Pilih desain atau unggah desain Anda dulu.'); }
  if (!periksaForm(f)) return;
  const file = Publik.file ? await bacaFile(Publik.file) : undefined;
  const r = await Api.panggil('publik.pesan', { ...v, katalog_id: Publik.pilih || '', file, nonce: Publik.nonce });
  tampilkan($('#utama'), h`<section class="berhasil"><span class="berhasil-ikon">${ikon('cek')}</span><h1>Pesanan terkirim</h1><p>Simpan kode ini. HLPRO akan menghubungi <b>${v.pj_nama}</b> lewat WhatsApp, lalu mengirim link untuk mengisi daftar pemain.</p>
    <button class="kode" data-a="salinKode" data-kode="${r.data.kode}">${r.data.kode} ${ikon('salin')}</button><button class="tombol sekunder" data-a="pesanLagi">Pesan untuk tim lain</button></section>`);
  scrollTo(0, 0); AKSI.keUtama();
};
AKSI.salinKode = b => salin(b.dataset.kode, null, 'Kode tersalin.');
AKSI.pesanLagi = () => { scrollTo(0, 0); halamanPublik(); };
