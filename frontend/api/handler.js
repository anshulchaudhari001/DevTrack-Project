import app from '../../backend/server.js'
import mongoose from 'mongoose'

// Concurrent cold requests share one pool and wait for unique indexes before writes.
let ready
async function initialize() {
  if (!process.env.MONGO_URI) throw new Error('Missing database configuration')
  await mongoose.connect(process.env.MONGO_URI, {
    maxPoolSize: 5,
    maxIdleTimeMS: 60000,
    serverSelectionTimeoutMS: 7000,
  })
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
}

export default async function handler(req, res) {
  try {
    ready ??= initialize().catch((error) => {
      ready = undefined
      throw error
    })
    await ready
    if (req.url.split('?')[0] === '/api/health') {
      await mongoose.connection.db.admin().ping()
    }
  } catch (error) {
    console.error('Database unavailable', error.name, error.code)
    res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(JSON.stringify({ ready: false, error: 'Database unavailable' }))
  }
  return app(req, res)
}
