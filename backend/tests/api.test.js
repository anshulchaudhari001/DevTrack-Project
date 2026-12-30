const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const { MongoMemoryServer } = require('mongodb-memory-server-core')
const request = require('supertest')
const app = require('../server')
const Session = require('../models/TimerSession')
const Cache = require('../models/GitHubProfileCache')
const { DAY, midnight, analytics } = require('../metrics')
let db, a, b
const password = 'test-pass-1234'
const call = (user, method, url) =>
  request(app)
    [method]('/api/' + url)
    .set('Cookie', user.cookie)
    .set('X-DevTrack', 'web')
const account = (response) => ({
  ...response.body,
  cookie: response.headers['set-cookie'][0].split(';')[0],
})
const register = async (name) =>
  account(
    await request(app)
      .post('/api/auth/register')
      .set('X-DevTrack', 'web')
      .send({ name, email: name + '@example.org', password })
      .expect(201)
  )
before(async () => {
  db = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '8.0.12' },
  })
  await mongoose.connect(db.getUri())
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  a = await register('alice')
  b = await register('bob')
})
after(async () => {
  await mongoose.disconnect()
  await db?.stop()
})
test('authentication and profile privacy', async () => {
  await request(app).get('/api/tasks').expect(401)
  const login = await request(app)
    .post('/api/auth/login')
    .set('X-DevTrack', 'web')
    .send({ email: 'alice@example.org', password })
    .expect(200)
  assert.equal(login.body.user.id, a.user.id)
  assert.equal((await call(a, 'get', 'auth/me')).body.password, undefined)
  await call(a, 'put', 'auth/me').send({ githubUsername: 'a/b' }).expect(400)
})
test('commit links, weekly recap, ownership and reopening', async () => {
  const githubUrl = 'https://github.com/sample/project/commit/1234567'
  const {
    body: { task },
  } = await call(a, 'post', 'tasks')
    .send({ title: 'Release', githubUrl, status: 'Done' })
    .expect(201)
  assert.ok(task.completedAt)
  await call(b, 'put', 'tasks/' + task._id)
    .send({ title: 'Other' })
    .expect(404)
  await call(b, 'delete', 'tasks/' + task._id).expect(404)
  await call(b, 'post', 'timer/start').send({ taskId: task._id }).expect(404)
  assert.equal((await call(b, 'get', 'dashboard/weekly')).body.tasks.length, 0)
  assert.equal((await call(a, 'get', 'dashboard/weekly')).body.tasks[0].githubUrl, githubUrl)
  await call(a, 'put', 'tasks/' + task._id + '/status')
    .send({ status: 'Todo' })
    .expect(200)
  assert.equal((await call(a, 'get', 'dashboard/weekly')).body.tasks.length, 0)
  await call(a, 'put', 'tasks/' + task._id)
    .send({ githubUrl: 'https://github.com/org/repo/pull/23', status: 'Done' })
    .expect(200)
  await call(a, 'post', 'tasks')
    .send({ title: 'bad', githubUrl: 'https://example.com' })
    .expect(400)
  await call(a, 'post', 'tasks').send({ title: '  ' }).expect(400)
})
test('concurrent starts, refresh recovery, concurrent stops and stale session protection', async () => {
  const start = () => call(a, 'post', 'timer/start').send({ description: 'Review' })
  const starts = await Promise.all([start(), start()])
  assert.deepEqual(starts.map((r) => r.status).sort(), [201, 409])
  const session = (await call(a, 'get', 'timer/status')).body.session
  assert.ok(session.elapsedTime >= 0)
  assert.equal((await call(b, 'get', 'timer/status')).body.isRunning, false)
  const stop = () => call(a, 'post', 'timer/stop').send({ sessionId: session._id })
  assert.deepEqual((await Promise.all([stop(), stop()])).map((r) => r.status).sort(), [200, 409])
  await start().expect(201)
  await stop().expect(409)
  await call(a, 'post', 'timer/stop').send({}).expect(200)
  await call(b, 'delete', 'timer/' + session._id).expect(404)
})
test('UTC midnight splits, empty days and fixed analytics query count', async () => {
  const t = midnight() - DAY
  await Session.create({
    userId: b.user.id,
    startTime: new Date(t - 600000),
    endTime: new Date(t + 1200000),
    duration: 1800000,
    isRunning: false,
  })
  const { body } = await call(b, 'get', 'dashboard/analytics?days=4').expect(200)
  assert.deepEqual(
    body.dailyStats.coding.map((r) => r.minutes),
    [0, 10, 20, 0]
  )
  assert.equal((await call(b, 'get', 'dashboard/heatmap')).body.length, 91)
  await call(b, 'get', 'dashboard/analytics?days=0').expect(400)
  await call(b, 'get', 'dashboard/weekly?offset=-1').expect(400)
  for (const days of [7, 30]) {
    let count = 0
    mongoose.set('debug', (_, method) => {
      if (['aggregate', 'find'].includes(method)) count++
    })
    try {
      await analytics(b.user.id, days)
      assert.equal(count, 4)
    } finally {
      mongoose.set('debug', false)
    }
  }
})
test('fresh profile cache and offline fallback without network', async (t) => {
  await Cache.create({ githubUsername: 'octo', profileData: { login: 'octo' } })
  t.mock.method(require('axios'), 'get', async () => {
    throw Error('offline')
  })
  assert.equal((await call(a, 'get', 'github/octo')).body.source, 'cache')
  assert.equal((await call(a, 'get', 'github/octo?refresh=true')).body.source, 'offline')
})
test('private demo seeds time, isolates data and expires new records', async () => {
  const demo = account(
    await request(app).post('/api/auth/demo').set('X-DevTrack', 'web').expect(201)
  )
  assert.equal((await call(demo, 'get', 'dashboard/summary')).body.tasks.total, 8)
  assert.ok((await call(demo, 'get', 'dashboard/heatmap')).body.some((d) => d.minutes > 0))
  assert.ok((await call(demo, 'post', 'tasks').send({ title: 'Demo only' })).body.task.expiresAt)
  assert.equal((await call(b, 'get', 'tasks')).body.count, 0)
})
test('session cookie, logout and password rotation', async () => {
  const signup = await request(app)
    .post('/api/auth/register')
    .set('X-DevTrack', 'web')
    .send({ name: 'Tester', email: 'tester@example.org', password })
    .expect(201)
  const user = account(signup)
  assert.equal(user.token, undefined)
  assert.match(signup.headers['set-cookie'][0], /HttpOnly/)
  assert.match(signup.headers['set-cookie'][0], /SameSite=Lax/)
  await request(app)
    .post('/api/tasks')
    .set('Cookie', user.cookie)
    .send({ title: 'Blocked' })
    .expect(403)
  const changed = await call(user, 'put', 'auth/password')
    .send({ currentPassword: password, newPassword: 'new-example-2026' })
    .expect(200)
  await call(user, 'get', 'auth/me').expect(401)
  const current = account(changed)
  await call(current, 'get', 'auth/me').expect(200)
  const logout = await call(current, 'post', 'auth/logout').expect(204)
  await call(current, 'get', 'auth/me').expect(401)
  assert.match(logout.headers['set-cookie'][0], /Expires=Thu, 01 Jan 1970/)
})
test('previous Render timer records display in milliseconds without modifying storage', async () => {
  const user = await register('legacy')
  const start = midnight() - DAY
  const row = await Session.collection.insertOne({
    userId: new mongoose.Types.ObjectId(user.user.id),
    startTime: new Date(start),
    endTime: new Date(start + 1800000),
    duration: 1800,
  })
  const history = await call(user, 'get', 'timer/history').expect(200)
  assert.equal(history.body.sessions[0].duration, 1800000)
  const stats = await call(user, 'get', 'dashboard/analytics').expect(200)
  assert.equal(stats.body.dailyStats.coding.at(-2).minutes, 30)
  assert.equal((await Session.collection.findOne({ _id: row.insertedId })).duration, 1800)
})
test('request validation, response privacy and private demo TTL', async () => {
  await request(app)
    .post('/api/auth/register')
    .set('X-DevTrack', 'web')
    .send({ name: 'Test', email: 'user@example.com', password: 'short' })
    .expect(400)
  const me = await call(a, 'get', 'auth/me').expect(200)
  assert.match(me.headers['cache-control'], /no-store/)
  assert.equal(me.body.sessionVersion, undefined)
  await call(a, 'get', 'tasks/bad-id').expect(400)
  await call(a, 'get', 'timer/history?days=-1').expect(400)
  await call(a, 'put', 'auth/me')
    .send({ skills: [123] })
    .expect(400)
})
