// ============================================
// TABEL PEMAIN ALA SPREADSHEET
// ============================================
const KOLOM = [['nama_pemesan', 'Nama Pemesan'], ['nama_punggung', 'Nama Punggung'], ['nomor_punggung', 'Nomor Punggung'], ['ukuran', 'Ukuran'], ['setelan', 'Setelan'], ['keterangan', 'Keterangan']];
const JUDUL_SALIN = ['No', ...KOLOM.map(k => k[1])];
const KELOMPOK = { DEWASA: 'Dewasa', ANAK: 'Anak' };
const normUkuran = u => { u = String(u || '').toUpperCase().replace(/[\s.\-]/g, ''); const m = u.match(/^(X{2,})L$/); return m ? m[1].length + 'XL' : u; };
const labelUkuran = x => ((KELOMPOK[x.kelompok] ? KELOMPOK[x.kelompok] + ' ' : '') + (x.ukuran || '')).trim();
const cariUkuran = (chart, kelompok, ukuran) => chart.find(c => c.kelompok === kelompok && normUkuran(c.ukuran) === normUkuran(ukuran));
const terisi = x => !!(x.nama_pemesan || x.nama_punggung || x.nomor_punggung || x.ukuran || x.keterangan);
/** Penanda warna sel. Di data disimpan satu huruf per kolom, misalnya "kkkkkk"; o = tanpa warna. */
const WARNA = { k: ['Kuning', 'FFF176'], h: ['Hijau', 'B7EBA6'], b: ['Biru', 'A9DCFF'], m: ['Merah muda', 'FFB3D1'], j: ['Jingga', 'FFC078'], u: ['Ungu', 'D9C2FF'] };
const warnaSel = (x, j) => WARNA[x.warna?.[j]] ? x.warna[j] : '';
const barisSalin = pemain => pemain.map((x, i) => Object.assign([i + 1, x.nama_pemesan, x.nama_punggung, x.nomor_punggung, labelUkuran(x), x.setelan ? 'Setelan' : 'Atasan saja', x.keterangan], { warna: ['', ...KOLOM.map((_, j) => warnaSel(x, j))] }));

/** Urutkan pemain menurut satu kolom. Yang kosong selalu di bawah, dan yang nilainya sama tetap pada urutan semula. */
function urutPemain(pemain, k, turun, chart) {
  const ukur = x => { const i = chart.findIndex(c => c.kelompok === x.kelompok && normUkuran(c.ukuran) === normUkuran(x.ukuran)); return i < 0 ? '' : (x.kelompok === 'ANAK' ? 1e4 : 0) + i; };
  const nilai = x => k === 'ukuran' ? ukur(x) : k === 'setelan' ? +!x.setelan : k === 'lunas' ? +!!x.lunas : String(x[k] ?? '').trim();
  const banding = (a, b) => typeof a === 'number' ? a - b : a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' });
  return pemain.map(x => [x, nilai(x)]).sort(([, a], [, b]) => a === '' || b === '' ? (a === '') - (b === '') : banding(a, b) * (turun ? -1 : 1)).map(x => x[0]);
}
const judulUrut = (k, label, urut) => { const ini = urut?.k === k; return h`${label}<button type="button" class="urut ${ini ? 'aktif' : ''}" data-urut="${k}" tabindex="-1" title="Urutkan ${label}" aria-label="Urutkan ${label}${ini ? (urut.turun ? ', sekarang menurun' : ', sekarang menaik') : ''}">${ikon(ini ? (urut.turun ? 'bawah' : 'atas') : 'urut')}</button>`; };

/** Baca teks ukuran seperti "Anak M", "XXL dewasa", atau "L". */
function bacaUkuran(teks, chart, anggap) {
  const t = String(teks || '').trim();
  if (!t) return { kelompok: '', ukuran: '' };
  const anak = /anak|kids?|junior/i.test(t), dewasa = /dewasa|adult/i.test(t);
  const u = t.replace(/anak|kids?|junior|dewasa|adult|ukuran|size|[()]/gi, '').trim();
  const kelompok = anak ? 'ANAK' : dewasa ? 'DEWASA' : anggap, c = cariUkuran(chart, kelompok, u);
  return c ? { kelompok, ukuran: c.ukuran, periksa: !anak && !dewasa } : { kelompok: anak || dewasa ? kelompok : '', ukuran: u || t };
}
function bacaSetelan(t) {
  t = String(t || '').trim().toLowerCase();
  if (!t || /^(ya|y|v|1|true|ok|iya|✓|✔)$/.test(t)) return true;
  if (/bukan|tidak|^(no|n|0|-|x|false|tdk|ga|gak|nggak)$|atasan|baju saja|kaos/.test(t)) return false;
  return /setel|full|celana/.test(t) ? true : null;
}
function urai(teks) { // TSV, termasuk sel berkutip dari Excel
  const baris = [[]]; let sel = '', kutip = false;
  teks = teks.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += c === '\n' ? ' ' : c; }
    else if (c === '"' && !sel) kutip = true;
    else if (c === '\t') { baris.at(-1).push(sel); sel = ''; } else if (c === '\n') { baris.at(-1).push(sel); sel = ''; baris.push([]); } else sel += c;
  }
  baris.at(-1).push(sel);
  return baris;
}

const K = KOLOM.map(k => k[0]);
const BATAS_TEKS = { nama_pemesan: 60, nama_punggung: 40, nomor_punggung: 10, keterangan: 200 };

/**
 * Tabel yang bisa diisi, dengan kebiasaan spreadsheet.
 * a = sel aktif, b = ujung pilihan, keduanya [baris, kolom].
 * mode: 'pilih' (sel terpilih), 'ketik' (baru diketik), 'edit' (kursor di dalam teks).
 */
class Grid {
  /** opsi: { pemain, chart, tampilLunas, saatUbah } */
  constructor(el, opsi) {
    Object.assign(this, opsi, { el, anggap: 'DEWASA', a: null, b: null, lalu: [], nanti: [], tipe: 'mouse' });
    this.pasang(opsi.pemain); this.setMode('pilih');
    const w = Grid.ingatan; // riwayat urungkan tetap ada walau layar digambar ulang
    if (opsi.kunci && w?.kunci === opsi.kunci && w.sidik() === this.sidik()) Object.assign(this, { lalu: w.lalu, nanti: w.nanti });
    if (opsi.kunci) Grid.ingatan = this;
    this.alat();
    el.oninput = e => this.saatInput(e); el.onchange = e => this.saatInput(e); el.onkeydown = e => this.saatTombol(e);
    el.onpaste = e => this.saatTempel(e); el.oncopy = e => this.saatSalin(e); el.oncut = e => this.saatSalin(e, true);
    el.addEventListener('pointerdown', e => { this.tipe = e.pointerType; }, true);
    el.addEventListener('focusin', e => this.saatFokus(e)); el.onmousedown = e => this.saatTekan(e); el.oncontextmenu = e => this.saatMenu(e);
    el.onclick = e => {
      const b = e.target.closest('[data-hapus]'), t = e.target.closest('[data-tugas]');
      if (b) this.hapus(+b.closest('tr').dataset.i);
      if (e.target.closest('[data-tambah]')) this.tambah(5);
      const u = e.target.closest('[data-urut]'); if (u) this.urutkan(u.dataset.urut);
      if (t) this[t.dataset.tugas]();
      const w = e.target.closest('[data-warna]'), no = this.tipe === 'touch' && e.target.closest('tbody th');
      if (w && this.adaPilihan()) { const r = w.getBoundingClientRect(); this.bukaMenu(h`${this.pilihanWarna()}`, r.left, r.bottom + 6); }
      if (no) { const i = +no.parentNode.dataset.i; this.a = [i, 0]; this.b = [i, K.length - 1]; document.activeElement?.blur(); this.tandai(); el.classList.add('tampak'); } // HP: ketuk nomor untuk memilih satu baris
    };
  }
  sidik() { return JSON.stringify(this.data().map(({ id, ...x }) => x)); }
  pasang(pemain) { Object.assign(this, { lalu: [], nanti: [], kunciKetik: null }); this.baris = pemain.map(x => ({ ...x })); const min = this.baris.length ? this.baris.length + 1 : 12; while (this.baris.length < min) this.baris.push(this.kosong()); this.gambar(); }
  kosong() { return { id: idBaru(), nama_pemesan: '', nama_punggung: '', nomor_punggung: '', kelompok: '', ukuran: '', setelan: true, keterangan: '' }; }
  data() { return this.baris.filter(terisi).map(({ periksa, lunas, ...x }) => x); }
  masalah() { return this.baris.filter(x => terisi(x) && !cariUkuran(this.chart, x.kelompok, x.ukuran)).length; }
  opsiUkuran(x) {
    const ada = cariUkuran(this.chart, x.kelompok, x.ukuran), nilai = ada ? x.kelompok + '|' + ada.ukuran : '';
    const grup = k => { const d = this.chart.filter(c => c.kelompok === k); return d.length ? h`<optgroup label="${KELOMPOK[k]}">${d.map(c => { const v = k + '|' + c.ukuran; return h`<option value="${v}" ${v === nilai ? 'selected' : ''}>${KELOMPOK[k]} ${c.ukuran}</option>`; })}</optgroup>` : ''; };
    return h`<option value="">${x.ukuran && !ada ? labelUkuran(x) + ' (tidak ada)' : 'Pilih'}</option>${grup('DEWASA')}${grup('ANAK')}`;
  }
  kelasBaris(x) { return (terisi(x) && !cariUkuran(this.chart, x.kelompok, x.ukuran) ? 'salah ' : '') + (x.periksa ? 'periksa' : ''); }
  gambarBaris(x, i) {
    const sel = (k, judul, sifat = '') => h`<td class="k-${k}" data-w="${warnaSel(x, K.indexOf(k))}"><input data-k="${k}" value="${x[k]}" aria-label="${judul} baris ${i + 1}" ${mentah(sifat)}></td>`;
    return h`<tr data-i="${i}" class="${this.kelasBaris(x)}"><th scope="row">${i + 1}</th>
      ${sel('nama_pemesan', 'Nama pemesan', 'maxlength="60" autocomplete="off"')}${sel('nama_punggung', 'Nama punggung', 'maxlength="40" autocomplete="off"')}${sel('nomor_punggung', 'Nomor punggung', 'maxlength="10" inputmode="numeric" autocomplete="off"')}
      <td class="k-ukuran" data-w="${warnaSel(x, 3)}"><select data-k="ukuran" aria-label="Ukuran baris ${i + 1}">${this.opsiUkuran(x)}</select></td>
      <td class="k-setelan" data-w="${warnaSel(x, 4)}"><select data-k="setelan" aria-label="Setelan baris ${i + 1}"><option value="1" ${x.setelan ? 'selected' : ''}>Setelan</option><option value="" ${x.setelan ? '' : 'selected'}>Atasan saja</option></select></td>
      ${sel('keterangan', 'Keterangan', 'maxlength="200" autocomplete="off"')}
      ${this.tampilLunas ? h`<td class="k-lunas">${terisi(x) ? lencanaLunas(x.lunas) : ''}</td>` : ''}
      <td class="k-hapus"><button type="button" class="tombol-ikon" data-hapus aria-label="Hapus baris ${i + 1}" tabindex="-1">${ikon('silang')}</button></td></tr>`;
  }
  gambar() {
    const lama = $('.grid-bungkus', this.el), atas = lama?.scrollTop, kiri = lama?.scrollLeft;
    tampilkan(this.el, h`<div class="grid-alat"><button type="button" class="tombol-ikon" data-tugas="urungkan" title="Urungkan (Ctrl+Z)" aria-label="Urungkan">${ikon('urung')}</button><button type="button" class="tombol-ikon" data-tugas="ulangi" title="Ulangi (Ctrl+Y)" aria-label="Ulangi">${ikon('ulang')}</button><button type="button" data-tugas="isiBawah" title="Ctrl+D">${ikon('bawah')} Isi ke bawah</button><button type="button" data-tugas="duplikat">${ikon('salin')} Duplikat baris</button>${this.bisaWarna === undefined ? '' : h`<button type="button" data-warna aria-haspopup="menu">${ikon('warna')} Warna</button>`}<small>Klik kanan untuk pilihan lain</small></div><div class="grid-bungkus"><table class="grid"><thead><tr><th scope="col">No</th>${KOLOM.map(k => h`<th scope="col" class="k-${k[0]}">${judulUrut(k[0], k[1], this.urut)}</th>`)}${this.tampilLunas ? h`<th scope="col">${judulUrut('lunas', 'Status', this.urut)}</th>` : ''}<th aria-label="Hapus"></th></tr></thead>
      <tbody>${this.baris.map((x, i) => this.gambarBaris(x, i))}</tbody></table></div><button type="button" class="grid-tambah" data-tambah>${ikon('tambah')} Tambah 5 baris</button>`);
    if (lama) Object.assign($('.grid-bungkus', this.el), { scrollTop: atas, scrollLeft: kiri });
    this.alat(); this.tandai();
  }
  segarkanBaris(i) { const tr = $(`tr[data-i="${i}"]`, this.el); if (!tr) return; tr.className = this.kelasBaris(this.baris[i]); const l = $('.k-lunas', tr); if (l) tampilkan(l, terisi(this.baris[i]) ? lencanaLunas(this.baris[i].lunas) : ''); }
  berubah() { this.saatUbah?.(); }
  saatInput(e) {
    const k = e.target.dataset.k; if (!k) return;
    if (e.type === 'change' && e.target.tagName === 'INPUT') return;
    if (e.type === 'input' && e.target.tagName === 'SELECT') return;
    const i = +e.target.closest('tr').dataset.i, x = this.baris[i], kunci = i + k;
    // Satu kali mengetik di satu sel dihitung satu langkah urungkan
    if (e.target.tagName === 'SELECT' || this.kunciKetik !== kunci) this.catat();
    this.kunciKetik = e.target.tagName === 'SELECT' ? null : kunci;
    this.urut = null; $('.urut.aktif', this.el)?.classList.remove('aktif');
    if (this.kunciKetik && this.mode === 'pilih') { this.setMode('ketik'); this.b = this.a; this.tandai(); }
    if (k === 'ukuran') { if (!e.target.value) { x.kelompok = ''; x.ukuran = ''; } else [x.kelompok, x.ukuran] = e.target.value.split('|'); x.periksa = false; tampilkan(e.target, this.opsiUkuran(x)); }
    else x[k] = k === 'setelan' ? !!e.target.value : e.target.value;
    this.segarkanBaris(i);
    if (i === this.baris.length - 1 && terisi(x)) this.tambah(1, true);
    this.berubah();
  }
  tambah(n, diam) {
    const tb = $('tbody', this.el), awal = this.baris.length;
    for (let j = 0; j < n; j++) { this.baris.push(this.kosong()); tb.insertAdjacentHTML('beforeend', String(this.gambarBaris(this.baris.at(-1), this.baris.length - 1))); }
    if (!diam) this.pilih([awal, 0], undefined, true);
  }
  hapus(i) { this.a = [i, 0]; this.b = [i, K.length - 1]; this.hapusBaris(); }

  // ---------- riwayat ----------
  salinan() { return this.baris.map(x => ({ ...x })); }
  catat(dari = this.salinan()) { this.lalu.push(dari); if (this.lalu.length > 100) this.lalu.shift(); this.nanti.length = 0; this.alat(); }
  alat() { const s = (t, d) => { const b = $(`[data-tugas=${t}]`, this.el); if (b) b.disabled = !d.length; }; s('urungkan', this.lalu); s('ulangi', this.nanti); }
  /** Pemain yang sudah lunas tidak boleh hilang dari daftar. */
  lunasHilang(lama, baru) { const ada = new Set(baru.filter(terisi).map(x => x.id)); return lama.some(x => x.lunas && terisi(x) && !ada.has(x.id)); }
  tolakLunas() { toast('Pemain yang sudah lunas tidak bisa dihapus.', 'galat'); return false; }
  /** Semua perubahan banyak sel lewat sini: sekali jalan, sekali urungkan. */
  ubah(fn) {
    const lama = this.salinan(); this.urut = null; fn();
    if (this.lunasHilang(lama, this.baris)) { this.baris = lama; this.selesai(); return this.tolakLunas(); }
    this.kunciKetik = null; this.catat(lama); this.selesai(); this.berubah(); return true;
  }
  selesai() {
    if (!this.baris.length || terisi(this.baris.at(-1))) this.baris.push(this.kosong());
    this.gambar(); if (this.a && this.tipe !== 'touch') this.pilih(this.a, this.b, true);
  }
  mundur(dari, ke) {
    if (!dari.length) return;
    const tuju = dari.pop(), kini = this.salinan();
    if (this.lunasHilang(kini, tuju)) { dari.push(tuju); return this.tolakLunas(); }
    const lunas = new Map(kini.map(x => [x.id, x.lunas]));
    ke.push(kini); this.baris = tuju.map(x => lunas.has(x.id) ? { ...x, lunas: lunas.get(x.id) } : x);
    this.kunciKetik = this.urut = null; this.selesai(); this.berubah();
  }
  urungkan() { this.mundur(this.lalu, this.nanti); }
  ulangi() { this.mundur(this.nanti, this.lalu); }

  // ---------- memilih sel ----------
  sel([i, j]) { return $('.grid', this.el).tBodies[0].rows[i]?.cells[j + 1]; }
  letak(el) { return [+el.closest('tr').dataset.i, el.closest('td').cellIndex - 1]; }
  rentang() { const { a, b } = this; return { r1: Math.min(a[0], b[0]), r2: Math.max(a[0], b[0]), c1: Math.min(a[1], b[1]), c2: Math.max(a[1], b[1]) }; }
  tiapSel(fn) { const { r1, r2, c1, c2 } = this.rentang(); for (let i = r1; i <= r2; i++) for (let j = c1; j <= c2; j++) fn(i, j); }
  akhirIsi() { let i = this.baris.length - 1; while (i > 0 && !terisi(this.baris[i])) i--; return i; }
  setMode(m) { this.mode = m; this.el.classList.toggle('mode-pilih', m === 'pilih'); }
  tandai(sampai) {
    $$('.terpilih, .akan', this.el).forEach(x => x.classList.remove('terpilih', 'akan')); $('.pegangan', this.el)?.remove();
    if (!this.a) return;
    const jepit = ([i, j]) => [Math.min(i, this.baris.length - 1), j]; this.a = jepit(this.a); this.b = jepit(this.b);
    if (this.a.join() !== this.b.join()) this.tiapSel((i, j) => this.sel([i, j]).classList.add('terpilih'));
    const { r2, c1, c2 } = this.rentang();
    for (let i = r2 + 1; i <= sampai; i++) for (let j = c1; j <= c2; j++) this.sel([i, j]).classList.add('akan');
    this.sel([r2, c2]).insertAdjacentHTML('beforeend', '<i class="pegangan" title="Tarik ke bawah untuk mengisi"></i>');
  }
  pilih(a, b = a, gulir) {
    this.a = a; this.b = b; this.kunciKetik = null; this.setMode(this.tipe === 'touch' ? 'edit' : 'pilih'); this.tandai();
    const c = $('[data-k]', this.sel(this.a)); c.focus({ preventScroll: true }); c.select?.();
    if (gulir) this.sel(this.b).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  mulaiEdit() {
    const c = $('[data-k]', this.sel(this.a));
    if (c.tagName === 'SELECT') { try { c.showPicker(); } catch { /* peramban lama: pakai Alt+panah bawah */ } return; }
    this.setMode('edit'); this.b = this.a; this.tandai(); c.setSelectionRange(c.value.length, c.value.length);
  }
  saatFokus(e) {
    if (!e.target.dataset.k) return;
    this.el.classList.remove('tampak');
    const l = this.letak(e.target);
    if (this.a?.join() !== l.join()) { this.a = this.b = l; this.kunciKetik = null; this.tandai(); this.setMode('pilih'); }
    if (this.tipe === 'touch') this.setMode('edit');
  }
  saatTekan(e) {
    if (this.tipe !== 'touch' && e.button === 2 && e.target.closest('tbody')) return e.preventDefault(); // klik kanan tidak mengubah blok; menunya diurus saatMenu
    if (this.tipe === 'touch' || e.button) return;
    if (e.target.closest('.grid-alat, [data-urut]')) return e.preventDefault(); // pilihan sel tidak hilang saat tombol ditekan
    const s = e.target.closest('td, th'); if (!s) return;
    const akhir = K.length - 1, i = +s.parentNode.dataset.i, j = s.cellIndex - 1; let jenis = 'sel';
    if (e.target.closest('.pegangan')) jenis = 'isi';
    else if (s.closest('thead')) {
      if (j > akhir) return;
      e.preventDefault(); return j < 0 ? this.pilih([0, 0], [this.akhirIsi(), akhir]) : this.pilih([0, j], [this.akhirIsi(), j]);
    } else if (j < 0) { jenis = 'baris'; this.pilih(e.shiftKey && this.a ? [this.a[0], 0] : [i, 0], [i, akhir]); }
    else if (j > akhir) return;
    else {
      const sama = this.a?.join() === [i, j].join() && this.b.join() === this.a.join() && this.el.contains(document.activeElement);
      if (sama && this.mode !== 'pilih' && s.contains(document.activeElement)) return;
      if (e.target.tagName === 'SELECT' && !e.shiftKey && e.clientX > s.getBoundingClientRect().right - 28) return; // panah pilihan: buka seperti biasa
      this.pilih(e.shiftKey && this.a ? this.a : [i, j], [i, j]); this.klikLagi = sama;
    }
    e.preventDefault(); this.seret(jenis);
  }
  seret(jenis) {
    let sampai = null;
    const gerak = e => {
      const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('tbody td, tbody th');
      if (!s || !this.el.contains(s)) return;
      const i = +s.parentNode.dataset.i, j = Math.max(0, Math.min(K.length - 1, s.cellIndex - 1));
      if (jenis === 'isi') { if (i !== sampai) { sampai = i; this.tandai(i); } } else {
        const b = jenis === 'baris' ? [i, K.length - 1] : [i, j];
        if (b.join() === this.b.join()) return;
        this.b = b; this.klikLagi = false; this.tandai();
      }
      s.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    const lepas = () => {
      document.removeEventListener('mousemove', gerak); document.removeEventListener('mouseup', lepas);
      if (jenis === 'isi') { if (sampai > this.rentang().r2) this.isiSampai(sampai); else this.tandai(); } else if (this.klikLagi) this.mulaiEdit();
      this.klikLagi = false;
    };
    document.addEventListener('mousemove', gerak); document.addEventListener('mouseup', lepas);
  }

  // ---------- keyboard ----------
  saatTombol(e) {
    const ctrl = (e.ctrlKey || e.metaKey) && !e.altKey, t = e.key.toLowerCase(), pakai = fn => { e.preventDefault(); fn(); };
    if (ctrl && t === 'z') return pakai(() => e.shiftKey ? this.ulangi() : this.urungkan());
    if (ctrl && t === 'y') return pakai(() => this.ulangi());
    if (!e.target.dataset.k || !this.a || e.isComposing) return;
    const c = e.target, menulis = c.tagName === 'INPUT' && this.mode !== 'pilih', akhir = K.length - 1;
    if (ctrl && t === 'd') return pakai(() => this.isiBawah());
    if (ctrl && t === 'r' && !e.shiftKey) return pakai(() => this.isiKanan());
    if (ctrl && t === 'a' && !menulis) return pakai(() => this.pilih([0, 0], [this.akhirIsi(), akhir]));
    if (e.key === 'F2') return pakai(() => this.mulaiEdit());
    if (e.key === 'Escape') return pakai(() => { if (this.kunciKetik) { this.baris = this.lalu.pop(); this.kunciKetik = null; this.b = this.a; this.selesai(); this.berubah(); } else this.pilih(this.a); });
    if ((e.key === 'Delete' || e.key === 'Backspace') && !menulis) return pakai(() => this.kosongkan());
    if (e.key === 'Enter') return pakai(() => { const i = Math.max(0, this.a[0] + (e.shiftKey ? -1 : 1)); if (i >= this.baris.length) this.tambah(1, true); this.pilih([i, this.a[1]], undefined, true); });
    const arah = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Home: [0, -9], End: [0, 9] }[e.key];
    if (!arah) { if (e.key.length === 1 && !ctrl && this.mode === 'pilih') c.select?.(); return; }
    if (e.altKey) return;
    if (menulis && arah[1]) { // di dalam teks, pindah sel hanya dari ujung teks
      const ujung = arah[1] < 0 ? 0 : c.value.length;
      if (e.shiftKey || ctrl || Math.abs(arah[1]) > 1 || c.selectionStart !== ujung || c.selectionEnd !== ujung) return;
    }
    e.preventDefault();
    const dari = e.shiftKey ? this.b : this.a, jauh = ctrl ? 1e6 : 1;
    let i = dari[0] + arah[0] * jauh, j = Math.max(0, Math.min(akhir, dari[1] + arah[1] * jauh));
    if (ctrl && /Home|End/.test(e.key)) i = e.key === 'Home' ? 0 : 1e6;
    if (i >= this.baris.length && !ctrl && !e.shiftKey) this.tambah(1, true);
    i = Math.max(0, Math.min(ctrl && i > 1e5 ? this.akhirIsi() : this.baris.length - 1, i));
    this.pilih(e.shiftKey ? this.a : [i, j], [i, j], true);
  }

  // ---------- mengisi ----------
  adaPilihan() { if (!this.a) toast('Pilih selnya dulu.', 'galat'); return !!this.a; }
  tiru(dari, ke, k) { (k === 'ukuran' ? ['kelompok', 'ukuran', 'periksa'] : [k]).forEach(n => { ke[n] = dari[n]; }); }
  /** Ctrl+D: baris teratas pilihan disalin ke bawah. Satu sel saja: menyalin sel di atasnya. */
  isiBawah() {
    if (!this.adaPilihan()) return;
    const { r1, r2, c1, c2 } = this.rentang(), sumber = r1 === r2 ? r1 - 1 : r1;
    if (sumber < 0) return toast('Blok sel sampai ke bawah dulu, atau pilih sel di bawah isi yang mau disalin.', 'galat');
    this.ubah(() => { for (let i = sumber + 1; i <= r2; i++) for (let j = c1; j <= c2; j++) this.tiru(this.baris[sumber], this.baris[i], K[j]); });
  }
  isiKanan() {
    const { r1, r2, c1, c2 } = this.rentang(), sumber = c1 === c2 ? c1 - 1 : c1;
    if (!BATAS_TEKS[K[sumber]]) return;
    this.ubah(() => { for (let i = r1; i <= r2; i++) for (let j = sumber + 1; j <= c2; j++) if (BATAS_TEKS[K[j]]) this.baris[i][K[j]] = this.baris[i][K[sumber]].slice(0, BATAS_TEKS[K[j]]); });
  }
  /** Tarik kotak kecil di pojok pilihan: isi berulang, dan nomor punggung yang berurutan diteruskan. */
  isiSampai(akhir) {
    const { r1, r2, c1, c2 } = this.rentang(), n = r2 - r1 + 1, no = this.baris.slice(r1, r2 + 1).map(x => x.nomor_punggung), beda = no[1] - no[0];
    const urut = n > 1 && beda && no.every((v, i) => /^\d+$/.test(v) && v - no[0] === beda * i);
    this.ubah(() => { for (let i = r2 + 1; i <= akhir; i++) for (let j = c1; j <= c2; j++) {
      const lanjut = Number(no.at(-1)) + beda * (i - r2);
      if (K[j] === 'nomor_punggung' && urut && lanjut >= 0) this.baris[i].nomor_punggung = String(lanjut).padStart(/^0/.test(no[0]) ? no[0].length : 1, '0');
      else this.tiru(this.baris[r1 + (i - r1) % n], this.baris[i], K[j]);
    } this.b = [akhir, c2]; this.a = [r1, c1]; });
  }
  kosongkan(potong) { this.ubah(() => this.tiapSel((i, j) => { const x = this.baris[i], k = K[j]; if (potong) this.setWarna(x, j, ''); if (k === 'ukuran') Object.assign(x, { kelompok: '', ukuran: '', periksa: false }); else x[k] = k === 'setelan' ? true : ''; })); }
  setWarna(x, j, w) { const a = K.map((_, n) => n === j ? w || 'o' : warnaSel(x, n) || 'o').join(''); x.warna = /^o+$/.test(a) ? '' : a; }
  beriWarna(w) {
    if (!this.bisaWarna) return toast('Pasang Kode.gs terbaru dulu supaya warna bisa disimpan.', 'galat');
    this.ubah(() => this.tiapSel((i, j) => this.setWarna(this.baris[i], j, w)));
  }
  pilihanWarna() { return h`<div class="warna-pilih" role="group" aria-label="Warna sel">${Object.entries(WARNA).map(([k, [n, w]]) => h`<button type="button" data-w-isi="${k}" title="${n}" aria-label="${n}" style="background:#${w}"></button>`)}<button type="button" data-w-isi="" title="Tanpa warna" aria-label="Tanpa warna">${ikon('silang')}</button></div>`; }
  /** Barisnya benar-benar dipindah dan ikut tersimpan, jadi PJ dan sublim melihat urutan yang sama. */
  urutkan(k) {
    if (!this.baris.some(terisi)) return toast('Belum ada pemain untuk diurutkan.', 'galat');
    const turun = this.urut?.k === k && !this.urut.turun;
    this.ubah(() => { const kosong = this.baris.filter(x => !terisi(x)); this.baris = urutPemain(this.baris.filter(terisi), k, turun, this.chart).concat(kosong); this.urut = { k, turun }; if (K.includes(k)) this.a = this.b = [0, K.indexOf(k)]; });
  }
  duplikat() {
    if (!this.adaPilihan()) return;
    const { r1, r2 } = this.rentang(), baru = this.baris.slice(r1, r2 + 1).map(x => ({ ...x, id: idBaru(), lunas: false }));
    if (!baru.some(terisi)) return toast('Baris yang dipilih masih kosong.', 'galat');
    this.ubah(() => { this.baris.splice(r2 + 1, 0, ...baru); this.a = [r2 + 1, 0]; this.b = [r2 + baru.length, K.length - 1]; });
  }
  sisip(bawah) { const { r1, r2 } = this.rentang(), i = bawah ? r2 + 1 : r1; this.ubah(() => { this.baris.splice(i, 0, ...Array.from({ length: r2 - r1 + 1 }, () => this.kosong())); this.a = this.b = [i, 0]; }); }
  hapusBaris() { const { r1, r2 } = this.rentang(); this.ubah(() => { this.baris.splice(r1, r2 - r1 + 1); this.a = this.b = [r1, this.a[1]]; }); }

  // ---------- salin, tempel, klik kanan ----------
  isiPilihan() { const { r1, r2, c1, c2 } = this.rentang(); return this.baris.slice(r1, r2 + 1).map(x => K.slice(c1, c2 + 1).map(k => k === 'ukuran' ? labelUkuran(x) : k === 'setelan' ? (x.setelan ? 'Setelan' : 'Atasan saja') : x[k])).map((r, n) => Object.assign(r, { warna: K.map((_, j) => warnaSel(this.baris[r1 + n], j)).slice(c1, c2 + 1) })); }
  /** Papan klip hanya membawa teks, jadi warnanya diingat di sini untuk ditempel di tabel yang sama. */
  salinIsi() { const isi = this.isiPilihan(); Grid.papan = { teks: bentukSalin(isi).teks, warna: isi.map(r => r.warna) }; return isi; }
  saatSalin(e, potong) {
    const c = e.target;
    if (!c.dataset?.k || !this.a || (this.mode !== 'pilih' && c.selectionStart !== c.selectionEnd)) return;
    const { teks, html } = bentukSalin(this.salinIsi());
    e.clipboardData.setData('text/plain', teks); e.clipboardData.setData('text/html', html); e.preventDefault();
    if (potong) this.kosongkan(true);
  }
  saatTempel(e) {
    const t = e.clipboardData?.getData('text/plain') ?? '', c = e.target;
    if (!c.dataset?.k || (c.tagName === 'INPUT' && this.mode !== 'pilih' && !/[\t\n]/.test(t.trim()))) return;
    e.preventDefault(); this.tempelPilihan(t);
  }
  /** Kalau pilihannya lebih besar dari yang disalin, isinya diulang sampai penuh. */
  tempelPilihan(teks) {
    let data = urai(teks); if (this.bisaWarna && Grid.papan?.teks === teks.replace(/\r\n?/g, '\n')) data.forEach((r, i) => { r.warna = Grid.papan.warna[i]; });
    const { r1, r2, c1, c2 } = this.rentang(), n = r2 - r1 + 1, m = c2 - c1 + 1;
    if (m > data[0].length && data.every(r => r.length === data[0].length) && m % data[0].length === 0) data = data.map(r => Object.assign(Array.from({ length: m }, (_, i) => r[i % r.length]), { warna: r.warna && Array.from({ length: m }, (_, i) => r.warna[i % r.length]) }));
    if (n > data.length && n % data.length === 0) data = Array.from({ length: n }, (_, i) => data[i % data.length]);
    this.tempel(data, r1, K[c1]);
  }
  saatMenu(e) {
    const s = e.target.closest('tbody td, tbody th'); if (this.tipe === 'touch' || !s || s.cellIndex > K.length) return;
    e.preventDefault(); tutupMenuBlok();
    const i = +s.parentNode.dataset.i, j = s.cellIndex - 1, r = this.a && this.rentang();
    if (j < 0) { if (!r || i < r.r1 || i > r.r2 || r.c2 - r.c1 < K.length - 1) this.pilih([i, 0], [i, K.length - 1]); } else if (!r || i < r.r1 || i > r.r2 || j < r.c1 || j > r.c2) this.pilih([i, j]); else this.pilih(this.a, this.b);
    const { r1, r2 } = this.rentang(), n = r2 - r1 + 1, brs = n > 1 ? n + ' baris' : 'baris';
    const isi = [
      ['Potong', 'Ctrl+X', () => salinTabel(this.salinIsi(), 'Terpotong.').then(() => this.kosongkan(true))], ['Salin', 'Ctrl+C', () => salinTabel(this.salinIsi(), 'Tersalin.')],
      ['Tempel', 'Ctrl+V', async () => { let t; try { t = await navigator.clipboard.readText(); } catch { return toast('Peramban tidak mengizinkan. Tekan Ctrl+V untuk menempel.', 'galat'); } this.tempelPilihan(t); }],
      null, ['Isi ke bawah', 'Ctrl+D', () => this.isiBawah()], ['Kosongkan isi', 'Delete', () => this.kosongkan()],
      null, [`Duplikat ${brs}`, '', () => this.duplikat()], [`Sisipkan ${brs} di atas`, '', () => this.sisip()], [`Sisipkan ${brs} di bawah`, '', () => this.sisip(true)], [`Hapus ${brs}`, '', () => this.hapusBaris()]
    ];
    this.bukaMenu(h`${this.bisaWarna === undefined ? '' : this.pilihanWarna()}${isi.map((x, n) => x ? h`<button type="button" role="menuitem" data-n="${n}"><span>${x[0]}</span><kbd>${x[1]}</kbd></button>` : h`<hr>`)}`, e.clientX, e.clientY, n => isi[n][2]());
  }
  bukaMenu(isi, x, y, saatPilih) {
    tutupMenuBlok();
    const m = document.createElement('div'); m.className = 'menu-blok menu-lembar'; m.setAttribute('role', 'menu'); m.onmousedown = e => e.preventDefault();
    tampilkan(m, isi);
    m.onclick = e => { const b = e.target.closest('button'); if (b?.dataset.wIsi !== undefined) this.beriWarna(b.dataset.wIsi); else if (b) saatPilih(b.dataset.n); };
    document.body.append(m);
    m.style.left = Math.max(8, Math.min(x, innerWidth - m.offsetWidth - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(y, innerHeight - m.offsetHeight - 8)) + 'px';
  }
  /** Tempel banyak sel mulai dari satu posisi. Judul kolom dan kolom No dikenali otomatis. */
  tempel(data, mulai, kolomAwal, buangKosong) {
    const awal = K.indexOf(kolomAwal), satu = data.length === 1 && data[0].length === 1;
    let peta = K.slice(awal);
    const kunci = s => { s = s.toLowerCase().trim(); return /^no\.?$/.test(s) ? '' : /nomor|^no\.? ?(punggung|p)/.test(s) ? 'nomor_punggung' : /punggung|nameset/.test(s) ? 'nama_punggung' : /ukuran|size/.test(s) ? 'ukuran' : /setelan/.test(s) ? 'setelan' : /ket|catatan/.test(s) ? 'keterangan' : /nama/.test(s) ? 'nama_pemesan' : null; };
    const judul = data[0].map(kunci);
    if (data[0].length > 1 && judul.filter(Boolean).length >= 2) { peta = judul; data = data.slice(1); }
    else if (kolomAwal === 'nama_pemesan') { // buang kolom nomor urut di paling kiri
      const isi = data.filter(r => r.some(c => c.trim()));
      if (isi.length && isi[0].length >= 4 && isi.every((r, n) => Number(r[0]) === Number(isi[0][0]) + n)) data = data.map(r => Object.assign(r.slice(1), { warna: r.warna?.slice(1) }));
    }
    if (buangKosong) data = data.filter(r => r.some(c => c.trim()));
    if (!data.length) return;
    let periksa = 0, asing = 0;
    const jadi = this.ubah(() => { data.forEach((r, n) => {
      const i = mulai + n;
      while (this.baris.length <= i) this.baris.push(this.kosong());
      const x = this.baris[i];
      r.forEach((v, c) => {
        const k = peta[c]; if (!k) return;
        if (r.warna?.[c]) this.setWarna(x, K.indexOf(k), r.warna[c]);
        v = v.trim().replace(/^'(?=[=+@-])/, ''); // tanda pengaman dari hasil salin
        if (k === 'ukuran') { x.periksa = false; Object.assign(x, bacaUkuran(v, this.chart, this.anggap)); if (x.periksa) periksa++; if (v && !cariUkuran(this.chart, x.kelompok, x.ukuran)) asing++; }
        else if (k === 'setelan') { const s = bacaSetelan(v); if (s === null) { x.setelan = true; x.keterangan = [x.keterangan, v].filter(Boolean).join(' '); } else x.setelan = s; }
        else x[k] = v.slice(0, BATAS_TEKS[k]);
      });
    });
    const kol = peta.map((k, c) => k && c < Math.max(...data.map(r => r.length)) ? K.indexOf(k) : -1).filter(j => j >= 0);
    this.a = [mulai, Math.min(...kol)]; this.b = [mulai + data.length - 1, Math.max(...kol)]; });
    if (!jadi) return;
    if (asing) toast(`${data.length} baris ditempel. ${asing} ukuran tidak dikenal, pilih ulang di baris yang ditandai.`, 'galat');
    else if (!satu || periksa) toast(`${data.length} baris ditempel.` + (periksa ? ` ${periksa} ukuran dianggap ${KELOMPOK[this.anggap]}, mohon diperiksa.` : ''));
  }
  dialogTempel() {
    const d = dialog('Tempel dari spreadsheet', h`<p>Salin baris dari Excel atau Google Sheets, lalu tempel di sini. Urutannya: Nama Pemesan, Nama Punggung, Nomor, Ukuran, Setelan, Keterangan.</p>
      <label class="isian"><span>Data</span><textarea rows="7" data-teks placeholder="Tempel di sini"></textarea></label>
      <fieldset class="pilihan"><legend>Ukuran tanpa keterangan anak atau dewasa dianggap</legend>${Object.keys(KELOMPOK).map(k => h`<label><input type="radio" name="anggap" value="${k}" ${k === this.anggap ? 'checked' : ''}><span>${KELOMPOK[k]}</span></label>`)}</fieldset>
      <div class="baris-tombol"><button type="button" class="tombol" data-ok>Masukkan ke tabel</button></div>`);
    $('[data-ok]', d).onclick = () => {
      const t = $('[data-teks]', d).value; if (!t.trim()) return toast('Belum ada data yang ditempel.', 'galat');
      this.anggap = $('[name=anggap]:checked', d).value;
      let i = this.baris.length; while (i && !terisi(this.baris[i - 1])) i--;
      d.close(); this.tempel(urai(t), i, 'nama_pemesan', true);
    };
  }
}
const lencanaLunas = l => h`<span class="lencana ${l ? 'hijau' : 'kuning'}">${l ? 'Lunas' : 'Belum'}</span>`;

/** Tabel biasa (tidak bisa diubah) yang bisa diblok lalu disalin. */
const tabelBaca = (pemain, lunas = false, excel = '', urut = null) => pemain.length ? h`<div class="grid-bungkus"><table class="grid baca" data-blok="${excel}" tabindex="0" aria-label="Daftar pemain"><thead><tr>${JUDUL_SALIN.map((j, i) => h`<th scope="col">${i ? judulUrut(KOLOM[i - 1][0], j, urut) : j}</th>`)}${lunas ? h`<th scope="col">${judulUrut('lunas', 'Status', urut)}</th>` : ''}</tr></thead>
  <tbody>${barisSalin(pemain).map((r, i) => h`<tr>${r.map((c, j) => h`<td data-w="${r.warna[j]}">${c}</td>`)}${lunas ? h`<td>${lencanaLunas(pemain[i].lunas)}</td>` : ''}</tr>`)}</tbody></table></div>` : h`<p class="kosong">Belum ada pemain di daftar ini.</p>`;

// ============================================
// STATISTIK & SIZE CHART
// ============================================
function statistik(pemain, urutan) {
  const hit = f => pemain.filter(f).length;
  const ukuran = ['DEWASA', 'ANAK'].flatMap(k => urutan.filter(u => u.kelompok === k).map(u => ({ kelompok: k, ukuran: u.ukuran, n: hit(x => x.kelompok === k && normUkuran(x.ukuran) === normUkuran(u.ukuran)) })));
  const dikenal = ukuran.reduce((a, u) => a + u.n, 0);
  return { total: pemain.length, dewasa: hit(x => x.kelompok === 'DEWASA'), anak: hit(x => x.kelompok === 'ANAK'), setelan: hit(x => x.setelan), atasan: hit(x => !x.setelan), ukuran, lain: pemain.length - dikenal };
}
const barisStatistik = s => [['Total jersey', s.total], ['Dewasa', s.dewasa], ['Anak', s.anak], ['Setelan', s.setelan], ['Atasan saja', s.atasan], ...s.ukuran.filter(u => u.n).map(u => [labelUkuran(u), u.n]), ...(s.lain ? [['Ukuran belum benar', s.lain]] : [])];
function tampilStatistik(s) {
  const blok = k => { const d = s.ukuran.filter(u => u.kelompok === k); return d.length ? h`<div class="stat-blok"><h3>${KELOMPOK[k]} <b>${s[k.toLowerCase()]}</b></h3><div class="stat-ukuran">${d.map(u => h`<div class="${u.n ? '' : 'nol'}"><span>${u.ukuran}</span><b>${u.n}</b></div>`)}</div></div>` : ''; };
  return h`<div class="stat"><div class="stat-total"><b>${s.total}</b><span>jersey</span><small>${s.setelan} setelan, ${s.atasan} atasan saja</small></div>${blok('DEWASA')}${blok('ANAK')}</div>${s.lain ? h`<p class="catatan awas">${ikon('awas')} ${s.lain} pemain belum punya ukuran yang benar.</p>` : ''}`;
}
function dialogChart(chart, toleransi) {
  const tabel = k => { const d = chart.filter(c => c.kelompok === k), usia = d.some(c => c.usia); return d.length ? h`<div><h3>${KELOMPOK[k]}</h3><table class="tabel-ukuran"><thead><tr><th>Ukuran</th>${usia ? h`<th>Usia</th>` : ''}<th>Lebar</th><th>Panjang</th></tr></thead><tbody>${d.map(c => h`<tr><th scope="row">${c.ukuran}</th>${usia ? h`<td>${c.usia}</td>` : ''}<td>${c.lebar}</td><td>${c.panjang}</td></tr>`)}</tbody></table></div>` : ''; };
  dialog('Panduan ukuran', h`<div class="chart-ukuran">${mentah(gambarUkur)}<div class="chart-tabel">${tabel('DEWASA')}${tabel('ANAK')}</div></div><p class="catatan">Semua angka dalam sentimeter.${toleransi ? ` Toleransi ${toleransi}.` : ''}</p>`, 'lebar');
}
const gambarUkur = '<svg class="gambar-ukur" viewBox="0 0 220 220" role="img" aria-label="Lebar diukur dari ketiak ke ketiak, panjang dari bahu ke bawah"><path d="M78 24c12 12 52 12 64 0l24 9c12 5 19 13 24 24l16 38-31 13-9-20v112c-28 7-84 7-112 0V88l-9 20-31-13 16-38c5-11 12-19 24-24Z" fill="#fff" stroke="#0B0B0C" stroke-width="3"/><g stroke="#E5181F" stroke-width="2.500" fill="none"><path d="M58 118h104m-8-5 8 5-8 5M66 113l-8 5 8 5"/><path d="M84 34v166m-5-8 5 8 5-8M79 42l5-8 5 8"/></g><g font-family="Plus Jakarta Sans,sans-serif" font-weight="700" font-size="13" fill="#0B0B0C"><text x="112" y="110">Lebar</text><text transform="translate(78 172) rotate(-90)">Panjang</text></g></svg>'.replace('2.500', '2.5');
