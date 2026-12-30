import Progress from '../components/Progress'
import { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import { dashboardService } from '../services/dashboardService'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts'
import { BarChart3, Calendar, TrendingUp, Clock, CheckSquare, Filter } from 'lucide-react'

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(7)

  useEffect(() => {
    let active = true
    const fetchAnalytics = async () => {
      try {
        const response = await dashboardService.getAnalytics(days)
        if (active) setAnalytics(response.data)
      } catch (err) {
        console.error('Failed to fetch analytics:', err)
        toast.error('Failed to load analytics data')
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchAnalytics()
    return () => {
      active = false
    }
  }, [days])

  const statusColors = {
    Todo: '#9ca3af',
    InProgress: 'var(--lime)',
    Done: 'var(--purple)',
  }

  const priorityColors = {
    Low: 'var(--purple)',
    Medium: '#f59e0b',
    High: '#ef4444',
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const taskStatusData =
    analytics?.taskDistribution?.byStatus?.map((item) => ({
      name: item.status === 'InProgress' ? 'In Progress' : item.status,
      value: item.count,
      color: statusColors[item.status],
    })) || []

  const taskPriorityData =
    analytics?.taskDistribution?.byPriority?.map((item) => ({
      name: item.priority,
      value: item.count,
      color: priorityColors[item.priority],
    })) || []

  const dailyCodingData =
    analytics?.dailyStats?.coding?.map((day) => ({
      date: day.date.slice(5),
      hours: parseFloat(day.hours),
      minutes: day.minutes,
    })) || []

  const dailyTasksData =
    analytics?.dailyStats?.tasks?.map((day) => ({
      date: day.date.slice(5),
      completed: day.tasksCompleted,
      created: day.tasksCreated,
    })) || []

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Detailed insights into your productivity
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="form-input dark:bg-dark-card dark:border-gray-700 dark:text-white"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
        </div>
      </div>

      <Progress />
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Daily Coding Time */}
        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Daily Coding Time
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Hours spent coding per day</p>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyCodingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="date" stroke="var(--muted)" fontSize={12} />
                <YAxis
                  stroke="var(--muted)"
                  fontSize={12}
                  label={{ value: 'Hours', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                  }}
                  formatter={(value) => [`${value} hours`, 'Coding Time']}
                />
                <Bar dataKey="hours" fill="var(--lime)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Completion Trend */}
        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Task Activity</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Tasks created vs completed</p>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTasksData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="date" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="completed"
                  stroke="var(--purple)"
                  strokeWidth={2}
                  dot={{ fill: 'var(--purple)' }}
                  name="Completed"
                />
                <Line
                  type="monotone"
                  dataKey="created"
                  stroke="var(--lime)"
                  strokeWidth={2}
                  dot={{ fill: 'var(--lime)' }}
                  name="Created"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Status Distribution */}
        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <CheckSquare className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Task Status</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Distribution by status</p>
            </div>
          </div>

          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value, percent }) =>
                    `${name}: ${value} (${(percent * 100).toFixed(0)}%)`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {taskStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Priority Distribution */}
        <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Task Priority</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Distribution by priority</p>
            </div>
          </div>

          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskPriorityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value, percent }) =>
                    `${name}: ${value} (${(percent * 100).toFixed(0)}%)`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {taskPriorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="bg-white dark:bg-dark-card rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
          Summary Statistics
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-gray-900 dark:text-white">
              {Math.floor(
                (analytics?.dailyStats?.coding?.reduce((sum, day) => sum + day.duration, 0) || 0) /
                  60000
              )}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Minutes Coded</p>
          </div>

          <div className="text-center">
            <p className="text-3xl font-bold text-gray-900 dark:text-white">
              {analytics?.dailyStats?.tasks?.reduce((sum, day) => sum + day.tasksCompleted, 0) || 0}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Tasks Completed</p>
          </div>

          <div className="text-center">
            <p className="text-3xl font-bold text-gray-900 dark:text-white">
              {analytics?.dailyStats?.tasks?.reduce((sum, day) => sum + day.tasksCreated, 0) || 0}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Tasks Created</p>
          </div>

          <div className="text-center">
            <p className="text-3xl font-bold text-gray-900 dark:text-white">
              {dailyCodingData.length > 0
                ? (
                    dailyCodingData.reduce((sum, day) => sum + day.hours, 0) /
                    dailyCodingData.length
                  ).toFixed(1)
                : 0}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Avg Hours/Day</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Analytics
