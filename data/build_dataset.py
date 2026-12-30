"""Membangun dataset_clean.json dari file mentah SNAP ego-Facebook.

Unduh facebook_combined.txt.gz dari https://snap.stanford.edu/data/ego-Facebook.html,
simpan di folder data/, lalu jalankan: python data/build_dataset.py
"""
import gzip
import json
import sys
from collections import defaultdict
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(DATA_DIR.parent / "backend"))
from algorithms import lcs_iterative  # noqa: E402

MIN_LEN = 100   # akun aktif: minimal 100 teman
MAX_LEN = 600   # sequence dipotong agar ukuran file wajar
SAMPLE_N = 20   # ukuran input untuk mencari pasangan contoh
PAIRS_PER_GROUP = 4
TOTAL_ACCOUNTS = 20

# 1. Baca graf pertemanan (tidak berarah)
files = sorted(DATA_DIR.glob("facebook_combined.txt*"))
if not files:
    raise FileNotFoundError(f"facebook_combined.txt(.gz) tidak ditemukan di {DATA_DIR}")
opener = gzip.open if files[0].suffix == ".gz" else open

friends = defaultdict(set)
with opener(files[0], "rt") as f:
    for line in f:
        u, v = map(int, line.split())
        friends[u].add(v)
        friends[v].add(u)

# 2. Sequence akun = ID asli teman-temannya, urut menaik
active = sorted((u for u in friends if len(friends[u]) >= MIN_LEN), key=lambda u: (-len(friends[u]), u))[:200]
sequences = {u: [str(friend) for friend in sorted(friends[u])[:MAX_LEN]] for u in active}

# 3. Cari pasangan contoh pada n = SAMPLE_N
groups = {"Indikasi Bot (>=80%)": [], "Sedang (40-75%)": [], "Normal (<=25%)": []}
selected = set()
for i, u in enumerate(active):
    for v in active[i + 1:]:
        similarity = lcs_iterative(sequences[u][:SAMPLE_N], sequences[v][:SAMPLE_N]) / SAMPLE_N * 100
        if similarity >= 80:
            group = groups["Indikasi Bot (>=80%)"]
        elif 40 <= similarity <= 75:
            group = groups["Sedang (40-75%)"]
        elif similarity <= 25:
            group = groups["Normal (<=25%)"]
        else:
            continue
        if len(group) < PAIRS_PER_GROUP:
            group.append((u, v, similarity))
            selected.update((u, v))
    if all(len(group) == PAIRS_PER_GROUP for group in groups.values()):
        break

# Lengkapi dengan akun paling aktif
for u in active:
    if len(selected) >= TOTAL_ACCOUNTS:
        break
    selected.add(u)

# 4. Tulis JSON, satu akun per baris agar mudah dibaca dan di-diff
accounts = [
    {"id": f"user_{u}", "label": f"SNAP User #{u}", "sequence": sequences[u], "max_length": len(sequences[u])}
    for u in sorted(selected)
]
rows = ",\n".join("    " + json.dumps(account) for account in accounts)
(DATA_DIR / "dataset_clean.json").write_text(
    f'{{\n  "dataset_type": "real",\n  "accounts": [\n{rows}\n  ]\n}}\n', encoding="utf-8", newline="\n"
)

print(f"{len(accounts)} akun SNAP ditulis ke data/dataset_clean.json")
print(f"\nPasangan contoh pada n = {SAMPLE_N}:")
for name, pairs in groups.items():
    print(f"  {name}")
    for u, v, similarity in pairs:
        shared_n = len(set(sequences[u][:SAMPLE_N]) & set(sequences[v][:SAMPLE_N]))
        print(
            f"    user_{u} / user_{v}: {similarity:.0f}% | teman sama di {SAMPLE_N} pertama: {shared_n}"
            f" | total teman sama: {len(friends[u] & friends[v])} (dari {len(friends[u])} dan {len(friends[v])})"
        )
