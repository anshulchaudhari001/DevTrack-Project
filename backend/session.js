const { randomBytes, createHash } = require('node:crypto')
const mongoose = require('mongoose')
const Login = mongoose.model(
  'LoginSession',
  new mongoose.Schema({
    _id: String,
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    version: Number,
    expiresAt: { type: Date, required: true, expires: 0 },
  })
)
const cookie = 'dt_session'
const options = () => ({
  path: '/api',
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production' || !!process.env.RENDER,
})
const digest = (value) => createHash('sha256').update(value).digest('hex')
function key(req) {
  const value = req.headers.cookie
    ?.split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(cookie + '='))
    ?.slice(cookie.length + 1)
  return value && digest(value)
}
async function issue(res, user) {
  const value = randomBytes(32).toString('hex')
  const maxAge = 86400000
  await Login.create({
    _id: digest(value),
    userId: user._id,
    version: user.sessionVersion || 0,
    expiresAt: new Date(Date.now() + maxAge),
  })
  res.cookie(cookie, value, { ...options(), maxAge })
}
async function clear(req, res) {
  const id = key(req)
  if (id) await Login.deleteOne({ _id: id })
  res.clearCookie(cookie, options())
}
async function read(req) {
  const id = key(req)
  if (!id) return null
  return Login.findOne({ _id: id, expiresAt: { $gt: new Date() } }).lean()
}
module.exports = { issue, clear, read }
