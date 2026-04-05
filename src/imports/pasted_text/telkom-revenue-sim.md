Title: Full-Stack Web Application – Sistem Simulasi Tarif & Automated Revenue Splitting Pre-Sales Telkom Witel Sulbagsel

Buatkan saya sistem aplikasi web lengkap (backend + frontend + database) sesuai spesifikasi berikut. Gunakan teknologi modern (pilihan Anda, misalnya React + Node.js/Express + PostgreSQL), tetapi pastikan seluruh fitur dapat dijalankan secara lokal.

====================================================

1. USER & ROLE SYSTEM

====================================================

Sistem memiliki dua jenis user:

Account Sales
– Membuat simulasi baru
– Input pagu anggaran
– Input parameter layanan
– Menjalankan simulasi tarif
– Menghitung revenue splitting
– Melihat dashboard
– Generate dokumen (PDF)
– Mengirim ke Legal untuk review
Account Legal
– Menerima draft simulasi dari Sales
– Review dokumen
– Approve atau reject
– Jika reject, harus memberi catatan revisi

====================================================

2. LOGIN SYSTEM

====================================================

Buat modul autentikasi lengkap:

– Halaman login
– JWT token
– Password hashing
– Session timeout
– Middleware untuk role-based access control
– Dummy akun default:

Sales:    sales01 / Password123  
Legal:    legal01 / Password123  

====================================================

3. FITUR UTAMA – SESUAI DIAGRAM FLOW

====================================================

Implementasikan alur proses secara identik dengan diagram flow berikut:

Mulai
Input pagu anggaran
Input parameter layanan
Simulasi tarif
Hitung revenue splitting
Tampilkan dashboard
Generate dokumen (PDF)
Review tim legal
Legal memilih:
– Setuju → Finalisasi dokumen
– Tidak setuju → Kembali ke Sales (Revisi Parameter Layanan)
Finalisasi dokumen
Selesai

Semua langkah harus dibuat benar-benar ada di UI serta backend.

====================================================

4. SISTEM MULTI-SIMULASI (TAB SIM-001, SIM-002, …)

====================================================

Setiap kali Sales membuat simulasi baru, otomatis buat:

– Kode simulasi auto-increment dengan format:
SIM-001, SIM-002, SIM-003, ...

– Halaman atau tab baru untuk setiap simulasi
– Simulasi harus bisa dijalankan berkali-kali
– Status simulasi:
“Draft”, “Menunggu Legal”, “Revisi”, “Disetujui”, “Final”

====================================================

5. DATABASE STRUCTURE (Dummy but complete)

====================================================

Buat database dummy tetapi lengkap dan realistis.

Tabel minimal:

a. users

(id, username, password_hash, role)

b. simulations

(id, sim_code, sales_id, status, created_at, updated_at)

c. budget_input

(id, simulation_id, pagu_anggaran, tahun_pengajuan)

d. service_parameters

(id, simulation_id, product_id, bandwidth, sla, durasi_kontrak, nilai_kontrak, komponen_layanan_lain)

e. products

Masukkan dummy product Telkom minimal 20 item, misalnya:

– Metro Ethernet
– VPN IP
– Astinet
– IndiHome Biz
– Dedicated Internet
– VSAT
– CloudX
– DRC
– CDN
– Wifi Managed Service
– Colocation
– L2/L3 Access
– SIP Trunk
– OTT Partnership
– IoT Telkom
... (buat total minimal 20 item)

Field minimal:
(id, product_name, category, base_price, description)

f. revenue_splitting

(id, simulation_id, percentage_witel, percentage_regional, percentage_dws, percentage_hq_total, nominal_witel, nominal_regional, nominal_dws, nominal_hq)

g. legal_review

(id, simulation_id, reviewer_id, notes, status, reviewed_at)

====================================================

6. SIMULASI TARIF

====================================================

Buat algoritma sederhana namun logis:

Tarif sebelum split = base_price × bandwidth × durasi_kontrak × modifier_SLA

modifier_SLA contoh:
– SLA 95% → 1.00
– SLA 97% → 1.10
– SLA 99% → 1.20

====================================================

7. REVENUE SPLITTING

====================================================

Gunakan rumus dummy tetapi realistis, misalnya:

– Witel: 40%
– Regional: 20%
– DWS: 25%
– Divisi HQ: 15%

Seluruh nilai splitting harus ditampilkan di dashboard.

====================================================

8. DASHBOARD

====================================================

Dashboard menampilkan:

– Grafik (bar/pie) nilai total kontrak
– Grafik revenue splitting
– Tabel parameter layanan
– Status simulasi
– Tombol generate PDF
– Tombol kirim ke Legal
– Tombol revisi

Gunakan library chart (Chart.js / Recharts).

====================================================

9. GENERATE PDF

====================================================

PDF berisi:

– Header Telkom (dummy)
– Kode simulasi
– Detail pagu anggaran
– Parameter layanan lengkap
– Perhitungan tarif
– Hasil revenue splitting
– Tanda tangan: Sales, Legal
– QR Code untuk verifikasi (dummy)

====================================================

10. DATA DUMMY WAJIB LENGKAP

====================================================

Isi database awal dengan:

– 2 akun user
– 20+ produk Telkom lengkap dengan harga
– 3 contoh simulasi awal: SIM-001, SIM-002, SIM-003
– Masing-masing dengan parameter layanan, splitting, dan legal notes dummy

====================================================

11. OUTPUT YANG HARUS DIHASILKAN

====================================================

AI harus menghasilkan:

Struktur folder proyek
Skema database
Model & controller backend
Endpoint API lengkap
Middleware autentikasi & guard role
Frontend page:
– Login
– Dashboard Sales
– Dashboard Legal
– Page simulasi (multi-tab)
– Form pagu anggaran
– Form parameter layanan
– Hasil simulasi tarif
– Revenue splitting
– Review Legal
Template PDF
Dummy data lengkap
Instruksi setup & instalasi (npm install, run migration, seeding, run server)

====================================================

12. KONSTRUKSI KODE

====================================================

Bangun aplikasi secara modular, bersih, rapi, dan terdokumentasi.
Gunakan best practice: MVC, dependency injection, service layer, DTO, validasi input, dan error handling.

====================================================