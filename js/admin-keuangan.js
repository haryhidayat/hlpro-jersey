// ============================================
// PANEL ADMIN: menu Keuangan
// Semua angka uang hanya ada di sini, supaya halaman lain aman dibuka di depan pemesan.
// ============================================
const SUB_UANG = [['', 'Ringkasan'], ['saldo', 'Saldo'], ['pengeluaran', 'Pengeluaran'], ['vendor', 'Tagihan vendor'], ['laporan', 'Laporan']];
const TAB_UANG = [['bayar', 'Pembayaran tim'], ['harga', 'Harga'], ['vendor', 'Tagihan vendor'], ['pengeluaran', 'Pengeluaran']];

function barisUang(p) {
  const k = Admin.hitung(p), persen = k.total ? Math.min(100, Math.max(0, Math.round(k.masuk / k.total * 100))) : 0;
  return h`<a class="baris-pesanan uang" href="#/admin/keuangan/${p.id}"><span class="bp-nama"><b>${p.nama_tim}</b><small>${p.kode} · ${Admin.nama('vendor', p.vendor_id)}</small></span>
    <span class="bp-tgl"><b>${rp(k.untung)}</b><small>untung</small></span>
    <span class="bp-uang"><b>${k.sisa > 0 ? 'Sisa ' + rp(k.sisa) : k.sisa < 0 ? 'Lebih ' + rp(-k.sisa) : k.total ? 'Lunas' : 'Belum ada tagihan'}</b><span class="batang" role="img" aria-label="${persen}% terbayar"><i style="width:${persen}%"></i></span><small>${k.lunasN} dari ${k.jumlah} pemain lunas</small></span>${ikon('kanan')}</a>`;
}

const ISI_UANG = {
  ''() {
    const resmi = [...Admin.resmi()].sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada)), k = resmi.map(Admin.hitung), jml = f => k.reduce((a, x) => a + f(x), 0), umum = keluarUmum(), s = hitungSaldo();
    const lunas = resmi.filter((p, i) => k[i].total > 0 && k[i].sisa <= 0), belum = resmi.filter(p => !lunas.includes(p));
    return h`${catatanKurang(resmi)}<div class="angka-kisi empat">${kartuAngka('Keuntungan', rp(jml(x => x.untung) - jmlKeluar(umum)), `Dari ${resmi.length} pesanan, sudah dikurangi pengeluaran`, 'utama')}${kartuAngka('Saldo saat ini', rpMinus(s.saldo), 'Uang yang seharusnya ada')}${kartuAngka('Uang masuk', rp(jml(x => x.masuk)))}${kartuAngka('Piutang tim', rp(jml(x => Math.max(0, x.sisa))), 'Belum dibayar tim')}${kartuAngka('Dibayar ke vendor', rp(jml(x => x.keVendor)))}${kartuAngka('Utang vendor', rp(jml(x => Math.max(0, x.sisaVendor))), 'Belum dibayar ke vendor')}${kartuAngka('Pengeluaran lain', rp(jmlKeluar(pengeluaran())), 'Ongkir, komisi, dll')}${kartuAngka('Sudah ditarik', rp(s.tarik), 'Dari saldo')}</div>
    <section class="bidang"><h2>Belum lunas</h2>${belum.length ? h`<div class="daftar">${belum.map(barisUang)}</div>` : h`<p class="kosong">Tidak ada tim yang belum lunas.</p>`}</section>
    ${lunas.length ? h`<section class="bidang"><h2>Sudah lunas</h2><div class="daftar">${lunas.map(barisUang)}</div></section>` : ''}
    <section class="bidang"><h2>Keuntungan per bulan</h2><div class="kartu">${grafikUntung(resmi, umum)}</div></section>`;
  },
  vendor() {
    return Admin.data.vendor.map(v => {
      const ps = Admin.resmi().filter(p => p.vendor_id === v.id), k = ps.map(Admin.hitung), jml = f => k.reduce((a, x) => a + f(x), 0);
      if (!ps.length && !v.aktif) return '';
      return h`<section class="bidang"><h2>${v.nama}</h2><div class="angka-kisi tiga">${kartuAngka('Total tagihan', rp(jml(x => x.modal)), ps.length + ' pesanan')}${kartuAngka('Sudah dibayar', rp(jml(x => x.keVendor)))}${kartuAngka('Sisa', rp(jml(x => x.sisaVendor)), '', jml(x => x.sisaVendor) > 0 ? 'utama' : '')}</div>
      ${ps.length ? h`<div class="gulir kartu rapat"><table class="tabel"><thead><tr><th>Tim</th><th class="n">Jersey</th><th class="n">Tagihan</th><th class="n">Dibayar</th><th class="n">Sisa</th><th></th></tr></thead><tbody>${ps.map((p, i) => h`<tr><td><b>${p.nama_tim}</b><small>${p.kode}${p.cepat ? ', dipercepat' : ''}</small></td><td class="n">${k[i].jumlah}</td><td class="n">${rp(k[i].modal)}</td><td class="n">${rp(k[i].keVendor)}</td><td class="n"><b>${rp(k[i].sisaVendor)}</b></td><td class="n"><a class="tombol sekunder kecil" href="#/admin/keuangan/${p.id}/vendor">Buka</a></td></tr>`)}</tbody></table></div>` : h`<p class="kosong">Belum ada pesanan untuk vendor ini.</p>`}</section>`;
    });
  },
  laporan: () => halamanLaporan()
};
HALAMAN.keuangan = () => {
  const sub = Admin.rute[1] || '';
  return h`<div class="judul-hal"><h1>Keuangan</h1><a class="tombol sekunder" href="#/admin/pengaturan/harga">Harga default</a></div><nav class="tab tab-hal" aria-label="Bagian keuangan">${SUB_UANG.map(([v, l]) => h`<a href="#/admin/keuangan${v ? '/' + v : ''}" ${v === sub ? mentah('aria-current="page"') : ''}>${l}</a>`)}</nav><div class="isi-tab">${ISI_UANG[sub]()}</div>`;
};

/** Keuangan satu tim. */
function detailKeuangan(id, tab) {
  const p = Admin.pesanan(id), balik = h`<a class="balik" href="#/admin/keuangan">${ikon('kembali')} Keuangan</a>`;
  if (!p) return h`${balik}<p class="kosong">Pesanan tidak ditemukan.</p>`;
  if (['BARU', 'BATAL'].includes(p.status)) return h`${balik}<div class="judul-hal"><h1>${p.nama_tim}</h1></div><p class="kosong">${p.status === 'BARU' ? 'Pesanan ini belum disetujui, jadi belum ada harganya.' : 'Pesanan ini sudah dibatalkan dan tidak dihitung.'} <a href="#/admin/pesanan/${p.id}">Buka pesanan</a></p>`;
  const k = Admin.hitung(p), kurang = hargaKurang(p);
  return h`${balik}<div class="judul-hal"><div><p class="kode-kecil">${p.kode}</p><h1>${p.nama_tim}</h1></div><div class="alat"><a class="tombol sekunder" href="#/admin/pesanan/${p.id}">${ikon('tas')} Buka pesanan</a><button class="tombol" data-a="nota" data-id="${p.id}">${ikon('nota')} Nota PDF</button></div></div>
  <div class="uang-ringkas">${[['Total jual', k.total], ['Uang masuk', k.masuk], [k.sisa < 0 ? 'Lebih bayar' : 'Sisa tim', Math.abs(k.sisa), k.sisa !== 0 && 'penting'], [k.keluar ? 'Untung bersih' : 'Untung', k.untung]].map(([a, b, c]) => h`<div class="${c}"><span>${a}</span><b>${rp(b)}</b></div>`)}</div>
  ${kurang.length ? h`<p class="catatan awas">${ikon('awas')}<span>Untung belum akurat. Harga yang belum diisi: ${kurang.join(', ')}. <a href="#/admin/keuangan/${p.id}/harga">Isi harga</a></span></p>` : ''}
  <nav class="tab" aria-label="Bagian keuangan tim">${TAB_UANG.map(t => h`<a href="#/admin/keuangan/${p.id}/${t[0]}" ${t[0] === tab ? mentah('aria-current="page"') : ''}>${t[1]}</a>`)}</nav>
  <div class="isi-tab">${(ISI_TAB_UANG[tab] || ISI_TAB_UANG.bayar)(p, k)}</div>`;
}
