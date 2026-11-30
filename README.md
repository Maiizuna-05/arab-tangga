# ArabTangga — Website Pembelajaran Bahasa Arab

ArabTangga adalah website belajar Bahasa Arab berbasis permainan ular tangga, dibuat dengan React + Vite. Website dapat dipublikasikan di GitHub dan Netlify. Supabase diperlukan untuk login dan penyimpanan progres antarperangkat.

## Fitur
- 10 topik materi Bahasa Arab dengan kosakata berharakat, arti, penjelasan, contoh kalimat, dan text-to-speech browser.
- Bank soal yang diperluas otomatis dari kosakata tiap materi (lebih dari 250 soal, tergantung jumlah kosakata pada data), selain soal konsep yang ditulis khusus. Setiap soal kosakata mempunyai empat opsi dan pembahasan.
- Permainan ular tangga 100 kotak, dadu, ilustrasi ular dan tangga, topik soal yang bisa dipilih, mode satu pemain dan dua pemain bergantian.
- Kartu kosakata interaktif untuk setiap materi.
- Kuis yang dapat difilter berdasarkan materi, skor dan progres lokal.
- Papan peringkat online melalui Netlify Functions + Netlify Blobs.
- Dashboard progres lokal, aktivitas terbaru, rekap per materi, dan ekspor CSV.
- Akun siswa wajib melalui Supabase Auth; progres tersimpan ke database Supabase. Akun guru dapat melihat ringkasan progres siswa setelah peran guru diatur oleh administrator.
- Desain responsif untuk desktop dan ponsel.

## A. Jalankan di komputer
1. Instal Node.js versi LTS dari https://nodejs.org/.
2. Ekstrak ZIP dan buka terminal pada folder proyek `arab_tangga`.
3. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
4. Buka URL lokal yang ditampilkan Vite (biasanya `http://localhost:5173`).

Untuk mengetes Netlify Functions di komputer:
```bash
npm install -g netlify-cli
netlify dev
```

## B. Unggah repository ke GitHub
1. Masuk ke https://github.com/ dan buat repository bernama `arab-tangga`.
2. Unggah seluruh ISI folder proyek (jangan ZIP saja). Pastikan `package.json`, `netlify.toml`, `public/`, `netlify/`, dan `supabase/` berada di root repository.
3. Commit perubahan. Repository boleh Public atau Private. Jangan unggah file `.env` yang berisi konfigurasi rahasia.

Alternatif dengan Git:
```bash
git init
git add .
git commit -m "Buat website ArabTangga"
git branch -M main
git remote add origin https://github.com/USERNAME/arab-tangga.git
git push -u origin main
```
Ganti `USERNAME` dengan nama akun GitHub.

## C. Deploy ke Netlify
1. Buka https://app.netlify.com/ lalu pilih **Add new project / Import an existing project**.
2. Hubungkan GitHub dan pilih repository `arab-tangga`.
3. Build command: `npm run build`; publish directory: `dist`. Konfigurasi Functions sudah ditetapkan di `netlify.toml`.
4. Klik **Deploy** dan tunggu build selesai.
5. Buka URL `.netlify.app` yang disediakan Netlify. Untuk proyek yang sudah terhubung ke GitHub, gunakan proyek Netlify yang sama.
6. Jika siswa akan masuk melalui tautan, periksa pengaturan perlindungan pengunjung pada proyek. Pengaturan **Team protection** mensyaratkan akun Netlify yang diundang. Uji akses dari jendela privat sebelum membagikan tautan.

Setiap kali mengubah kode dan melakukan commit ke GitHub, Netlify akan membangun ulang website secara otomatis jika repository terhubung.

## D. Mengaktifkan akun siswa/guru dan database online
Akun online memerlukan proyek Supabase. Halaman belajar terbuka setelah pengguna masuk dan progres akun berhasil dimuat. Progres tamu dari browser versi lama tidak ditambahkan ke akun.

1. Buat proyek di https://supabase.com/.
2. Di proyek Supabase, buka **SQL Editor → New query**.
3. Salin seluruh isi `supabase/schema.sql`, jalankan, dan pastikan tidak ada error.
4. Buka **Project Settings → API** (atau bagian Connect), salin Project URL dan anon/public key.
5. Untuk uji lokal, buat file `.env` di root berdasarkan `.env.example`:
   ```env
   VITE_SUPABASE_URL=https://PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=ANON_PUBLIC_KEY
   ```
6. Restart server `npm run dev` setelah mengubah `.env`.
7. Untuk arab-tangga.pages.dev, buka **Cloudflare → Workers & Pages → arab-tangga → Settings → Variables and Secrets**. Tambahkan kedua variabel ke environment Production. Pastikan perintah build adalah `npm run build` dan direktori output adalah `dist`, lalu deploy ulang. Di Supabase **Authentication → URL Configuration**, tetapkan Site URL ke `https://arab-tangga.pages.dev` agar tautan konfirmasi kembali ke website.
8. Buka menu **Akun** di website, lalu daftar sebagai siswa atau masuk. Jika Supabase mengharuskan konfirmasi email, buka email konfirmasi terlebih dahulu.
9. Untuk menjadikan akun sebagai guru, daftar akun dengan email guru, lalu administrator membuka SQL Editor dan menjalankan query berikut dengan email yang sesuai:
   ```sql
   update public.profiles
   set role = 'teacher'
   where id = (select id from auth.users where email = 'guru@sekolah.sch.id');
   ```
   Keluar dan masuk kembali agar peran baru terbaca. Jangan membuka hak pengubahan peran kepada pendaftaran publik.

**Keamanan:** gunakan hanya Project URL dan anon/public key pada frontend. Jangan pernah memasukkan Supabase `service_role` key ke file `.env` frontend, repository publik, atau variabel yang diawali `VITE_`. Kebijakan RLS di `schema.sql` membatasi siswa pada progres miliknya dan mengizinkan guru membaca progres siswa.

### Pembaruan kelas dan ilustrasi untuk proyek yang sudah aktif
1. Jalankan hanya `supabase/classrooms.sql` di SQL Editor Supabase. Skrip ini mengganti akses rekap seluruh siswa dengan rekap berdasarkan keanggotaan kelas. Untuk proyek baru, jalankan `supabase/schema.sql` dahulu, lalu `supabase/classrooms.sql`.
2. Unggah `main.jsx`, `Classrooms.jsx`, `LearningArt.jsx`, `styles.css`, `README.md`, dan folder `supabase` dari paket pembaruan ke root repositori GitHub. Pastikan SQL baru tersimpan dengan path `supabase/classrooms.sql`.
3. Setelah Cloudflare selesai deploy, guru membuka **Progres belajar → Rekap siswa per kelas**, membuat kelas, dan membagikan kode. Siswa membuka **Progres belajar → Kelas saya**, lalu memasukkan kode.
4. Keanggotaan baru dibuat saat siswa memasukkan kode. Nama kelas bebas yang diisi saat daftar hanya informasi profil. Skor latihan sebelumnya tetap terkait dengan akun siswa dan tersedia dalam rekap setelah siswa bergabung.

## E. Isi materi dan bank soal
Materi tersimpan di `content-data.js`, array `LESSONS`. Setiap topik memiliki `id`, judul Arab, subtitle, tingkat, ikon, kosakata, penjelasan, dan contoh kalimat. Bank soal khusus berada pada array `raw`; soal kosakata tambahan dibuat otomatis dari seluruh kosakata dalam `LESSONS`.

Saat menambah topik, pastikan `id` unik dan setiap soal memakai `lessonId` yang cocok. Periksa harakat, terjemahan, dan kunci jawaban dengan guru Bahasa Arab sebelum digunakan secara resmi.

## F. Catatan batasan
- Guru membuka **Progres belajar → Rekap siswa per kelas**. Rekap menunjukkan poin latihan kumulatif per materi dan waktu pembaruan terakhir. Setiap soal benar unik bernilai 10 poin. Jawaban dinilai oleh aplikasi di browser sehingga rekap ditujukan untuk pemantauan latihan. Ekspor CSV bawaan mengekspor progres akun yang sedang dibuka.
- Papan skor online bersifat publik, menampilkan 20 nama panggilan dengan skor tertinggi, dan menerima skor latihan yang dikirim oleh browser. Untuk pemakaian sekolah dalam skala besar, pertimbangkan pembatasan pengiriman skor, moderasi nama, kebijakan privasi, dan persetujuan wali sesuai aturan sekolah.
- Audio pelafalan memakai text-to-speech browser; suara Arab bergantung pada perangkat dan browser.
- Materi awal disiapkan sebagai konten edukasi dan perlu ditinjau kembali sebelum digunakan sebagai bahan ajar resmi.
