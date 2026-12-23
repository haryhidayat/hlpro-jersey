// ============================================
// HALAMAN PEMESANAN
// ============================================
const Publik = { file: null, kiper: null, nonce: null };

// Hiasan latar: lengkung lembut, garis putus-putus, dan bulatan
const hiasHero = `<svg class="hero-hias" viewBox="0 0 1200 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="#fff"><path opacity=".09" d="M0 0h690c-60 60-150 20-230 62S330 150 250 176 120 96 96 50 30 20 0 30Z"/><path opacity=".08" d="M0 170c70 10 60 80 104 122s10 120-50 140-54 20-54 20Z"/><path opacity=".1" d="M1200 60c-70-20-130 30-126 90s80 70 72 130-40 90 0 130 54 20 54 20Z"/><circle opacity=".16" cx="250" cy="215" r="34"/><circle opacity=".13" cx="222" cy="300" r="15"/><circle opacity=".13" cx="905" cy="92" r="24"/><circle opacity=".16" cx="985" cy="205" r="19"/></g><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" stroke-dasharray="7 7"><path d="M130 0c60 40 60 128 150 126s110-78 210-66 150 30 250-60"/><path d="M0 190c90 26 120 70 88 140S30 400 0 408"/><path d="M1200 40c-80 0-40 60-52 110s-70 60-60 130 70 90 112 84"/></g></svg>`;

async function halamanPublik() {
  document.title = 'HLPRO JERSEY - Pesan Jersey Tim';
  Object.assign(Publik, { file: null, kiper: null, nonce: idBaru() + idBaru() });
  tampilkan($('#app'), h`<div class="publik">${kepala(h``)}
  <main id="utama"><section class="hero">${mentah(hiasHero)}<div class="hero-isi"><h1>Jersey tim, dari desain sampai jadi</h1><p>Isi data tim lalu kirim. HLPRO menghubungi Anda lewat WhatsApp untuk membahas desain dan harga.</p><button class="tombol gelap besar" data-a="mulaiPesan">Mulai pesan ${ikon('kanan')}</button></div></section>
  <section class="alur" aria-label="Alur pemesanan"><ol>${[['unggah', 'Kirim data tim', 'Desain dan harga dibahas lewat WhatsApp.'], ['nota', 'Isi daftar pemain', 'Nama, nomor, dan ukuran lewat link khusus tim.'], ['kunci', 'Data dikunci', 'Cek ejaan dan ukuran sebelum dicetak.'], ['tas', 'Jersey diambil', 'Perkembangannya terlihat di link tim.']].map(([i, a, b]) => h`<li>${ikon(i)}<b>${a}</b><span>${b}</span></li>`)}</ol></section>
  <div class="pesan" id="pesan"><div class="pesan-judul"><h2>Data tim</h2><p>Cukup isi yang Anda tahu dulu.</p></div><form class="kartu" data-f="pesan" novalidate>${isianTim({}, true)}
      <div class="dua unggah-dua">${[['file', 'Desain jersey player', 'Opsional. JPG, PNG, PDF, maks 5 MB'], ['kiper', 'Desain jersey kiper', 'Opsional, kalau beda dari player']].map(([k, a, b]) => h`<label class="unggah"><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-c="fileDesain" data-untuk="${k}"><span class="unggah-ikon">${ikon('unggah')}</span><span><b>${a}</b><small>${b}</small></span></label>`)}</div>
      <input class="jebakan" name="situs" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="tombol besar">Kirim pesanan</button></form></div></main>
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
UBAH.fileDesain = el => { const k = el.dataset.untuk, l = el.closest('.unggah'); if (el.files[0]) Publik[k] = el.files[0]; l.classList.toggle('aktif', !!Publik[k]); if (Publik[k]) $('small', l).textContent = Publik[k].name; };
/** Halaman langsung berpindah; pengirimannya tampil di sana, dan isian tetap aman kalau gagal. */
FORM.pesan = async (v, f) => {
  if (!periksaForm(f)) return;
  const file = Publik.file ? await bacaFile(Publik.file) : undefined, kiper_file = Publik.kiper ? await bacaFile(Publik.kiper) : undefined;
  const utama = $('#utama'), lama = [...utama.childNodes], hal = document.createElement('section'); hal.className = 'berhasil';
  const kembali = () => { hal.remove(); utama.append(...lama); $('#pesan').scrollIntoView(); };
  const kirim = async () => {
    tampilkan(hal, h`<span class="berhasil-ikon tunggu"><span class="putar"></span></span><h1>Mengirim pesanan…</h1><p>Sebentar ya, data <b>${v.nama_tim}</b> sedang disimpan. Jangan tutup halaman ini dulu.</p>`);
    try {
      const r = await Api.panggil('publik.pesan', { ...v, file, kiper_file, nonce: Publik.nonce });
      tampilkan(hal, h`<span class="berhasil-ikon">${ikon('cek')}</span><h1>Pesanan terkirim</h1><p>Simpan kode ini. HLPRO akan menghubungi <b>${v.pj_nama}</b> lewat WhatsApp, lalu mengirim link untuk mengisi daftar pemain.</p>
        <button class="kode" data-a="salinKode" data-kode="${r.data.kode}">${r.data.kode} ${ikon('salin')}</button><button class="tombol sekunder" data-a="pesanLagi">Pesan untuk tim lain</button>`);
    } catch (e) {
      if (!hal.isConnected) return;
      if (e.kode !== 'JARINGAN') { kembali(); return toast(e.message, 'galat'); }
      tampilkan(hal, h`<span class="berhasil-ikon awas">${ikon('awas')}</span><h1>Belum terkirim</h1><p>${e.message} Isian Anda masih ada.</p><div class="baris-tombol"><button class="tombol sekunder" data-kembali>Kembali ke isian</button><button class="tombol" data-ulang>Kirim lagi</button></div>`);
      $('[data-ulang]', hal).onclick = kirim; $('[data-kembali]', hal).onclick = kembali;
    }
  };
  utama.replaceChildren(hal); scrollTo(0, 0); AKSI.keUtama(); kirim();
};
AKSI.salinKode = b => salin(b.dataset.kode, null, 'Kode tersalin.');
AKSI.pesanLagi = () => { scrollTo(0, 0); halamanPublik(); };
