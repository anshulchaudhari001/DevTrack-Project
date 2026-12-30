import { taskService } from '../services/taskService'
import { useState, useEffect, useRef } from 'react'
import { toast } from 'react-toastify'
import { timerService } from '../services/timerService'
import {
  Play,
  Square,
  Clock,
  History,
  Trash2,
  Calendar,
  TrendingUp,
  Timer as TimerIcon,
} from 'lucide-react'

const Timer = () => {
  const [isRunning, setIsRunning] = useState(false)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [currentSession, setCurrentSession] = useState(null)
  const [todayStats, setTodayStats] = useState(null)
  const [weekStats, setWeekStats] = useState(null)
  const [sessionHistory, setSessionHistory] = useState([])
  const [description, setDescription] = useState('')

  const [tasks, setTasks] = useState([])
  const [taskId, setTaskId] = useState('')
  const [busy, setBusy] = useState(true)
  const version = useRef(0)
  const recover = async () => {
    const id = ++version.current
    try {
      const { data } = await timerService.getStatus()
      if (id !== version.current) return
      setCurrentSession(data.session)
      setIsRunning(data.isRunning)
      setElapsedTime(data.session?.elapsedTime || 0)
    } catch {
      toast.error('Could not synchronize the timer.')
    } finally {
      if (id === version.current) setBusy(false)
    }
  }
  const fetchTimerData = async () => {
    try {
      const [weekRes, historyRes] = await Promise.all([
        timerService.getWeek(),
        timerService.getHistory({ limit: 10 }),
      ])

      setTodayStats(weekRes.data)
      setWeekStats(weekRes.data)
      setSessionHistory(historyRes.data.sessions)
    } catch (err) {
      console.error('Failed to fetch timer data:', err)
    }
  }

  useEffect(() => {
    const refresh = () => {
      recover()
      fetchTimerData()
    }
    refresh()
    taskService
      .getAll()
      .then(({ data }) => setTasks(data.tasks))
      .catch(() => toast.error('Task list unavailable'))
    window.addEventListener('focus', refresh)
    const sync = setInterval(recover, 30000)
    return () => {
      window.removeEventListener('focus', refresh)
      clearInterval(sync)
    }
  }, [])
  useEffect(() => {
    if (!currentSession) return
    const start = Date.now() - currentSession.elapsedTime
    const tick = setInterval(() => setElapsedTime(Date.now() - start), 1000)
    return () => clearInterval(tick)
  }, [currentSession])
  const changeTimer = async (starting) => {
    setBusy(true)
    version.current++
    try {
      if (starting) {
        await timerService.start(description, taskId)
        toast.success('Timer started')
      } else {
        const { data } = await timerService.stop(currentSession._id)
        setDescription('')
        setTaskId('')
        toast.success('Saved ' + formatDuration(data.session.duration))
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Timer update failed')
    } finally {
      await recover()
      fetchTimerData()
    }
  }

  const handleDeleteSession = async (sessionId) => {
    if (!confirm('Are you sure you want to delete this session?')) return

    try {
      await timerService.delete(sessionId)
      toast.success('Session deleted')
      fetchTimerData()
    } catch (err) {
      console.error('Failed to delete session:', err)
      toast.error('Failed to delete session')
    }
  }

  const formatDuration = (ms) => {
    const seconds = Math.floor((ms / 1000) % 60)
    const minutes = Math.floor((ms / (1000 * 60)) % 60)
    const hours = Math.floor(ms / (1000 * 60 * 60))

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`
    } else {
      return `${seconds}s`
    }
  }

  const formatTimeDisplay = (ms) => {
    const seconds = Math.floor((ms / 1000) % 60)
    const minutes = Math.floor((ms / (1000 * 60)) % 60)
    const hours = Math.floor(ms / (1000 * 60 * 60))

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Time Tracker</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Daily and weekly totals use UTC and include completed sessions.
        </p>
      </div>

      {/* Timer Display */}
      <div className="bg-white dark:bg-dark-card rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="text-center">
          {/* Timer Circle */}
          <div
            className={`dial inline-flex items-center justify-center w-64 h-64 rounded-full border-8 ${
              isRunning
                ? 'border-primary-500 timer-running'
                : 'border-gray-200 dark:border-gray-700'
            }`}
          >
            <div className="text-center">
              <TimerIcon
                className={`w-12 h-12 mx-auto mb-2 ${
                  isRunning ? 'text-primary-500' : 'text-gray-400'
                }`}
              />
              <div
                className={`text-5xl font-mono font-bold ${
                  isRunning ? 'text-primary-600' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {formatTimeDisplay(elapsedTime)}
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                {isRunning ? 'Recording…' : 'Ready to start'}
              </p>
            </div>
          </div>

          {currentSession && (
            <p className="mt-4 dark:text-white break-words">{currentSession.description}</p>
          )}
          {!isRunning && (
            <div className="mt-6 max-w-md mx-auto">
              <select
                aria-label="Link timer to task"
                className="form-input mb-3 dark:bg-dark-bg dark:text-white"
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
              >
                <option value="">No linked task</option>
                {tasks.map((t) => (
                  <option value={t._id} key={t._id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <input
                maxLength={200}
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What are you working on? (optional)"
                className="form-input text-center dark:bg-dark-bg dark:border-gray-700 dark:text-white"
              />
            </div>
          )}

          {/* Control Buttons */}
          <div className="mt-8 flex justify-center gap-4">
            {!isRunning ? (
              <button
                disabled={busy}
                onClick={() => changeTimer(true)}
                className="btn-primary text-lg px-8 py-4 flex items-center gap-3"
              >
                <Play className="w-6 h-6" />
                Start Timer
              </button>
            ) : (
              <button
                disabled={busy}
                onClick={() => changeTimer(false)}
                className="btn-danger text-lg px-8 py-4 flex items-center gap-3"
              >
                <Square className="w-6 h-6" />
                Stop Timer
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Today's Time</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {todayStats?.todayHours || 0}h
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {todayStats?.todayMinutes || 0} minutes
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">This Week</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {weekStats?.thisWeekHours || 0}h
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {weekStats?.sessionCount || 0} sessions
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Daily Average</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {weekStats
                  ? (parseFloat(weekStats.thisWeekHours) / weekStats.daysElapsed).toFixed(1)
                  : 0}
                h
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">per day</p>
            </div>
          </div>
        </div>
      </div>

      {/* Session History */}
      <div className="bg-white dark:bg-dark-card rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <History className="w-5 h-5" />
            Recent Sessions
          </h3>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {sessionHistory.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              No sessions yet. Start tracking your time!
            </div>
          ) : (
            sessionHistory.map((session) => (
              <div
                key={session._id}
                className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {session.description || 'Coding Session'}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {new Date(session.startTime).toLocaleDateString()} at{' '}
                      {new Date(session.startTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-lg font-mono font-semibold text-gray-900 dark:text-white">
                    {formatDuration(session.duration)}
                  </span>
                  <button
                    onClick={() => handleDeleteSession(session._id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Timer
