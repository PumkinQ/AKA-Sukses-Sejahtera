def lcs_iterative(a: str, b: str) -> int:
    """Menghitung panjang LCS dengan dynamic programming, O(len(a) * len(b))."""
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]

    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])

    return dp[m][n]


def lcs_recursive(a: str, b: str, i: int = 0, j: int = 0) -> int:
    """LCS rekursif murni tanpa memoization; gunakan hanya untuk input kecil."""
    if i == len(a) or j == len(b):
        return 0

    if a[i] == b[j]:
        return 1 + lcs_recursive(a, b, i + 1, j + 1)

    return max(
        lcs_recursive(a, b, i + 1, j),
        lcs_recursive(a, b, i, j + 1),
    )
