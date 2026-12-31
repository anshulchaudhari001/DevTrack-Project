const path = require('node:path')
require('dotenv').config({ path: path.join(__dirname, '.env') })
const express = require('express')
const mongoose = require('mongoose')
const { rateLimit } = require('express-rate-limit')
const app = express()
app.set('query parser', 'simple')
if (process.env.TRUST_PROXY_HOPS === '1' || process.env.RENDER || process.env.VERCEL) app.set('trust proxy', 1)
app.use(
  require('helmet')({
    contentSecurityPolicy: {
      directives: { 'img-src': ["'self'", 'data:', 'https://avatars.githubusercontent.com'] },
    },
  })
)
if (process.env.CLIENT_ORIGIN) app.use(require('cors')({ origin: process.env.CLIENT_ORIGIN }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('X-DevTrack') !== 'web')
    return res.status(403).json({ error: 'Missing application header' })
  next()
})
app.use(express.json({ limit: '32kb' }))
app.get('/api/health', (_, res) =>
  res
    .status(mongoose.connection.readyState === 1 ? 200 : 503)
    .json({ ready: mongoose.connection.readyState === 1 })
)
app.use(
  ['/api/auth/login', '/api/auth/register', '/api/auth/demo'],
  rateLimit({
    windowMs: 900000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Try again in 15 minutes.' },
  })
)
app.use('/api/github', rateLimit({ windowMs: 60000, limit: 40 }))
for (const name of ['auth', 'tasks', 'timer', 'dashboard', 'github'])
  app.use('/api/' + name, require('./routes/' + name))
app.use('/api', (_, res) => res.status(404).json({ error: 'Unknown endpoint' }))
if (process.env.RENDER)
  app.get('/', (_, res) => res.json({ ready: mongoose.connection.readyState === 1 }))
const root = path.resolve(__dirname, '../frontend/out')
// The exported dashboard has both a page and a directory of nested routes.
app.get(['/dashboard','/dashboard/'],(_,res)=>res.sendFile(path.join(root,'dashboard.html')))
app.use(express.static(root, { extensions: ['html'] }))
app.get('*', (_, res) => res.status(404).sendFile(path.join(root, '404.html')))
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.code === 11000) return res.status(409).json({ error: 'That record already exists.' })
  if (err.name === 'ValidationError')
    return res.status(400).json({ error: Object.values(err.errors)[0].message })
  if (err.name === 'CastError' || err.status === 400)
    return res.status(400).json({ error: 'Invalid input' })
  if (err.status === 413) return res.status(413).json({ error: 'Request too large' })
  console.error('Request failed', err.name, err.code)
  res.status(500).json({ error: 'Server error' })
})
async function start() {
  if (!process.env.MONGO_URI) throw Error('Set MONGO_URI in backend/.env')
  await mongoose.connect(process.env.MONGO_URI)
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
  const port = process.env.PORT || 5000
  const server = app.listen(port, () => console.log('DevTrack listening on', port))
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.once(signal, () => server.close(() => mongoose.disconnect()))
}
if (require.main === module)
  start().catch((err) => {
    console.error(
      err.name === 'Error'
        ? err.message
        : 'Database startup failed. Check configuration and duplicate active timers.'
    )
    process.exit(1)
  })
module.exports = app
