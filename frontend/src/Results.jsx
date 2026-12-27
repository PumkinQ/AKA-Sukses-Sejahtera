import { useRef } from 'react'
import { Chart as ChartJS, CategoryScale, LinearScale, LogarithmicScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js'
import { Line } from 'react-chartjs-2'
import { MOCK } from './api'

ChartJS.register(CategoryScale, LinearScale, LogarithmicScale, PointElement, LineElement, Title, Tooltip, Legend)

const whiteBackground = {
  id: 'whiteBackground',
  beforeDraw({ ctx, width, height }) {
    ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); ctx.restore()
  },
}
const COLUMNS = ['n', 'lcs_length', 'similarity_percent', 'iterative_ms', 'recursive_ms']
export const SCENARIOS = { real: 'Real SNAP', best: 'Best Case', worst: 'Worst Case' }
const ms = (v) => (v == null ? '-' : v.toFixed(4))

function download(href, name) {
  const a = document.createElement('a')
  a.href = href; a.download = name; a.click()
}

export default function Results({ rows, scenario, logScale, setLogScale }) {
  const chart = useRef(null)
  const file = `${MOCK ? 'MOCK_' : ''}lcs_${scenario}`

  const exportCsv = () => {
    const csv = [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => r[c] ?? '').join(','))].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    download(url, `${file}.csv`)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const line = (label, key, color, pointStyle) => ({
    label, borderColor: color, backgroundColor: color, pointStyle, pointRadius: 5,
    data: rows.map((r) => (logScale && r[key] <= 0 ? null : r[key])),
  })
  const data = {
    labels: rows.map((r) => r.n),
    datasets: [line('Iteratif', 'iterative_ms', '#2457d6', 'circle'), line('Rekursif', 'recursive_ms', '#e0701b', 'rectRot')],
  }
  const options = {
    responsive: true, maintainAspectRatio: false, devicePixelRatio: 3, animation: false,
    plugins: { title: { display: true, text: `Running time LCS, skenario ${SCENARIOS[scenario]}${MOCK ? ' (DATA TIRUAN)' : ''}` } },
    scales: {
      x: { title: { display: true, text: 'Input Size n' } },
      y: { type: logScale ? 'logarithmic' : 'linear', title: { display: true, text: 'Running Time (ms)' } },
    },
  }

  return (
    <section className="mt-6 rounded-lg bg-white p-5">
      <h2 className="text-xl font-bold">Running time, {SCENARIOS[scenario]}</h2>
      <div className="mt-3 h-80"><Line ref={chart} data={data} options={options} plugins={[whiteBackground]} /></div>
      <div className="my-4 flex flex-wrap items-center gap-3">
        <label className="mr-auto flex items-center gap-2">
          <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} /> Skala logaritmik
        </label>
        <button className="btn" onClick={() => download(chart.current.toBase64Image(), `${file}.png`)}>Download Grafik (PNG)</button>
        <button className="btn" onClick={exportCsv}>Export Tabel (CSV)</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right tabular-nums">
          <thead>
            <tr className="border-b-2 border-[#16213a]">
              {['n', 'Panjang LCS', 'Kemiripan', 'Iteratif (ms)', 'Rekursif (ms)'].map((h) => <th key={h} className="p-2">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-slate-200">
                <td className="p-2">{r.n}</td><td className="p-2">{r.lcs_length}</td>
                <td className="p-2">{r.similarity_percent.toFixed(2)}%</td>
                <td className="p-2">{ms(r.iterative_ms)}</td><td className="p-2">{ms(r.recursive_ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
