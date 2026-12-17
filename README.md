# Smart Padel Racket Price Estimator & Recommendation System

Aplikasi full-stack web berbasis AI & Machine Learning untuk mengestimasi harga pasar raket padel dalam mata uang **EUR** dan memberikan **3 rekomendasi raket teratas paling serupa** dari dataset raket padel nyata (`rackets.csv`).

---

## 🏗️ Arsitektur Sistem

### 1. Backend (Python + FastAPI + PyTorch)
- **Deep Learning Model**: PyTorch Neural Network (`EnhancedRacketPriceModel`) dengan 3 Dense Layers, Batch Normalization, ReLU Activation, Dropout, dan MSE Loss.
- **Data Preprocessor**: Scikit-Learn `ColumnTransformer` (SimpleImputer + StandardScaler untuk numerik, SimpleImputer + OneHotEncoder untuk kategorikal: brand & shape) yang disimpan via `joblib`.
- **Recommendation Engine**: Algoritma kemiripan berbasis perpaduan *Normalized Euclidean Distance* (pada 5 fitur performa: *power, control, handling, forgiveness, comfort*) dan bobot kecocokan merek (*brand*) serta bentuk (*shape*).
- **CORS Handling**: Middleware CORS dikonfigurasi penuh untuk akses dari frontend.
- **REST Endpoints**:
  - `GET /` : Health check status API.
  - `GET /metadata` : Daftar merek raket (*brands*), bentuk (*shapes*), dan total raket dalam dataset.
  - `POST /predict` : Menerima spesifikasi raket JSON, memproses inferensi PyTorch (`model.eval()`), dan mengembalikan estimasi harga serta 3 rekomendasi raket serupa lengkap dengan `name` dan `product_url`.

### 2. Frontend (Next.js 14 App Router + Tailwind CSS + Lucide React)
- **Desain Modern Sport/Tech**: Tema gelap futuristik (*dark slate, graphite*) dengan aksen warna neon lapangan padel (*electric emerald, cyan, and orange*).
- **Form Input Interaktif**:
  - Dropdown dinamis untuk Merek Raket (*Brand*) & Bentuk Raket (*Shape: Diamond, Teardrop, Round, Hybrid*).
  - Slider interaktif (0 - 100) untuk 5 spesifikasi: **Power, Control, Handling, Forgiveness, Comfort** lengkap dengan live indicator badge.
  - Preset Cepat (Quick Presets) berdasarkan gaya bermain (*Power Striker, Playmaker, All-Round, Arm-Friendly*).
- **Bagian Hasil (Result Section)**:
  - Kartu Estimasi Harga Pasar dalam mata uang **EUR** yang mencolok dan elegan.
  - Kartu Rekomendasi 3 Raket Teratas dengan persentase kemiripan (*similarity score*), alasan kesamaan (*match reason*), bar perbandingan performa, dan tautan langsung ke halaman produk asli (`product_url`).

---

## 🚀 Cara Menjalankan Aplikasi

### 1. Menjalankan Backend (FastAPI)
```bash
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Atau cukup klik dua kali file **`start_backend.bat`** di Windows.
API akan aktif di: `http://127.0.0.1:8000` (Dokumentasi Swagger di: `http://127.0.0.1:8000/docs`).

### 2. Menjalankan Frontend (Next.js)
```bash
cd frontend
npm run dev -- -p 3001
```
Atau cukup klik dua kali file **`start_frontend.bat`** di Windows.
Aplikasi web dapat dibuka di browser: **`http://localhost:3001`**.

---

## 📊 Dataset & Fitur Model

- **Dataset**: `rackets.csv` (227 raket padel dari 21 merek ternama).
- **Fitur Input**:
  - `brand` (string): Adidas, Babolat, Bullpadel, Head, Nox, Wilson, dll.
  - `shape` (string): diamond, teardrop, round, hybrid.
  - `power` (int, 0-100)
  - `control` (int, 0-100)
  - `handling` (int, 0-100)
  - `forgiveness` (int, 0-100)
  - `comfort` (int, 0-100)
- **Target Output**:
  - `price` (float): Harga raket dalam satuan **EUR**.
