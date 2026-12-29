# Backend LCS Benchmark

Backend FastAPI untuk proyek AKA. Dataset saat ini adalah **dummy/sintetis**,
bukan data SNAP Facebook dan tidak boleh dipakai sebagai hasil penelitian final.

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

## Mengganti dataset dummy dengan SNAP asli

Ganti isi `../data/dataset_clean.json` dengan JSON berbentuk:

```json
{
  "accounts": [
    {
      "id": "user_001",
      "label": "Akun 001",
      "sequence": "ABACBC...",
      "max_length": 500
    }
  ]
}
```

`id`, `label`, dan `sequence` wajib tersedia. `max_length` akan dihitung
ulang otomatis dari panjang `sequence`, jadi nilainya boleh disesuaikan
atau dihilangkan. Jangan mengubah endpoint selama bentuk data tetap sama.

## Skenario dan batas rekursif

- `real`: memakai n simbol pertama dari sequence dua akun.
- `best`: membandingkan dua sequence identik buatan sepanjang n.
- `worst`: membandingkan sequence tanpa simbol yang sama sepanjang n.
- Rekursif murni tidak memakai memoization. Batas konservatif saat ini
  `MAX_RECURSIVE_N = 10` untuk skenario real/worst. Skenario best tetap
  diizinkan karena karakter selalu cocok dan jumlah pemanggilannya linear.
- Batas dapat diubah di `benchmark.py`, tetapi uji dengan hati-hati.
- Persentase kemiripan dihitung sebagai `LCS / n * 100`. Ambang 80% adalah
  indikator awal pola kemiripan, bukan bukti bahwa akun adalah bot.

## Catatan pengukuran

Waktu dihitung dengan `time.perf_counter()` dalam milidetik. Hasil dummy
hanya untuk menguji integrasi aplikasi. Untuk laporan, gunakan dataset
SNAP yang telah diproses dan jelaskan metode pembentukan sequence.
