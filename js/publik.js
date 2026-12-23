// ============================================
// HALAMAN PEMESANAN
// ============================================
const Publik = { file: null, nonce: null };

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
  Object.assign(Publik, { file: null, nonce: idBaru() + idBaru() });
  tampilkan($('#app'), h`<div class="publik">${kepala(h`<a class="tombol gelap" href="#pesan" data-a="mulaiPesan">Pesan jersey</a>`)}
  <main id="utama"><section class="hero"><div class="hero-isi"><h1>Jersey tim, dari desain sampai jadi</h1><p>Isi data tim lalu kirim. HLPRO menghubungi Anda lewat WhatsApp untuk membahas desain dan harga.</p><button class="tombol gelap besar" data-a="mulaiPesan">Mulai pesan ${ikon('kanan')}</button></div>
    <div class="hero-jersey">${mentah(LOGO_MARK)}${mentah(jerseySvg)}</div></section>
  <div class="pesan" id="pesan"><form class="kartu" data-f="pesan" novalidate><h2>Data tim</h2>${isianTim({}, true)}
      <label class="unggah" id="unggah"><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-c="fileDesain"><span class="unggah-ikon">${ikon('unggah')}</span><span><b>Punya contoh desain? Unggah di sini</b><small id="namaFile">Opsional. JPG, PNG, atau PDF, maksimal 5 MB</small></span></label>
      <input class="jebakan" name="situs" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="tombol besar">Kirim pesanan</button></form>
    <section class="alur"><h2>Setelah pesanan terkirim</h2><ol>${[['HLPRO menghubungi Anda', 'Desain dan harga dibahas lewat WhatsApp.'], ['Anda mengisi daftar pemain', 'Nama, nomor punggung, dan ukuran diisi lewat link khusus tim.'], ['Data dikunci lalu dicetak', 'Pastikan ejaan nama dan ukuran sudah benar sebelum dikunci.'], ['Jersey siap diambil', 'Perkembangan pesanan terlihat di link tim Anda.']].map(([a, b]) => h`<li><b>${a}</b><span>${b}</span></li>`)}</ol></section></div></main>
  <footer class="kaki"><span>HLPRO JERSEY</span><a href="#/admin">Masuk admin</a></footer></div>`);
}
const isianTim = (p, wajib) => h`
  <label class="isian"><span>Nama tim</span><input name="nama_tim" maxlength="80" value="${p.nama_tim}" required autocomplete="organization"></label>
  <div class="dua"><label class="isian"><span>Nama penanggung jawab</span><input name="pj_nama" maxlength="80" value="${p.pj_nama}" ${wajib ? 'required' : ''} autocomplete="name"></label>
  <label class="isian"><span>Nomor WhatsApp</span><input name="pj_wa" type="tel" inputmode="tel" maxlength="20" value="${p.pj_wa}" placeholder="0812 3456 7890" ${wajib ? 'required' : ''} autocomplete="tel"></label></div>
  <label class="isian"><span>Perkiraan jumlah <i>opsional</i></span><input name="perkiraan_jumlah" type="number" inputmode="numeric" min="1" max="5000" value="${p.perkiraan_jumlah || ''}"></label>
  <label class="isian"><span>Catatan <i>opsional</i></span><textarea name="catatan" rows="3" maxlength="600">${p.catatan}</textarea></label>`;

/** Tampilkan pesan galat di bawah isian. Mengembalikan true bila semua benar. */
function periksaForm(f) {
  $$('.galat-isian', f).forEach(x => x.remove());
  const pesan = el => el.validity.valueMissing ? ($('span', el.closest('.isian'))?.firstChild.textContent.trim() || 'Isian ini') + ' wajib diisi.' : el.name === 'pj_wa' && el.value && !/^\+?\d{9,15}$/.test(el.value.replace(/[\s().-]/g, '')) ? 'Nomor WhatsApp belum benar.' : el.validity.valid ? '' : 'Isian belum benar.';
  const salah = $$('input,select,textarea', f).filter(el => { const t = pesan(el), w = el.closest('.isian'); el.setAttribute('aria-invalid', !!t); if (t && w) w.insertAdjacentHTML('beforeend', String(h`<small class="galat-isian" role="alert">${t}</small>`)); return t; });
  salah[0]?.focus();
  return !salah.length;
}
AKSI.mulaiPesan = () => $('#pesan').scrollIntoView({ behavior: 'smooth' });
UBAH.fileDesain = el => { if (el.files[0]) Publik.file = el.files[0]; $('#unggah').classList.toggle('aktif', !!Publik.file); if (Publik.file) $('#namaFile').textContent = Publik.file.name; };
FORM.pesan = async (v, f) => {
  if (!periksaForm(f)) return;
  const file = Publik.file ? await bacaFile(Publik.file) : undefined;
  const r = await Api.panggil('publik.pesan', { ...v, file, nonce: Publik.nonce });
  tampilkan($('#utama'), h`<section class="berhasil"><span class="berhasil-ikon">${ikon('cek')}</span><h1>Pesanan terkirim</h1><p>Simpan kode ini. HLPRO akan menghubungi <b>${v.pj_nama}</b> lewat WhatsApp, lalu mengirim link untuk mengisi daftar pemain.</p>
    <button class="kode" data-a="salinKode" data-kode="${r.data.kode}">${r.data.kode} ${ikon('salin')}</button><button class="tombol sekunder" data-a="pesanLagi">Pesan untuk tim lain</button></section>`);
  scrollTo(0, 0); AKSI.keUtama();
};
AKSI.salinKode = b => salin(b.dataset.kode, null, 'Kode tersalin.');
AKSI.pesanLagi = () => { scrollTo(0, 0); halamanPublik(); };
