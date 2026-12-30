const mongoose = require('mongoose')

const taskSchema = new mongoose.Schema(
  {
    expiresAt: { type: Date, expires: 0 },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    githubUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
      match: [
        /^(?:https:\/\/github\.com\/[a-z0-9-]{1,39}\/(?!\.{1,2}\/)[a-z0-9._-]{1,100}\/(?:commit\/[a-f0-9]{7,40}|pull\/[1-9]\d*)\/?)?$/i,
        'Enter a GitHub commit or pull request URL',
      ],
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot be more than 500 characters'],
    },
    status: {
      type: String,
      enum: ['Todo', 'InProgress', 'Done'],
      default: 'Todo',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

// Index for faster queries
taskSchema.index({ userId: 1, status: 1 })
taskSchema.index({ userId: 1, createdAt: -1 })

taskSchema.index({ userId: 1, completedAt: -1 })
module.exports = mongoose.model('Task', taskSchema)
