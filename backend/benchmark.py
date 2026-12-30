from collections.abc import Callable, Sequence
from statistics import median
from time import perf_counter

from algorithms import lcs_iterative, lcs_recursive

# Rekursi murni tumbuh sekitar 4^n pada worst case: n = 12 butuh sekitar 2 detik,
# n = 13 sekitar 4 kali lipatnya.
MAX_RECURSIVE_N = 12
# Best case hanya n + 1 pemanggilan, tetapi kedalamannya n. Batas ini menjaga
# jarak aman dari recursion limit Python (bawaan 1000).
MAX_RECURSIVE_BEST_N = 500
# Batas iteratif untuk Best/Worst Case. Real SNAP dibatasi panjang sequence akun.
MAX_ITERATIVE_N = 1000

# Pengukuran diulang minimal selama MIN_TOTAL_MS untuk mengurangi noise
# pada input kecil. Input sedang diulang sampai MIN_RUNS kali
# selama totalnya belum melewati MAX_TOTAL_MS.
MIN_TOTAL_MS = 50
MIN_RUNS = 4
MAX_TOTAL_MS = 300

SCENARIO_LABELS = {"real": "Real SNAP", "best": "Best Case", "worst": "Worst Case"}


def recursive_limit(scenario: str) -> int:
    return MAX_RECURSIVE_BEST_N if scenario == "best" else MAX_RECURSIVE_N


def check_size(sequence_a: Sequence[str], sequence_b: Sequence[str], n: int, mode: str, scenario: str) -> None:
    """Menolak n di luar batas dengan ValueError (menjadi HTTP 400 di API)."""
    label = SCENARIO_LABELS[scenario]
    if scenario == "real":
        limit = min(len(sequence_a), len(sequence_b))
        if n > limit:
            raise ValueError(f"Untuk Real SNAP, n maksimal {limit} untuk pasangan akun ini.")
    elif n > MAX_ITERATIVE_N:
        raise ValueError(f"Untuk {label}, n maksimal {MAX_ITERATIVE_N}.")

    # Pada mode "both", rekursif cukup dilewati karena hasil iteratif tetap ada.
    if mode == "recursive" and n > recursive_limit(scenario):
        raise ValueError(
            f"Untuk metode Rekursif pada {label}, n maksimal {recursive_limit(scenario)} (diminta n = {n}). "
            "Kecilkan n atau pilih metode Iteratif."
        )


def build_sequences(
    sequence_a: Sequence[str], sequence_b: Sequence[str], n: int, scenario: str
) -> tuple[Sequence[str], Sequence[str]]:
    if scenario == "real":
        return sequence_a[:n], sequence_b[:n]

    if scenario == "best":
        # Dua sequence identik: setiap elemen langsung cocok.
        seq = [f"A{i}" for i in range(n)]
        return seq, seq

    if scenario == "worst":
        # Tidak ada elemen yang sama, LCS = 0.
        return [f"A{i}" for i in range(n)], [f"B{i}" for i in range(n)]

    raise ValueError("Scenario harus 'real', 'best', atau 'worst'.")


def measure(func: Callable[..., int], a: Sequence[str], b: Sequence[str]) -> tuple[int, float]:
    """Mengembalikan (hasil, median waktu dalam ms).

    Pengukuran pertama dianggap warm-up dan dibuang bila ada pengulangan.
    Input yang lambat cukup diukur sekali karena noise relatifnya kecil.
    """
    times: list[float] = []
    total = 0.0
    while total < MIN_TOTAL_MS or (len(times) < MIN_RUNS and total < MAX_TOTAL_MS):
        start = perf_counter()
        result = func(a, b)
        times.append((perf_counter() - start) * 1000)
        total += times[-1]
    return result, median(times[1:] or times)


def run_one(sequence_a: Sequence[str], sequence_b: Sequence[str], n: int, mode: str, scenario: str) -> dict:
    check_size(sequence_a, sequence_b, n, mode, scenario)
    a, b = build_sequences(sequence_a, sequence_b, n, scenario)

    iterative_ms = None
    recursive_ms = None
    iterative_result = None
    recursive_result = None
    warning = None

    if mode in ("iterative", "both"):
        iterative_result, iterative_ms = measure(lcs_iterative, a, b)

    if mode in ("recursive", "both"):
        limit = recursive_limit(scenario)
        if n > limit:
            warning = f"Rekursif dilewati untuk n > {limit} pada {SCENARIO_LABELS[scenario]} (batas aman)."
        else:
            recursive_result, recursive_ms = measure(lcs_recursive, a, b)

    if iterative_result is not None and recursive_result is not None:
        if iterative_result != recursive_result:
            raise RuntimeError("Hasil LCS iteratif dan rekursif tidak konsisten.")

    lcs_length = iterative_result if iterative_result is not None else recursive_result
    # Kedua sequence dipotong sepanjang n, jadi max(|A|, |B|) = n.
    similarity = lcs_length / n * 100

    return {
        "n": n,
        "lcs_length": lcs_length,
        "similarity_percent": round(similarity, 2),
        "iterative_ms": round(iterative_ms, 6) if iterative_ms is not None else None,
        "recursive_ms": round(recursive_ms, 6) if recursive_ms is not None else None,
        "warning": warning,
    }
