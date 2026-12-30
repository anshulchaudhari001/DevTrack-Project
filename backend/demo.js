const { randomUUID } = require('node:crypto')
const session = require('./session')
const User = require('./models/User')
const Task = require('./models/Task')
const Session = require('./models/TimerSession')
const { DAY, midnight } = require('./metrics')

module.exports = async (req, res) => {
  const expiresAt = new Date(Date.now() + DAY)
  const user = await User.create({
    name: 'Alex Morgan',
    email: randomUUID() + '@example.invalid',
    password: randomUUID(),
    expiresAt,
  })
  const common = { userId: user._id, expiresAt }
  await Task.insertMany(
    [
      'Review keyboard navigation',
      'Ship the settings page',
      'Write the API guide',
      'Add chart tooltips',
      'Test the search filters',
      'Update the release notes',
      'Improve loading states',
      'Plan the next sprint',
    ].map((title, i) => ({
      ...common,
      title,
      status: i < 4 ? 'Done' : i < 6 ? 'InProgress' : 'Todo',
      priority: ['High', 'Medium', 'Low'][i % 3],
      createdAt: new Date(midnight() - (i + 3) * DAY),
      completedAt: i < 4 ? new Date(Date.now() - i * DAY) : null,
    }))
  )
  const sessions = []
  for (let i = 1; i <= 90; i++) {
    if (i % 6 === 0 || i % 11 === 0) continue
    const duration = (15 + ((i * 43) % 165)) * 60000,
      start = midnight() - i * DAY + 9 * 3600000
    sessions.push({
      ...common,
      description: ['Code review', 'Interface design', 'API tests'][i % 3],
      startTime: new Date(start),
      endTime: new Date(start + duration),
      duration,
      isRunning: false,
    })
  }
  await Session.insertMany(sessions)
  await session.issue(res, user)
  res.status(201).json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      expiresAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      skills: [],
    },
  })
}
