# AEROPROTECT Mobile (Expo SDK 58)

Aplikasi HP untuk dashboard AEROPROTECT. Data dan kontrol memakai API web yang sudah ada
(`www/api/history.php` dan `www/api/control.php`).

## Yang dibutuhkan di laptop

- Docker Desktop
- Node.js LTS versi terbaru
- Akun https://expo.dev

## 1. Jalankan server

Dari folder utama project (yang berisi `docker-compose.yml`):

    docker compose up -d

Buka http://localhost:8081. Kalau dashboard web tampil, lanjut.

## 2. Coba aplikasi di HP

    cd mobile
    npm install
    npx expo install --check
    npm start

Port 8090 dipakai karena 8081 (bawaan Expo) sudah dipakai dashboard web.
Pasang **Expo Go** di HP, lalu scan QR yang muncul.

Saat aplikasi terbuka, isi IP laptop, misalnya `192.168.1.10`. Cara melihat IP:

- Windows: `ipconfig`, lihat "IPv4 Address" pada adapter WiFi
- Mac: `ipconfig getifaddr en0`

## 3. Buat file APK

    npm install -g eas-cli
    eas login
    eas init
    npm run build:apk

Build berjalan di server Expo. Setelah selesai muncul link untuk mengunduh APK.

## Kalau tidak tersambung

1. HP dan laptop harus di WiFi yang sama.
2. Buka `http://IP-LAPTOP:8081` di browser HP. Kalau tidak terbuka, izinkan port 8081 di firewall laptop.
3. IP laptop bisa berubah. Tekan **Server** di aplikasi untuk menggantinya.
