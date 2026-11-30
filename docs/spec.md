# Spesifikasi: Kartar Monthly (React + Supabase)

Aplikasi manajemen pertemuan rutin bulanan untuk **satu organisasi** (single-tenant). Bahasa Indonesia, format Rupiah, tanggal Indonesia, WIB. Mobile-first, ada dark mode.

## 1. Pengguna & Akses
| Jabatan | Akses |
|---|---|
| Ketua, Sekretaris, Bendahara | **Admin**: kelola semua data |
| Anggota | Login, **read-only**, hanya melihat data miliknya sendiri (+ info umum: pertemuan, notulen, acara) |

- Daftar jabatan **tetap 4**.
- Login **username + password**. Username dipetakan ke email sintetis `username@kartar.local`.
- Admin membuat / reset akun lewat **Supabase Edge Function** (`admin-users`, pakai service role key).
- Anggota bisa ganti password sendiri.
- Anggota **nonaktif**: tidak bisa login (ban di Auth), tidak muncul di daftar hadir baru, tagihan berhenti sejak tanggal nonaktif; riwayat tetap ada.
- Admin pertama (Ketua) dibuat lewat **seed script**.

## 2. Data Anggota
Nama, username, No. HP/WA, jenis kelamin, jabatan, status aktif/nonaktif (+ tanggal nonaktif).

## 3. Pertemuan & Daftar Hadir
- Admin buat pertemuan manual: tanggal, tempat/tuan rumah, agenda (boleh >1 per bulan).
- Kehadiran: **Hadir / Tidak Hadir** per anggota aktif.
- Tamu dicatat dengan nama saja.
- Rekap kehadiran per anggota (jumlah & %) dengan filter periode/tahun.

## 4. Hasil Pertemuan
- Per pertemuan: **1 notulen (rich text)** + daftar **Catatan Penting** (poin-poin).
- Tanpa lampiran.
- **Acara Penting**: tabel tersendiri (judul, tanggal, lokasi, keterangan, opsional `meeting_id` asal). Tampil sebagai "Acara Mendatang" di Dashboard.

## 5. Iuran
- **Kategori** (setup admin): nama, tipe periode `bulanan | tahunan | sekali | sukarela`, nominal (null untuk sukarela), tanggal mulai, aktif.
- **Peserta kategori**: admin memilih anggota yang wajib; tiap peserta punya `tanggal_mulai` (default saat ditambahkan, bisa diedit) — tagihan tidak mundur ke awal kategori.
- **Tagihan dihitung otomatis** (tidak disimpan) per periode dari `tanggal_mulai` peserta s/d sekarang (atau tanggal nonaktif).
- **Pembayaran**: per anggota × kategori × periode; bisa **rapel** (pilih beberapa periode → 1 baris per periode). Dicatat tanggal bayar, nominal, periode, admin penginput. Tidak terikat pertemuan. Tanpa cicilan.
- Sukarela: catat nominal bebas, tanpa tagihan.
- Tampilan: **matriks anggota × bulan** (lunas/belum) + total tunggakan.
- Belum ada buku kas/pengeluaran (bisa ditambah nanti).

## 6. Tabungan Pribadi (tidak wajib)
- **Hanya setoran**, nominal bebas, kapan saja; siapa pun yang pernah setor otomatis punya saldo.
- **Pencairan massal**: mencatat jumlah yang dicairkan per anggota (riwayat), saldo semua anggota jadi 0. Tanpa periode formal.

## 7. Dashboard & Fitur Lain
- Dashboard: acara mendatang, pertemuan terakhir, total iuran bulan ini, total tunggakan, total tabungan. (Versi anggota: tunggakan & saldo tabungan miliknya.)
- Dark mode. Halaman Pengaturan (nama organisasi).
- Di luar cakupan v1: export, WhatsApp, PWA, lampiran, pengeluaran kas.

## 8. Stack
Vite + React + TypeScript, Tailwind + shadcn/ui, TanStack Query, React Router, Supabase JS. **Supabase lokal** (CLI + Docker): migrations SQL, RLS, seed, Edge Function.

## 9. Model Data (draf)
```mermaid
erDiagram
  members ||--o{ attendance : ""
  meetings ||--o{ attendance : ""
  meetings ||--o{ meeting_guests : ""
  meetings ||--o{ meeting_notes : ""
  meetings |o--o{ events : ""
  dues_categories ||--o{ dues_participants : ""
  members ||--o{ dues_participants : ""
  dues_categories ||--o{ dues_payments : ""
  members ||--o{ dues_payments : ""
  members ||--o{ savings_deposits : ""
  savings_withdrawals ||--o{ savings_withdrawal_items : ""
  members ||--o{ savings_withdrawal_items : ""
```
- `members` (id, auth_user_id, username, full_name, phone, gender, position, is_active, inactive_at)
- `meetings` (id, date, location, agenda, minutes_html)
- `attendance` (meeting_id, member_id, present bool)
- `meeting_guests` (meeting_id, name)
- `meeting_notes` (meeting_id, content, sort_order)
- `events` (title, date, location, description, meeting_id?)
- `dues_categories` (name, period_type, amount, start_date, is_active)
- `dues_participants` (category_id, member_id, start_date)
- `dues_payments` (category_id, member_id, period_key e.g. `2026-11` / `2026` / `once`, amount, paid_at, recorded_by) — unique (category, member, period_key) kecuali sukarela
- `savings_deposits` (member_id, amount, date, note, recorded_by, withdrawal_id?)
- `savings_withdrawals` (date, note, recorded_by) + `savings_withdrawal_items` (member_id, amount)
- `settings` (org_name)

Saldo tabungan = SUM setoran yang belum terkait pencairan (`withdrawal_id IS NULL`).
RLS: helper `is_admin()` (jabatan ≠ Anggota & aktif); anggota hanya `SELECT` baris miliknya pada tabel iuran/tabungan/kehadiran.
