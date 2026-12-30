// Di production (Vercel) API berada di domain yang sama, jadi base URL kosong.
const BASE = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:8000')

async function request(path, body) {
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
    const detail = data?.detail
    // FastAPI mengirim string untuk galat 400 dan daftar objek untuk galat validasi 422.
    const text = Array.isArray(detail) ? detail.map((d) => d.msg).join('; ') : detail
    throw new Error(text || `Backend mengalami galat (${res.status}).`)
  }
  return res.json()
}

export const getAccounts = () => request('/api/accounts')
export const compare = (body) => request('/api/compare', body)
export const benchmark = (body) => request('/api/benchmark', body)
