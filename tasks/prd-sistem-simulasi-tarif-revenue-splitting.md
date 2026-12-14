# PRD: Sistem Simulasi Tarif & Automated Revenue Splitting Pre-Sales Telkom Witel Sulbagsel

| Atribut | Keterangan |
|---|---|
| Versi dokumen | 1.0 |
| Tanggal | 10 Oktober 2026 |
| Cakupan | Kondisi sistem saat ini (as-built) + roadmap pengembangan |
| Peran pengguna | Account Sales, Tim Legal, Admin |
| Stack | React + Vite + Tailwind + Recharts (frontend), Node.js + Express + Prisma + SQLite (backend), JWT + bcrypt (autentikasi) |

---

## 1. Pendahuluan

Proses pre-sales layanan enterprise di Telkom Witel Sulawesi Bagian Selatan (Sulbagsel) melibatkan perhitungan tarif layanan, pembagian pendapatan (revenue splitting) ke beberapa unit, penyusunan dokumen penawaran, dan persetujuan dari Tim Legal. Jika dilakukan manual (spreadsheet, email, dokumen terpisah), proses ini lambat, rawan salah hitung, dan sulit dilacak.

Sistem ini adalah **Decision Support System (DSS)** berbasis web yang mengotomatiskan alur tersebut, dari input pagu anggaran pelanggan sampai dokumen final yang disetujui Legal.

### Alur proses utama

```
Mulai
 → Input pagu anggaran
 → Input parameter layanan
 → Simulasi tarif
 → Hitung revenue splitting
 → Tampilkan dashboard
 → Generate dokumen (PDF)
 → Review Tim Legal
      ├─ Setuju       → Finalisasi dokumen → Selesai
      └─ Tidak setuju → Kembali ke Sales (revisi parameter layanan)
```

### Istilah penting

| Istilah | Arti |
|---|---|
| Pagu anggaran | Batas maksimal anggaran yang dimiliki pelanggan untuk layanan |
| Parameter layanan | Produk, bandwidth (Mbps), SLA (%), dan durasi kontrak (bulan) |
| SLA | Service Level Agreement, yaitu jaminan ketersediaan layanan (95%, 97%, atau 99%) |
| Revenue splitting | Pembagian nilai kontrak ke unit Witel, Regional, DWS, dan HQ |
| DWS | Divisi Wholesale Service |
| Simulasi | Satu paket perhitungan untuk satu pelanggan, diberi kode `SIM-xxx` |

---

## 2. Tujuan

### Tujuan bisnis
- Mempercepat penyusunan penawaran pre-sales dari hitungan hari menjadi kurang dari 30 menit per simulasi.
- Menghilangkan salah hitung manual dengan rumus tarif dan revenue splitting yang baku.
- Menyediakan jejak audit (audit trail) untuk setiap aksi penting: buat, kirim, review, finalisasi.
- Memberi pimpinan gambaran pipeline penjualan melalui laporan eksekutif.

### Tujuan roadmap
- Menjadikan backend sebagai satu-satunya sumber data dan perhitungan (bukan localStorage browser).
- Menutup celah keamanan: otorisasi per peran, validasi input, dan session timeout.
- Menambah fitur produktivitas: notifikasi email, export Excel, dan laporan eksekutif yang lebih lengkap.

---

## 3. Peran Pengguna

| Peran | Akun demo | Tanggung jawab |
|---|---|---|
| **Account Sales** | `sales01` | Membuat simulasi, input pagu dan parameter, menjalankan simulasi, generate dokumen, mengirim ke Legal, merevisi, finalisasi, membatalkan |
| **Tim Legal** | `legal01` | Menerima antrian review, menyetujui atau menolak (dengan catatan revisi), melihat riwayat review |
| **Admin** | `admin01` | Mengelola aturan revenue split, memantau ringkasan sistem dan audit trail, serta mengakses menu Sales |

> Password semua akun demo: `Password123`. Akun ini hanya untuk pengembangan dan tidak boleh ada di production.

---

## 4. Kondisi Sistem Saat Ini (As-Built)

Bagian ini mendokumentasikan fitur yang **sudah ada** di kode.

### 4.1 Peta halaman

| Route | Halaman | Peran |
|---|---|---|
| `/login` | Login + tombol isi akun demo | Publik |
| `/dashboard` | Dashboard Sales: KPI per status, grafik nilai kontrak, grafik revenue split, simulasi terbaru | Sales, Admin |
| `/new-simulation` | Membuat simulasi baru lalu redirect ke detail | Sales |
| `/simulations` | Daftar simulasi + pencarian | Sales, Admin |
| `/simulations/:id` | Detail simulasi multi-tab (lihat 4.2) | Semua |
| `/products` | Katalog produk (CRUD untuk Sales) | Sales, Admin |
| `/finals` | Arsip file final + filter periode + unduh CSV + cetak | Sales, Legal |
| `/reports` | Laporan eksekutif: nilai pipeline, approval rate, rata-rata review, export CSV | Sales, Legal |
| `/legal` | Dashboard Legal: grafik nilai kontrak direview, distribusi status, tingkat persetujuan | Legal |
| `/legal/queue` | Antrian review | Legal |
| `/legal/history` | Riwayat review | Legal |
| `/admin` | Admin Setup & Monitoring: CRUD revenue split rule, audit trail | Admin |

### 4.2 Tab detail simulasi

1. **Pagu Anggaran**: pagu, tanggal pengajuan, nama pelanggan, sektor, lokasi, keterangan; bisa disimpan sebagai draft atau dihapus.
2. **Parameter Layanan**: menambah, mengubah, dan menghapus baris layanan (produk, bandwidth, SLA, durasi, komponen lain, harga custom, diskon %).
3. **Hasil Simulasi**: total tarif per layanan, perbandingan dengan pagu, 4 skenario (Standar, Efisien, Premium, Negosiasi), terapkan skenario, export CSV perbandingan skenario.
4. **Revenue Splitting**: pie chart dan nominal per unit.
5. **Dokumen**: Dokumen Penawaran, Berita Acara Split, Ringkasan Eksekutif; QR code verifikasi (dummy); blok tanda tangan; cetak/PDF via `window.print()`.
6. **Review Legal**: catatan review, tombol setujui/tolak, dan riwayat revisi.

### 4.3 Rumus perhitungan

```
Harga efektif   = (harga_custom ?? base_price) × (1 − diskon% / 100)
Tarif layanan   = harga efektif × bandwidth × durasi_kontrak × modifier_SLA
Total kontrak   = Σ tarif layanan
Nominal unit    = total kontrak × persentase unit / 100
```

| SLA | Modifier |
|---|---|
| 95% | 1,00 |
| 97% | 1,10 |
| 99% | 1,20 |

Persentase revenue split diambil dari rule berstatus `ACTIVE`. Jika tidak ada rule, dipakai default **Witel 40% · Regional 20% · DWS 25% · HQ 15%**.

**Contoh:** Metro Ethernet (Rp450.000/Mbps/bulan), 100 Mbps, 12 bulan, SLA 97%
→ 450.000 × 100 × 12 × 1,10 = **Rp594.000.000**
→ Witel Rp237.600.000 · Regional Rp118.800.000 · DWS Rp148.500.000 · HQ Rp89.100.000

### 4.4 Siklus status simulasi

```
Draft ──run──▶ Simulated ──kirim──▶ Menunggu Legal ──approve──▶ Disetujui ──finalisasi──▶ Final
  ▲                                     │
  └────────────── Revisi ◀───reject─────┘
Draft / Simulated / Revisi / Menunggu Legal / Disetujui ──batal──▶ Dibatalkan
```

### 4.5 API backend yang tersedia

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/login` | Login, mengembalikan JWT (berlaku 8 jam) |
| GET | `/api/users` | Daftar user |
| GET | `/api/products`, `/api/master/services` | Daftar produk |
| POST/PUT/DELETE | `/api/master/services[/:id]` | CRUD produk |
| GET/POST/PUT/DELETE | `/api/revenue-rules[/:id]` | CRUD aturan revenue split |
| GET/POST | `/api/simulations` | Daftar dan buat simulasi |
| GET/PUT | `/api/simulations/:id` | Detail dan simpan lengkap |
| PUT/DELETE | `/api/simulations/:id/draft` | Simpan dan hapus draft |
| POST | `/api/simulations/:id/submit` | Kirim ke Legal |
| POST | `/api/simulations/:id/review` | Approve/reject oleh Legal |
| POST | `/api/simulations/:id/finalize` | Finalisasi oleh Sales |
| POST | `/api/documents/generate` | Mencatat metadata dokumen |
| GET | `/api/audit-logs`, `/api/admin/summary` | Audit trail dan ringkasan admin |

### 4.6 Kesenjangan (gap) yang ditemukan di kode

Gap ini menjadi dasar user story roadmap di bagian 5.

| # | Gap | Dampak |
|---|---|---|
| G-1 | Perhitungan tarif dan revenue split dilakukan di **frontend**, lalu backend menyimpan angka apa adanya | Nilai kontrak bisa dimanipulasi dari browser |
| G-2 | Endpoint CRUD produk, revenue rule, `/users`, dan `/admin/summary` **tidak memeriksa peran** | Semua user yang login bisa mengubah master data |
| G-3 | Kode simulasi dibuat dari `Date.now()` (contoh `SIM-482913`), bukan berurutan `SIM-001` | Tidak sesuai spesifikasi |
| G-4 | Pembatalan simulasi, skenario, dan sebagian audit log **hanya disimpan di localStorage** | Data hilang atau tidak sinkron antar perangkat dan user |
| G-5 | `review` dan `finalize` di frontend **menelan error** lalu tetap mengubah status lokal | UI bisa menampilkan "Disetujui" padahal backend gagal |
| G-6 | Respons API tidak mengembalikan `custom_price`, `discount_percent`, `sektor`, `tanggal_pengajuan`, dan nama reviewer | Data hilang saat halaman di-refresh |
| G-7 | Penolakan oleh Legal tidak mewajibkan catatan revisi | Tidak sesuai spesifikasi |
| G-8 | Tidak ada session timeout karena tidak aktif (hanya JWT 8 jam) | Risiko keamanan di perangkat bersama |
| G-9 | `JWT_SECRET` punya nilai fallback hardcoded dan CORS terbuka untuk semua origin | Risiko keamanan |
| G-10 | Dokumen PDF dibuat lewat `window.print()`, dan QR code masih dummy | Dokumen tidak dapat diverifikasi |
| G-11 | Tabel `Customer` dan `TariffRule` ada di schema tetapi belum dipakai | Data pelanggan diketik ulang di setiap simulasi |
| G-12 | Tidak ada notifikasi di luar aplikasi | Legal dan Sales harus membuka aplikasi untuk tahu ada tugas |
| G-13 | Export hanya CSV | Pengguna bisnis lebih terbiasa dengan Excel |
| G-14 | Tidak ada validasi input di backend (angka negatif, SLA di luar 95/97/99, total persen ≠ 100) | Data tidak konsisten |

---

## 5. User Stories

### Bagian A: Fitur yang sudah ada (baseline regresi)

Story di bagian ini sudah terimplementasi. Acceptance criteria-nya dipakai sebagai **checklist uji regresi**.

#### US-001: Login berbasis peran
**Deskripsi:** Sebagai pengguna, saya ingin login dengan username dan password agar diarahkan ke dashboard sesuai peran saya.

**Acceptance Criteria:**
- [x] Login benar mengembalikan JWT dan mengarahkan Sales ke `/dashboard`, Legal ke `/legal`, Admin ke `/admin`
- [x] Login salah menampilkan "Username atau password salah"
- [x] Respons 401 dari API menghapus token dan mengembalikan pengguna ke login
- [x] Login tercatat di audit log

#### US-002: Membuat simulasi dan input pagu
**Deskripsi:** Sebagai Sales, saya ingin membuat simulasi baru dan mengisi pagu anggaran pelanggan agar perhitungan punya batas anggaran.

**Acceptance Criteria:**
- [x] Klik "Simulasi Baru" membuat simulasi berstatus Draft dan membuka halaman detail
- [x] Form pagu berisi pagu, tanggal pengajuan, nama pelanggan, sektor, lokasi, dan keterangan
- [x] Draft dapat disimpan dan dihapus selama belum disetujui Legal

#### US-003: Input parameter layanan dan simulasi tarif
**Deskripsi:** Sebagai Sales, saya ingin memasukkan satu atau lebih layanan lalu menjalankan simulasi agar tahu total nilai kontrak.

**Acceptance Criteria:**
- [x] Bisa menambah, mengubah, dan menghapus baris layanan
- [x] Tarif dihitung dengan rumus di bagian 4.3
- [x] Hasil menampilkan selisih terhadap pagu (sisa atau kelebihan)
- [x] Tersedia 4 skenario pembanding yang bisa diterapkan dan diekspor ke CSV

#### US-004: Revenue splitting otomatis
**Deskripsi:** Sebagai Sales, saya ingin melihat pembagian pendapatan ke 4 unit secara otomatis.

**Acceptance Criteria:**
- [x] Persentase diambil dari rule ACTIVE, atau default 40/20/25/15
- [x] Ditampilkan dalam pie chart dan tabel nominal

#### US-005: Generate dokumen
**Deskripsi:** Sebagai Sales, saya ingin mencetak dokumen penawaran dan berita acara split.

**Acceptance Criteria:**
- [x] Tersedia 3 jenis dokumen: Penawaran, Berita Acara Split, Ringkasan Eksekutif
- [x] Dokumen memuat header Telkom, kode simulasi, pagu, parameter, tarif, revenue split, tanda tangan, dan QR code
- [x] Pembuatan dokumen tercatat di tabel `Document` dan audit log

#### US-006: Review oleh Legal
**Deskripsi:** Sebagai Legal, saya ingin menyetujui atau menolak simulasi dengan catatan.

**Acceptance Criteria:**
- [x] Antrian review menampilkan simulasi berstatus Menunggu Legal
- [x] Approve mengubah status menjadi Disetujui, reject menjadi Revisi
- [x] Riwayat revisi tersimpan dan ditampilkan

#### US-007: Finalisasi, arsip, dan laporan
**Deskripsi:** Sebagai Sales, saya ingin memfinalisasi simulasi yang disetujui dan melihat arsip serta laporan.

**Acceptance Criteria:**
- [x] Hanya Sales pemilik yang dapat memfinalisasi simulasi berstatus Disetujui
- [x] Halaman `/finals` menampilkan arsip final dengan filter, export CSV, dan cetak
- [x] Halaman `/reports` menampilkan nilai pipeline, approval rate, dan rata-rata waktu review

#### US-008: Admin rule revenue split dan audit trail
**Deskripsi:** Sebagai Admin, saya ingin mengatur persentase revenue split dan memantau aktivitas.

**Acceptance Criteria:**
- [x] CRUD rule revenue split di `/admin`
- [x] Ringkasan total simulasi, produk, dan antrian review
- [x] Menampilkan 50 audit log terbaru

---

### Bagian B: Roadmap Fase 1, Penyempurnaan Backend (Prioritas Tinggi)

#### US-101: Perhitungan tarif dan revenue split di backend
**Deskripsi:** Sebagai pemilik sistem, saya ingin backend menghitung ulang tarif dan revenue split agar nilai kontrak tidak bisa dimanipulasi dari browser. *(Menutup G-1)*

**Acceptance Criteria:**
- [ ] Tambah endpoint `POST /api/simulations/:id/calculate` yang menghitung tarif per layanan dan revenue split dengan rumus di 4.3, berdasarkan `base_price` dari database dan rule ACTIVE
- [ ] `PUT /api/simulations/:id` mengabaikan `tarif_total` dan `revenue_splitting` dari request dan menghitung ulang di server
- [ ] Hasil server sama dengan contoh di 4.3 (Rp594.000.000 untuk contoh Metro Ethernet)
- [ ] Rumus dipindah ke modul terpisah (misalnya `backend/services/tariff.js`) dan diberi unit test
- [ ] Frontend menampilkan hasil dari respons server

#### US-102: Otorisasi per peran di semua endpoint
**Deskripsi:** Sebagai Admin, saya ingin hanya peran yang berhak yang dapat mengubah master data. *(Menutup G-2)*

**Acceptance Criteria:**
- [ ] Ada middleware `requireRole(...roles)`
- [ ] CRUD revenue rule, `/api/users`, dan `/api/admin/summary` hanya untuk ADMIN
- [ ] CRUD produk hanya untuk ADMIN dan SALES (sesuai keputusan di Open Questions)
- [ ] `/api/simulations` untuk Sales hanya mengembalikan simulasi miliknya; Legal dan Admin melihat semua
- [ ] Akses tanpa hak mengembalikan `403` dengan pesan berbahasa Indonesia
- [ ] Menu frontend disembunyikan sesuai peran

#### US-103: Kode simulasi berurutan
**Deskripsi:** Sebagai Sales, saya ingin kode simulasi berurutan (`SIM-001`, `SIM-002`, …) agar mudah dirujuk. *(Menutup G-3)*

**Acceptance Criteria:**
- [ ] Kode dibuat dari nomor urut terakhir + 1 di dalam transaksi database
- [ ] Format 3 digit dengan padding nol, dan otomatis melebar setelah `SIM-999` (`SIM-1000`)
- [ ] Dua request bersamaan tidak menghasilkan kode yang sama (unique constraint + retry)
- [ ] Data lama tetap valid (tidak ada migrasi kode lama)

#### US-104: Semua aksi status tersimpan di backend
**Deskripsi:** Sebagai pengguna, saya ingin semua perubahan status tersimpan di server agar sama di semua perangkat. *(Menutup G-4, G-5)*

**Acceptance Criteria:**
- [ ] Tambah endpoint `POST /api/simulations/:id/cancel` dengan field `notes` wajib diisi; hanya Sales pemilik
- [ ] Penerapan skenario disimpan ke backend
- [ ] Semua audit log ditulis oleh backend; frontend tidak lagi menulis audit log ke localStorage
- [ ] `legalReview` dan `finalizeSimulation` di frontend **tidak** mengubah state lokal jika API gagal, dan menampilkan pesan error
- [ ] localStorage hanya menyimpan token dan profil user, bukan data simulasi

#### US-105: Respons API lengkap
**Deskripsi:** Sebagai Sales, saya ingin semua data yang saya isi tetap ada setelah halaman di-refresh. *(Menutup G-6)*

**Acceptance Criteria:**
- [ ] Tambah kolom `sektor` dan `tanggalPengajuan` ke model `Simulation` (migrasi Prisma)
- [ ] Respons simulasi menyertakan `custom_price`, `discount_percent`, `sektor`, `tanggal_pengajuan`, dan `reviewer_name` (nama, bukan ID)
- [ ] Uji manual: isi semua field, refresh, lalu semua nilai tetap tampil

#### US-106: Validasi input di backend
**Deskripsi:** Sebagai pemilik sistem, saya ingin input yang tidak valid ditolak server. *(Menutup G-7, G-14)*

**Acceptance Criteria:**
- [ ] Validasi memakai library skema (misalnya Zod) untuk semua body POST/PUT
- [ ] Pagu > 0; bandwidth bilangan bulat ≥ 1; SLA ∈ {95, 97, 99}; durasi 1–60 bulan; diskon 0–100; harga ≥ 0
- [ ] Total persentase revenue rule harus tepat 100
- [ ] Reject oleh Legal wajib menyertakan `notes` minimal 10 karakter
- [ ] Error validasi mengembalikan `400` berisi daftar field yang salah
- [ ] Frontend menampilkan pesan error di samping field terkait

#### US-107: Session timeout dan hardening keamanan
**Deskripsi:** Sebagai pemilik sistem, saya ingin sesi berakhir otomatis jika tidak aktif. *(Menutup G-8, G-9)*

**Acceptance Criteria:**
- [ ] Logout otomatis setelah 30 menit tanpa aktivitas, dengan peringatan 2 menit sebelumnya
- [ ] Server gagal start jika `JWT_SECRET` tidak di-set (hapus fallback hardcoded)
- [ ] CORS hanya mengizinkan origin dari env `CORS_ORIGIN`
- [ ] Endpoint `/api/login` dibatasi 5 percobaan gagal per 15 menit per IP
- [ ] Seed akun demo hanya berjalan jika `NODE_ENV !== 'production'`

#### US-108: Master data pelanggan
**Deskripsi:** Sebagai Sales, saya ingin memilih pelanggan dari daftar agar tidak mengetik ulang data. *(Menutup G-11)*

**Acceptance Criteria:**
- [ ] CRUD `/api/customers` (Sales dan Admin)
- [ ] Form pagu menyediakan dropdown pencarian pelanggan yang mengisi nama, sektor, dan lokasi otomatis
- [ ] Simulasi menyimpan relasi `customerId`
- [ ] Tetap bisa input pelanggan baru langsung dari form

---

### Bagian C: Roadmap Fase 2, Fitur Baru untuk Pengguna

#### US-201: Notifikasi email
**Deskripsi:** Sebagai Legal, saya ingin menerima email saat ada simulasi baru untuk direview; sebagai Sales, saya ingin menerima email saat simulasi saya disetujui atau ditolak. *(Menutup G-12)*

**Acceptance Criteria:**
- [ ] Email dikirim saat event: `submit` (ke semua Legal), `approve` dan `reject` (ke Sales pemilik), `cancel` (ke Legal jika simulasi sudah pernah dikirim)
- [ ] Isi email: kode simulasi, nama pelanggan, total kontrak, catatan Legal (jika ada), dan link ke `/simulations/:id`
- [ ] Konfigurasi SMTP lewat env (`SMTP_HOST`, `SMTP_USER`, dan seterusnya); bisa dimatikan dengan `EMAIL_ENABLED=false`
- [ ] Kegagalan kirim email **tidak** menggagalkan aksi utama, tetapi dicatat di log
- [ ] Development memakai Mailtrap/Ethereal atau logging ke console

#### US-202: Export Excel
**Deskripsi:** Sebagai Sales atau pimpinan, saya ingin mengunduh data dalam format Excel (.xlsx). *(Menutup G-13)*

**Acceptance Criteria:**
- [ ] Tombol "Unduh Excel" di `/finals`, `/reports`, dan tab Hasil Simulasi, di samping tombol CSV yang sudah ada
- [ ] File berisi sheet: Ringkasan, Parameter Layanan, Revenue Split
- [ ] Angka rupiah diformat sebagai angka (bukan teks), dan header ditebalkan
- [ ] Nama file: `<Jenis>_<Periode/Kode>_<YYYY-MM-DD>.xlsx`
- [ ] Verifikasi file terbuka benar di Microsoft Excel dan Google Sheets

#### US-203: Laporan eksekutif lanjutan
**Deskripsi:** Sebagai pimpinan Witel, saya ingin melihat tren dan kinerja per periode agar dapat mengambil keputusan.

**Acceptance Criteria:**
- [ ] Filter periode: bulan, kuartal, tahun, dan rentang custom
- [ ] Grafik tren nilai kontrak per bulan (line chart)
- [ ] Top 5 produk berdasarkan nilai kontrak
- [ ] Kinerja per Sales: jumlah simulasi, nilai final, dan approval rate
- [ ] Distribusi per sektor pelanggan
- [ ] Data dihitung oleh endpoint `GET /api/reports/executive?from=&to=`
- [ ] Export ke Excel (memakai US-202)
- [ ] Laporan dapat diakses Admin (dan peran Manajer jika ditambahkan nanti)

#### US-204: PDF asli dengan QR verifikasi
**Deskripsi:** Sebagai pelanggan atau pihak ketiga, saya ingin memindai QR di dokumen untuk memastikan dokumen asli. *(Menutup G-10)*

**Acceptance Criteria:**
- [ ] PDF dibuat di server (misalnya Puppeteer atau pdfmake) dan disimpan sesuai `filePath` di tabel `Document`
- [ ] QR berisi URL `/verify/<token>` dengan token acak yang unik per dokumen
- [ ] Halaman publik `/verify/:token` menampilkan kode simulasi, status, tanggal final, dan nilai kontrak tanpa perlu login
- [ ] Dokumen berstatus Final diberi watermark "FINAL"; selain itu diberi watermark "DRAFT"

#### US-205: Notifikasi in-app tersinkron server
**Deskripsi:** Sebagai pengguna, saya ingin lonceng notifikasi menunjukkan data yang sama di semua perangkat.

**Acceptance Criteria:**
- [ ] Tabel `Notification` (userId, simulationId, type, isRead, createdAt)
- [ ] `GET /api/notifications` dan `POST /api/notifications/:id/read`
- [ ] Notifikasi dibuat pada event yang sama dengan US-201
- [ ] Badge jumlah belum dibaca di header diperbarui setiap 60 detik (polling)

---

## 6. Functional Requirements

### Autentikasi & otorisasi
- **FR-1:** Sistem harus mengautentikasi pengguna dengan username dan password (bcrypt) dan menerbitkan JWT.
- **FR-2:** Sistem harus mengarahkan pengguna ke dashboard sesuai peran setelah login.
- **FR-3:** Setiap endpoint harus memeriksa peran pengguna sesuai matriks di bagian 3. *(roadmap)*
- **FR-4:** Sistem harus logout otomatis setelah 30 menit tidak aktif. *(roadmap)*

### Simulasi
- **FR-5:** Sistem harus membuat kode simulasi unik berurutan `SIM-001`, `SIM-002`, dan seterusnya. *(roadmap)*
- **FR-6:** Sales harus dapat menyimpan pagu, menambah beberapa layanan, dan menjalankan simulasi berkali-kali.
- **FR-7:** Sistem harus menghitung tarif dengan rumus `harga efektif × bandwidth × durasi × modifier SLA`.
- **FR-8:** Sistem harus menghitung revenue split dari rule ACTIVE, dengan total persentase tepat 100%.
- **FR-9:** Perhitungan final harus dilakukan dan disimpan oleh backend. *(roadmap)*
- **FR-10:** Sistem harus menandai apakah total kontrak melebihi pagu.
- **FR-11:** Sistem harus menyediakan 4 skenario pembanding (Standar, Efisien, Premium, Negosiasi).

### Alur persetujuan
- **FR-12:** Sales hanya dapat mengirim ke Legal jika pagu, minimal satu layanan, dan hasil simulasi sudah lengkap.
- **FR-13:** Legal hanya dapat mereview simulasi berstatus Menunggu Legal.
- **FR-14:** Penolakan wajib disertai catatan revisi. *(roadmap)*
- **FR-15:** Hanya Sales pemilik yang dapat memfinalisasi simulasi berstatus Disetujui.
- **FR-16:** Sales dapat membatalkan simulasi dengan catatan, dan pembatalan tersimpan di server. *(roadmap)*
- **FR-17:** Setiap transisi status harus tercatat di audit log oleh backend.

### Dokumen & laporan
- **FR-18:** Sistem harus menghasilkan 3 jenis dokumen: Penawaran, Berita Acara Split, Ringkasan Eksekutif.
- **FR-19:** Dokumen harus memuat QR code yang dapat diverifikasi secara publik. *(roadmap)*
- **FR-20:** Sistem harus menyediakan export CSV, dan export Excel *(roadmap)*, untuk arsip final, laporan, dan skenario.
- **FR-21:** Laporan eksekutif harus dapat difilter per periode. *(roadmap)*

### Notifikasi
- **FR-22:** Sistem harus mengirim email dan notifikasi in-app pada event submit, approve, reject, dan cancel. *(roadmap)*

### Master data
- **FR-23:** Admin dapat mengelola rule revenue split; hanya satu rule berstatus ACTIVE dalam satu waktu.
- **FR-24:** Katalog produk minimal 20 item dengan nama, kategori, harga dasar per Mbps per bulan, dan deskripsi.
- **FR-25:** Sistem menyediakan master data pelanggan. *(roadmap)*

---

## 7. Non-Goals (Di Luar Cakupan)

- Integrasi dengan sistem internal Telkom yang sebenarnya (billing, CRM, SSO/LDAP).
- Tanda tangan digital tersertifikasi (PSrE/BSrE); tanda tangan di dokumen bersifat representasi visual.
- Approval bertingkat lebih dari satu level Legal (misalnya Manajer → GM).
- Aplikasi mobile native.
- Multi-Witel atau multi-regional (sistem khusus Witel Sulbagsel).
- Perhitungan pajak (PPN) dan biaya instalasi otomatis.
- Real-time push (WebSocket); notifikasi in-app memakai polling.
- Harga produk riil Telkom; semua harga adalah data dummy.

---

## 8. Design Considerations

- Pertahankan identitas visual yang ada: merah Telkom `#CC0000` dan navy `#1E3A5F`.
- Pakai ulang komponen yang sudah ada: `Layout`, tab simulasi di `src/app/components/simulation/`, komponen `src/app/components/ui/` (shadcn/Radix), dan grafik Recharts.
- Badge warna status mengikuti `STATUS_COLORS` di `src/app/data/mockData.ts`.
- Semua teks UI dan pesan error dalam Bahasa Indonesia.
- Format mata uang memakai `Intl.NumberFormat('id-ID', { currency: 'IDR' })`.
- Layout responsif: sidebar menjadi drawer di layar < 1024px (sudah ada).

---

## 9. Technical Considerations

- **Database:** saat ini SQLite (`backend/prisma/dev.db`). Untuk production disarankan PostgreSQL. Prisma memudahkan migrasi cukup dengan mengganti `provider`.
- **Struktur backend:** `server.js` (±780 baris) sebaiknya dipecah menjadi `routes/`, `controllers/`, `services/`, `middlewares/`, dan `validators/` sesuai spesifikasi awal (MVC + service layer).
- **Status ganda:** enum `SimulationStatus` berisi nilai Inggris dan Indonesia (`APPROVED`/`DISETUJUI`, dan lainnya). Sebaiknya distandarkan ke satu set nilai dengan migrasi data.
- **State frontend:** `AppContext` saat ini menjadi fallback offline melalui localStorage. Setelah US-104, ubah menjadi cache dari respons API saja.
- **API base URL:** `src/app/lib/api.ts` hardcoded `http://localhost:4000/api`. Pindahkan ke `import.meta.env.VITE_API_URL`.
- **Library tambahan yang disarankan:** `zod` (validasi), `express-rate-limit`, `nodemailer` (email), `exceljs` (Excel), `puppeteer` atau `pdfmake` (PDF), dan `qrcode` (QR).
- **Testing:** belum ada test. Minimal unit test untuk rumus tarif dan revenue split, serta integration test untuk alur status.
- **Secret:** file `backend/.env` jangan di-commit; sediakan `backend/.env.example`.

---

## 10. Success Metrics

| Metrik | Target |
|---|---|
| Waktu menyusun satu simulasi sampai dikirim ke Legal | < 30 menit |
| Waktu rata-rata review Legal | < 1 hari kerja |
| Selisih hitungan sistem vs perhitungan manual | 0 rupiah |
| Simulasi yang data-nya hilang setelah refresh | 0 |
| Endpoint yang dapat diakses peran yang tidak berhak | 0 |
| Cakupan unit test modul perhitungan | ≥ 90% |
| Persentase simulasi Final yang punya dokumen PDF terverifikasi | 100% |
| Kepuasan pengguna (survei Sales dan Legal, skala 1–5) | ≥ 4 |

---

## 11. Prioritas & Urutan Pengerjaan

| Fase | Story | Alasan |
|---|---|---|
| 1a | US-102, US-106, US-107 | Keamanan dan integritas data paling kritis |
| 1b | US-101, US-104, US-105 | Backend menjadi sumber kebenaran |
| 1c | US-103, US-108 | Kepatuhan pada spesifikasi dan kenyamanan input |
| 2a | US-201, US-205 | Mempercepat alur Sales ↔ Legal |
| 2b | US-202, US-203 | Kebutuhan pelaporan pimpinan |
| 2c | US-204 | Bergantung pada dokumen yang tersimpan di server |

---

## 12. Open Questions

1. Apakah Sales boleh menambah/mengubah produk di katalog, atau hanya Admin? (Saat ini Sales bisa.)
2. Apakah perlu peran baru **Manajer Witel** untuk tanda tangan "Disetujui oleh" dan akses laporan eksekutif?
3. Apakah simulasi yang melebihi pagu boleh tetap dikirim ke Legal, atau harus diblokir?
4. Berapa lama session timeout yang diinginkan (15, 30, atau 60 menit)?
5. Apakah rule revenue split boleh berbeda per kategori produk, atau hanya satu rule global?
6. Apakah simulasi yang sudah Final boleh dibatalkan (misalnya pelanggan batal kontrak)?
7. Layanan email apa yang akan dipakai (SMTP kantor, Gmail, SendGrid)?
8. Apakah PRD ini juga akan dilampirkan di dokumen skripsi? Jika ya, perlu menyesuaikan format penomoran sesuai pedoman kampus.
