const { read } = require('../session')
const User = require('../models/User')
module.exports = async (req, res, next) => {
  const deny = () => res.status(401).json({ error: 'Sign in to continue.' })
  try {
    const session = await read(req)
    if (!session) return deny()
    const user = await User.findById(session.userId).select('sessionVersion expiresAt').lean()
    if (
      !user ||
      session.version !== (user.sessionVersion || 0) ||
      (user.expiresAt && user.expiresAt <= new Date())
    )
      return deny()
    req.user = { id: String(user._id), demoUntil: user.expiresAt }
    next()
  } catch (err) {
    next(err)
  }
}
