const router = require('express').Router()
const Task = require('../models/Task')
const run = require('../run')
router.use(require('../middleware/verifyToken'))
router.param('id', (req, res, next, id) =>
  /^[a-f\d]{24}$/i.test(id) ? next() : res.status(400).json({ error: 'Invalid task ID' })
)
const scope = (req) => ({ _id: req.params.id, userId: req.user.id })
const missing = (res) => res.status(404).json({ error: 'Task not found' })
router.get(
  '/',
  run(async (req, res) => {
    const query = { userId: req.user.id }
    for (const key of ['status', 'priority'])
      if (req.query[key]) {
        if (!Task.schema.path(key).enumValues.includes(req.query[key]))
          return res.status(400).json({ error: 'Invalid filter' })
        query[key] = req.query[key]
      }
    const { sortBy = 'createdAt', order } = req.query
    if (!['createdAt', 'updatedAt', 'priority', 'dueDate', 'title', 'status'].includes(sortBy))
      return res.status(400).json({ error: 'Invalid sort' })
    const tasks = await Task.find(query).sort({ [sortBy]: order === 'asc' ? 1 : -1 })
    res.json({ count: tasks.length, tasks })
  })
)
router.get(
  '/:id',
  run(async (req, res) => {
    const task = await Task.findOne(scope(req))
    return task ? res.json(task) : missing(res)
  })
)
const save = (mode) =>
  run(async (req, res) => {
    const task =
      mode === 'create'
        ? new Task({ userId: req.user.id, expiresAt: req.user.demoUntil })
        : await Task.findOne(scope(req))
    if (!task) return missing(res)
    const fields =
      mode === 'status'
        ? ['status']
        : ['title', 'description', 'priority', 'status', 'dueDate', 'githubUrl']
    if (mode === 'status' && !req.body.status)
      return res.status(400).json({ error: 'Status required' })
    for (const key of fields)
      if (Object.hasOwn(req.body, key)) {
        const value = req.body[key]
        if (key === 'dueDate' && (value === '' || value === null)) {
          task.dueDate = null
          continue
        }
        if (typeof value !== 'string') return res.status(400).json({ error: 'Invalid ' + key })
        task[key] = value
      }
    if (task.isNew || task.isModified('status'))
      task.completedAt = task.status === 'Done' ? new Date() : null
    await task.save()
    res.status(mode === 'create' ? 201 : 200).json({ task })
  })
router.post('/', save('create'))
router.put('/:id', save('edit'))
router.put('/:id/status', save('status'))
router.delete(
  '/:id',
  run(async (req, res) => {
    if (!(await Task.findOneAndDelete(scope(req)))) return missing(res)
    res.json({ message: 'Task deleted' })
  })
)
module.exports = router
