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
const barisSalin = pemain => pemain.map((x, i) => [i + 1, x.nama_pemesan, x.nama_punggung, x.nomor_punggung, labelUkuran(x), x.setelan ? 'Setelan' : 'Atasan saja', x.keterangan]);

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

class Grid {
  /** opsi: { pemain, chart, tampilLunas, saatUbah } */
  constructor(el, opsi) {
    Object.assign(this, opsi, { el, anggap: 'DEWASA' });
    this.pasang(opsi.pemain);
    el.oninput = e => this.saatInput(e); el.onchange = e => this.saatInput(e); el.onkeydown = e => this.saatTombol(e); el.onpaste = e => this.saatTempel(e);
    el.onclick = e => { const b = e.target.closest('[data-hapus]'); if (b) this.hapus(+b.closest('tr').dataset.i); if (e.target.closest('[data-tambah]')) this.tambah(5); };
  }
  pasang(pemain) { this.baris = pemain.map(x => ({ ...x })); const min = this.baris.length ? this.baris.length + 1 : 12; while (this.baris.length < min) this.baris.push(this.kosong()); this.gambar(); }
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
    const sel = (k, judul, sifat = '') => h`<td class="k-${k}"><input data-k="${k}" value="${x[k]}" aria-label="${judul} baris ${i + 1}" ${mentah(sifat)}></td>`;
    return h`<tr data-i="${i}" class="${this.kelasBaris(x)}"><th scope="row">${i + 1}</th>
      ${sel('nama_pemesan', 'Nama pemesan', 'maxlength="60" autocomplete="off"')}${sel('nama_punggung', 'Nama punggung', 'maxlength="40" autocomplete="off"')}${sel('nomor_punggung', 'Nomor punggung', 'maxlength="10" inputmode="numeric" autocomplete="off"')}
      <td class="k-ukuran"><select data-k="ukuran" aria-label="Ukuran baris ${i + 1}">${this.opsiUkuran(x)}</select></td>
      <td class="k-setelan"><select data-k="setelan" aria-label="Setelan baris ${i + 1}"><option value="1" ${x.setelan ? 'selected' : ''}>Setelan</option><option value="" ${x.setelan ? '' : 'selected'}>Atasan saja</option></select></td>
      ${sel('keterangan', 'Keterangan', 'maxlength="200" autocomplete="off"')}
      ${this.tampilLunas ? h`<td class="k-lunas">${terisi(x) ? lencanaLunas(x.lunas) : ''}</td>` : ''}
      <td class="k-hapus"><button type="button" class="tombol-ikon" data-hapus aria-label="Hapus baris ${i + 1}" tabindex="-1">${ikon('silang')}</button></td></tr>`;
  }
  gambar() {
    tampilkan(this.el, h`<div class="grid-bungkus"><table class="grid"><thead><tr><th scope="col">No</th>${KOLOM.map(k => h`<th scope="col" class="k-${k[0]}">${k[1]}</th>`)}${this.tampilLunas ? h`<th scope="col">Status</th>` : ''}<th aria-label="Hapus"></th></tr></thead>
      <tbody>${this.baris.map((x, i) => this.gambarBaris(x, i))}</tbody></table></div><button type="button" class="grid-tambah" data-tambah>${ikon('tambah')} Tambah 5 baris</button>`);
  }
  segarkanBaris(i) { const tr = $(`tr[data-i="${i}"]`, this.el); if (!tr) return; tr.className = this.kelasBaris(this.baris[i]); const l = $('.k-lunas', tr); if (l) tampilkan(l, terisi(this.baris[i]) ? lencanaLunas(this.baris[i].lunas) : ''); }
  berubah() { this.saatUbah?.(); }
  saatInput(e) {
    const k = e.target.dataset.k; if (!k) return;
    if (e.type === 'change' && e.target.tagName === 'INPUT') return;
    if (e.type === 'input' && e.target.tagName === 'SELECT') return;
    const i = +e.target.closest('tr').dataset.i, x = this.baris[i];
    if (k === 'ukuran') { if (!e.target.value) { x.kelompok = ''; x.ukuran = ''; } else [x.kelompok, x.ukuran] = e.target.value.split('|'); x.periksa = false; tampilkan(e.target, this.opsiUkuran(x)); }
    else x[k] = k === 'setelan' ? !!e.target.value : e.target.value;
    this.segarkanBaris(i);
    if (i === this.baris.length - 1 && terisi(x)) this.tambah(1, true);
    this.berubah();
  }
  tambah(n, diam) {
    const tb = $('tbody', this.el), awal = this.baris.length;
    for (let j = 0; j < n; j++) { this.baris.push(this.kosong()); tb.insertAdjacentHTML('beforeend', String(this.gambarBaris(this.baris.at(-1), this.baris.length - 1))); }
    if (!diam) this.fokus(awal, 'nama_pemesan');
  }
  hapus(i) {
    const x = this.baris[i];
    if (x.lunas) return toast('Pemain yang sudah lunas tidak bisa dihapus.', 'galat');
    const isi = terisi(x);
    this.baris.splice(i, 1);
    if (!this.baris.length) this.baris.push(this.kosong());
    this.gambar();
    if (isi) this.berubah();
  }
  fokus(i, k) { const c = $(`tr[data-i="${i}"] [data-k="${k}"]`, this.el); if (c) { c.focus(); c.select?.(); } }
  saatTombol(e) {
    const k = e.target.dataset.k; if (!k) return;
    const i = +e.target.closest('tr').dataset.i, input = e.target.tagName === 'INPUT', kol = KOLOM.map(c => c[0]), j = kol.indexOf(k);
    const pindah = (a, b) => { e.preventDefault(); if (a >= this.baris.length) this.tambah(1, true); this.fokus(a, b); };
    if (e.key === 'Enter') pindah(i + (e.shiftKey ? -1 : 1), k);
    else if (input && e.key === 'ArrowDown') pindah(i + 1, k);
    else if (input && e.key === 'ArrowUp' && i) pindah(i - 1, k);
    else if (e.key === 'ArrowRight' && (!input || e.target.selectionEnd === e.target.value.length) && kol[j + 1]) pindah(i, kol[j + 1]);
    else if (e.key === 'ArrowLeft' && (!input || (e.target.selectionStart === 0 && (e.target.selectionEnd === 0 || e.target.selectionEnd === e.target.value.length))) && kol[j - 1]) pindah(i, kol[j - 1]);
  }
  saatTempel(e) {
    const t = e.clipboardData?.getData('text/plain') || '', k = e.target.dataset?.k;
    if (!k || (!/[\t\n]/.test(t.trim()) && e.target.tagName === 'INPUT')) return;
    e.preventDefault();
    this.tempel(t, +e.target.closest('tr').dataset.i, k);
  }
  /** Tempel banyak sel mulai dari satu posisi. Judul kolom dan kolom No dikenali otomatis. */
  tempel(teks, mulai, kolomAwal) {
    let data = urai(teks);
    const semua = KOLOM.map(k => k[0]);
    let peta = semua.slice(semua.indexOf(kolomAwal));
    const kunci = s => { s = s.toLowerCase().trim(); return /^no\.?$/.test(s) ? '' : /nomor|^no\.? ?(punggung|p)/.test(s) ? 'nomor_punggung' : /punggung|nameset/.test(s) ? 'nama_punggung' : /ukuran|size/.test(s) ? 'ukuran' : /setelan/.test(s) ? 'setelan' : /ket|catatan/.test(s) ? 'keterangan' : /nama/.test(s) ? 'nama_pemesan' : null; };
    const judul = data[0].map(kunci);
    if (data[0].length > 1 && judul.filter(Boolean).length >= 2) { peta = judul; data = data.slice(1); }
    else if (kolomAwal === 'nama_pemesan') { // buang kolom nomor urut di paling kiri
      const isi = data.filter(r => r.some(c => c.trim()));
      if (isi.length && isi[0].length >= 4 && isi.every((r, n) => Number(r[0]) === Number(isi[0][0]) + n)) data = data.map(r => r.slice(1));
    }
    data = data.filter(r => r.some(c => c.trim()));
    let periksa = 0, asing = 0;
    data.forEach((r, n) => {
      const i = mulai + n;
      while (this.baris.length <= i) this.baris.push(this.kosong());
      const x = this.baris[i];
      r.forEach((v, c) => {
        const k = peta[c]; if (!k) return;
        v = v.trim();
        if (k === 'ukuran') { x.periksa = false; Object.assign(x, bacaUkuran(v, this.chart, this.anggap)); if (x.periksa) periksa++; if (v && !cariUkuran(this.chart, x.kelompok, x.ukuran)) asing++; }
        else if (k === 'setelan') { const s = bacaSetelan(v); if (s === null) { x.setelan = true; x.keterangan = [x.keterangan, v].filter(Boolean).join(' '); } else x.setelan = s; }
        else x[k] = v.slice(0, k === 'nomor_punggung' ? 10 : k === 'keterangan' ? 200 : k === 'nama_pemesan' ? 60 : 40);
      });
    });
    if (terisi(this.baris.at(-1))) this.baris.push(this.kosong());
    this.gambar(); this.berubah();
    if (asing) toast(`${data.length} baris ditempel. ${asing} ukuran tidak dikenal, pilih ulang di baris yang ditandai.`, 'galat');
    else toast(`${data.length} baris ditempel.` + (periksa ? ` ${periksa} ukuran dianggap ${KELOMPOK[this.anggap]}, mohon diperiksa.` : ''));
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
      d.close(); this.tempel(t, i, 'nama_pemesan');
    };
  }
}
const lencanaLunas = l => h`<span class="lencana ${l ? 'hijau' : 'kuning'}">${l ? 'Lunas' : 'Belum'}</span>`;

/** Tabel biasa (tidak bisa diubah) yang bisa diblok lalu disalin. */
const tabelBaca = (pemain, lunas = false, excel = '') => pemain.length ? h`<div class="grid-bungkus"><table class="grid baca" data-blok="${excel}" tabindex="0" aria-label="Daftar pemain"><thead><tr>${JUDUL_SALIN.map(j => h`<th scope="col">${j}</th>`)}${lunas ? h`<th scope="col">Status</th>` : ''}</tr></thead>
  <tbody>${barisSalin(pemain).map((r, i) => h`<tr>${r.map(c => h`<td>${c}</td>`)}${lunas ? h`<td>${lencanaLunas(pemain[i].lunas)}</td>` : ''}</tr>`)}</tbody></table></div>` : h`<p class="kosong">Belum ada pemain di daftar ini.</p>`;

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
