// ============================================
// ALAT BANTU TAMPILAN
// ============================================
class Mentah { constructor(s) { this.s = s; } toString() { return this.s; } }
const mentah = s => new Mentah(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isi_ = v => v instanceof Mentah ? v.s : Array.isArray(v) ? v.map(isi_).join('') : v === false || v == null ? '' : esc(v);
/** Templat HTML yang otomatis mengamankan semua nilai. */
const h = (s, ...v) => mentah(s.reduce((a, b, i) => a + isi_(v[i - 1]) + b));

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const tampilkan = (el, html) => { el.innerHTML = isi_(html); };

const rp = n => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
const rpRingkas = n => { const a = Math.abs(n), t = n < 0 ? '-' : ''; const f = x => x.toLocaleString('id-ID', { maximumFractionDigits: 1 }); return a >= 1e9 ? t + f(a / 1e9) + ' M' : a >= 1e6 ? t + f(a / 1e6) + ' jt' : a >= 1e3 ? t + f(a / 1e3) + ' rb' : t + f(a); };
const angka = s => Number(String(s ?? '').replace(/[^\d]/g, '')) || 0;
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tglIndo = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? `${+m[3]} ${BULAN[m[2] - 1]} ${m[1]}` : '-'; };
const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const idBaru = () => { const a = crypto.getRandomValues(new Uint8Array(8)); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); };

const IKON = {
  tas: '<path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  beranda: '<path d="M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z"/>',
  toko: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M10 20v-5h4v5"/>',
  laporan: '<path d="M4 20V4M4 20h16M9 16v-5M14 16V7M19 16v-3"/>',
  setelan: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  unggah: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
  unduh: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  salin: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V4h11v1"/>',
  tempel: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 12h6M9 16h4"/>',
  urung: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', ulang: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', bawah: '<path d="M12 4v14M6 12l6 6 6-6"/>',
  warna: '<path d="m5 11 7-7 7 7-7 7a2 2 0 0 1-2.8 0L5 13.8a2 2 0 0 1 0-2.8Z"/><path d="M5 12h13M20 16s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4Z"/>',
  tambah: '<path d="M12 5v14M5 12h14"/>', cek: '<path d="m5 12 5 5 9-10"/>', silang: '<path d="M6 6l12 12M18 6 6 18"/>',
  kunci: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  buka: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  tautan: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  penggaris: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  kalender: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  nota: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6"/>', cari: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  kembali: '<path d="M14 6l-6 6 6 6"/>', kanan: '<path d="m10 6 6 6-6 6"/>', keluar: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',
  hapus: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', ubah: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1Z"/>', putar: '<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>',
  awas: '<path d="M12 4 2.5 20h19L12 4ZM12 10v4M12 17v.5"/>', gambar: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m5 17 5-5 4 4 2-2 4 4"/><circle cx="15" cy="9" r="1.3"/>',
  urut: '<path d="m8 10 4-4 4 4M8 14l4 4 4-4"/>', atas: '<path d="M12 20V6M6 12l6-6 6 6"/>',
  ceklis: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  dompet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M15 15h3M6 6l10-3v3"/>',
  mata: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', orang: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>'
};
const ikon = n => mentah(`<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[n]}</svg>`);

const gambarKatalog = (fileId, nama, lebar = 800) => h`<img loading="lazy" src="https://lh3.googleusercontent.com/d/${fileId}=w${lebar}" data-cadangan="https://drive.google.com/thumbnail?id=${fileId}&sz=w${lebar}" alt="Desain ${nama}">`;
document.addEventListener('error', e => { const c = e.target.dataset?.cadangan; if (c) { delete e.target.dataset.cadangan; e.target.src = c; } else if (e.target.tagName === 'IMG') e.target.classList.add('gagal'); }, true);

// ============================================
// PEMBERITAHUAN & DIALOG
// ============================================
function toast(pesan, jenis = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + jenis;
  tampilkan(el, h`${ikon(jenis === 'ok' ? 'cek' : 'awas')}<span>${pesan}</span>`);
  // Dialog modal menutupi halaman, jadi toast ditaruh di dalamnya bila ada yang terbuka
  ($$('dialog[open]').pop() || $('#toast')).append(el);
  setTimeout(() => { el.classList.add('pergi'); setTimeout(() => el.remove(), 250); }, jenis === 'ok' ? 2800 : 5500);
}
function dialog(judul, konten, kelas = '') {
  const d = document.createElement('dialog');
  d.className = 'dialog ' + kelas;
  tampilkan(d, h`<div class="dialog-kepala"><h2>${judul}</h2><button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon('silang')}</button></div><div class="dialog-isi">${konten}</div>`);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-tutup]')) d.close(); });
  d.addEventListener('close', () => { $('#toast').append(...$$('.toast', d)); d.remove(); });
  document.body.append(d);
  d.showModal();
  return d;
}
function konfirmasi(judul, pesan, ya = 'Lanjutkan', tidak = 'Batal') {
  return new Promise(ok => {
    const d = dialog(judul, h`<p>${pesan}</p><div class="baris-tombol"><button type="button" class="tombol sekunder" data-tutup>${tidak}</button><button type="button" class="tombol" data-ya>${ya}</button></div>`, 'kecil');
    let hasil = false;
    $('[data-ya]', d).onclick = () => { hasil = true; d.close(); };
    d.addEventListener('close', () => ok(hasil));
  });
}
/** Jalankan proses sambil menandai tombol sedang bekerja; galat ditampilkan sebagai toast. */
async function proses(btn, fn) {
  if (btn?.classList.contains('sibuk')) return;
  btn?.classList.add('sibuk'); btn?.setAttribute('aria-busy', 'true');
  try { return await fn(); } catch (e) { toast(e.message, 'galat'); } finally { btn?.classList.remove('sibuk'); btn?.removeAttribute('aria-busy'); }
}

// ============================================
// AKSI: data-a="nama" untuk klik, data-f="nama" untuk formulir
// ============================================
const AKSI = {}, FORM = {}, UBAH = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && AKSI[b.dataset.a]) { if (b.tagName === 'A') e.preventDefault(); AKSI[b.dataset.a](b, e); } });
document.addEventListener('submit', e => { const f = e.target.closest('[data-f]'); if (!f) return; e.preventDefault(); proses(e.submitter, () => FORM[f.dataset.f](Object.fromEntries(new FormData(f)), f)); });
document.addEventListener('change', e => { const n = e.target.dataset?.c; if (n && UBAH[n]) UBAH[n](e.target, e); });
// Isian rupiah: beri titik ribuan saat diketik
document.addEventListener('input', e => { if (e.target.matches?.('[data-rp]')) { const n = angka(e.target.value); e.target.value = /\d/.test(e.target.value) ? n.toLocaleString('id-ID') : ''; } });
AKSI.keUtama = () => { const u = $('#utama'); if (u) { u.tabIndex = -1; u.focus(); } };
const isianRp = (nama, nilai, atribut = '') => h`<span class="isian-rp"><span>Rp</span><input name="${nama}" inputmode="numeric" data-rp value="${nilai === '' || nilai == null ? '' : Number(nilai).toLocaleString('id-ID')}" ${mentah(atribut)}></span>`;

// ============================================
// SALIN KE SPREADSHEET
// ============================================
const amanSel = v => /^[=+@]|^-(?!\d+$)/.test(v) ? "'" + v : v; // jangan sampai isian berjalan sebagai rumus
function bentukSalin(baris) {
  const latar = baris.map(r => (r.warna || []).map(w => WARNA[w] ? `background:#${WARNA[w][1]};` : ''));
  baris = baris.map(r => r.map(v => String(v ?? '').replace(/[\t\r\n]+/g, ' ')));
  const teks = baris.map(r => r.map(amanSel).join('\t')).join('\n');
  // Versi HTML menjaga nomor seperti 07 tetap teks di Excel dan Google Sheets
  const html = '<google-sheets-html-origin><table>' + baris.map((r, n) => '<tr>' + r.map((v, i) => /^0\d+$/.test(v) || amanSel(v) !== v
    ? `<td style="${latar[n][i] || ''}mso-number-format:'\\@'" data-sheets-value="${esc(JSON.stringify({ 1: 2, 2: v }))}">${esc(v)}</td>` : `<td${latar[n][i] ? ` style="${latar[n][i]}"` : ''}>${esc(v)}</td>`).join('') + '</tr>').join('') + '</table>';
  return { teks, html };
}
async function salinTabel(baris, pesan = 'Tersalin. Tinggal tempel di spreadsheet.') { const { teks, html } = bentukSalin(baris); await salin(teks, html, pesan); }
async function salin(teks, html, pesan = 'Tersalin.') {
  try {
    if (html && window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([teks], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    else await navigator.clipboard.writeText(teks);
    return toast(pesan);
  } catch { /* lanjut ke cara cadangan */ }
  const t = document.createElement('textarea');
  t.value = teks; t.style.cssText = 'position:fixed;opacity:0';
  ($$('dialog[open]').pop() || document.body).append(t); t.select();
  const ok = document.execCommand('copy'); t.remove();
  if (ok) toast(pesan); else dialog('Salin manual', h`<p>Browser tidak mengizinkan salin otomatis. Tekan lama teks di bawah lalu pilih Salin.</p><textarea rows="8" readonly>${teks}</textarea>`);
}

// ============================================
// BERKAS
// ============================================
async function bacaFile(file, bolehPdf = true) {
  if (file.type === 'application/pdf' && bolehPdf) {
    if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran berkas maksimal 5 MB.');
    return { mime: file.type, b64: await keB64(file) };
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Berkas harus berupa JPG, PNG' + (bolehPdf ? ', atau PDF.' : '.'));
  // Gambar diperkecil di perangkat supaya unggah cepat
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('Gambar tidak bisa dibuka. Coba berkas lain.'); });
  const skala = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * skala); c.height = Math.round(bmp.height * skala);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88));
  return { mime: 'image/jpeg', b64: await keB64(blob) };
}
const keB64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(new Error('Berkas tidak bisa dibaca.')); r.readAsDataURL(blob); });
const dariB64 = (b64, mime) => new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: mime });
function unduhBlob(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }

const STATUS = { BARU: 'Menunggu persetujuan', DESAIN: 'Desain', PRODUKSI: 'Produksi', SELESAI: 'Selesai', DIAMBIL: 'Diambil', BATAL: 'Batal' };
const kepala = (kanan = '') => h`<header class="kepala"><a class="merek" href="#/" aria-label="HLPRO JERSEY, halaman utama">${mentah(LOGO_MARK)}<span>${mentah(LOGO_WORD)}<b>JERSEY</b></span></a>${kanan}</header>`;
