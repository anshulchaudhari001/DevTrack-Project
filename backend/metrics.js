const Task = require('./models/Task')
const Session = require('./models/TimerSession')
const { Types } = require('mongoose')
const DAY = 86400000
const midnight = (now = Date.now()) => Math.floor(+now / DAY) * DAY
const date = (ms) => new Date(ms).toISOString().slice(0, 10)
const hours = (ms) => Number((ms / 3600000).toFixed(2))
const minutes = (ms) => Math.floor(ms / 60000)
const userId = (id) => new Types.ObjectId(id)
const dayGroup = (field) => ({
  $group: {
    _id: { $dateToString: { date: field, format: '%Y-%m-%d', timezone: 'UTC' } },
    count: { $sum: 1 },
  },
})
// Split sessions at UTC midnight, clipping to the requested reporting window.
async function coding(id, from, to) {
  const rows = await Session.aggregate([
    {
      $match: {
        userId: userId(id),
        isRunning: { $ne: true },
        startTime: { $lt: new Date(to) },
        endTime: { $gt: new Date(from) },
      },
    },
    {
      $project: {
        a: { $max: [from, { $toLong: '$startTime' }] },
        b: { $min: [to, { $toLong: '$endTime' }] },
      },
    },
    {
      $project: {
        a: 1,
        b: 1,
        days: {
          $range: [
            { $toInt: { $floor: { $divide: ['$a', DAY] } } },
            { $toInt: { $ceil: { $divide: ['$b', DAY] } } },
          ],
        },
      },
    },
    { $unwind: '$days' },
    { $set: { start: { $multiply: ['$days', DAY] } } },
    {
      $group: {
        _id: '$start',
        duration: {
          $sum: {
            $subtract: [{ $min: ['$b', { $add: ['$start', DAY] }] }, { $max: ['$a', '$start'] }],
          },
        },
        sessions: { $sum: 1 },
      },
    },
  ])
  const lookup = new Map(rows.map((r) => [r._id, r]))
  return Array.from({ length: (to - from) / DAY }, (_, i) => {
    const start = from + i * DAY
    const { duration = 0, sessions = 0 } = lookup.get(start) || {}
    return {
      date: date(start),
      duration,
      sessions,
      hours: hours(duration),
      minutes: minutes(duration),
    }
  })
}
async function timeTotals(id) {
  const today = midnight()
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY
  const [rows, count] = await Promise.all([
    coding(id, monday, today + DAY),
    Session.countDocuments({
      userId: id,
      isRunning: { $ne: true },
      endTime: { $gt: new Date(monday) },
      startTime: { $lt: new Date(today + DAY) },
    }),
  ])
  const week = rows.reduce((sum, r) => sum + r.duration, 0)
  const last = rows.at(-1)
  return {
    today: last.duration,
    todayHours: last.hours,
    todayMinutes: last.minutes,
    thisWeek: week,
    thisWeekHours: hours(week),
    sessionCount: { today: last.sessions, thisWeek: count },
    daysElapsed: rows.length,
    dailyStats: rows,
  }
}
async function analytics(id, days) {
  const to = midnight() + DAY,
    from = to - days * DAY
  const range = { $gte: new Date(from), $lt: new Date(to) }
  const [[stats], daily, recentTasks, recentSessions] = await Promise.all([
    Task.aggregate([
      { $match: { userId: userId(id) } },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          created: [{ $match: { createdAt: range } }, dayGroup('$createdAt')],
          done: [{ $match: { status: 'Done', completedAt: range } }, dayGroup('$completedAt')],
        },
      },
    ]),
    coding(id, from, to),
    Task.find({ userId: id }).sort({ updatedAt: -1 }).limit(5).lean(),
    Session.find({ userId: id, isRunning: { $ne: true } })
      .sort({ endTime: -1 })
      .limit(5)
      .lean(),
  ])
  const counts = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]))
  const done = counts(stats.done),
    created = counts(stats.created)
  return {
    taskDistribution: {
      byStatus: stats.byStatus.map((r) => ({ status: r._id, count: r.count })),
      byPriority: stats.byPriority.map((r) => ({ priority: r._id, count: r.count })),
    },
    dailyStats: {
      coding: daily,
      tasks: daily.map(({ date }) => ({
        date,
        tasksCompleted: done[date] || 0,
        tasksCreated: created[date] || 0,
      })),
    },
    recentActivity: { tasks: recentTasks, sessions: recentSessions.map(require('./sessionView')) },
  }
}
module.exports = { analytics, coding, timeTotals, DAY, midnight, date, minutes }
