// ============================================
// BLOK SEL ala spreadsheet untuk tabel baca (table[data-blok])
// Mouse: seret, Shift+klik, klik judul kolom, klik nomor baris. Keyboard: panah, Shift+panah, Ctrl+A, Ctrl+C.
// Di layar sentuh, pilihan teks bawaan HP tetap dipakai.
// ============================================
const Blok = {
  t: null, a: null, b: null, seret: false,
  batas() { const { a, b } = Blok; return { r1: Math.min(a[0], b[0]), r2: Math.max(a[0], b[0]), c1: Math.min(a[1], b[1]), c2: Math.max(a[1], b[1]) }; },
  gambar() {
    $$('.dipilih', Blok.t).forEach(x => x.classList.remove('dipilih'));
    const { r1, r2, c1, c2 } = Blok.batas();
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) Blok.t.rows[r].cells[c].classList.add('dipilih');
  },
  pilih(t, a, b) { if (Blok.t && Blok.t !== t) Blok.lepas(); Object.assign(Blok, { t, a, b }); Blok.gambar(); },
  semua(t) { Blok.pilih(t, [0, 0], [t.rows.length - 1, t.rows[0].cells.length - 1]); },
  lepas() { if (Blok.t) $$('.dipilih', Blok.t).forEach(x => x.classList.remove('dipilih')); Blok.t = Blok.a = Blok.b = null; Blok.seret = false; },
  aktif() { return Blok.t?.isConnected ? Blok.t : null; },
  isi(judul = false) {
    const { r1, r2, c1, c2 } = Blok.batas(), hasil = [], ambil = r => { const s = [...Blok.t.rows[r].cells].slice(c1, c2 + 1); return Object.assign(s.map(x => x.textContent.trim()), { warna: s.map(x => x.dataset.w) }); };
    if (judul && r1 > 0) hasil.push(ambil(0));
    for (let r = r1; r <= r2; r++) hasil.push(ambil(r));
    return hasil;
  }
};
const selBlok = el => { const s = el?.closest?.('td, th'), t = s?.closest('table[data-blok]'); return t && { t, r: s.parentNode.rowIndex, c: s.cellIndex }; };
const tutupMenuBlok = () => $('.menu-blok')?.remove();

document.addEventListener('pointerdown', e => {
  if (e.target.closest('.menu-blok')) return;
  tutupMenuBlok();
  if (e.target.closest('[data-urut]')) return;
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  const s = selBlok(e.target);
  if (!s) return Blok.lepas();
  const { t, r, c } = s, akhirR = t.rows.length - 1, akhirC = t.rows[0].cells.length - 1;
  t.focus({ preventScroll: true });
  if (r === 0 && c === 0) return Blok.semua(t);
  Blok.seret = r === 0 ? 'kolom' : c === 0 ? 'baris' : 'sel';
  const awal = e.shiftKey && Blok.t === t ? Blok.a : r === 0 ? [0, c] : [r, c];
  Blok.pilih(t, awal, Blok.seret === 'kolom' ? [akhirR, c] : Blok.seret === 'baris' ? [r, akhirC] : [r, c]);
});
document.addEventListener('mousedown', e => { if (e.button === 0 && selBlok(e.target)) e.preventDefault(); });
document.addEventListener('pointermove', e => {
  if (!Blok.seret || !Blok.aktif()) return;
  const s = selBlok(document.elementFromPoint(e.clientX, e.clientY));
  if (!s || s.t !== Blok.t) return;
  const b = Blok.seret === 'kolom' ? [s.t.rows.length - 1, s.c] : Blok.seret === 'baris' ? [s.r, s.t.rows[0].cells.length - 1] : [s.r, s.c];
  if (b[0] === Blok.b[0] && b[1] === Blok.b[1]) return;
  Blok.b = b; Blok.gambar();
  s.t.rows[s.r].cells[s.c].scrollIntoView({ block: 'nearest', inline: 'nearest' });
});
document.addEventListener('pointerup', () => { Blok.seret = false; });

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') tutupMenuBlok();
  const t = document.activeElement?.closest?.('table[data-blok]');
  if (!t) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); return Blok.semua(t); }
  if (e.key === 'Escape') return Blok.lepas();
  const arah = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (!arah) return;
  e.preventDefault();
  const dari = Blok.t === t ? Blok.b : [0, 0], jepit = (n, maks) => Math.max(0, Math.min(maks, n));
  const b = [jepit(dari[0] + arah[0], t.rows.length - 1), jepit(dari[1] + arah[1], t.rows[0].cells.length - 1)];
  Blok.pilih(t, e.shiftKey && Blok.t === t ? Blok.a : b, b);
  t.rows[b[0]].cells[b[1]].scrollIntoView({ block: 'nearest', inline: 'nearest' });
});
document.addEventListener('copy', e => {
  if (!Blok.aktif() || document.activeElement !== Blok.t) return;
  const { teks, html } = bentukSalin(Blok.isi());
  e.clipboardData.setData('text/plain', teks); e.clipboardData.setData('text/html', html); e.preventDefault();
  toast('Tersalin. Tinggal tempel di spreadsheet.');
});

document.addEventListener('contextmenu', e => {
  const s = e.pointerType === 'touch' ? null : selBlok(e.target);
  if (!s) return;
  e.preventDefault(); tutupMenuBlok(); Blok.seret = false;
  if (Blok.t !== s.t || !s.t.rows[s.r].cells[s.c].classList.contains('dipilih')) Blok.pilih(s.t, [s.r, s.c], [s.r, s.c]);
  s.t.focus({ preventScroll: true });
  const m = document.createElement('div');
  m.className = 'menu-blok'; m.setAttribute('role', 'menu');
  const { r1, r2, c1, c2 } = Blok.batas();
  tampilkan(m, h`<p>${r2 - r1 + 1} baris, ${c2 - c1 + 1} kolom</p>${[['blokSalin', 'salin', 'Salin'], r1 > 0 && ['blokSalinJudul', 'salin', 'Salin + judul kolom'], ['blokSemua', 'cek', 'Pilih semua'], s.t.dataset.blok && [s.t.dataset.blok, 'unduh', 'Download Excel']].filter(Boolean).map(([a, i, l]) => h`<button type="button" role="menuitem" data-a="${a}">${ikon(i)} ${l}</button>`)}`);
  document.body.append(m);
  m.style.left = Math.max(8, Math.min(e.clientX, innerWidth - m.offsetWidth - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(e.clientY, innerHeight - m.offsetHeight - 8)) + 'px';
});
document.addEventListener('click', e => { if (e.target.closest('.menu-blok button')) tutupMenuBlok(); });
addEventListener('scroll', tutupMenuBlok, true);
addEventListener('hashchange', () => { tutupMenuBlok(); Blok.lepas(); });
AKSI.blokSalin = () => { if (Blok.aktif()) salinTabel(Blok.isi()); };
AKSI.blokSalinJudul = () => { if (Blok.aktif()) salinTabel(Blok.isi(true)); };
AKSI.blokSemua = () => { if (Blok.aktif()) { Blok.semua(Blok.t); Blok.t.focus({ preventScroll: true }); } };
