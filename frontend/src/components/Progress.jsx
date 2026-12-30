import { useState, useEffect } from 'react'
import api from '../services/api'
import { Download } from 'lucide-react'

const levels = ['var(--line)', '#506936', '#789d47', '#9aca52', '#bcf56a']
const color = (m) => levels[m >= 120 ? 4 : m >= 60 ? 3 : m >= 30 ? 2 : m > 0 ? 1 : 0]
function exportReport(r) {
  const lines = [
    '# Weekly progress · ' + r.from + ' to ' + r.through + ' UTC',
    '',
    r.minutes +
      ' minutes · ' +
      r.activeDays +
      ' active days · ' +
      r.tasks.length +
      ' completed tasks',
    '',
  ]
  for (const t of r.tasks) {
    const title = t.title.replace(/[\r\n]/g, ' ').replace(/[\\[\]<>*_!~\x60]/g, '\\$&')
    lines.push('- ' + title + (t.githubUrl ? ' · [GitHub](' + t.githubUrl + ')' : ''))
  }
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/markdown' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'devtrack-' + r.from + '.md'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export default function Progress() {
  const [days, setDays] = useState([])
  const [offset, setOffset] = useState(0)
  const [report, setReport] = useState(null)
  const [error, setError] = useState(false)
  const [selected, setSelected] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    const load = async () => {
      try {
        const [a, b] = await Promise.all([
          api.get('/dashboard/heatmap', options),
          api.get('/dashboard/weekly?offset=' + offset, options),
        ])
        if (!controller.signal.aborted) {
          setDays(a.data)
          setReport(b.data)
          setError(false)
        }
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }
    load()
    const interval = setInterval(load, 300000)
    window.addEventListener('focus', load)
    return () => {
      clearInterval(interval)
      controller.abort()
      window.removeEventListener('focus', load)
    }
  }, [offset])
  const current = selected || days.at(-1)
  return (
    <div className="grid xl:grid-cols-2 gap-6 text-gray-900 dark:text-white">
      <section className="bg-white dark:bg-dark-card rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
        <h2 className="font-semibold text-lg">Focus heatmap</h2>
        <p className="text-sm text-gray-500 dark:text-gray-300 mb-4">
          Last 91 days · completed sessions in UTC
        </p>
        <div
          className="grid grid-flow-col grid-rows-7 gap-1"
          style={{ gridTemplateRows: 'repeat(7,1fr)', gridTemplateColumns: 'repeat(13,1fr)' }}
        >
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              title={d.date + ' · ' + d.minutes + ' min'}
              aria-label={d.date + ' · ' + d.minutes + ' minutes'}
              onFocus={() => setSelected(d)}
              onMouseEnter={() => setSelected(d)}
              onClick={() => setSelected(d)}
              className="h-5 rounded-sm hover:ring-2 focus:ring-2"
              style={{ background: color(d.minutes) }}
            />
          ))}
        </div>
        <div className="flex flex-wrap justify-between items-center text-xs mt-4 gap-2">
          <span>
            {current?.date} · {current?.minutes ?? 0} min
          </span>
          <span className="inline-flex items-center gap-1">
            0{' '}
            {levels.map((c) => (
              <i key={c} className="w-3 h-3 rounded-sm" style={{ background: c }} />
            ))}{' '}
            120+ min
          </span>
        </div>
      </section>
      <section className="bg-white dark:bg-dark-card rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h2 className="font-semibold text-lg">Weekly progress</h2>
          <select
            aria-label="Report week"
            className="bg-transparent text-sm dark:bg-dark-card"
            value={offset}
            onChange={(e) => {
              setReport(null)
              setOffset(Number(e.target.value))
            }}
          >
            {Array.from({ length: 13 }, (_, i) => (
              <option key={i} value={i}>
                {i === 0 ? 'This week' : i === 1 ? 'Last week' : i + ' weeks ago'}
              </option>
            ))}
          </select>
        </div>
        {error && <p role="alert">Refresh failed. Check your connection and try again.</p>}
        {report && (
          <>
            <p className="text-sm text-gray-500 dark:text-gray-300">
              {report.from} – {report.through} UTC
            </p>
            <p className="my-4 font-medium">
              {report.minutes} min · {report.activeDays} active days · {report.tasks.length} done
            </p>
            <ul className="space-y-2 max-h-36 overflow-auto text-sm">
              {report.tasks.map((t) => (
                <li className="break-words" key={t._id}>
                  ✓ {t.title}{' '}
                  {t.githubUrl && (
                    <a
                      href={t.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary-600 underline"
                    >
                      GitHub ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
            {!report.tasks.length && <p className="text-sm">No completed tasks in this week.</p>}
            <button
              type="button"
              className="btn-primary mt-4 inline-flex items-center gap-2"
              onClick={() => exportReport(report)}
            >
              <Download size={16} />
              Download Markdown
            </button>
          </>
        )}
      </section>
    </div>
  )
}
