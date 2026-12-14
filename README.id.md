# AutoSub mr.h

[English](README.md) | [Bahasa Indonesia](README.id.md)

![Panel AutoSub mr.h di Premiere Pro](docs/screenshot.png)

AutoSub mr.h adalah ekstensi Adobe Premiere Pro open source yang membuat caption native otomatis memakai Groq Whisper API.

Plugin ini dibuat untuk editor video dan clipper yang bikin caption konten pendek setiap hari, hasilnya langsung jadi caption native yang bisa diedit di Premiere Pro, bukan file SRT terpisah yang ribet diurus.

## Fitur

- Transkripsi otomatis dengan Groq `whisper-large-v3-turbo` atau `whisper-large-v3`
- Hasil Native Captions di track caption baru, bisa diedit penuh di Premiere Pro
- Mode Karaoke Progressive Words, teks caption bertambah kata demi kata mengikuti timestamp kata asli
- Preset caption: Clean, TikTok, Reels, YouTube, Karaoke, dan Natural
- Pilihan sumber audio per track, dengan rentang Selected Clip, In to Out, dan Entire Sequence
- Bahasa Indonesia sebagai bawaan, tersedia juga English dan Auto Detect
- Penyimpanan API key opsional, dilindungi Windows DPAPI (CurrentUser)
- Tidak perlu FFmpeg, CapCut, After Effects, MOGRT, atau langkah SRT manual

## Syarat

- Windows 11
- Adobe Premiere Pro 26.3
- API key Groq dari akun sendiri di https://console.groq.com/keys

## Cara pasang

1. Download dan extract zip rilisnya.
2. Tutup Premiere Pro.
3. Klik dua kali `INSTALL.bat`. Tidak perlu Administrator atau Node.js.
4. Buka Premiere Pro, lalu Window > Extensions (Legacy) > AutoSub mr.h v1.1.
5. Buka sequence, paste API key Groq, lalu klik Test Connection.
6. Pilih sumber audio, rentang, dan preset, lalu klik GENERATE CAPTIONS.

Ini ekstensi CEP lokal, bukan plugin UXP `.ccx`. Installer memverifikasi hash file dengan SHA256 dan mengaktifkan CEP PlayerDebugMode hanya untuk user saat ini bila diperlukan.

## Keamanan API key

API key Groq tetap di komputer sendiri. Kalau fitur Remember diaktifkan, key disimpan memakai Windows DPAPI untuk akun user tersebut. Jangan pernah commit API key ke repository atau membagikannya ke siapa pun.

## Pengembangan

```bash
npm test
```

Tes memakai test runner bawaan Node.js (Node 18 atau lebih baru), mencakup segmentasi caption, timing kata, pipeline transkripsi, persiapan WAV, dan controller panel.

## Status proyek

Versi 1.1.0. Native Captions dan Progressive Words sudah aktif. Output Graphic Text dan styling highlight per kata belum diaktifkan, karena belum ada jalur API publik Premiere Pro 26.3 yang terverifikasi untuk membuat graphic text baru dengan styling per kata tanpa MOGRT. Detailnya ada di `docs/API_CAPABILITIES.md`.

## Kontribusi

Issue dan pull request diterima. Untuk perubahan besar, buka issue dulu ya.

## Lisensi

MIT. Lihat [LICENSE](LICENSE).
