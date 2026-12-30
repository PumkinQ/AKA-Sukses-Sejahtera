import { useRef } from 'react'
import { Chart as ChartJS, LinearScale, LogarithmicScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(LinearScale, LogarithmicScale, PointElement, LineElement, Title, Tooltip, Legend)

const whiteBackground = {
  id: 'whiteBackground',
  beforeDraw({ ctx, width, height }) {
    ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); ctx.restore()
  },
}
export const SCENARIOS = { real: 'Real SNAP', best: 'Best Case', worst: 'Worst Case' }
// Dipakai bersama oleh tabel dan CSV supaya isinya selalu sama.
const COLUMNS = [
  ['n', 'n', String],
  ['Panjang LCS', 'lcs_length', String],
  ['Kemiripan (%)', 'similarity_percent', (v) => v.toFixed(2)],
  ['Iteratif (ms)', 'iterative_ms', (v) => v.toFixed(4)],
  ['Rekursif (ms)', 'recursive_ms', (v) => v.toFixed(4)],
]
const cell = (row, key, format) => (row[key] == null ? '-' : format(row[key]))

function download(href, name) {
  const a = document.createElement('a')
  a.href = href; a.download = name; a.click()
}

export default function Results({ rows, scenario, pair, logScale, setLogScale }) {
  const chart = useRef(null)
  const file = ['lcs', scenario, ...(pair ?? [])].join('_')
  const title = SCENARIOS[scenario] + (pair ? ` (${pair.join(' vs ')})` : '')

  const exportCsv = () => {
    const csv = [COLUMNS.map(([header]) => header), ...rows.map((r) => COLUMNS.map(([, key, format]) => cell(r, key, format)))].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    download(url, `${file}.csv`)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const line = (label, key, color, pointStyle) => rows.some((r) => r[key] != null) && ({
    label, borderColor: color, backgroundColor: color, pointStyle, pointRadius: 5,
    data: rows.map((r) => ({ x: r.n, y: logScale && r[key] <= 0 ? null : r[key] })),
  })
  const data = {
    datasets: [line('Iteratif', 'iterative_ms', '#2457d6', 'circle'), line('Rekursif', 'recursive_ms', '#e0701b', 'rectRot')].filter(Boolean),
  }
  const options = {
    responsive: true, maintainAspectRatio: false, devicePixelRatio: 3, animation: false, locale: 'en-US',
    plugins: { title: { display: true, text: `Running time LCS, skenario ${title}` } },
    scales: {
      x: { type: 'linear', ticks: { precision: 0, format: { useGrouping: false } }, title: { display: true, text: 'Input Size n' } },
      y: { type: logScale ? 'logarithmic' : 'linear', ticks: { format: { maximumSignificantDigits: 4, useGrouping: false } }, title: { display: true, text: 'Running Time (ms)' } },
    },
  }

  return (
    <section className="mt-6 rounded-lg bg-white p-5">
      <h2 className="text-xl font-bold">Running time, {title}</h2>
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
              {COLUMNS.map(([header]) => <th key={header} className="p-2">{header}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-slate-200">
                {COLUMNS.map(([header, key, format]) => <td key={header} className="p-2">{cell(r, key, format)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
