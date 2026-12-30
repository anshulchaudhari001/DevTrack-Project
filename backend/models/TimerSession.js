const mongoose = require('mongoose')

const timerSessionSchema = new mongoose.Schema(
  {
    expiresAt: { type: Date, expires: 0 },
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
      default: Date.now,
    },
    endTime: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number, // Duration in milliseconds
      default: 0,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'Description cannot be more than 200 characters'],
      default: '',
    },
    isRunning: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
)

// Index for faster queries
timerSessionSchema.index({ userId: 1, startTime: -1 })
timerSessionSchema.index({ userId: 1, isRunning: 1 })

timerSessionSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { isRunning: true } }
)
module.exports = mongoose.model('TimerSession', timerSessionSchema)
