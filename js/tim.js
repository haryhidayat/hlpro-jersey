// ============================================
// LINK PJ & LINK SUBLIM
// ============================================
const Tim = { t: '', jenis: '', d: null, grid: null };
const TAHAP = ['DESAIN', 'PRODUKSI', 'SELESAI', 'DIAMBIL'];
const jejakStatus = s => h`<ol class="jejak" aria-label="Status pesanan">${TAHAP.map((t, i) => h`<li class="${i <= TAHAP.indexOf(s) ? 'lewat' : ''}" ${t === s ? mentah('aria-current="step"') : ''}>${STATUS[t]}</li>`)}</ol>`;
const kerangka = () => h`<div class="publik">${kepala()}<main id="utama" class="muat"><div class="rangka r1"></div><div class="rangka r2"></div></main></div>`;

async function halamanTim(jenis, t) {
  Object.assign(Tim, { t, jenis, d: null, grid: null, urut: null });
  document.title = 'HLPRO JERSEY - ' + (jenis === 'pj' ? 'Daftar pemain' : 'Data cetak');
  tampilkan($('#app'), kerangka());
  try { const r = await Api.panggil(jenis + '.ambil', { t }); if (Tim.t !== t) return; Tim.d = r.data; } catch (e) {
    return tampilkan($('#utama'), h`<section class="berhasil"><span class="berhasil-ikon awas">${ikon('awas')}</span><h1>Tidak bisa dibuka</h1><p>${e.message}</p><button class="tombol" data-a="muatUlang">Coba lagi</button></section>`);
  }
  document.title = Tim.d.nama_tim + ' - HLPRO JERSEY';
  jenis === 'pj' ? gambarPJ() : gambarSublim();
  muatDesain($('#desainTim'), Tim.d.desain, () => Api.panggil('desain.unduh', { t, jenis }));
  if (Tim.d.desain_kiper?.sumber) muatDesain($('#desainKiper'), Tim.d.desain_kiper, () => Api.panggil('desain.unduh', { t, jenis, kiper: true }));
}
AKSI.muatUlang = () => rute();

/** Isi kotak desain: gambar katalog langsung, unggahan pemesan lewat server. */
async function muatDesain(el, desain, unduh) {
  if (!el) return;
  if (desain.sumber === 'KATALOG') return tampilkan(el, h`<button type="button" class="lihat" data-a="perbesar" aria-label="Perbesar desain">${gambarKatalog(desain.file_id, desain.nama, 1200)}</button>`);
  if (desain.sumber !== 'UPLOAD') return tampilkan(el, h`<div class="tanpa-desain">${ikon('gambar')}<span>Desain belum ada</span></div>`);
  el.classList.add('rangka');
  try {
    const { data } = await unduh(), url = URL.createObjectURL(dariB64(data.b64, data.mime));
    tampilkan(el, data.mime === 'application/pdf' ? h`<div class="tanpa-desain">${ikon('nota')}<a class="tombol sekunder" href="${url}" download="desain.pdf">${ikon('unduh')} Unduh desain PDF</a></div>` : h`<button type="button" class="lihat" data-a="perbesar" aria-label="Perbesar desain"><img src="${url}" alt="Desain dari pemesan"></button>`);
  } catch (e) { tampilkan(el, h`<div class="tanpa-desain">${ikon('awas')}<span>${e.message}</span></div>`); }
  el.classList.remove('rangka');
}
AKSI.perbesar = b => { const i = $('img', b); dialog('Desain', h`<img class="besar-img" src="${i.src}" alt="${i.alt}">`, 'lebar'); };

/** Jersey player, dan jersey kiper bila ada. */
const kotakDesain = (kiper, id) => h`<div class="desain-dua ${kiper ? 'kiper' : ''}"><figure><div class="desain-kotak" id="desainTim"></div><figcaption>Player</figcaption></figure>${kiper ? h`<figure>${kiper === 'TAMBAH' ? h`<button type="button" class="desain-kotak tambah-kiper" data-a="pesananUbah" data-id="${id}">${ikon('tambah')}<span>Desain kiper</span></button>` : h`<div class="desain-kotak" id="desainKiper"></div>`}<figcaption>Kiper${kiper === 'TAMBAH' ? ' (opsional)' : ''}</figcaption></figure>` : ''}</div>`;
const kepalaTim = (d, tambahan) => h`<section class="tim-kepala">${kotakDesain(d.desain_kiper?.sumber ? 'ADA' : '')}<div class="tim-info"><p class="kode-kecil">${d.kode}</p><h1>${d.nama_tim}</h1>${tambahan}</div></section>`;

function gambarPJ() {
  const d = Tim.d;
  tampilkan($('#app'), h`<div class="publik">${kepala()}<main id="utama" class="tim">${kepalaTim(d, jejakStatus(d.status))}
    <section class="kartu bidang"><div class="bidang-kepala"><div><h2>Daftar pemain</h2>${d.terkunci ? h`<p class="lencana hitam">${ikon('kunci')} Dikunci HLPRO</p>` : h`<button type="button" class="simpan" id="simpan" data-a="simpanPJ" aria-live="polite"></button>`}</div>
      <div class="alat"><button class="tombol sekunder" data-a="chartPJ">${ikon('penggaris')} Panduan ukuran</button>${d.terkunci ? '' : h`<button class="tombol sekunder" data-a="tempelPJ">${ikon('tempel')} Tempel data</button>`}<button class="tombol sekunder" data-a="salinPJ">${ikon('salin')} Salin</button></div></div>
      ${d.terkunci ? h`<p class="catatan">Data sudah masuk tahap cetak, jadi tidak bisa diubah. Anda masih bisa menyalinnya.</p><div id="tabelTim">${tabelTim()}</div>` : h`<p class="catatan">Isi seperti di spreadsheet, atau tempel dari Excel dan Google Sheets. Perubahan tersimpan otomatis.</p><div id="grid"></div>`}</section>
    <section class="kartu bidang" id="statPJ"></section></main></div>`);
  segarStatPJ();
  if (d.terkunci) return;
  Tim.grid = new Grid($('#grid'), { pemain: d.pemain, chart: d.chart, bisaWarna: d.bisa_warna, tampilLunas: true, saatUbah: () => { penyimpanAktif.ubah(); segarStatPJ(); } });
  const t = Tim.t, grid = Tim.grid;
  penyimpanAktif = new Penyimpan(async () => {
    const r = await Api.panggil('pj.simpan', { t, revisi: d.revisi, pemain: grid.data() });
    d.revisi = r.data.revisi;
  }, async (s, e) => {
    statusSimpan($('#simpan'), s);
    if (s !== 'gagal') return;
    if (e.kode === 'KUNCI') { toast(e.message, 'galat'); penyimpanAktif = null; return halamanTim('pj', Tim.t); }
    if (e.kode === 'KONFLIK') return atasiKonflik(e.data.revisi, e.data.pemain, d, Tim.grid);
    toast(e.message, 'galat');
  });
}
async function atasiKonflik(revisi, pemain, pemegang, grid) {
  const p = penyimpanAktif, muat = await konfirmasi('Data sudah diubah pihak lain', 'Ada perubahan lain yang tersimpan saat Anda mengisi. Muat versi terbaru, atau simpan isian Anda dan timpa versi itu?', 'Muat versi terbaru', 'Timpa dengan isian saya');
  if (penyimpanAktif !== p) return;
  pemegang.revisi = revisi;
  if (muat) { p.kotor = false; grid.pasang(pemain); p.status('tersimpan'); } else p.jalan();
}
function segarStatPJ() { const p = Tim.grid ? Tim.grid.data() : Tim.d.pemain; tampilkan($('#statPJ'), h`<h2>Ringkasan ukuran</h2>${tampilStatistik(statistik(p, Tim.d.chart))}`); }
/** Tabel yang hanya bisa dibaca: urutannya milik layar ini saja, dan ikut dipakai saat menyalin atau mengunduh. */
const pemainTampil = () => Tim.urut ? urutPemain(Tim.d.pemain, Tim.urut.k, Tim.urut.turun, Tim.d.chart || Tim.d.urutan_ukuran) : Tim.d.pemain;
const tabelTim = () => Tim.d.chart ? tabelBaca(pemainTampil(), true, '', Tim.urut) : tabelBaca(pemainTampil(), false, 'excelSublim', Tim.urut);
document.addEventListener('click', e => { // klik pertama menaik, kedua menurun, ketiga kembali ke urutan awal
  const b = e.target.closest('#tabelTim [data-urut]'); if (!b) return;
  const k = b.dataset.urut, u = Tim.urut, geser = $('#tabelTim .grid-bungkus').scrollLeft; Tim.urut = u?.k !== k ? { k, turun: false } : u.turun ? null : { k, turun: true };
  Blok.lepas(); tampilkan($('#tabelTim'), tabelTim()); $('#tabelTim .grid-bungkus').scrollLeft = geser;
});
AKSI.simpanPJ = () => penyimpanAktif?.jalan();
AKSI.chartPJ = () => dialogChart(Tim.d.chart, Tim.d.toleransi);
AKSI.tempelPJ = () => Tim.grid.dialogTempel();
AKSI.salinPJ = () => salinTabel([JUDUL_SALIN, ...barisSalin(Tim.grid ? Tim.grid.data() : pemainTampil())]);

function gambarSublim() {
  const d = Tim.d, s = statistik(d.pemain, d.urutan_ukuran);
  tampilkan($('#app'), h`<div class="publik">${kepala()}<main id="utama" class="tim">${kepalaTim(d, d.terkunci ? h`<p class="lencana hijau">${ikon('cek')} Data final, siap cetak</p>` : h`<p class="lencana kuning">${ikon('awas')} Data belum final</p>`)}
    <section class="kartu bidang"><div class="bidang-kepala"><h2>Jumlah per ukuran</h2><div class="alat"><button class="tombol sekunder" data-a="salinStat">${ikon('salin')} Salin statistik</button></div></div>${tampilStatistik(s)}</section>
    <section class="kartu bidang"><div class="bidang-kepala"><h2>Daftar pemain</h2><div class="alat"><button class="tombol" data-a="salinSublim">${ikon('salin')} Salin data</button><button class="tombol sekunder" data-a="salinSublim" data-judul="1">Salin + judul kolom</button><button class="tombol sekunder" data-a="excelSublim">${ikon('unduh')} Download Excel</button></div></div>
      ${d.terkunci ? '' : h`<p class="catatan awas">${ikon('awas')} Daftar masih bisa berubah. Tunggu sampai data final sebelum mencetak.</p>`}${d.pemain.length ? h`<p class="kecil petunjuk-blok">Blok sel dengan mouse seperti di spreadsheet, lalu klik kanan dan pilih Salin, atau tekan Ctrl+C. Klik judul kolom untuk memilih satu kolom, atau panah di sebelahnya untuk mengurutkan.</p>` : ''}<div id="tabelTim">${tabelTim()}</div></section></main></div>`);
}
AKSI.excelSublim = () => unduhPemain(Tim.d, pemainTampil(), Tim.d.urutan_ukuran);
AKSI.salinStat = () => salinTabel(barisStatistik(statistik(Tim.d.pemain, Tim.d.urutan_ukuran)), 'Statistik tersalin.');
AKSI.salinSublim = b => Tim.d.pemain.length ? salinTabel([...(b.dataset.judul ? [JUDUL_SALIN] : []), ...barisSalin(pemainTampil())]) : toast('Belum ada pemain untuk disalin.', 'galat');
