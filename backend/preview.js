// Local, disposable preview. Never connect to a configured application database.
const { MongoMemoryServer } = require('mongodb-memory-server-core')
const mongoose = require('mongoose')
const app = require('./server')
delete process.env.GITHUB_TOKEN

async function preview() {
  const db = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '8.0.12' },
  })
  let server
  async function close() {
    if (server?.listening) await new Promise((resolve) => server.close(resolve))
    await mongoose.disconnect()
    await db.stop()
  }
  try {
    await mongoose.connect(db.getUri())
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
    const port = Number(process.env.PREVIEW_PORT || 5050)
    server = app.listen(port, '127.0.0.1')
    await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })
    console.log(
      'Open http://127.0.0.1:' + server.address().port + '/login and select Try a private demo.'
    )
    console.log('Temporary data will be removed when you stop this preview.')
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, close)
    if (process.send) {
      process.send({ port: server.address().port })
      process.once('message', close)
    }
  } catch (error) {
    await close()
    throw error
  }
}
preview().catch((err) => {
  console.error('Preview failed:', err.message)
  process.exitCode = 1
})
