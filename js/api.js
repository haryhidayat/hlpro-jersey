// ============================================
// KOMUNIKASI KE APPS SCRIPT
// ============================================
const SESI = 'hlpro_sesi', CACHE = 'hlpro_admin';
const Api = {
  get siap() { return !/GANTI_|XXXX/.test(window.HLPRO_CONFIG.GAS_URL); },
  async panggil(action, data = {}, token, nonce) {
    if (!Api.siap) throw Object.assign(new Error('Website belum tersambung ke server. Isi GAS_URL di js/config.js.'), { kode: 'CONFIG' });
    let res;
    const henti = new AbortController(), t = setTimeout(() => henti.abort(), 60000);
    try {
      // text/plain wajib: application/json memicu preflight yang ditolak Apps Script
      const r = await fetch(window.HLPRO_CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, data, token, nonce }), signal: henti.signal });
      res = await r.json();
    } catch { throw Object.assign(new Error('Tidak bisa terhubung ke server. Periksa internet lalu coba lagi.'), { kode: 'JARINGAN' }); } finally { clearTimeout(t); }
    if (!res.success) throw Object.assign(new Error(res.message || 'Terjadi kesalahan.'), { kode: res.code, data: res.data });
    return res;
  },
  async admin(action, data, nonce) {
    try { return await Api.panggil(action, data, localStorage.getItem(SESI), nonce); } catch (e) {
      if (e.kode === 'AUTH') keluarAdmin();
      throw e;
    }
  }
};
function keluarAdmin() { localStorage.removeItem(SESI); localStorage.removeItem(CACHE); if (typeof Admin !== 'undefined') Admin.data = null; rute(); }

/** Simpan otomatis: menunggu jeda ketikan, satu permintaan pada satu waktu. */
class Penyimpan {
  constructor(kirim, status) { Object.assign(this, { kirim, status, kotor: false, jalanKah: false }); }
  ubah() { this.kotor = true; this.status('menunggu'); clearTimeout(this.t); this.t = setTimeout(() => this.jalan(), 1200); }
  async jalan() {
    clearTimeout(this.t);
    if (this.jalanKah) return this.janji;
    if (!this.kotor) return;
    this.jalanKah = true; this.kotor = false; this.status('menyimpan');
    let gagal = null;
    this.janji = (async () => { try { await this.kirim(); } catch (e) { gagal = e; } })();
    await this.janji;
    this.jalanKah = false;
    if (gagal) { this.kotor = true; this.status('gagal', gagal); } else if (this.kotor) return this.jalan(); else this.status('tersimpan');
  }
}
let penyimpanAktif = null;
window.addEventListener('beforeunload', e => { if (penyimpanAktif && (penyimpanAktif.kotor || penyimpanAktif.jalanKah)) e.preventDefault(); });
const LABEL_SIMPAN = { menunggu: 'Belum tersimpan', menyimpan: 'Menyimpan…', tersimpan: 'Tersimpan', gagal: 'Gagal, ketuk untuk coba lagi' };
function statusSimpan(el, s) { if (!el) return; el.className = 'simpan ' + s; el.textContent = LABEL_SIMPAN[s]; }
