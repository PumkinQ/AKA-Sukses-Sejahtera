// Di production (Vercel) API berada di domain yang sama, jadi base URL kosong.
const BASE = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:8000')
export const MOCK = import.meta.env.VITE_USE_MOCK === 'true'

async function request(path, body) {
  if (MOCK) return mock(path, body)
  let res
  try {
    res = await fetch(BASE + path, body && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } catch {
    throw new Error(`Tidak bisa terhubung ke Backend di ${BASE || window.location.origin}. Pastikan server FastAPI sudah jalan.`)
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(`Backend menolak permintaan (${res.status}). ${data?.detail ? JSON.stringify(data.detail) : ''}`)
  }
  return res.json()
}

export const getAccounts = () => request('/api/accounts')
export const compare = (body) => request('/api/compare', body)
export const benchmark = (body) => request('/api/benchmark', body)

// Data tiruan: angkanya karangan, BUKAN hasil LCS atau pengukuran waktu.
function mockRow(n, { mode, scenario }) {
  const ratio = { best: 1, worst: 0, real: 0.65 }[scenario]
  const blocked = scenario !== 'best' && n > 18
  return {
    n, lcs_length: Math.round(n * ratio), similarity_percent: ratio * 100,
    iterative_ms: mode === 'recursive' ? null : n * n * 0.0002,
    recursive_ms: mode === 'iterative' || blocked ? null : scenario === 'best' ? n * 0.0005 : 2 ** n * 0.0003,
  }
}

async function mock(path, body) {
  await new Promise((r) => setTimeout(r, 400))
  if (path === '/api/accounts') {
    return { accounts: [1, 2, 3].map((i) => ({ id: `user_00${i}`, label: `Akun #00${i} (tiruan)`, max_length: 500 })) }
  }
  const sizes = body.sizes ?? [body.input_size]
  const results = sizes.map((n) => mockRow(n, body))
  const blocked = body.mode !== 'iterative' && body.scenario !== 'best' && sizes.some((n) => n > 18)
  const warning = blocked ? 'Rekursif dilewati untuk n > 18 (batas aman).' : null
  if (body.sizes) return { scenario: body.scenario, mode: body.mode, warning, results }
  const bot = results[0].similarity_percent >= 80
  return { ...results[0], input_size: body.input_size, scenario: body.scenario, warning,
    is_bot_indicated: bot, bot_status_label: bot ? 'Indikasi Bot' : 'Normal' }
}
