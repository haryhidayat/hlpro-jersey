# Panduan Pemasangan HLPRO JERSEY

Ada dua bagian: **server** di Google Apps Script, lalu **website** di GitHub Pages. Kode website sudah ada di repo ini, jadi Anda tidak perlu memasang Git.

## Bagian 1: Server (Google Apps Script)

1. Buka <https://script.google.com>, klik **New project**, lalu beri nama `HLPRO JERSEY`.
2. Hapus isi `Code.gs`, lalu tempel seluruh isi `backend/Kode.gs`.
3. Klik ikon gerigi **Project Settings**, centang **Show "appsscript.json" manifest file in editor**. Kembali ke **Editor**, buka `appsscript.json`, ganti isinya dengan isi `backend/appsscript.json`, lalu simpan (Ctrl+S).
4. Di daftar fungsi atas, pilih **setupAppEnvironment**, lalu klik **Run**.
5. Google meminta izin. Klik **Review permissions** dan pilih akun Anda. Kalau muncul "Google hasn't verified this app", klik **Advanced**, lalu **Go to HLPRO JERSEY**. Peringatan ini wajar karena skripnya milik Anda sendiri.
6. Di **Execution log**, catat baris **KATA SANDI ADMIN**. Kata sandi ini hanya tampil sekali.
7. Klik **Deploy > New deployment**, pilih jenis **Web app**, lalu atur:
   - Execute as: **Me**
   - Who has access: **Anyone**
8. Klik **Deploy**, lalu salin **Web app URL** yang berakhiran `/exec`.

Untuk memeriksa: buka URL itu di browser. Kalau berhasil, muncul tulisan `API HLPRO JERSEY aktif.`

## Bagian 2: Website (GitHub Pages)

1. Di GitHub, buka `js/config.js`, klik ikon pensil, lalu ganti seluruh alamat di dalam tanda kutip dengan URL `/exec` Anda. Klik **Commit changes**.
2. Buka **Settings > Pages** di repo ini.
3. Source: **Deploy from a branch**. Branch: pilih branch yang berisi `index.html`, folder **/ (root)**. Klik **Save**.
4. Tunggu 1-2 menit lalu muat ulang halaman itu. Alamat website Anda akan muncul di bagian atas.

## Bagian 3: Pengaturan awal

Buka alamat website ditambah `#/admin`, lalu masuk dengan kata sandi tadi. Daftar harga ada di menu **Keuangan**, sisanya di menu **Pengaturan**:

1. **Ganti kata sandi.**
2. Buka **Keuangan > Daftar harga**, lalu isi harga jual dan modal tiap vendor untuk Setelan, Atasan saja, dan tambahan seperti kerah polo atau embos. Yang belum tahu boleh dikosongkan.
3. Bila perlu, unggah **gambar katalog** desain untuk dipasang ke pesanan tim. Katalog ini tidak tampil di halaman pemesanan.
4. Periksa **email** penerima pemberitahuan. Awalnya memakai email akun Google Anda.

## Coba sekali sebelum dipakai

1. Kirim pesanan percobaan dari halaman depan. Email pemberitahuan harus masuk.
2. Di admin, setujui pesanan itu dan pilih vendornya.
3. Buka **Link PJ**, isi beberapa pemain, lalu cek hasilnya di admin.
4. Kunci data, buka **Link sublim**, blok sebagian tabel, klik kanan > **Salin**, lalu tempel ke Google Sheets. Pastikan nomor seperti `07` tetap utuh.

## Kalau ada masalah

| Yang terlihat | Penyebab | Solusi |
|---|---|---|
| "Website belum tersambung ke server" | `js/config.js` belum diisi | Ulangi Bagian 2 langkah 1 |
| "Tidak bisa terhubung ke server" | Akses deployment bukan Anyone, atau URL salah | Periksa Bagian 1 langkah 7-8 |
| "Aplikasi belum disiapkan" | Setup belum dijalankan | Jalankan `setupAppEnvironment` |
| Lupa kata sandi admin | - | Jalankan `resetSandiAdmin` di Apps Script, lihat Execution log |
| Halaman 404 | Branch atau folder Pages salah | Ulangi Bagian 2 langkah 3 |
| Website masih versi lama | Cache browser | Tekan Ctrl+Shift+R |

**Setelah mengubah `Kode.gs`:** klik **Deploy > Manage deployments**, ikon pensil, Version: **New version**, lalu **Deploy**. Dengan cara ini URL `/exec` tidak berubah.

## Menjaga data

- Jangan bagikan spreadsheet `HLPRO_DB` atau proyek Apps Script. Siapa pun yang bisa membukanya bisa melihat harga modal dan semua link.
- Lihat datanya boleh, tetapi ubah lewat panel admin supaya hitungannya tetap cocok.
- Link PJ dan sublim berlaku seperti kunci. Kalau terkirim ke orang yang salah, pakai **Buat link baru** di pesanan itu.
