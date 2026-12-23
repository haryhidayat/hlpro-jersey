// ============================================
// PENGATUR HALAMAN
// ============================================
function rute() {
  // Isian yang belum tersimpan dikirim dulu sebelum pindah halaman
  if (penyimpanAktif) { const p = penyimpanAktif; penyimpanAktif = null; p.status = (s, e) => { if (s === 'gagal') toast('Perubahan terakhir belum tersimpan: ' + e.message, 'galat'); }; p.jalan(); }
  $$('dialog[open]').forEach(d => d.close());
  const [a, ...b] = location.hash.replace(/^#\/?/, '').split('/');
  if (a === 'tim' && b[0]) return halamanTim('pj', b[0]);
  if (a === 'sublim' && b[0]) return halamanTim('sublim', b[0]);
  if (a === 'admin') return halamanAdmin(b);
  return halamanPublik();
}
let alamatLama = '';
window.addEventListener('hashchange', () => { if (/^#(?!\/)/.test(location.hash)) return; const bagian = location.hash.split('/').slice(0, 4).join('/'); if (bagian !== alamatLama) scrollTo(0, 0); alamatLama = bagian; rute(); });
rute();
