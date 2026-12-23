# PRD FINAL: HLPRO JERSEY

Sistem web pengelolaan pemesanan jersey berbasis Google Apps Script.

| | |
|---|---|
| Versi | 1.5 |
| Status | Disetujui, sudah dibangun |
| Platform | Tampilan di GitHub Pages; server di Google Apps Script, Sheets, Drive, Gmail |
| Aset | `docs/referensi/` (logo, referensi UI, size chart vendor) |

Bagian bertanda **[Asumsi]** adalah keputusan penyusun yang belum dinyatakan langsung oleh pemilik. Semuanya dirangkum di bagian 9.

---

## 1. Ringkasan Eksekutif

HLPRO JERSEY menyatukan pesanan jersey yang selama ini tersebar di banyak link spreadsheet. Aplikasi mempunyai empat muka:

1. **Halaman Pemesanan** (publik): calon pemesan memilih desain dan mengisi data tim.
2. **Link PJ** (satu per tim): penanggung jawab mengisi daftar pemain di tabel ala spreadsheet.
3. **Link Sublim** (satu per tim): pihak sublim melihat dan menyalin data siap cetak beserta statistik ukuran, tanpa informasi uang atau kontak PJ.
4. **Panel Admin** (pemilik): pesanan, ceklis lunas, tagihan vendor, keuntungan, dan laporan.

Skala: sekitar 15 tim per tahun, dengan satu admin.

## 2. Latar Belakang & Tujuan Produk

### Masalah
- Data tiap tim berada di link spreadsheet yang berbeda-beda.
- Status lunas pemain, sisa tagihan tim, sisa utang vendor, dan keuntungan tidak terlihat di satu tempat.
- Data untuk sublim harus dipilah manual agar informasi internal tidak ikut terkirim.
- Ada dua vendor dengan size chart berbeda, sehingga rawan salah ukuran.

### Tujuan
| Tujuan | Ukuran keberhasilan |
|---|---|
| Satu sumber data | Semua pesanan baru tercatat di aplikasi |
| Keuntungan jelas | Untung, piutang, dan utang vendor terlihat tanpa hitung manual |
| Data sublim siap pakai | Daftar dapat ditempel ke spreadsheet lain dengan kolom yang tepat |
| Informasi internal aman | Harga dan kontak PJ tidak pernah terkirim ke link sublim |

### Di luar lingkup versi 1
- Pembayaran online dan unggah bukti transfer (tetap lewat WhatsApp).
- Unggah logo tim/sponsor (tetap lewat WhatsApp).
- Tombol kirim WhatsApp otomatis.
- Akun login untuk PJ, sublim, atau pemain.
- Biaya di luar harga bundel vendor.

## 3. Target Pengguna & Matriks Hak Akses

| Peran | Cara masuk | Keterangan |
|---|---|---|
| Admin | Kata sandi | Pemilik, satu orang |
| Pemesan | Link publik | Siapa saja |
| PJ | Link rahasia per tim | Aktif setelah pesanan disetujui |
| Sublim | Link rahasia per tim | Pihak luar, hanya lihat dan salin |

| Data / tindakan | Admin | Pemesan | PJ | Sublim |
|---|:---:|:---:|:---:|:---:|
| Membuat pesanan | ✅ | ✅ | ❌ | ❌ |
| Menyetujui, memilih vendor, mengubah status | ✅ | ❌ | ❌ | ❌ |
| Melihat daftar pemain | ✅ | ❌ | ✅ | ✅ |
| Mengubah daftar pemain | ✅ | ❌ | ✅ sebelum dikunci | ❌ |
| Menyalin daftar pemain | ✅ | ❌ | ✅ juga saat dikunci | ✅ |
| Status lunas/belum per pemain | ✅ ubah | ❌ | 👁 lihat saja | ❌ |
| Angka pembayaran dan harga jual | ✅ | ❌ | ❌ | ❌ |
| Harga modal, tagihan vendor, keuntungan | ✅ | ❌ | ❌ | ❌ |
| Gambar desain | ✅ | ✅ saat mengisi | ✅ | ✅ |
| Tanggal pengerjaan vendor dan nilai hasil | ✅ | ❌ | ❌ | ❌ |
| Nama dan nomor WA PJ | ✅ | ✅ saat mengisi | ✅ | ❌ |
| Size chart | ✅ | ❌ | ✅ | ❌ |

**Aturan wajib:** penyaringan dilakukan di server. Data yang tidak boleh dilihat **tidak dikirim** ke browser, bukan sekadar disembunyikan.

## 4. Arsitektur Data & Integrasi Workspace

### 4.1 Google Sheets: `HLPRO_DB`

**Pesanan**

| Kolom | Isi |
|---|---|
| `id`, `kode` | ID internal dan kode tampil, misalnya `HL-2026-001` |
| `nama_tim`, `pj_nama`, `pj_wa` | Identitas tim |
| `perkiraan_jumlah`, `catatan` | Kebutuhan pesanan (`tgl_dipakai` tidak dipakai lagi) |
| `tgl_masuk_vendor`, `tgl_selesai_vendor`, `nilai_vendor` | Pelacakan pengerjaan vendor |
| `desain_sumber` | `KATALOG` atau `UPLOAD` |
| `katalog_id`, `desain_file_id` | Desain terpilih atau berkas unggahan |
| `vendor_id`, `size_chart_id` | Diisi admin saat menyetujui |
| `daftar_harga`, `tambahan` | Salinan daftar harga untuk pesanan ini, dan tambahan yang dipakai seluruh tim |
| `cepat`, `cepat_per`, `cepat_jual`, `cepat_modal` | Percepatan: sekali bayar atau per jersey, tagihan ke tim, biaya dari vendor |
| `kategori_harga_id`, `harga_jual_default`, `harga_modal_default` | Hanya untuk pesanan sebelum ada daftar harga |
| `status` | `BARU`, `DESAIN`, `PRODUKSI`, `SELESAI`, `DIAMBIL`, `BATAL` |
| `terkunci` | Ya/Tidak |
| `token_pj`, `token_sublim` | Kode acak link, dapat diganti |
| `sumber` | `PUBLIK` atau `ADMIN` |
| `revisi`, `dibuat_pada`, `diperbarui_pada` | Kontrol perubahan |

**Pemain**

| Kolom | Isi |
|---|---|
| `id`, `pesanan_id`, `urutan` | Identitas baris |
| `nama_pemesan`, `nama_punggung`, `nomor_punggung` | Disimpan sebagai **teks**, agar `07` tidak menjadi `7` |
| `kelompok`, `ukuran` | `ANAK`/`DEWASA` dan kode ukuran |
| `setelan` | Ya/Tidak |
| `keterangan` | Bebas |
| `harga_jual`, `harga_modal` | Dihitung server dari harga tim, atau harga khusus dari admin |
| `tambahan_khusus`, `harga_manual` | Pengecualian harga untuk satu pemain |
| `lunas`, `metode_lunas`, `tgl_lunas` | Ceklis admin: `TF` atau `CASH` |

**Tabel lain**

| Sheet | Kolom utama |
|---|---|
| `PembayaranTim` | `id`, `pesanan_id`, `pemain_id` (opsional), `jenis` (`DP`/`PELUNASAN`), `tanggal`, `jumlah`, `metode`, `catatan`, `batal` |
| `PembayaranVendor` | `id`, `pesanan_id`, `vendor_id`, `tanggal`, `jumlah`, `metode`, `catatan`, `batal` |
| `Pengeluaran` | `id`, `pesanan_id` (kosong = umum), `kategori`, `tanggal`, `jumlah`, `metode`, `catatan`, `batal` |
| `Saldo` | `id`, `jenis` (`TARIK`/`TAMBAH`), `tanggal`, `jumlah`, `metode`, `catatan`, `batal` |
| `Vendor` | `id`, `nama`, `size_chart_id`, `aktif` |
| `SizeChart` | `id`, `nama`, `toleransi` |
| `SizeChartDetail` | `size_chart_id`, `kelompok`, `ukuran`, `lebar`, `panjang`, `usia`, `urutan` |
| `ItemHarga` | `id`, `nama`, `jenis` (DASAR/TAMBAHAN), `urutan`, `aktif` |
| `HargaItem` | `item_id`, `untuk` (JUAL atau ID vendor), `harga` |
| `KategoriHarga` | Hanya untuk pesanan lama |
| `Katalog` | `id`, `nama`, `file_id`, `urutan`, `aktif` |
| `Log` | `waktu`, `peran`, `aksi`, `pesanan_id`, `ringkasan` |

### 4.2 Data awal size chart (lebar × panjang, cm)

| Dewasa | XR Aparel | Losco |
|---|---|---|
| XS | 47 × 64 | 46 × 66 |
| S | 49 × 66 | 48 × 68 |
| M | 51 × 68 | 50 × 70 |
| L | 53 × 70 | 52 × 72 |
| XL | 55 × 72 | 54 × 74 |
| XXL / 2XL | 57 × 74 | 56 × 76 |
| 3XL | – | 58 × 78 |
| 4XL | – | 60 × 80 |

| Anak | XR Aparel | Losco |
|---|---|---|
| XS | 36 × 46 (2–3 th) | – |
| S | 38 × 48 (4–5 th) | 36 × 50 |
| M | 40 × 50 (6–7 th) | 38 × 52 |
| L | 42 × 52 (8–9 th) | 41 × 55 |
| XL | 44 × 54 (10–11 th) | 44 × 58 |
| XXL | 46 × 56 (12–13 th) | – |

Toleransi 1–3 cm tertulis pada chart XR Aparel. Chart merah-putih tidak bermerek dan dianggap milik XR Aparel **[Asumsi]**.

### 4.3 Rumus keuangan

| Angka | Rumus |
|---|---|
| Total tagihan tim | Jumlah `harga_jual` semua pemain ditambah biaya percepatan |
| Uang masuk | Jumlah `PembayaranTim` yang tidak batal |
| Sisa tagihan tim | Total tagihan tim − uang masuk |
| Tagihan vendor | Jumlah `harga_modal` semua pemain |
| Sisa utang vendor | Tagihan vendor − jumlah `PembayaranVendor` yang tidak batal |
| Saldo saat ini | Uang masuk + tambah saldo − dibayar ke vendor − pengeluaran lain − penarikan saldo |
| Keuntungan | Total tagihan tim − tagihan vendor − pengeluaran lain (milik tim, dan yang umum untuk keuntungan keseluruhan) |

Pesanan `BARU` dan `BATAL` tidak dihitung. Grafik bulanan memakai bulan pesanan dibuat **[Asumsi]**.

### 4.4 Google Drive

```
HLPRO JERSEY/
├── Katalog/          gambar desain HLPRO
└── Desain Pemesan/   unggahan dari halaman publik
```

Hanya gambar katalog yang boleh dibagikan lewat link. Desain pemesan dikirim melalui server setelah link diperiksa.

### 4.5 Integrasi lain
- **Email:** pemberitahuan ke admin untuk setiap pesanan publik baru. Alamat disimpan di Script Properties.
- **PDF:** nota per pesanan dan laporan.
- **Excel:** ekspor laporan `.xlsx`.

## 5. Persyaratan Fungsional

### F1. Halaman Pemesanan
*Sebagai pemesan, saya ingin memilih desain dan mengirim data tim supaya pesanan diproses.*

- Katalog tidak ditampilkan. Pemesan boleh mengunggah contoh desain sendiri.
- Isian wajib: nama tim, nama PJ, nomor WA. Opsional: contoh desain, perkiraan jumlah, dan catatan.
- Unggahan berupa JPG, PNG, atau PDF, maksimal 5 MB.
- Harga tidak ditampilkan.
- Setelah terkirim, pemesan melihat kode pesanan dan informasi bahwa HLPRO akan menghubungi.
- Admin menerima email. Jika email gagal terkirim, pesanan tetap tersimpan.
- Menekan tombol kirim dua kali tidak membuat pesanan ganda.

### F2. Persetujuan & pesanan manual
*Sebagai admin, saya ingin memeriksa pesanan sebelum PJ mulai mengisi.*

- Pesanan publik masuk sebagai `BARU` dan link PJ belum aktif.
- Untuk menyetujui, admin wajib memilih vendor dan size chart, lalu mencentang tambahan harga. Harga yang belum diisi boleh menyusul dan diberi peringatan.
- Size chart otomatis mengikuti vendor, tetapi dapat diganti untuk tim tertentu.
- Setelah disetujui, status menjadi `DESAIN`, lalu link PJ dan link Sublim siap disalin.
- Admin dapat membuat pesanan sendiri. Pesanan ini langsung disetujui.
- Admin dapat mengganti link. Link lama langsung tidak berlaku.
- Jika vendor atau size chart diganti saat daftar sudah terisi, ukuran yang tidak tersedia ditandai dan harus dibetulkan sebelum dikunci.

### F3. Tabel pemain ala spreadsheet (PJ dan Admin)
*Sebagai PJ, saya ingin mengisi atau menempel daftar pemain seperti di spreadsheet.*

Urutan kolom tetap:

| No | Nama Pemesan | Nama Punggung | Nomor Punggung | Ukuran | Setelan | Keterangan |
|---|---|---|---|---|---|---|

- Bisa mengetik, berpindah dengan Tab/Enter/panah, menambah baris, menghapus baris, dan menempel banyak baris dari Excel atau Google Sheets.
- Kolom No terisi otomatis.
- Ukuran memakai pilihan jelas seperti `Dewasa L` atau `Anak M`, sesuai size chart tim.
- `XXL` dan `2XL` dianggap sama saat menempel data.
- Ukuran tanpa keterangan (misalnya `M`) mengikuti pilihan "Anggap sebagai: Dewasa/Anak" dan ditandai untuk diperiksa.
- Ukuran tidak dikenal ditandai, tidak dibuang diam-diam.
- Size chart dapat dibuka tanpa meninggalkan tabel.
- PJ melihat kolom status **Lunas/Belum** tanpa bisa mengubahnya dan tanpa angka.
- PJ tidak dapat menghapus pemain yang sudah lunas atau punya catatan pembayaran **[Asumsi]**.
- Jika data sudah diubah pihak lain, sistem memberi tahu sebelum menimpa.

### F4. Kunci Data
*Sebagai admin, saya ingin mengunci data supaya tidak berubah setelah masuk cetak.*

- Selama belum dikunci, PJ bebas mengubah.
- Setelah dikunci, server menolak perubahan dari PJ, tetapi tombol **Salin** tetap berfungsi.
- Admin dapat membuka kunci kembali.
- Kunci ditolak bila masih ada baris tanpa ukuran atau dengan ukuran tidak valid.

### F5. Halaman Sublim
*Sebagai pihak sublim, saya ingin menyalin data siap cetak ke daftar saya.*

- Menampilkan nama tim, gambar desain, tabel pemain (tujuh kolom F3), dan statistik.
- Statistik: total jersey, jumlah anak, jumlah dewasa, jumlah setelan dan bukan setelan, serta jumlah **per ukuran** untuk anak dan dewasa.
- Tombol "Salin Data", "Salin Data + Judul Kolom", dan "Salin Statistik". Hasilnya langsung terbagi ke sel saat ditempel.
- Selama belum dikunci, tampil label **"Data belum final"**.
- Tidak memuat status lunas, harga, vendor, maupun nama dan nomor PJ.

### F5b. Blok dan Excel di halaman sublim
- Sel tabel bisa diblok dengan mouse, Shift+klik, judul kolom, nomor baris, atau keyboard, lalu disalin lewat klik kanan atau Ctrl+C.
- Excel berisi dua lembar: daftar pemain dan jumlah per ukuran. Nomor seperti 07 tetap utuh.

### F6. Pembayaran tim
*Sebagai admin, saya ingin tahu siapa yang sudah lunas dan berapa sisa tagihan tim.*

- Admin mencatat DP: tanggal, jumlah, TF atau cash.
- Admin mencentang lunas per pemain dan memilih TF atau cash.
- Saat mencentang, sistem mengusulkan nominal uang masuk sebesar harga jersey, tetapi tidak melebihi sisa tagihan. Nominal dapat diubah menjadi 0 bila sudah tertutup DP. Ini mencegah DP terhitung dua kali **[Asumsi]**.
- Tombol **Lunas Semua** mencentang semua pemain dan mencatat sisa tagihan sebagai satu pelunasan.
- Membatalkan centang meminta konfirmasi dan membatalkan catatan uang yang terkait.
- Jika semua pemain tercentang tetapi masih ada sisa, atau pembayaran berlebih, sistem memberi peringatan.

### F7. Modal & tagihan vendor
*Sebagai admin, saya ingin tahu tagihan vendor, yang sudah dibayar, dan sisanya.*

- Harga modal diisi per jersey. Tersedia "Terapkan ke semua" dan ubah per baris.
- Per pesanan tampil: vendor, harga satuan × jumlah, total tagihan, sudah dibayar, dan sisa.
- Jika harga satuan berbeda-beda, rinciannya dikelompokkan per harga.
- Pembayaran vendor dapat dicatat bertahap.

### F7b. Kecepatan & hasil vendor
- Tiap pesanan menyimpan tanggal masuk vendor, tanggal selesai, dan nilai hasil 1-5 (opsional).
- Tanggal masuk terisi otomatis saat status menjadi Produksi, dan tanggal selesai saat menjadi Selesai. Keduanya bisa dibetulkan.
- Perbandingan vendor: rata-rata hari, tercepat, terlama, rata-rata isi pesanan, nilai hasil, dan jumlah yang sedang dikerjakan.
- Statistik ini tampil di halaman Vendor dan Laporan, serta ikut dalam Excel dan PDF.

### F7c. Harga dasar, tambahan, dan percepatan
- Harga jersey = Setelan atau Atasan saja, ditambah semua tambahan yang dicentang. Modal dibedakan per vendor.
- Tambahan berlaku untuk seluruh tim, dengan pengecualian atau harga khusus per pemain.
- Pesanan menyimpan salinan harganya sendiri, jadi perubahan daftar harga tidak mengubah pesanan lama.
- Mengganti vendor mengganti harga modal sesuai daftar harga vendor baru.
- Biaya percepatan dicatat per pesanan. Pesanan yang dipercepat dipisah dari rata-rata kecepatan vendor.
- Harga kosong berarti belum diisi dan diberi peringatan. Nilai 0 berarti gratis.

### F8. Nota PDF
- Berisi logo, kode, nama tim, PJ, tanggal, rincian jumlah per jenis dan tambahan, biaya percepatan, total, DP/pembayaran, sisa, dan status.
- Tidak memuat harga modal atau vendor.
- Dibuat dan diunduh dari Panel Admin, lalu admin mengirimnya sendiri ke PJ.

### F8b. Menu Keuangan
- Semua angka uang (harga, modal, pembayaran, tagihan vendor, untung, nota, laporan) hanya ada di menu Keuangan.
- Halaman Ringkasan, Pesanan, Vendor, dan Pengaturan tidak menampilkan uang atau status lunas, supaya aman dibuka di depan pemesan.
- Saat mencatat pesanan, admin hanya memilih vendor dan mencentang tambahan. Harganya diambil dari daftar harga.

### F8c. Perubahan versi 1.5 (menggantikan aturan harga sebelumnya)
- Harga jersey hanya empat: full set dewasa, full set anak, jersey only dewasa, jersey only anak. Lainnya, misalnya kerah, dicatat sebagai biaya tambahan per jersey.
- Harga default tiap vendor dikelola di Pengaturan > Harga default vendor. Pesanan baru menyalinnya, dan pesanan lama tidak berubah.
- Harga modal tidak boleh ditulis di kode, karena repo ini publik.
- Tiap tim punya desain jersey player dan desain kiper (opsional), terlihat di admin, link PJ, dan link sublim.
- Setelah tombol simpan ditekan, layar langsung berubah dan proses kirim tampil di atas layar. Bila internet putus, perubahan bisa dicoba lagi tanpa tercatat dua kali.

- Pesanan yang sudah dibatalkan bisa dihapus permanen beserta pemain, pembayaran, dan berkas desainnya.

- Tabel pemain (admin dan PJ) bekerja seperti spreadsheet: blok sel, Ctrl+C/X/V/D/R/Z/Y/A, Delete, F2, tarik pojok untuk mengisi, dan menu klik kanan untuk duplikat, sisip, atau hapus baris. Pemain yang sudah lunas tidak bisa terhapus.

- Sel di tabel pemain bisa diberi warna penanda (6 warna), misalnya untuk kiper. Warnanya tersimpan dan terlihat oleh admin, PJ, sublim, dan di Excel.

- Menu Pembayaran hanya berisi ceklis siapa yang sudah bayar, tanpa angka uang. Beberapa orang bisa dicentang dulu, lalu disimpan sekaligus. Uangnya dihitung otomatis dari harga jual dan tercatat di Keuangan.

- Daftar pemain bisa diurutkan lewat panah di judul kolom. Di tabel yang bisa diisi urutannya tersimpan; di link sublim dan data terkunci hanya mengubah tampilan, salinan, dan Excel di layar itu.

- Tiap vendor bisa punya daftar ukuran anak yang dihargai dewasa. Pesanan baru menyalinnya, dan tiap tim bisa mengubahnya di tab Harga.

- Pengeluaran lain (ongkir, komisi PJ, iklan, atau nama sendiri) dicatat di Keuangan > Pengeluaran, untuk satu tim atau umum. Bisa diubah dan dihapus, masuk ke laporan, dan tidak pernah tampil di nota, link PJ, atau link sublim.

- Keuangan > Saldo menunjukkan uang yang seharusnya ada sekarang, terbagi rekening dan cash. Pemilik bisa mencatat tarik saldo atau tambah saldo; keduanya tidak mengubah keuntungan.

### F9. Ringkasan Admin
- Kartu: pesanan aktif, menunggu persetujuan, sedang di vendor, dan jersey dikerjakan. Kartu uang ada di menu Keuangan.
- Daftar pesanan yang sedang dikerjakan, yang paling lama di vendor di urutan atas.

### F10. Laporan
- **Per tim:** nama tim, vendor, jumlah jersey, total jual, total modal, untung, sisa tagihan tim, sisa utang vendor.
- **Per vendor:** jumlah pesanan, total tagihan, sudah dibayar, sisa.
- **Grafik:** keuntungan per bulan.
- **Filter:** rentang tanggal, vendor, status lunas; ditambah kotak pencarian.
- Dapat disalin serta diunduh sebagai **Excel** dan **PDF** sesuai filter yang aktif.

### F11. Pengaturan
- Kelola katalog, vendor, size chart, dan daftar harga.
- Mengubah daftar harga tidak mengubah pesanan lama.
- Data yang sudah dipakai hanya dinonaktifkan, tidak dihapus.

## 6. Persyaratan Non-Fungsional & Keterbatasan GAS

### Keamanan
- Token link acak dan panjang, berbeda antara PJ dan sublim.
- Setiap permintaan memeriksa token atau sesi admin di server.
- Hash kata sandi admin, ID spreadsheet, dan alamat email disimpan di **Script Properties**, bukan di kode atau repo.
- Percobaan login dibatasi. Sesi admin berakhir maksimal 6 jam.
- Isian yang diawali `=`, `+`, `-`, atau `@` disimpan sebagai teks agar tidak berjalan sebagai rumus.
- Formulir publik dibatasi jumlah kirimannya dan memakai jebakan bot sederhana.

### Kinerja
- Data dibaca dan ditulis per blok, bukan per sel.
- Penyimpanan memakai kunci antrean (`LockService`) agar tidak bertabrakan.
- Tabel terasa langsung merespons saat diketik; penyimpanan berjalan di belakang dengan tanda "Menyimpan… / Tersimpan / Gagal".

### Keterbatasan GAS
| Batasan | Penanganan |
|---|---|
| Satu proses maksimal 6 menit | Tidak menjadi masalah pada skala ini |
| Kuota email harian | Hanya satu email per pesanan baru |
| Pembukaan pertama bisa beberapa detik | Tampilkan logo dan kerangka halaman |
| Browser dapat menolak izin salin otomatis | Tersedia cara salin manual |
| Kode tampilan di GitHub Pages terbuka untuk umum | Tidak ada data atau rahasia di dalamnya; semua pemeriksaan akses di server |

### Aksesibilitas & perangkat
- Berfungsi penuh di HP (mulai lebar 360 px) dan laptop, termasuk Panel Admin.
- Kontras teks minimal 4,5:1, dan area sentuh minimal 44 px.

## 7. Spesifikasi Antarmuka & Alur Client-Server

### 7.1 Arah visual

Nuansa **merah sporty dengan logo hitam dibalut merah**. Tata letak mengambil semangat referensi: foto jersey besar, kartu membulat, dan lekukan di bagian atas. Warna birunya diganti merah.

| Peran | Warna |
|---|---|
| Merah utama (header, tombol) | `#E5181F` |
| Merah gelap (gradasi, tombol ditekan) | `#A80F15` |
| Hitam (logo, judul) | `#0B0B0C` |
| Latar halaman | `#F7F5F5` |
| Kartu dan tabel | `#FFFFFF` |
| Lunas | Hijau `#15803D` + tulisan "Lunas" |
| Belum lunas | Kuning tua `#B45309` + tulisan "Belum" |

- Logo HLPRO hitam di atas bidang merah berada di **bagian atas semua halaman**, termasuk link PJ dan Sublim.
- Logo tidak diletakkan di bagian merah gelap agar tetap jelas.
- Teks di atas merah berwarna putih. Tabel tetap putih supaya mudah dibaca.
- Merah tidak dipakai sebagai tanda "belum lunas" agar tidak tertukar dengan warna merek.
- Judul memakai huruf tebal miring bernuansa sporty yang senada dengan logo; isi memakai huruf yang mudah dibaca.

### 7.2 Peta halaman

| Halaman | Alamat | HP | Laptop |
|---|---|---|---|
| Pemesanan | `#/` | Formulir lalu penjelasan alur | Formulir dan penjelasan alur berdampingan |
| PJ | `#/tim/TOKEN` | Tabel geser, kolom nama menempel | Tabel penuh |
| Sublim | `#/sublim/TOKEN` | Statistik lalu tabel | Desain dan statistik di samping tabel |
| Admin | `#/admin` | Menu bawah | Menu samping |

Menu admin: Ringkasan, Pesanan, Vendor, Laporan, Pengaturan.

### 7.3 Struktur berkas
- `index.html`, `css/`, `js/`, `assets/`: tampilan, disajikan GitHub Pages
- `backend/Kode.gs`: server JSON di Google Apps Script
- Komunikasi memakai `fetch` (POST, `text/plain`)
- Excel dan PDF dibuat langsung di browser

### 7.4 Alur utama

```
Pemesan kirim formulir → status BARU → email ke admin
        ↓
Admin setujui + pilih vendor, size chart, harga → status DESAIN
        ↓
Admin kirim Link PJ → PJ isi daftar pemain
        ↓
Admin periksa → Kunci Data → kirim Link Sublim → status PRODUKSI
        ↓
Admin catat pembayaran tim dan vendor
        ↓
SELESAI → DIAMBIL → masuk laporan
```

### 7.5 Rute server

Daftar rute dan hak aksesnya ada di konstanta `RUTE` pada `backend/Kode.gs`.

---

## 8. Rencana Deployment & Pengujian

### Tahapan
1. **Fondasi:** pembuatan otomatis Sheets dan Drive, login admin, data vendor, dan size chart.
2. **Alur pesanan:** halaman publik, persetujuan, tabel PJ, kunci data, halaman sublim.
3. **Keuangan:** ceklis lunas, DP, modal, tagihan vendor, nota PDF.
4. **Laporan:** ringkasan, grafik, ekspor Excel dan PDF.
5. **Uji coba:** satu tim nyata sebelum dipakai penuh.

### Pengaturan deployment
- Web app dijalankan sebagai **pemilik** dan dapat diakses **siapa saja**.
- Spreadsheet database tidak dibagikan kepada siapa pun.
- Pembaruan memakai deployment yang sama agar link yang sudah dibagikan tidak berubah.

### Uji penerimaan

| No | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Kirim pesanan publik | Tersimpan sekali dan email diterima |
| 2 | Buka link PJ sebelum disetujui | Ditolak dengan pesan jelas |
| 3 | Tempel 20 baris dari Excel | Semua kolom tepat, nomor `07` tetap `07` |
| 4 | Pilih vendor Losco | Pilihan 3XL dan 4XL dewasa muncul |
| 5 | PJ mengubah data setelah dikunci | Ditolak server, tetapi tetap bisa menyalin |
| 6 | Periksa data yang diterima browser di link sublim | Tidak ada harga, status lunas, vendor, atau kontak PJ |
| 7 | Periksa data yang diterima browser di link PJ | Tidak ada harga atau angka pembayaran |
| 8 | DP Rp500.000 dari tagihan Rp2.000.000, lalu Lunas Semua | Uang masuk tepat Rp2.000.000 dan sisa Rp0 |
| 9 | Vendor Rp1.500.000, dibayar Rp1.000.000 | Sisa vendor Rp500.000; untung Rp500.000 dari jual Rp2.000.000 |
| 10 | Unduh laporan dengan filter vendor | Excel dan PDF sama dengan tampilan |
| 11 | Salin data sublim ke Google Sheets dari HP dan laptop | Terbagi benar ke tujuh kolom |

## 9. Asumsi untuk Dikonfirmasi

| No | Asumsi |
|---|---|
| 1 | Chart merah-putih milik XR Aparel, dan chart hijau milik Losco |
| 2 | Uang masuk dihitung dari catatan pembayaran, sehingga DP tidak terhitung dua kali saat pemain dicentang |
| 3 | PJ tidak dapat menghapus pemain yang sudah lunas |
| 4 | Keuntungan bulanan dikelompokkan menurut bulan pesanan dibuat |
| 5 | Laporan diunduh dalam bentuk Excel dan PDF |

---

### 🎨 Tahapan Khusus: Penentuan Visual UI/UX

1. **Unggah Referensi:** Silakan unggah referensi gambaran aplikasi, skema warna, dan karakteristik UI/UX yang diinginkan untuk website ini. *(Logo dan satu referensi sudah tersimpan di `docs/referensi/`; tambahkan bila ada yang lain.)*
2. **Jika Belum Ada Gambaran:**
   - **COPY** seluruh teks dokumen PRD FINAL di atas.
   - Buka **Google Stitch**, lalu **PASTE** hasil PRD tadi ke dalamnya.
   - Cek dan unduh hasil visualisasi UI/UX yang dibuat Google Stitch.
   - Unggah kembali file gambar hasil UI/UX tersebut ke percakapan ini untuk dibedah dan diterapkan model desainnya.
