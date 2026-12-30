import { useCallback, useEffect, useState } from 'react'
import { getAccounts, compare, benchmark } from './api'
import Results, { SCENARIOS } from './Results.jsx'

const MODES = { iterative: 'Iteratif', recursive: 'Rekursif', both: 'Keduanya (bandingkan)' }

function Select({ label, value, onChange, options, disabled }) {
  return (
    <label className="font-medium">{label}
      <select className="field" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  )
}

export default function App() {
  const [accounts, setAccounts] = useState([])
  const [form, setForm] = useState({ account_a: '', account_b: '', scenario: 'real', mode: 'both' })
  const [sizeType, setSizeType] = useState('single')
  const [single, setSingle] = useState('10')
  const [batch, setBatch] = useState('2, 4, 6, 8, 10, 12')
  const [output, setOutput] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [logScale, setLogScale] = useState(false)

  // Setiap perubahan input menghapus hasil lama supaya hasil selalu cocok dengan form.
  const edit = (setter) => (value) => { setter(value); setOutput(null); setError('') }
  const set = (key) => edit((value) => setForm((f) => ({ ...f, [key]: value })))

  const loadAccounts = useCallback(async () => {
    setError('')
    try {
      const { accounts } = await getAccounts()
      setAccounts(accounts)
      setForm((f) => ({ ...f, account_a: accounts[0]?.id ?? '', account_b: (accounts[1] ?? accounts[0])?.id ?? '' }))
    } catch (e) { setError(e.message) }
  }, [])
  useEffect(() => { loadAccounts() }, [loadAccounts])

  async function run(event) {
    event.preventDefault()
    setError('')
    setOutput(null)
    const sizes = (sizeType === 'single' ? [single] : batch.split(',').filter((s) => s.trim())).map(Number)
    if (!sizes.length || sizes.some((n) => !Number.isInteger(n) || n < 1)) return setError('Input size harus bilangan bulat minimal 1. Pisahkan batch dengan koma.')
    const picked = accounts.filter((a) => a.id === form.account_a || a.id === form.account_b)
    const limit = Math.min(...picked.map((a) => a.max_length))
    if (form.scenario === 'real' && Math.max(...sizes) > limit) return setError(`Untuk Real SNAP, n maksimal ${limit} untuk pasangan akun ini.`)

    const pair = form.scenario === 'real' ? [form.account_a, form.account_b] : null
    setLoading(true)
    try {
      if (sizeType === 'single') {
        const r = await compare({ ...form, input_size: sizes[0] })
        setOutput({ scenario: r.scenario, pair, warning: r.warning, verdict: pair && r, rows: [{ ...r, n: r.input_size }] })
      } else {
        const r = await benchmark({ ...form, sizes: [...new Set(sizes)].sort((a, b) => a - b) })
        setOutput({ scenario: r.scenario, pair, warning: r.warning, rows: r.results })
      }
    } catch (e) { setError(e.message) }
    setLoading(false)
  }

  const names = accounts.map((a) => [a.id, a.label])
  const v = output?.verdict
  const isReal = form.scenario === 'real'

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-bold">Seberapa mirip daftar pertemanan dua akun ini?</h1>
      <p className="mt-2 max-w-2xl">
        Daftar ID teman dua akun (dataset SNAP ego-Facebook, urut menaik) dibandingkan dengan Longest Common Subsequence.
        Kemiripan 80% atau lebih dianggap indikasi awal bot, bukan bukti pasti.
      </p>

      <form onSubmit={run} className="mt-6 rounded-lg bg-white p-5">
        <fieldset disabled={loading} className="grid gap-4 sm:grid-cols-2">
          <Select label="Akun A" value={form.account_a} onChange={set('account_a')} options={names} disabled={!isReal} />
          <Select label="Akun B" value={form.account_b} onChange={set('account_b')} options={names} disabled={!isReal} />
          {!isReal && <p className="text-sm sm:col-span-2">{SCENARIOS[form.scenario]} memakai data buatan ({form.scenario === 'best' ? 'dua urutan identik' : 'dua urutan tanpa elemen yang sama'}), jadi pilihan akun tidak dipakai.</p>}
          {isReal && accounts.length > 0 && form.account_a === form.account_b && <p className="rounded-md bg-amber-100 p-3 sm:col-span-2">Akun A dan Akun B sama, jadi kemiripannya pasti 100%. Pilih dua akun berbeda untuk perbandingan yang bermakna.</p>}
          <Select label="Skenario uji" value={form.scenario} onChange={set('scenario')} options={Object.entries(SCENARIOS)} />
          <Select label="Metode algoritma" value={form.mode} onChange={set('mode')} options={Object.entries(MODES)} />
          <Select label="Jenis pengujian" value={sizeType} onChange={edit(setSizeType)} options={[['single', 'Satu ukuran'], ['batch', 'Batch benchmark']]} />
          <label className="font-medium">{sizeType === 'single' ? 'Input size (n)' : 'Daftar n, pisahkan dengan koma'}
            {sizeType === 'single'
              ? <input className="field" type="number" min="1" value={single} onChange={(e) => edit(setSingle)(e.target.value)} />
              : <input className="field" value={batch} onChange={(e) => edit(setBatch)(e.target.value)} />}
          </label>
          <button className="btn bg-[#16213a] text-white sm:col-span-2" disabled={loading || !accounts.length}>
            {loading ? 'Menghitung…' : 'Jalankan perbandingan'}
          </button>
        </fieldset>
      </form>

      <div aria-live="polite">
        {error && (
          <div role="alert" className="mt-4 rounded-md bg-red-100 p-3 text-red-900">
            {error} {!accounts.length && <button className="btn ml-2" onClick={loadAccounts}>Coba lagi</button>}
          </div>
        )}
        {output?.warning && <p className="mt-4 rounded-md bg-amber-100 p-3">{output.warning}</p>}
        {v && (
          <section className={`mt-6 rounded-lg border-2 bg-white p-5 ${v.is_bot_indicated ? 'border-red-600' : 'border-emerald-600'}`}>
            <p className={`text-xl font-bold ${v.is_bot_indicated ? 'text-red-700' : 'text-emerald-700'}`}>{v.bot_status_label}</p>
            <p className="text-6xl font-bold tabular-nums">{v.similarity_percent.toFixed(2)}%</p>
            <div className="relative mt-3 h-4 bg-slate-200">
              <div className={`h-full ${v.is_bot_indicated ? 'bg-red-600' : 'bg-emerald-600'}`} style={{ width: `${v.similarity_percent}%` }} />
              <div className="absolute -top-1 left-[80%] h-6 w-0.5 bg-[#16213a]" />
            </div>
            <p className="mt-2">Garis menandai ambang 80%. LCS {v.lcs_length} dari {v.input_size} ID teman pertama.</p>
          </section>
        )}
      </div>
      {output && <Results rows={output.rows} scenario={output.scenario} pair={output.pair} logScale={logScale} setLogScale={setLogScale} />}
    </main>
  )
}
