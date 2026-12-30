const express = require('express')
const router = express.Router()
const session = require('../session')
const User = require('../models/User')
const verifyToken = require('../middleware/verifyToken')

router.post(
  '/logout',
  require('../run')(async (req, res) => {
    await session.clear(req, res)
    res.sendStatus(204)
  })
)
router.post('/demo', require('../run')(require('../demo')))
router.use((req, res, next) => {
  for (const field of [
    'name',
    'email',
    'password',
    'newPassword',
    'currentPassword',
    'githubUsername',
  ]) {
    if (req.body?.[field] !== undefined && typeof req.body[field] !== 'string')
      return res.status(400).json({ error: 'Invalid ' + field })
  }
  if (
    req.body?.skills &&
    (!Array.isArray(req.body.skills) ||
      req.body.skills.length > 50 ||
      req.body.skills.some((v) => typeof v !== 'string' || v.length > 80))
  )
    return res.status(400).json({ error: 'Invalid skills' })
  if ([req.body?.password, req.body?.newPassword].some((v) => v && Buffer.byteLength(v) > 72))
    return res.status(400).json({ error: 'Password must fit within 72 bytes' })
  next()
})
// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, githubUsername } = req.body

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide all required fields' })
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.trim().toLowerCase() })
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email' })
    }

    // Create new user
    const user = new User({
      name,
      email: email.trim().toLowerCase(),
      password,
      githubUsername: githubUsername || '',
    })

    await user.save()

    // Create a revocable session
    await session.issue(res, user)

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        githubUsername: user.githubUsername,
        skills: user.skills,
      },
    })
  } catch (err) {
    next(err)
  }
})

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' })
    }

    // Find user
    const user = await User.findOne({ email: { $in: [email.trim(), email.trim().toLowerCase()] } })
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' })
    }

    // Check password
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' })
    }

    // Create a revocable session
    await session.issue(res, user)

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        githubUsername: user.githubUsername,
        skills: user.skills,
      },
    })
  } catch (err) {
    next(err)
  }
})

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', verifyToken, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password -sessionVersion')
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    res.json(user)
  } catch (err) {
    next(err)
  }
})

// @route   PUT /api/auth/me
// @desc    Update current user
// @access  Private
router.put('/me', verifyToken, async (req, res, next) => {
  try {
    const { name, githubUsername, skills } = req.body

    const updateData = {}
    if (name) updateData.name = name
    if (githubUsername !== undefined) updateData.githubUsername = githubUsername
    if (skills) updateData.skills = skills

    const user = await User.findByIdAndUpdate(req.user.id, updateData, {
      returnDocument: 'after',
      runValidators: true,
    }).select('-password -sessionVersion')

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json({
      message: 'Profile updated successfully',
      user,
    })
  } catch (err) {
    next(err)
  }
})

// @route   PUT /api/auth/password
// @desc    Update password
// @access  Private
router.put('/password', verifyToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Please provide current and new password' })
    }

    if (newPassword.length < 10) {
      return res.status(400).json({ error: 'New password must be at least 10 characters' })
    }

    const user = await User.findById(req.user.id)

    const isMatch = await user.comparePassword(currentPassword)
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' })
    }

    user.password = newPassword
    user.sessionVersion = (user.sessionVersion || 0) + 1
    await user.save()
    await session.issue(res, user)

    res.json({ message: 'Password updated successfully' })
  } catch (err) {
    next(err)
  }
})

module.exports = router
