import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/useAuth'
import Link from 'next/link'
import {
  AreaChart,
  Area,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from 'recharts'
import {
  CalendarDays,
  ArrowUpRight,
  Plus,
  Play,
  Square,
  ListChecks,
  CircleCheck,
  Clock3,
  Flame,
  ArrowRight,
  ChevronDown,
  Activity,
  Circle,
} from 'lucide-react'
import { toast } from 'react-toastify'
import api from '../services/api'
import { taskService } from '../services/taskService'
import { timerService } from '../services/timerService'
import TaskModal from '../components/TaskModal'
import Terrain from '../components/Terrain'
const duration = (ms) => Math.floor(ms / 3600000) + 'h ' + Math.floor((ms % 3600000) / 60000) + 'm'
const day = (s, options) => new Date(s).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })
function Stat({ label, value, caption, icon: Icon, tone, children, href }) {
  return (
    <Link href={href} className="stat surface" style={{ '--tone': tone }}>
      <div className="row">
        <Icon size={18} />
        {label}
      </div>
      <strong>{value}</strong>
      <small>{caption}</small>
      {children}
    </Link>
  )
}
function Spark({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.duration))
  return (
    <div className="spark">
      {rows.map((r) => (
        <i key={r.date} style={{ height: Math.max(6, (r.duration / max) * 100) + '%' }} />
      ))}
    </div>
  )
}
function Clock({ session }) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const seconds = Math.max(0, Math.floor((now - new Date(session.startTime)) / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export default function Dashboard() {
  const { user } = useAuth()
  const [payload, set] = useState(null),
    [error, fail] = useState(false),
    [modal, show] = useState(false),
    [period, choose] = useState(7),
    [busy, block] = useState(false)
  const load = useCallback(async () => {
    try {
      const [tasks, heat, active, history] = await Promise.all([
        taskService.getAll(),
        api.get('/dashboard/heatmap'),
        timerService.getStatus(),
        timerService.getHistory({ limit: 5 }),
      ])
      set({
        tasks: tasks.data.tasks,
        days: heat.data,
        timer: active.data.session,
        history: history.data.sessions,
      })
      fail(false)
    } catch {
      fail(true)
    }
  }, [])
  useEffect(() => {
    const id = setTimeout(load, 0)
    window.addEventListener('focus', load)
    return () => {
      clearTimeout(id)
      window.removeEventListener('focus', load)
    }
  }, [load])
  const change = async (fn) => {
    block(true)
    try {
      await fn()
      show(false)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Unable to save changes')
    } finally {
      await load()
      block(false)
    }
  }
  if (error)
    return (
      <button className="btn-secondary" onClick={load}>
        Could not load your workspace. Retry
      </button>
    )
  if (!payload) return <p role="status">Loading your workspace…</p>
  const { tasks, days, timer, history } = payload
  const queue = tasks
    .filter((t) => t.status !== 'Done')
    .sort((a, b) => Number(b.status === 'InProgress') - Number(a.status === 'InProgress'))
  const complete = tasks.length - queue.length,
    percent = tasks.length ? Math.round((complete * 100) / tasks.length) : 0
  const week = days.slice(-7),
    sum = (rows) => rows.reduce((n, r) => n + r.duration, 0)
  const series = days
    .slice(-period)
    .map((r) => ({
      ...r,
      name: day(r.date, period === 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' }),
    }))
  const active = week.filter((r) => r.duration > 0).length
  return (
    <>
      <section className="hero">
        <Terrain />
        <div className="hero-copy">
          <div className="eyebrow">
            <CalendarDays size={15} />
            {day(days.at(-1).date, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
          <h1>
            Welcome back, <em>{user.name.split(' ')[0]}.</em>
          </h1>
          <div className="actions">
            <button className="btn-primary" onClick={() => show(true)}>
              <Plus size={17} />
              New Task
            </button>
            <button
              disabled={busy}
              className="btn-secondary"
              onClick={() =>
                change(() =>
                  timer ? timerService.stop(timer._id) : timerService.start('Focus session')
                )
              }
            >
              {timer ? (
                <>
                  <Square size={13} fill="currentColor" />
                  Stop <Clock session={timer} />
                </>
              ) : (
                <>
                  <Play size={15} fill="currentColor" />
                  Start timer
                </>
              )}
            </button>
          </div>
        </div>
      </section>
      <section className="stats">
        <Stat
          href="/dashboard/timer"
          icon={Clock3}
          label="Focus time"
          value={duration(sum(week))}
          caption="Last 7 days"
          tone="var(--lime)"
        >
          <Spark rows={days.slice(-12)} />
        </Stat>
        <Stat
          href="/dashboard/tasks"
          icon={ListChecks}
          label="Total Tasks"
          value={tasks.length}
          caption={queue.length + ' open'}
          tone="var(--purple)"
        >
          <span className="ticks">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} style={{ opacity: i < (12 * percent) / 100 ? 1 : 0.2 }} />
            ))}
          </span>
        </Stat>
        <Stat
          href="/dashboard/tasks"
          icon={CircleCheck}
          label="Completed"
          value={complete}
          caption={percent + '% of tasks'}
          tone="var(--aqua)"
        >
          <span className="pie" style={{ '--arc': percent + '%' }} />
        </Stat>
        <Stat
          href="/dashboard/analytics"
          icon={Flame}
          label="Active days"
          value={active + ' / 7'}
          caption="Last 7 days"
          tone="var(--peach)"
        >
          <span className="dots">
            {week.map((d) => (
              <i key={d.date} style={{ opacity: d.duration ? 1 : 0.17 }} />
            ))}
          </span>
        </Stat>
      </section>
      <section className="overview">
        <article className="surface panel">
          <div className="split">
            <h2>Focus activity</h2>
            <label className="selector">
              <select
                aria-label="Focus history"
                value={period}
                onChange={(e) => choose(+e.target.value)}
              >
                {[7, 14, 30].map((n) => (
                  <option value={n} key={n}>
                    Last {n} days
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
          <p className="legend">
            <i />
            {duration(sum(series))} tracked
          </p>
          <div className="plot">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 12, right: 18, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--lime)" stopOpacity=".33" />
                    <stop offset="100%" stopColor="var(--lime)" stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 5" />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  tickMargin={12}
                  stroke="var(--muted)"
                  axisLine={false}
                  fontSize={11}
                  minTickGap={16}
                  height={34}
                />
                <YAxis
                  width={35}
                  axisLine={false}
                  stroke="var(--muted)"
                  tickLine={false}
                  fontSize={11}
                  tickFormatter={(v) => v + 'h'}
                />
                <Tooltip
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <div className="tip">
                        {payload[0].payload.date} · {duration(payload[0].payload.duration)}
                      </div>
                    ) : null
                  }
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="var(--lime)"
                  strokeWidth={2.5}
                  fill="url(#area)"
                  dot={period === 7 ? { r: 4, fill: 'var(--card)', strokeWidth: 2 } : false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="surface panel">
          <div className="split">
            <h2>
              Up next <span>{queue.length}</span>
            </h2>
            <Link className="sub" href="/dashboard/tasks">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>
          {queue.slice(0, 4).map((t) => (
            <div key={t._id} className="nextrow">
              <button
                disabled={busy}
                aria-label={'Complete ' + t.title}
                onClick={() => change(() => taskService.updateStatus(t._id, 'Done'))}
              >
                <Circle size={18} />
              </button>
              <Link href="/dashboard/tasks">{t.title}</Link>
              <small className={t.priority}>{t.priority}</small>
            </div>
          ))}
          {!queue.length && (
            <p className="blank">All caught up. Create a task when you’re ready.</p>
          )}
          <button className="add" onClick={() => show(true)}>
            <Plus size={16} />
            Add task
          </button>
        </article>
      </section>
      <article className="surface panel sessions">
        <div className="split">
          <h2>Recent sessions</h2>
          <Link href="/dashboard/timer" className="sub">
            Open timer <ArrowRight size={15} />
          </Link>
        </div>
        {history.map((s) => (
          <div className="nextrow" key={s._id}>
            <Activity size={17} />
            <strong>{s.description || 'Focus session'}</strong>
            <small>{day(s.startTime, { month: 'short', day: 'numeric' })}</small>
            <span>{duration(s.duration)}</span>
          </div>
        ))}
        {!history.length && <p className="blank">Your first completed session will appear here.</p>}
      </article>
      {modal && (
        <TaskModal
          isOpen
          onClose={() => show(false)}
          onSubmit={(values) => !busy && change(() => taskService.create(values))}
        />
      )}
    </>
  )
}
