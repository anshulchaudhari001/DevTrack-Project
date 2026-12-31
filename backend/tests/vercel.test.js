const { test } = require('node:test')
const mongoose = require('mongoose')
const request = require('supertest')
const { MongoMemoryServer } = require('mongodb-memory-server-core')

test('Vercel handler recovers after missing configuration and handles concurrent API calls', async () => {
  const { default: handler } = await import('../../frontend/api/handler.js')
  delete process.env.MONGO_URI
  await request(handler).get('/api/health').expect(503)
  const db = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '8.0.12' },
  })
  try {
    process.env.MONGO_URI = db.getUri()
    await Promise.all([
      request(handler).get('/api/health').expect(200, {ready: true}),
      request(handler).get('/api/tasks').expect(401),
      request(handler).post('/api/auth/demo').expect(403),
    ])
    const client = request.agent(handler)
    await client.post('/api/auth/demo').set('X-DevTrack', 'web').expect(201)
    await client.get('/api/tasks').expect(200)
  } finally {
    await mongoose.disconnect()
    await db.stop()
  }
})
