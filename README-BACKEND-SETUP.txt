BACKEND STARTER - AKA-Sukses-Sejahtera

1. Salin folder backend/ dan data/ ke root repository kelompok.
2. Jalankan backend:
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn main:app --reload
3. Pastikan frontend berjalan di http://localhost:5173.
4. Buka http://localhost:8000/docs untuk mencoba API.

Dataset yang disertakan masih DUMMY. Ganti data/dataset_clean.json
dengan dataset SNAP hasil preprocessing sebelum eksperimen/laporan final.
