const mongoose = require('mongoose')

const githubProfileCacheSchema = new mongoose.Schema(
  {
    githubUsername: {
      type: String,
      required: [true, 'GitHub username is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    profileData: {
      login: String,
      name: String,
      avatar_url: String,
      bio: String,
      public_repos: Number,
      public_gists: Number,
      followers: Number,
      following: Number,
      location: String,
      company: String,
      blog: String,
      created_at: String,
      html_url: String,
    },
    reposData: [
      {
        id: Number,
        name: String,
        description: String,
        html_url: String,
        stargazers_count: Number,
        forks_count: Number,
        language: String,
        updated_at: String,
      },
    ],
    lastFetched: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

// Index for cache invalidation (older than 1 hour)
githubProfileCacheSchema.index({ lastFetched: 1 })

module.exports = mongoose.model('GitHubProfileCache', githubProfileCacheSchema)
