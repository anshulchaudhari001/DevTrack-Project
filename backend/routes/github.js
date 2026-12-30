const express = require('express')
const router = express.Router()
const axios = require('axios')
const GitHubProfileCache = require('../models/GitHubProfileCache')
const verifyToken = require('../middleware/verifyToken')

router.param('username', (req, res, next, value) =>
  /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(value)
    ? next()
    : res.status(400).json({ error: 'Invalid GitHub username' })
)
const GITHUB_API_BASE = 'https://api.github.com'

// Helper function to fetch from GitHub API
const fetchFromGitHub = async (endpoint) => {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'DevTrack-App',
  }

  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`
  }

  const response = await axios.get(`${GITHUB_API_BASE}${endpoint}`, {
    headers,
    timeout: 7000,
    maxRedirects: 0,
  })
  return response.data
}

// @route   GET /api/github/:username
// @desc    Get GitHub profile data
// @access  Private
router.get('/:username', verifyToken, async (req, res) => {
  let cached
  try {
    const { username } = req.params
    const { refresh = false } = req.query

    // Check cache first (if not refresh)
    {
      cached = await GitHubProfileCache.findOne({
        githubUsername: username.toLowerCase(),
      })

      // If cache is less than 1 hour old, use it
      if (refresh !== 'true' && cached && Date.now() - cached.lastFetched.getTime() < 3600000) {
        return res.json({
          source: 'cache',
          profile: cached.profileData,
          repos: cached.reposData,
          lastFetched: cached.lastFetched,
        })
      }
    }

    // Fetch fresh data from GitHub
    const [profileData, reposData] = await Promise.all([
      fetchFromGitHub(`/users/${username}`),
      fetchFromGitHub(`/users/${username}/repos?sort=updated&per_page=10`),
    ])

    // Process repos data
    const processedRepos = reposData.map((repo) => ({
      id: repo.id,
      name: repo.name,
      description: repo.description,
      html_url: repo.html_url,
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      language: repo.language,
      updated_at: repo.updated_at,
    }))

    // Update cache
    await GitHubProfileCache.findOneAndUpdate(
      { githubUsername: username.toLowerCase() },
      {
        profileData: {
          login: profileData.login,
          name: profileData.name,
          avatar_url: profileData.avatar_url,
          bio: profileData.bio,
          public_repos: profileData.public_repos,
          public_gists: profileData.public_gists,
          followers: profileData.followers,
          following: profileData.following,
          location: profileData.location,
          company: profileData.company,
          blog: profileData.blog,
          created_at: profileData.created_at,
          html_url: profileData.html_url,
        },
        reposData: processedRepos,
        lastFetched: new Date(),
      },
      { upsert: true, returnDocument: 'after' }
    )

    res.json({
      source: 'github',
      profile: {
        login: profileData.login,
        name: profileData.name,
        avatar_url: profileData.avatar_url,
        bio: profileData.bio,
        public_repos: profileData.public_repos,
        public_gists: profileData.public_gists,
        followers: profileData.followers,
        following: profileData.following,
        location: profileData.location,
        company: profileData.company,
        blog: profileData.blog,
        created_at: profileData.created_at,
        html_url: profileData.html_url,
      },
      repos: processedRepos,
      lastFetched: new Date(),
    })
  } catch (err) {
    if (cached && err.response?.status !== 404)
      return res.json({
        source: 'offline',
        profile: cached.profileData,
        repos: cached.reposData,
        lastFetched: cached.lastFetched,
      })

    if (err.response?.status === 404) {
      return res.status(404).json({ error: 'GitHub user not found' })
    }

    if (err.response?.status === 403) {
      return res.status(403).json({
        error: 'GitHub API rate limit exceeded. Please try again later or add a GitHub token.',
      })
    }

    res.status(500).json({ error: 'Failed to fetch GitHub data' })
  }
})

// @route   GET /api/github/:username/repos
// @desc    Get GitHub repositories
// @access  Private
router.get('/:username/repos', verifyToken, async (req, res) => {
  try {
    const { username } = req.params
    const page = Number(req.query.page ?? 1),
      per_page = Number(req.query.per_page ?? 30)
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(per_page) ||
      per_page < 1 ||
      per_page > 100
    )
      return res.status(400).json({ error: 'Invalid page' })

    const reposData = await fetchFromGitHub(
      `/users/${username}/repos?sort=updated&page=${page}&per_page=${per_page}`
    )

    const processedRepos = reposData.map((repo) => ({
      id: repo.id,
      name: repo.name,
      description: repo.description,
      html_url: repo.html_url,
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      language: repo.language,
      updated_at: repo.updated_at,
      created_at: repo.created_at,
    }))

    res.json({
      repos: processedRepos,
      page: parseInt(page),
      per_page: parseInt(per_page),
    })
  } catch (err) {
    console.error('GitHub repos fetch error:', err.message)
    res.status(500).json({ error: 'Failed to fetch repositories' })
  }
})

// @route   GET /api/github/:username/stats
// @desc    Get GitHub stats summary
// @access  Private
router.get('/:username/stats', verifyToken, async (req, res) => {
  try {
    const { username } = req.params

    const profileData = await fetchFromGitHub(`/users/${username}`)
    const reposData = await fetchFromGitHub(`/users/${username}/repos?per_page=100`)

    // Calculate stats
    const totalStars = reposData.reduce((sum, repo) => sum + repo.stargazers_count, 0)
    const totalForks = reposData.reduce((sum, repo) => sum + repo.forks_count, 0)

    // Get language distribution
    const languageCounts = {}
    reposData.forEach((repo) => {
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1
      }
    })

    const languages = Object.entries(languageCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)

    res.json({
      profile: {
        login: profileData.login,
        name: profileData.name,
        avatar_url: profileData.avatar_url,
        public_repos: profileData.public_repos,
        followers: profileData.followers,
        following: profileData.following,
      },
      stats: {
        totalStars,
        totalForks,
        languages,
        totalLanguages: languages.length,
      },
    })
  } catch (err) {
    console.error('GitHub stats fetch error:', err.message)
    res.status(500).json({ error: 'Failed to fetch GitHub stats' })
  }
})

module.exports = router
