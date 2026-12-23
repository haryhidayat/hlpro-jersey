// ============================================
// SIMPAN DI LATAR BELAKANG
// Layar langsung berubah saat tombol ditekan, lalu perubahan dikirim ke server satu per satu.
// Keterangannya tampil di #proses: sedang menyimpan, tersimpan, atau gagal.
// ============================================
const Antrean = {
  isi: [], jalanKah: false, macet: null, n: 0, basi: false, penunggu: [], ekor: Promise.resolve(),
  /** Semua penulisan admin lewat sini supaya sampai ke server sesuai urutan. */
  giliran(fn) { const j = Antrean.ekor.then(fn); Antrean.ekor = j.catch(() => {}); return j; },
  tambah(x) { Antrean.isi.push(x); Antrean.n++; if (Antrean.macet) Antrean.tampil(); else Antrean.proses(); },
  async proses() {
    if (Antrean.jalanKah) return;
    Object.assign(Antrean, { jalanKah: true, macet: null });
    while (Antrean.isi.length) {
      const x = Antrean.isi[0]; Antrean.tampil();
      try { const r = await x.kirim(); Antrean.isi.shift(); Antrean.n++; x.beres(r); } catch (e) {
        // Internet putus atau sesi habis: disimpan untuk dicoba lagi. Ditolak server: tampilan dikembalikan
        if (['JARINGAN', 'AUTH', 'BUSY'].includes(e.kode)) { Antrean.macet = e; break; }
        Antrean.isi.shift(); Antrean.n++; Antrean.basi = true;
        if (e.kode !== 'SUDAH') { toast(`${x.label} tidak tersimpan. ${e.message}`, 'galat'); x.gagal?.(e); } else x.beres(null);
      }
    }
    Antrean.jalanKah = false;
    if (!Antrean.isi.length && Antrean.basi) { Antrean.basi = false; tarikUlang(); }
    Antrean.tampil(true);
    Antrean.penunggu.splice(0).forEach(p => (Antrean.macet ? p.no(errMacet()) : p.ok()));
  },
  kosong() { return Antrean.macet ? Promise.reject(errMacet()) : Antrean.jalanKah ? new Promise((ok, no) => Antrean.penunggu.push({ ok, no })) : Promise.resolve(); },
  tampil(akhir) {
    let el = $('#proses'); if (!el) { el = document.createElement('div'); el.id = 'proses'; el.setAttribute('role', 'status'); document.body.append(el); }
    clearTimeout(Antrean.t);
    const x = Antrean.isi[0], sisa = Antrean.isi.length - 1;
    if (Antrean.macet) { el.className = 'tampil gagal'; return tampilkan(el, h`${ikon('awas')}<span><b>${x.label} belum tersimpan</b><small>${Antrean.macet.message}</small></span><button data-a="cobaLagi">Coba lagi</button><button class="polos" data-a="buangSimpan">Batalkan</button>`); }
    if (x) { el.className = 'tampil'; return tampilkan(el, h`<span class="putar kecil"></span><span>Menyimpan ${x.label[0].toLowerCase() + x.label.slice(1)}…${sisa ? ` (+${sisa})` : ''}</span>`); }
    if (akhir) { el.className = 'tampil beres'; tampilkan(el, h`${ikon('cek')}<span>Tersimpan</span>`); Antrean.t = setTimeout(() => { el.className = ''; }, 1600); }
  }
};
const errMacet = () => new Error('Masih ada perubahan yang belum tersimpan. Tekan Coba lagi di bagian atas dulu.');
AKSI.cobaLagi = () => Antrean.proses();
AKSI.buangSimpan = async () => { if (!await konfirmasi('Batalkan perubahan ini?', 'Perubahan yang belum tersimpan dibuang, lalu data terbaru dimuat dari server.', 'Buang perubahan', 'Kembali')) return; const x = Antrean.isi.shift(); x?.gagal?.(new Error('Dibatalkan.')); Antrean.n++; Antrean.basi = true; Antrean.proses(); };
window.addEventListener('beforeunload', e => { if (Antrean.isi.length) e.preventDefault(); });

/** Ambil ulang data server. Hasilnya diabaikan bila sementara itu ada perubahan baru. */
async function tarikUlang() {
  const n = Antrean.n;
  try { const r = await Api.admin('admin.boot'); if (Antrean.n !== n || Antrean.isi.length) { Antrean.basi = true; return; } gantiData(() => { Admin.data = r.data; Admin.simpanCache(); }); } catch (e) { toast(e.message, 'galat'); }
}
const bolehGambar = () => !$('dialog[open]') && !$('form[data-kotor=YA]') && !(penyimpanAktif && (penyimpanAktif.kotor || penyimpanAktif.jalanKah)) && !document.activeElement?.matches('#utama input:not([type=checkbox]), #utama textarea, #utama select');
let tGambar;
function gambarBilaAman() { clearTimeout(tGambar); if (!Admin.data || !location.hash.startsWith('#/admin')) return; if (bolehGambar()) Admin.gambar(); else tGambar = setTimeout(gambarBilaAman, 1200); }
/** Terapkan data server, dan gambar ulang hanya bila isinya memang berbeda dari yang sudah tampil. */
function gantiData(fn) {
  const sidik = () => JSON.stringify(Admin.data, (k, v) => (k === 'revisi' || k === 'diperbarui_pada' ? undefined : v)), lama = Admin.data && sidik();
  fn();
  if (sidik() !== lama) gambarBilaAman();
}
Admin.serap = (r, dariPemain) => {
  if (!Admin.data || !r?.data) return;
  if (r.data.versi) { if (Antrean.isi.length) Antrean.basi = true; else gantiData(() => { Admin.data = r.data; Admin.simpanCache(); }); return; }
  if (r.data.hapus || r.data.keluar || r.data.saldo) return;
  const id = r.data.pesanan.id, lokal = Admin.pesanan(id), sp = penyimpanAktif?.id === id ? penyimpanAktif : null;
  // Masih ada perubahan lain untuk tim ini: tunggu balasan terakhir supaya layar tidak mundur sebentar
  if (lokal && Antrean.isi.some(x => x.id === id)) { lokal.revisi = r.data.pesanan.revisi; return; }
  if (sp && (sp.kotor || (sp.jalanKah && !dariPemain))) r = { data: { ...r.data, pemain: Admin.pemain(id) } };
  gantiData(() => Admin.terima(r));
};

const pesananDari = d => { const D = Admin.data; return d.pemain_id ? D.pemain.find(x => x.id === d.pemain_id)?.pesanan_id : d.bayar_id ? D[d.jenis === 'vendor' ? 'bayarVendor' : 'bayarTim'].find(x => x.id === d.bayar_id)?.pesanan_id : d.id || d.id_baru; };
/** Ubah layar sekarang juga, lalu kirim ke server di belakang. */
Admin.cepat = (action, data, label, setelah) => {
  const id = pesananDari(data), nonce = idBaru() + idBaru(), sp = penyimpanAktif && (penyimpanAktif.kotor || penyimpanAktif.jalanKah) ? penyimpanAktif : null;
  LOKAL[action]?.(data, Admin.pesanan(id)); Admin.simpanCache();
  const beres = new Promise((ok, no) => Antrean.tambah({
    id, label, gagal: no,
    kirim: async () => {
      if (sp) { await sp.jalan(); if (sp.kotor) throw Object.assign(new Error('Daftar pemain belum tersimpan.'), { kode: 'JARINGAN' }); }
      return Antrean.giliran(() => Api.admin(action, data, nonce));
    },
    beres: r => { if (r) setelah?.(r); Admin.serap(r); ok(r); }
  }));
  beres.catch(() => {});
  return beres;
};

// ---------- perubahan yang langsung terlihat, meniru aturan di server ----------
const sekarang = () => hariIni() + 'T' + new Date().toTimeString().slice(0, 8);
function hitungLokal(p) { const d = daftarHarga(p); if (d) Admin.pemain(p.id).forEach(x => { const r = rincian(p, x, d); x.harga_jual = r.jual; x.harga_modal = r.modal; }); }
function pasangHargaLokal(p, d) {
  const lama = daftarHarga(p) || {}, daftar = {};
  itemUrut().filter(i => i.aktif).forEach(i => { daftar[i.id] = { n: i.nama, d: i.jenis === 'DASAR' ? 1 : 0, j: hargaMaster(i.id, 'JUAL'), m: hargaMaster(i.id, p.vendor_id) }; });
  Object.entries(lama).forEach(([id, i]) => { if (!i.d && !daftar[id]) daftar[id] = i; });
  Object.entries(d.harga || {}).forEach(([id, b]) => { if (!daftar[id] && !b.n) return; daftar[id] ||= { d: 0 }; if (!daftar[id].d && b.n) daftar[id].n = b.n; daftar[id].j = b.j === '' ? null : b.j; daftar[id].m = b.m === '' ? null : b.m; });
  p.daftar_harga = JSON.stringify(daftar); p.tambahan = [...new Set(d.tambahan || [])].filter(id => daftar[id] && !daftar[id].d).join(',');
  if (d.anak_dewasa) p.anak_dewasa = d.anak_dewasa.join(',') || '-'; else if (!Object.keys(lama).length) p.anak_dewasa = vendorAnak(p.vendor_id);
}
const timLokal = (p, d) => { ['nama_tim', 'pj_nama', 'pj_wa', 'catatan'].forEach(k => { p[k] = String(d[k] ?? '').trim(); }); p.perkiraan_jumlah = +d.perkiraan_jumlah || 0; };
const produksiLokal = (p, d) => { p.vendor_id = d.vendor_id; p.size_chart_id = d.size_chart_id || Admin.data.vendor.find(v => v.id === d.vendor_id)?.size_chart_id || ''; };
function desainLokal(p, d) {
  [['desain_sumber', 'katalog_id', 'desain_file_id', d.katalog_id, d.file], ['kiper_sumber', 'kiper_katalog_id', 'kiper_file_id', d.kiper_katalog_id, d.kiper_file]].forEach(([s, k, f, kat, file]) => {
    if (kat) { p[s] = 'KATALOG'; p[k] = kat; p[f] = ''; } else if (file) { p[s] = 'UPLOAD'; p[k] = ''; p[f] = 'lokal' + idBaru(); cacheDesain[p[f]] = Promise.resolve({ data: file }); }
  });
  if (d.kiper_hapus) p.kiper_sumber = p.kiper_katalog_id = p.kiper_file_id = '';
}
const bayarLokal = (tabel, p, d) => Admin.data[tabel].push({ id: 'sementara' + idBaru(), pesanan_id: p.id, pemain_id: '', jenis: '', tanggal: d.tanggal || hariIni(), jumlah: d.jumlah, metode: d.metode === 'CASH' ? 'CASH' : 'TF', catatan: d.catatan || '', batal: '', ...d.isi });
const LOKAL = {
  'pesanan.buat'(d) {
    const p = { id: d.id_baru, kode: 'Menyimpan…', tgl_dipakai: '', desain_sumber: '', katalog_id: '', desain_file_id: '', kategori_harga_id: '', harga_jual_default: 0, harga_modal_default: 0, status: 'DESAIN', terkunci: '', token_pj: '', token_sublim: '', sumber: 'ADMIN', revisi: 1, dibuat_pada: sekarang(), tgl_masuk_vendor: '', tgl_selesai_vendor: '', nilai_vendor: 0, daftar_harga: '', tambahan: '', cepat: '', cepat_per: '', cepat_jual: '', cepat_modal: '', kiper_sumber: '', kiper_katalog_id: '', kiper_file_id: '' };
    timLokal(p, d); produksiLokal(p, d); pasangHargaLokal(p, d); desainLokal(p, d); Admin.data.pesanan.push(p);
  },
  'pesanan.setujui'(d, p) { produksiLokal(p, d); pasangHargaLokal(p, d); p.status = 'DESAIN'; },
  'pesanan.ubah'(d, p) { timLokal(p, d); desainLokal(p, d); if (p.status !== 'BARU') produksiLokal(p, d); },
  'pesanan.status'(d, p) { p.status = d.status; if (d.status === 'PRODUKSI') p.tgl_masuk_vendor ||= hariIni(); if (d.status === 'SELESAI') p.tgl_selesai_vendor ||= hariIni(); },
  'pesanan.hapus'(d) { const D = Admin.data; D.pesanan = D.pesanan.filter(x => x.id !== d.id); ['pemain', 'bayarTim', 'bayarVendor', 'keluar'].forEach(t => { D[t] = (D[t] || []).filter(x => x.pesanan_id !== d.id); }); },
  'pesanan.vendor'(d, p) { Object.assign(p, { tgl_masuk_vendor: d.tgl_masuk_vendor, tgl_selesai_vendor: d.tgl_selesai_vendor, nilai_vendor: d.nilai_vendor }); },
  'pesanan.kunci'(d, p) { p.terkunci = d.kunci ? 'YA' : ''; },
  'harga.simpan'(d, p) { if (!daftarHarga(p)) return; pasangHargaLokal(p, d); hitungLokal(p); },
  'harga.pemain'(d, p) {
    const x = Admin.data.pemain.find(y => y.id === d.pemain_id);
    if (d.mode === 'MANUAL') Object.assign(x, { harga_manual: 'YA', harga_jual: d.harga_jual, harga_modal: d.harga_modal });
    else { x.harga_manual = ''; x.tambahan_khusus = d.mode === 'BEDA' ? d.tambahan.join(',') || 'TANPA' : ''; hitungLokal(p); }
  },
  'harga.cepat'(d, p) { Object.assign(p, d.cepat ? { cepat: 'YA', cepat_per: d.per === 'JERSEY' ? 'JERSEY' : 'PESANAN', cepat_jual: String(d.jual), cepat_modal: String(d.modal) } : { cepat: '', cepat_per: '', cepat_jual: '', cepat_modal: '' }); },
  'lunas.set'(d, p) {
    const x = Admin.data.pemain.find(y => y.id === d.pemain_id);
    if (!d.lunas) { x.lunas = x.metode_lunas = x.tgl_lunas = ''; Admin.data.bayarTim.forEach(b => { if (b.pemain_id === x.id) b.batal = 'YA'; }); return; }
    Object.assign(x, { lunas: 'YA', metode_lunas: d.metode, tgl_lunas: d.tanggal });
    if (d.jumlah) bayarLokal('bayarTim', p, { ...d, isi: { pemain_id: x.id, jenis: 'PELUNASAN', catatan: x.nama_pemesan || x.nama_punggung } });
  },
  'lunas.semua'(d, p) {
    const sisa = Admin.hitung(p).sisa;
    Admin.pemain(p.id).forEach(x => { if (!x.lunas) Object.assign(x, { lunas: 'YA', metode_lunas: d.metode, tgl_lunas: d.tanggal }); });
    if (sisa > 0) bayarLokal('bayarTim', p, { ...d, jumlah: sisa, isi: { jenis: 'PELUNASAN', catatan: 'Lunas semua' } });
  },
  'bayar.tim'(d, p) { bayarLokal('bayarTim', p, { ...d, isi: { jenis: d.jenis } }); },
  'bayar.vendor'(d, p) { bayarLokal('bayarVendor', p, d); },
  'bayar.batal'(d) { const b = Admin.data[d.jenis === 'vendor' ? 'bayarVendor' : 'bayarTim'].find(x => x.id === d.bayar_id); b.batal = 'YA'; const x = b.pemain_id && Admin.data.pemain.find(y => y.id === b.pemain_id); if (x) x.lunas = x.metode_lunas = x.tgl_lunas = ''; },
  'harga.daftar'(d) {
    const D = Admin.data;
    D.vendor.forEach(v => { if (d.anak_dewasa?.[v.id]) v.anak_dewasa = d.anak_dewasa[v.id].join(','); });
    d.baris.forEach(b => {
      let i = D.item.find(x => x.id === b.id); if (!i) D.item.push(i = { id: b.id, jenis: 'TAMBAHAN', urutan: Math.max(0, ...D.item.map(x => x.urutan)) + 1 });
      i.nama = b.nama; i.aktif = i.jenis === 'DASAR' || b.aktif ? 'YA' : '';
      Object.entries(b.harga).forEach(([u, n]) => { D.hargaItem = D.hargaItem.filter(x => !(x.item_id === b.id && x.untuk === u)); if (n !== '') D.hargaItem.push({ item_id: b.id, untuk: u, harga: n }); });
    });
  },
  'master.simpan'({ tabel, baris }) { const t = Admin.data[{ Katalog: 'katalog', Vendor: 'vendor' }[tabel]], x = t.find(y => y.id === baris.id); if (x) Object.assign(x, baris, baris.urutan === undefined ? {} : { urutan: +baris.urutan || 0 }); else t.push({ aktif: 'YA', ...baris, id: 'sementara' + idBaru() }); }
};
