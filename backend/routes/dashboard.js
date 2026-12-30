const router = require('express').Router()
const Task = require('../models/Task')
const TimerSession = require('../models/TimerSession')
const verifyToken = require('../middleware/verifyToken')
const run = require('../run')
const { analytics, timeTotals, coding, DAY, midnight, date, minutes } = require('../metrics')
router.get(
  '/summary',
  verifyToken,
  run(async (req, res) => {
    const userId = req.user.id
    const [rows, codingTime] = await Promise.all([
      Task.find({ userId }).select('priority status').lean(),
      timeTotals(userId),
    ])
    const count = (status) => rows.filter((r) => r.status === status).length
    const total = rows.length,
      done = count('Done')
    res.json({
      tasks: {
        total,
        done,
        todo: count('Todo'),
        inProgress: count('InProgress'),
        completionRate: total ? Math.round((100 * done) / total) : 0,
      },
      codingTime,
      productivity: {
        highPriorityTasks: rows.filter((r) => r.priority === 'High' && r.status !== 'Done').length,
      },
    })
  })
)
router.get(
  '/analytics',
  verifyToken,
  run(async (req, res) => {
    const days = Number(req.query.days ?? 7)
    if (!Number.isInteger(days) || days < 1 || days > 366)
      return res.status(400).json({ error: 'Choose 1 to 366 days' })
    res.json(await analytics(req.user.id, days))
  })
)
router.get(
  '/heatmap',
  verifyToken,
  run(async (req, res) => {
    const to = midnight() + DAY
    res.json(await coding(req.user.id, to - 91 * DAY, to))
  })
)
// Recompute automatically from the current task state so corrections and deletions are reflected.
router.get(
  '/weekly',
  verifyToken,
  run(async (req, res) => {
    const today = midnight(),
      offset = Number(req.query.offset ?? 0)
    if (!Number.isInteger(offset) || offset < 0 || offset > 52)
      return res.status(400).json({ error: 'Invalid week' })
    const start = today - (((new Date(today).getUTCDay() + 6) % 7) + 7 * offset) * DAY
    const end = Math.min(today + DAY, start + 7 * DAY)
    const [tasks, days] = await Promise.all([
      Task.find({
        userId: req.user.id,
        status: 'Done',
        completedAt: { $gte: new Date(start), $lt: new Date(end) },
      })
        .select('title githubUrl completedAt')
        .sort({ completedAt: -1 })
        .lean(),
      coding(req.user.id, start, end),
    ])
    res.json({
      from: date(start),
      through: date(end - DAY),
      tasks,
      minutes: minutes(days.reduce((n, d) => n + d.duration, 0)),
      activeDays: days.filter((d) => d.duration > 0).length,
    })
  })
)
// @route   GET /api/dashboard/activity
// @desc    Get recent activity feed
// @access  Private
router.get('/activity', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id
    const limit = Number(req.query.limit ?? 10)
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
      return res.status(400).json({ error: 'Invalid limit' })

    // Get recent tasks
    const recentTasks = await Task.find({ userId })
      .sort({ updatedAt: -1 })
      .limit(parseInt(limit))
      .select('title status updatedAt createdAt')

    // Get recent timer sessions
    const recentSessions = await TimerSession.find({ userId })
      .sort({ startTime: -1 })
      .limit(parseInt(limit))
      .select('startTime endTime duration description isRunning')
      .lean()

    // Combine and sort activities
    const activities = [
      ...recentTasks.map((task) => ({
        type: 'task',
        action: task.createdAt.getTime() === task.updatedAt.getTime() ? 'created' : 'updated',
        title: task.title,
        status: task.status,
        timestamp: task.updatedAt,
      })),
      ...recentSessions.map(require('../sessionView')).map((session) => ({
        type: 'coding',
        action: session.isRunning ? 'started' : 'completed',
        duration: session.duration,
        description: session.description,
        timestamp: session.startTime,
      })),
    ]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, parseInt(limit))

    res.json({
      activities,
      count: activities.length,
    })
  } catch (err) {
    console.error('Activity feed error:', err)
    res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
