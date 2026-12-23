// Tiruan layanan Google Apps Script supaya backend/Kode.gs bisa diuji di komputer.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
module.exports = function buat() {
  const props = {}, cache = {}, berkas = {}, email = [], log = [], buku = {};
  const sbyte = b => [...b].map(x => (x > 127 ? x - 256 : x)), buf = b => Buffer.from(b.map(x => x & 255));
  const Sheet = nama => {
    const s = { nama, d: [], f: [], maks: 1000, kolom: 26 };
    const range = (r, c, nr = 1, nc = 1) => {
      if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > s.maks || c + nc - 1 > s.kolom) throw new Error(`Range di luar batas ${nama} ${r},${c},${nr},${nc}`);
      const o = {
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => s.d[r - 1 + i]?.[c - 1 + j] ?? '')),
        setNumberFormats: v => { cek(v); v.forEach((b, i) => b.forEach((x, j) => { (s.f[r - 1 + i] ||= [])[c - 1 + j] = x; })); return o; },
        setValues: v => { cek(v); v.forEach((b, i) => b.forEach((x, j) => {
          const teks = s.f[r - 1 + i]?.[c - 1 + j] === '@';
          if (typeof x === 'string') { if (x.startsWith("'")) x = x.slice(1); else if (x.startsWith('=')) x = '#RUMUS'; else if (!teks && /^\d+$/.test(x)) x = Number(x); else if (!teks && /^\d{4}-\d\d-\d\d$/.test(x)) x = new Date(x); }
          (s.d[r - 1 + i] ||= [])[c - 1 + j] = x; })); return o; },
        clearContent: () => { for (let i = 0; i < nr; i++) s.d[r - 1 + i] = []; return o; }, setFontWeight: () => o, setBackground: () => o, setFontColor: () => o
      };
      const cek = v => { if (v.length !== nr || v.some(b => b.length !== nc)) throw new Error(`Ukuran data tidak cocok ${nama}`); };
      return o;
    };
    return Object.assign(s, { getRange: range, getName: () => nama, getMaxRows: () => s.maks, getMaxColumns: () => s.kolom, insertColumnsAfter: (_, n) => { s.kolom += n; }, insertRowsAfter: (_, n) => { s.maks += n; }, setFrozenRows: () => {}, getLastRow: () => { let n = s.d.length; while (n && !(s.d[n - 1] || []).some(x => x !== '' && x !== undefined)) n--; return n; } });
  };
  const Buku = id => { const lembar = [Sheet('Sheet1')]; return { getId: () => id, getUrl: () => 'https://contoh/' + id, getSheetByName: n => lembar.find(s => s.nama === n) || null, insertSheet: n => { const s = Sheet(n); lembar.push(s); return s; }, getSheets: () => lembar, deleteSheet: s => lembar.splice(lembar.indexOf(s), 1), lembar }; };
  const Blob = (b, m, n) => ({ getBytes: () => b, getContentType: () => m, getName: () => n });
  const Folder = id => ({ getId: () => id, createFolder: () => Folder(crypto.randomUUID()), createFile: b => { const i = 'f' + crypto.randomUUID(); berkas[i] = { blob: b, publik: false }; return File(i); } });
  const File = i => ({ getId: () => i, getBlob: () => berkas[i].blob, moveTo: () => {}, setSharing: () => { berkas[i].publik = true; }, setTrashed: v => { berkas[i].sampah = v; } });
  const layanan = () => ({
    console: { error: (...a) => log.push(a.join(' ')) }, Logger: { log: s => log.push(String(s)) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); }, setProperties: o => Object.assign(props, o) }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => ({ isi: t }) }) },
    SpreadsheetApp: { create: () => { const i = 'ss1'; return (buku[i] = Buku(i)); }, openById: i => buku[i], flush: () => {} },
    DriveApp: { Access: {}, Permission: {}, createFolder: () => Folder(crypto.randomUUID()), getFolderById: Folder, getFileById: File },
    MailApp: { sendEmail: m => email.push(m) }, Session: { getEffectiveUser: () => ({ getEmail: () => 'admin@contoh.test' }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 1 }, getUuid: () => crypto.randomUUID(), newBlob: Blob, base64Encode: b => buf(b).toString('base64'), base64EncodeWebSafe: b => buf(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), base64Decode: s => sbyte(Buffer.from(s, 'base64')),
      computeDigest: (_, s) => sbyte(crypto.createHash('sha256').update(s).digest()), computeHmacSha256Signature: (v, k) => sbyte(crypto.createHmac('sha256', k).update(v).digest()),
      formatDate: (d, z, f) => { const x = new Date(d.getTime() + 7 * 36e5).toISOString(); return f === 'yyyyMMddHH' ? x.slice(0, 13).replace(/[-T]/g, '') : f === 'yyyy-MM-dd' ? x.slice(0, 10) : x.slice(0, 19); }
    }
  });
  const kode = fs.readFileSync(path.join(__dirname, '../backend/Kode.gs'), 'utf8');
  // Setiap permintaan memakai konteks baru, sama seperti eksekusi Apps Script
  const jalankan = ekspresi => vm.runInContext(kode + '\n;' + ekspresi, vm.createContext(layanan()));
  const minta = isi => JSON.parse(vm.runInContext(kode + '\n;doPost({postData:{contents:ISI}}).isi', vm.createContext({ ...layanan(), ISI: isi })));
  return { props, cache, berkas, email, log, buku, jalankan, minta, api: (action, data, token) => minta(JSON.stringify({ action, data, token })) };
};
