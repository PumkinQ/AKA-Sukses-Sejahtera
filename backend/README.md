# Backend LCS Benchmark

Backend FastAPI untuk proyek AKA. Dataset berisi 20 akun asli dari
[SNAP ego-Facebook](https://snap.stanford.edu/data/ego-Facebook.html).

## Struktur

```text
AKA-Sukses-Sejahtera/
├── backend/
├── data/
│   └── dataset_clean.json
└── frontend/
```

## Menjalankan

Dari folder `backend`:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

API aktif di http://localhost:8000 dan dokumentasi interaktif di
http://localhost:8000/docs.

Frontend Vite di http://localhost:5173 dapat memanggil API karena CORS
sudah mengizinkan origin tersebut.

## Endpoint

- `GET /api/accounts`
- `POST /api/compare`
- `POST /api/benchmark`

## Format dataset

`../data/dataset_clean.json` dibuat oleh `../data/build_dataset.py`:

```json
{
  "dataset_type": "real",
  "accounts": [
    {
      "id": "user_107",
      "label": "SNAP User #107",
      "sequence": ["0", "58", "171"],
      "max_length": 3
    }
  ]
}
```

`sequence` adalah array ID asli teman akun tersebut, urut menaik, maksimal
600 teman. LCS membandingkan ID secara langsung, jadi elemen yang cocok
selalu berarti teman yang sama. `max_length` dihitung ulang dari `sequence`.

SNAP ego-Facebook hanya memuat hubungan pertemanan, bukan urutan aktivitas.

## Skenario

- `real`: n teman pertama dari dua akun.
- `best`: dua sequence identik. Rekursif hanya n + 1 pemanggilan, Theta(n).
- `worst`: dua sequence tanpa elemen yang sama. Rekursif butuh
  2*C(2n, n) - 1 pemanggilan, Theta(4^n / sqrt(n)).
- Iteratif selalu Theta(n^2) di semua skenario.

## Batas n

| Algoritma | Real SNAP | Worst Case | Best Case |
|---|---|---|---|
| Iteratif | panjang sequence terpendek | 1000 | 1000 |
| Rekursif | 12 | 12 | 500 |

- Mode `recursive` di luar batas ditolak dengan HTTP 400.
- Mode `both` tetap menjalankan iteratif. Rekursif dilewati (`null`) dan
  `warning` diisi.
- Batas dapat diubah di `benchmark.py`.

## Kemiripan

`LCS / max(|A|, |B|) * 100`. Kedua sequence dipotong sepanjang n, jadi
penyebutnya n. Ambang 80% adalah indikator awal, bukan bukti akun bot.

## Catatan pengukuran

Waktu diukur dengan `time.perf_counter()` dalam milidetik. Pengukuran pertama
menjadi warm-up dan dibuang, lalu diambil median dari pengulangan berikutnya.
Tiap ukuran diulang minimal selama 50 ms. Input yang sekali jalan sudah
melewati 300 ms (misalnya rekursif n = 12) diukur sekali saja.

Kecepatan CPU bisa berubah di tengah pengujian (hemat daya, aplikasi lain),
sehingga waktu dapat bergeser sampai sekitar 2 kali. Untuk grafik laporan,
tutup aplikasi lain, pasang charger, dan ulangi bila ada titik yang melonjak.
