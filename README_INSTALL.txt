AutoSub mr.h v1.1
Windows 11 / Adobe Premiere Pro 26.3
===================================

APA YANG BERUBAH
- Karaoke Progressive Words: teks bertambah mengikuti timestamp kata, memakai
  cue Native Captions bertahap. Semua cue tetap editable.
- Struktur caption menyimpan timestamp asli setiap kata.
- Segmentasi mengurangi satu kata pendek yang terpisah jika dapat dibagi lebih
  natural, tetap mematuhi Max Words, jeda, tanda baca, dan durasi.
- Preset Clean, TikTok, Reels, YouTube, Karaoke; Natural v1.0 tetap tersedia.
- CAPTION MOTION dapat dibuka/tutup, dengan penjelasan capability yang jelas.
- Hanya Groq yang ditampilkan sebagai provider aktif.
- v1.1 dipasang terpisah; instalasi dan data v1.0 tetap utuh.

STATUS FITUR — BACA SEBELUM INSTALL
AKTIF: Native Captions, Groq, semua pilihan audio/range v1.0,
        Progressive Words, preset/segmentasi, context, key DPAPI, cleanup.
NONAKTIF: Graphic Text tanpa MOGRT, Fade/Pop/Punch/Slide, Word Highlight Color/
           Scale, Progressive Color, styling graphic dari panel.
Alasan: belum ditemukan jalur API publik Premiere 26.3 yang terverifikasi untuk
membuat Graphic Text baru serta mengatur teks/style per kata tanpa MOGRT.
Keyframe API untuk parameter yang sudah ada memang tersedia; itu tidak sama
dengan API membuat text graphic baru. Detail: docs/API_CAPABILITIES.md.

Paket ini siap diekstrak dan dipasang. Baseline v1.0 dikonfirmasi bekerja oleh
Anda. Upgrade v1.1 diuji otomatis di Linux dengan WAV nyata/sintetis dan simulasi
host/HTTP, BUKAN lewat Premiere Windows atau Groq live. Lihat TEST_REPORT.txt
untuk PASS / FAIL / NOT TESTED. Uji langsung v1.1 di Premiere masih diperlukan.

INSTALL
1. Extract SELURUH AutoSub_mr.h_v1.1.zip ke folder biasa.
2. Tutup Premiere Pro.
3. Klik dua kali INSTALL.bat. Tidak perlu Administrator atau Node/npm.
4. Buka Premiere > Window > Extensions (Legacy) > AutoSub mr.h v1.1.
5. Buka sequence, masukkan key jika belum tersalin, lalu Test Connection.
6. Pilih sumber/range/preset. Klik GENERATE CAPTIONS.

Ini extension CEP lokal, bukan .ccx UXP. Tidak perlu Subtitle Edit, After Effects,
MOGRT, CapCut, FFmpeg, aplikasi transkripsi lain, atau manual SRT.

Lokasi instalasi baru:
%APPDATA%\Adobe\CEP\extensions\AutoSub_mrh_v11
Lokasi setting/key baru:
%APPDATA%\AutoSub mr.h v1.1

v1.0 tetap di tempat sebelumnya dan tetap bisa dibuka. Saat instalasi pertama,
installer menyalin settings.json serta ciphertext groq.dpapi dari folder data
v1.0 bila tersedia; file asli tidak diubah. Setelah itu preferensi kedua versi
terpisah. Melepas centang Remember di v1.1 tidak menghapus key milik v1.0.
Jalankan satu versi panel untuk satu pekerjaan; jangan generate bersamaan.

Installer memverifikasi SHA256 file. Untuk extension CEP lokal unsigned,
PlayerDebugMode CEP 11/12 di HKCU diaktifkan hanya bila belum aktif. Tidak ada
perubahan execution policy permanen, HKLM, firewall atau antivirus. Bypass
PowerShell hanya untuk proses script yang sedang dijalankan.

GROQ API KEY
1. Klik Buat key, atau buka https://console.groq.com/keys.
2. Login/buat akun, buat key, lalu paste ke API Key.
3. Pilih whisper-large-v3-turbo atau whisper-large-v3.
4. Test Connection memeriksa key/model tanpa upload audio atau membuat caption.
5. Remember API key opsional; penyimpanan memakai Windows DPAPI CurrentUser.

NATIVE CAPTIONS BIASA
- Pilih Native Captions, Karaoke Off.
- Pilih satu audio clip atau pasangan video/audio; Selected Clip video saja
  dicocokkan dengan audio timeline hanya jika pasangannya tidak ambigu.
- Audio Source A1/A2/A3/... mentranskripsikan track pilihan.
- Range Selected Clip = rentang clip pilihan; In to Out = In/Out sequence;
  Entire Sequence = seluruh durasi sequence pada track pilihan.
- Source Selected Clip selalu dibatasi irisan range dengan clip itu.
- Indonesian default, English/Auto Detect tetap tersedia.
- Hasil dibuat di track caption native baru; C1 jika itu track pertama.
  Caption sebelumnya tidak diganti/dihapus. Edit lewat Text/Properties/Captions.

KARAOKE PROGRESSIVE WORDS — FITUR NATIVE YANG AKTIF
Cara cepat: pilih preset Karaoke.
Atau buka CAPTION MOTION > Karaoke > Progressive Words - native.

Contoh satu grup: SAYA MAU PERGI SEKARANG
Hasil tampil bertahap:
SAYA
SAYA MAU
SAYA MAU PERGI
SAYA MAU PERGI SEKARANG

Pergantian mengambil waktu mulai kata asli dari Groq; tidak dibagi rata atau
digeser demi animasi. Premiere menampilkan perubahan sesuai frame sequence.
Kata pada frame yang sama ditampilkan bersamaan. Kata terakhir tetap terlihat
sampai grup caption berakhir.

Mode ini menghasilkan beberapa cue caption native per grup, BUKAN Graphic Text
atau animasi keyframe. Setiap cue bisa diedit; perubahan satu cue tidak otomatis
mengubah cue lainnya. Minimum duration berlaku pada grup, sedangkan langkah
kata bisa lebih singkat karena mengikuti ucapan. Jumlah cue meningkat sampai
sekitar jumlah kata. Tidak ada file temp/graphic terpisah untuk tiap kata.

PRESET DAN SEGMENTASI
Clean: 4 kata; TikTok: 3 kata; Reels: 3 kata; YouTube: 4 kata;
Karaoke: 4 kata + native Progressive Words; Natural: maksimal 10 kata.
Preset hanya mengisi nilai awal. Max Words (1–12), Min/Max Duration dan Gap
Tolerance tetap dapat diubah. Setting lama hasil migrasi tidak ditimpa otomatis.

Pemotongan memakai tanda baca, jeda, durasi dan heuristik frasa ID/EN. Ini bukan
parser semantik sempurna. Minimum duration adalah target; tidak boleh melewati
cue berikutnya atau range. Context dikirim ke prompt Groq; tidak ada penggantian
nama/kata secara otomatis di luar output transkripsi.

GRAPHIC TEXT, ANIMATION, WORD HIGHLIGHT, PROGRESSIVE COLOR
Pilihan ditampilkan nonaktif dengan alasan, bukan tombol palsu:
- Graphic Text: tidak dibuat/disamarkan sebagai MOGRT, gambar, atau video.
- Animation None/Fade/Pop/Punch/Slide Up/Down: preferensi preset saja, nonaktif.
- Animation Duration 2–20 frames: nonaktif karena graphic belum didukung.
- Highlight Color/Scale: tidak diterapkan. Normal/Highlight Color dan Scale
  tampak nonaktif. Styling caption native tetap bisa diedit di Premiere.
- Progressive Color: nonaktif, tidak diganti diam-diam dengan highlight biasa.
- Preset Karaoke secara eksplisit memakai fallback Progressive Words native.
  Preferensi desain Progressive Color untuk Graphic Text dicatat di source,
  tetapi bukan hasil yang dijanjikan oleh panel.

Word Highlight berarti hanya kata aktif. Progressive Color berarti semua kata
yang telah diucapkan tetap berwarna. Struktur timestamp membedakan keduanya,
tetapi renderer warna/scale tidak diaktifkan. Hanya Progressive Words native
memiliki jalur output. Preferensi highlight dan karaoke saling eksklusif.

AUDIO ENGINE v1.0 TETAP DIPERTAHANKAN
Salinan sequence sementara mengisolasi source, Premiere merender WAV sesuai
range, plugin mengonversi ke mono 16 kHz PCM, mengirim chunk sekitar 4 menit
dengan overlap, kemudian mengimpor SRT otomatis. Source video besar tidak
langsung di-upload. Native import memakai call shape v1.0 yang sama.

Jika preset WAV tidak terdeteksi:
1. Di Premiere buka Export (Ctrl+M), pilih Waveform Audio, PCM 16-bit.
2. Mono 16000 Hz dianjurkan; PCM stereo 48 kHz juga bisa dikonversi plugin.
3. Simpan/export PRESET sebagai .epr. Tidak perlu export audio manual.
4. AutoSub > Audio Setup > Pilih preset WAV. Pilihan disimpan untuk selanjutnya.

Export native CEP bersifat sinkron. Premiere dapat menahan interaksi saat
render tiap bagian; upload/transkripsi/konversi tetap asinkron. Cancel saat
render menunggu operasi host selesai. Setelah caption creation dimulai, Cancel
dinonaktifkan agar tidak meninggalkan setengah transaksi. Jangan edit/pindah
sequence selama pekerjaan. Audio routing solo/submix kompleks tetap perlu QA.

UPDATE
Tutup Premiere, extract paket baru, lalu jalankan UPDATE.bat.
Target update hanya AutoSub_mrh_v11; v1.0 tidak dihapus.
Jika v1.1 sudah ada, folder extension lama dipindah ke backup permanen:
%LOCALAPPDATA%\AutoSub_mrh_Backups\v1.1\<tanggal_id>
Backup tidak dihapus setelah update sukses. Setting/key v1.1 dipertahankan.
Jika pemasangan gagal, installer mencoba rollback ke folder v1.1 sebelumnya.

UNINSTALL
Tutup Premiere, jalankan UNINSTALL.bat DARI PAKET v1.1.
Hanya extension, settings/key, dan temp v1.1 yang dihapus. v1.0, backup extension,
dan caption project tetap ada. Flag CEP tidak dimatikan agar v1.0 tetap bekerja.

PRIVACY
Audio + context dikirim langsung ke api.groq.com. Key hanya dikirim ke domain
provider tersebut. Tidak ada tracking, analytics, server perantara, atau key
hardcoded/logged. Tombol dashboard/key membuka console.groq.com tanpa key URL.
DPAPI file: %APPDATA%\AutoSub mr.h v1.1\groq.dpapi.
DPAPI melindungi data tersimpan untuk akun Windows, bukan dari program/malware
yang sudah berjalan sebagai akun yang sama. Key tetap berada di memori sesi.
Context tidak disimpan di settings. JSON respons hanya diproses di memori.

Temp: %TEMP%\AutoSub_mrh_v11\job_<id>.
Cleanup dilakukan saat sukses/gagal/cancel. File terkunci dapat dicoba ulang
melalui Bersihkan sesi; job tertinggal >24 jam diperiksa saat panel dibuka.
Crash/force-close dapat meninggalkan sequence AutoSub_TMP_<id>; setelah yakin
bukan pekerjaan aktif, hapus hanya salinan itu di Project panel.

TROUBLESHOOTING
Panel tidak muncul:
  Restart penuh Premiere, jalankan installer lagi dan lihat pesannya. Gunakan
  Extensions (Legacy), pilih menu yang berakhiran v1.1. Organisasi yang memblokir
  PowerShell/CEP lokal perlu admin IT; plugin tidak mematikan proteksi Windows.

Graphic Text / Pop / Color tidak bisa dipilih:
  Memang nonaktif untuk API target; baca docs/API_CAPABILITIES.md. Progressive
  Words masih bisa dipakai pada Native Captions. Ini bukan masalah API key.

Progressive Words terasa berubah terlalu cepat:
  Kecepatan mengikuti ucapan asli. Kecilkan Max Words untuk grup pendek; matikan
  Karaoke untuk satu cue per grup. Jangan menggeser timestamp agar terasa lambat.

Tidak ada sequence/audio/selection:
  Buka timeline, pilih satu clip AUDIO dan Refresh. Periksa range/mute/solo/
  offline media. Native render pada track terpilih di-unmute di clone saja.

Key salah/401/403:
  Periksa atau buat key baru, izin model, dan Test Connection. Jangan mengirim
  key atau screenshot key terbuka ketika meminta bantuan.

429 / internet / timeout:
  Ikuti Retry-After bila diberikan. Jika tidak, panel tidak mengarang waktu.
  Cek dashboard untuk batas request/detik audio. Tidak ada auto retry berbayar.

Timing bergeser:
  Jangan mengedit selama proses. Uji clip pada detik 10 dengan Source In berbeda,
  In/Out, dan sequence timecode 01:00:00:00. Progressive Words dibatasi frame;
  word timestamp Groq sendiri tetap estimasi ASR. Laporkan waktu kata dan cue,
  FPS, source/range, serta pesan panel jika perlu debugging.

Gagal caption / cleanup:
  Cek Text dan Project panel sebelum Generate ulang. Klik Bersihkan sesi; cek
  izin/ruang %TEMP%. Jangan menghapus seluruh Temp Windows. Save/reopen project
  setelah hasil dibuat adalah bagian uji penerimaan, terutama setelah SRT temp
  dihapus. Importer dapat menyisakan ProjectItem subtitle sebagai bagian project.

ISI PAKET
extension/ = source lengkap sekaligus plugin installable, tanpa build.
INSTALL.bat / UPDATE.bat / UNINSTALL.bat
README_INSTALL.txt / README_DEV.txt / TEST_REPORT.txt
TESTING.md / docs/API_CAPABILITIES.md / tests/
baseline/AutoSub_mr.h_v1.0.zip = upload asli byte-identical untuk rollback.
