const router = require('express').Router()
const Session = require('../models/TimerSession')
const Task = require('../models/Task')
const run = require('../run')
const { timeTotals } = require('../metrics')
router.use(require('../middleware/verifyToken'))
const active = (req) => ({ userId: req.user.id, isRunning: true })
router.get(
  '/history',
  run(async (req, res) => {
    const limit = Number(req.query.limit || 50)
    const days = Number(req.query.days || 365)
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 200 ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > 3650
    )
      return res.status(400).json({ error: 'Invalid history range' })
    const sessions = await Session.find({
      userId: req.user.id,
      isRunning: { $ne: true },
      startTime: { $gte: new Date(Date.now() - days * 86400000) },
    })
      .sort({ startTime: -1 })
      .limit(limit)
      .lean()
    res.json({ sessions: sessions.map(require('../sessionView')), count: sessions.length })
  })
)
for (const period of ['today', 'week'])
  router.get(
    '/' + period,
    run(async (req, res) => {
      const totals = await timeTotals(req.user.id)
      res.json({
        ...totals,
        sessionCount: totals.sessionCount[period === 'week' ? 'thisWeek' : 'today'],
      })
    })
  )
router.post(
  '/start',
  run(async (req, res) => {
    const { description = '', taskId } = req.body
    if (typeof description !== 'string')
      return res.status(400).json({ error: 'Invalid description' })
    const task = taskId ? await Task.findOne({ _id: taskId, userId: req.user.id }) : null
    if (taskId && !task) return res.status(404).json({ error: 'Task not found' })
    try {
      const session = await Session.create({
        ...active(req),
        expiresAt: req.user.demoUntil,
        description: description.trim() || task?.title || '',
        taskId: task?._id,
      })
      res.status(201).json({ session })
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ error: 'A timer is already running.' })
      throw err
    }
  })
)
router.post(
  '/stop',
  run(async (req, res) => {
    const query = active(req)
    if (req.body.sessionId) query._id = req.body.sessionId
    const session = await Session.findOneAndUpdate(
      query,
      [
        {
          $set: {
            isRunning: false,
            endTime: '$$NOW',
            duration: { $max: [0, { $subtract: ['$$NOW', '$startTime'] }] },
          },
        },
      ],
      { returnDocument: 'after', updatePipeline: true }
    )
    if (!session) return res.status(409).json({ error: 'Timer already stopped or replaced.' })
    res.json({ session })
  })
)
router.get(
  '/status',
  run(async (req, res) => {
    const session = await Session.findOne(active(req)).lean()
    if (session) session.elapsedTime = Math.max(0, Date.now() - session.startTime)
    res.json({ isRunning: !!session, session })
  })
)
router.delete(
  '/:id',
  run(async (req, res) => {
    const deleted = await Session.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
      isRunning: { $ne: true },
    })
    if (!deleted) return res.status(404).json({ error: 'Completed session not found' })
    res.json({ message: 'Session deleted' })
  })
)
module.exports = router
