// ============================================
// EXCEL (.xlsx) - ditulis langsung, tanpa pustaka
// ============================================
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(berkas) {
  const enc = new TextEncoder(), bagian = [], pusat = []; let pos = 0;
  for (const [nama, isi] of berkas) {
    const n = enc.encode(nama), d = enc.encode(isi), crc = crc32(d);
    const kepala = (sig, ekstra) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let o = 0; const u16 = x => { v.setUint16(o, x, true); o += 2; }, u32 = x => { v.setUint32(o, x, true); o += 4; };
      u32(sig); if (ekstra) u16(20); u16(20); u16(0x0800); u16(0); u16(0); u16(0x21); u32(crc); u32(d.length); u32(d.length); u16(n.length); u16(0);
      if (ekstra) { u16(0); u16(0); u16(0); u32(0); u32(pos); } return new Uint8Array(v.buffer); };
    pusat.push(kepala(0x02014b50, true), n);
    const k = kepala(0x04034b50, false); bagian.push(k, n, d); pos += k.length + n.length + d.length;
  }
  const uk = pusat.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, berkas.length, true); e.setUint16(10, berkas.length, true); e.setUint32(12, uk, true); e.setUint32(16, pos, true);
  return new Blob([...bagian, ...pusat, e], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
/** lembar: [{ nama, judul: [], baris: [[]] }] - angka tetap angka, teks tetap teks */
function buatXlsx(lembar) {
  const x = s => esc(String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''));
  const kol = i => i < 26 ? String.fromCharCode(65 + i) : kol(Math.floor(i / 26) - 1) + kol(i % 26);
  const sel = (v, r, c, s) => typeof v === 'number' ? `<c r="${kol(c)}${r}" s="${s ?? (Number.isInteger(v) ? 2 : 0)}"><v>${v}</v></c>` : `<c r="${kol(c)}${r}" t="inlineStr" s="${s ?? 0}"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const isi = l => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${l.judul.map((j, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(40, Math.max(j.length, ...l.baris.map(r => String(r[i] ?? '').length)) + 4)}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${l.judul.map((j, i) => sel(j, 1, i, 1)).join('')}</row>${l.baris.map((r, n) => `<row r="${n + 2}">${r.map((v, i) => sel(v, n + 2, i, WARNA[r.warna?.[i]] ? 3 + Object.keys(WARNA).indexOf(r.warna[i]) : undefined)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const kep = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ns = 'http://schemas.openxmlformats.org/', rel = ns + 'officeDocument/2006/relationships';
  return zip([
    ['[Content_Types].xml', `${kep}<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${kep}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${kep}<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${lembar.map((l, i) => `<sheet name="${x(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${kep}<Relationships xmlns="${ns}package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${lembar.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${kep}<styleSheet xmlns="${ns}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="${3 + Object.keys(WARNA).length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5181F"/></patternFill></fill>${Object.values(WARNA).map(w => `<fill><patternFill patternType="solid"><fgColor rgb="FF${w[1]}"/></patternFill></fill>`).join('')}</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${3 + Object.keys(WARNA).length}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>${Object.keys(WARNA).map((_, i) => `<xf numFmtId="0" fontId="0" fillId="${3 + i}" borderId="0" xfId="0" applyFill="1"/>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...lembar.map((l, i) => [`xl/worksheets/sheet${i + 1}.xml`, isi(l)])
  ]);
}

/** Excel daftar pemain dan jumlah per ukuran. Nomor punggung tetap teks supaya 07 tidak menjadi 7. */
function unduhPemain(d, pemain, urutan) {
  if (!pemain.length) return toast('Belum ada pemain untuk diunduh.', 'galat');
  const lembar = [{ nama: 'Daftar pemain', judul: JUDUL_SALIN, baris: barisSalin(pemain) }, { nama: 'Jumlah per ukuran', judul: ['Ukuran', 'Jumlah'], baris: barisStatistik(statistik(pemain, urutan)) }];
  unduhBlob(buatXlsx(lembar), `Data cetak ${d.kode} ${d.nama_tim}${d.terkunci ? '' : ' (belum final)'}.xlsx`.replace(/[\\/:*?"<>|]/g, '-'));
  toast('Excel diunduh.');
}

// ============================================
// PDF (jsPDF dimuat hanya saat dibutuhkan)
// ============================================
const muatSkrip = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Pembuat PDF gagal dimuat. Periksa internet lalu coba lagi.')); }; document.head.append(s); });
let pdfSiap;
const siapkanPdf = () => pdfSiap ||= muatSkrip('js/vendor/jspdf.umd.min.js').then(() => muatSkrip('js/vendor/jspdf.plugin.autotable.min.js')).catch(e => { pdfSiap = null; throw e; });
async function logoPng() {
  const img = new Image(); img.src = 'assets/logo.svg'; await img.decode();
  const c = document.createElement('canvas'); c.width = 632; c.height = 724; c.getContext('2d').drawImage(img, 0, 0, 632, 724);
  return c.toDataURL('image/png');
}
async function kertas(judul, sub, arah = 'portrait') {
  await siapkanPdf();
  const d = new jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: arah }), w = d.internal.pageSize.getWidth();
  d.setFillColor(229, 24, 31); d.rect(0, 0, w, 40, 'F');
  d.addImage(await logoPng(), 'PNG', 14, 5, 26.2, 30);
  d.setTextColor(255); d.setFont('helvetica', 'bold'); d.setFontSize(20); d.text(judul, w - 14, 19, { align: 'right' });
  d.setFont('helvetica', 'normal'); d.setFontSize(10.5); d.text(sub, w - 14, 27, { align: 'right' }); d.setTextColor(20);
  return d;
}
const GAYA_TABEL = { theme: 'grid', styles: { fontSize: 9.5, cellPadding: 2.4, lineColor: [226, 218, 218], textColor: 25 }, headStyles: { fillColor: [11, 11, 12], textColor: 255 }, margin: { left: 14, right: 14 } };
async function notaPdf(p, pemain, bayar, k) {
  const d = await kertas('NOTA PESANAN', `${p.kode}  |  ${tglIndo(hariIni())}`), kiri = 14;
  d.setFontSize(10.5);
  [['Tim', p.nama_tim], ['Penanggung jawab', p.pj_nama || '-'], ['Tanggal pesan', tglIndo(p.dibuat_pada)]].forEach(([a, b], i) => { d.setFont('helvetica', 'normal'); d.setTextColor(110); d.text(a, kiri, 52 + i * 6.5); d.setFont('helvetica', 'bold'); d.setTextColor(20); d.text(String(b), kiri + 40, 52 + i * 6.5); });
  const lunas = k.total > 0 && k.sisa <= 0;
  d.setFillColor(...(lunas ? [21, 128, 61] : [180, 83, 9])); d.roundedRect(158, 47, 38, 11, 2, 2, 'F'); d.setTextColor(255); d.setFontSize(12); d.text(lunas ? 'LUNAS' : 'BELUM LUNAS', 177, 54.2, { align: 'center' }); d.setTextColor(20);
  d.autoTable({ ...GAYA_TABEL, startY: 74, head: [['Rincian', 'Jumlah', 'Harga satuan', 'Subtotal']], body: kelompokHarga(p, 'jual').map(g => [g.nama, g.n, rp(g.harga), rp(g.n * g.harga)]), foot: [['Total', k.jumlah + ' jersey', '', rp(k.total)]], footStyles: { fillColor: [247, 240, 240], textColor: 20 }, columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    didParseCell: c => { if (c.section !== 'body' && c.column.index > 0) c.cell.styles.halign = c.column.index === 1 ? 'center' : 'right'; } });
  let y = d.lastAutoTable.finalY + 8;
  if (bayar.length) { d.autoTable({ ...GAYA_TABEL, startY: y, head: [['Pembayaran', 'Tanggal', 'Cara', 'Jumlah']], body: bayar.map(b => [b.jenis === 'DP' ? 'DP' : 'Pelunasan' + (b.catatan ? ' ' + b.catatan : ''), tglIndo(b.tanggal), b.metode === 'CASH' ? 'Cash' : 'Transfer', rp(b.jumlah)]), columnStyles: { 3: { halign: 'right' } }, didParseCell: c => { if (c.section === 'head' && c.column.index === 3) c.cell.styles.halign = 'right'; } }); y = d.lastAutoTable.finalY + 8; }
  if (y > 260) { d.addPage(); y = 20; }
  [['Sudah dibayar', rp(k.masuk)], [k.sisa < 0 ? 'Lebih bayar' : 'Sisa tagihan', rp(Math.abs(k.sisa))]].forEach(([a, b], i) => { d.setFontSize(i ? 13 : 11); d.setFont('helvetica', i ? 'bold' : 'normal'); d.text(a, 120, y + i * 8); d.text(b, 196, y + i * 8, { align: 'right' }); });
  d.save(`Nota ${p.kode} ${p.nama_tim}.pdf`.replace(/[\\/:*?"<>|]/g, '-'));
}
async function laporanPdf(sub, lembar) {
  const d = await kertas('LAPORAN PESANAN', sub, 'landscape'); let y = 50;
  lembar.forEach(l => {
    if (y > 170) { d.addPage(); y = 20; }
    d.setFont('helvetica', 'bold'); d.setFontSize(13); d.text(l.nama, 14, y);
    d.autoTable({ ...GAYA_TABEL, startY: y + 4, head: [l.judul], body: l.baris.map(r => r.map(v => typeof v === 'number' ? v.toLocaleString('id-ID') : v)), rowPageBreak: 'avoid', styles: { ...GAYA_TABEL.styles, fontSize: 8.5 }, didParseCell: c => { if (l.baris.some(r => typeof r[c.column.index] === 'number')) c.cell.styles.halign = 'right'; } });
    y = d.lastAutoTable.finalY + 14;
  });
  d.save(`Laporan HLPRO ${hariIni()}.pdf`);
}
