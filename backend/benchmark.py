from time import perf_counter
from algorithms import lcs_iterative, lcs_recursive

# Rekursi LCS murni tumbuh eksponensial pada kasus sulit.
# Batas konservatif agar API tetap responsif. Bisa diubah setelah pengujian.
MAX_RECURSIVE_N = 10


def build_sequences(sequence_a: str, sequence_b: str, n: int, scenario: str) -> tuple[str, str]:
    if scenario == "real":
        if n > min(len(sequence_a), len(sequence_b)):
            raise ValueError("Input size melebihi panjang sequence salah satu akun.")
        return sequence_a[:n], sequence_b[:n]

    if scenario == "best":
        # Dua sequence identik: setiap karakter langsung cocok.
        seq = ("ABCD" * ((n + 3) // 4))[:n]
        return seq, seq

    if scenario == "worst":
        # Alfabet terpisah: tidak ada karakter yang sama.
        return "A" * n, "B" * n

    raise ValueError("Scenario harus 'real', 'best', atau 'worst'.")


def run_one(sequence_a: str, sequence_b: str, n: int, mode: str, scenario: str) -> dict:
    a, b = build_sequences(sequence_a, sequence_b, n, scenario)
    run_iterative = mode in ("iterative", "both")
    run_recursive = mode in ("recursive", "both")

    iterative_ms = None
    recursive_ms = None
    iterative_result = None
    recursive_result = None
    warning = None

    if run_iterative:
        start = perf_counter()
        iterative_result = lcs_iterative(a, b)
        iterative_ms = (perf_counter() - start) * 1000

    if run_recursive:
        if scenario != "best" and n > MAX_RECURSIVE_N:
            warning = (
                f"Rekursif dilewati untuk n > {MAX_RECURSIVE_N} "
                "(batas aman backend; algoritma rekursif murni dapat sangat lambat)."
            )
        else:
            start = perf_counter()
            recursive_result = lcs_recursive(a, b)
            recursive_ms = (perf_counter() - start) * 1000

    if iterative_result is not None and recursive_result is not None:
        if iterative_result != recursive_result:
            raise RuntimeError("Hasil LCS iteratif dan rekursif tidak konsisten.")

    lcs_length = iterative_result if iterative_result is not None else recursive_result
    if lcs_length is None:
        # mode tidak mungkin kosong karena validasi mode dilakukan di API.
        raise RuntimeError("Tidak ada algoritma yang dijalankan.")

    similarity = (lcs_length / n * 100) if n else 0.0

    return {
        "n": n,
        "lcs_length": lcs_length,
        "similarity_percent": round(similarity, 2),
        "iterative_ms": round(iterative_ms, 6) if iterative_ms is not None else None,
        "recursive_ms": round(recursive_ms, 6) if recursive_ms is not None else None,
        "warning": warning,
    }
