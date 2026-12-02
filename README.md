# GerakTepat

Aplikasi web analisis gerakan latihan bodyweight berbasis Computer Vision yang berjalan langsung di browser menggunakan kamera perangkat dan MediaPipe Pose Landmarker (33 titik sendi).

## Fitur Utama

- **Rencana Latihan**: Program latihan 14 hari dengan target repetisi, durasi, jeda istirahat, dan progres harian yang tersimpan otomatis.
- **Eksplorasi Gerakan**: Daftar 16 gerakan bodyweight dengan filter area tubuh, level, durasi, pencarian, serta fitur uji bingkai kamera.
- **Analisis Kamera CV**:
  - Deteksi 33 titik sendi secara langsung melalui webcam (WebRTC + MediaPipe).
  - Perhitungan sudut sendi, akurasi postur per frame, penghitung repetisi otomatis, dan timer tahan untuk gerakan statis.
  - Panduan suara Bahasa Indonesia menggunakan Web Speech API.
  - Tab **Model 2D** (animasi stickman sesuai gerakan) dan tab **Anatomi** (otot yang bekerja).
- **Laporan & Riwayat**: Ringkasan rata-rata akurasi, estimasi kalori, total repetisi, grafik batang akurasi sesi, dan daftar riwayat yang disimpan di `localStorage`.

Semua pemrosesan video dan pose berjalan lokal di browser pengguna tanpa mengirim rekaman kamera ke server.

## Daftar Gerakan yang Didukung (16 Gerakan)

1. Mountain Climber
2. Deep Squat
3. Standard Push-Up
4. Forearm Plank
5. Alternating Lunges
6. Glute Bridge
7. Jumping Jacks
8. Bicycle Crunch
9. Bodyweight Burpee
10. High Knees
11. Wall Sit
12. Side Plank
13. Tricep Dips
14. Superman Extension
15. Calf Raises
16. Russian Twist

## Teknologi

- React 19 + TypeScript
- Vite
- MediaPipe Tasks Vision (`@mediapipe/tasks-vision`)
- Lucide React (`lucide-react`)

## Cara Menjalankan di Lokal

Pastikan Node.js dan npm sudah terpasang, lalu jalankan perintah berikut di folder `geraktepat-web`:

```bash
npm install
npm run dev
```

Buka browser dan akses `http://localhost:5173/`.

## Build Produksi

```bash
npm run build
npm run preview
```

## Menjalankan dengan Docker

```bash
docker build -t geraktepat-web .
docker run -d -p 8080:80 geraktepat-web
```

Setelah berjalan, buka `http://localhost:8080/`.

## Struktur Folder

```text
geraktepat-web/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── CVViewport.tsx
│   │   ├── ExerciseIllustrations.tsx
│   │   └── Layout.tsx
│   ├── data/
│   │   └── exercises.ts
│   ├── pages/
│   │   ├── AnalisisKameraCV.tsx
│   │   ├── EksplorasiGerakan.tsx
│   │   ├── LaporanRiwayat.tsx
│   │   └── RencanaLatihan.tsx
│   ├── utils/
│   │   ├── poseAnalysis.ts
│   │   └── stickmanRenderer.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── Dockerfile
├── .dockerignore
├── index.html
└── package.json
```
