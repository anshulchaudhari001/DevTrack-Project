import { useState, useEffect, useCallback } from 'react'
import { toast } from 'react-toastify'
import { githubService } from '../services/githubService'
import { useAuth } from '../context/useAuth'
import {
  Github,
  Search,
  Users,
  BookOpen,
  Star,
  GitFork,
  MapPin,
  Building,
  Link as LinkIcon,
  Calendar,
  ExternalLink,
  RefreshCw,
  Code2,
} from 'lucide-react'

const GitHubStats = () => {
  const { user, updateProfile } = useAuth()
  const [searchInput, setSearchInput] = useState(user?.githubUsername || '')
  const [profile, setProfile] = useState(null)
  const [repos, setRepos] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetched, setFetched] = useState(null)
  const [source, setSource] = useState(null)

  const fetchGitHubData = useCallback(async (searchUsername, refresh = false) => {
    if (!/^[a-z\d-]{1,39}$/i.test(searchUsername)) {
      toast.error('Enter a valid GitHub username')
      return
    }

    setLoading(true)
    try {
      const response = await githubService.getProfile(searchUsername, refresh)
      setProfile(response.data.profile)
      setRepos(response.data.repos)
      setSource(response.data.source)
      setFetched(response.data.lastFetched)
    } catch (err) {
      console.error('Failed to fetch GitHub data:', err)
      if (err.response?.status === 404) {
        toast.error('GitHub user not found')
      } else if (err.response?.status === 403) {
        toast.error('API rate limit exceeded. Please try again later.')
      } else {
        toast.error('Failed to fetch GitHub data')
      }
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    if (user?.githubUsername) {
      const timer = setTimeout(() => fetchGitHubData(user.githubUsername), 0)
      return () => clearTimeout(timer)
    }
  }, [user?.githubUsername, fetchGitHubData])

  const handleSearch = (e) => {
    e.preventDefault()
    fetchGitHubData(searchInput)
  }

  const handleSaveToProfile = async () => {
    if (!profile) return

    const result = await updateProfile({ githubUsername: profile.login })
    if (result.success) {
      setSearchInput(profile.login)
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">GitHub Stats</h1>
        <p className="text-gray-600 dark:text-gray-400">
          View and analyze your GitHub profile and repositories
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <Github className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Enter GitHub username"
            className="form-input pl-10 dark:bg-dark-card dark:border-gray-700 dark:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Search className="w-5 h-5" />
              Search
            </>
          )}
        </button>
      </form>

      {profile && (
        <p role="status" className="text-sm text-gray-500 dark:text-gray-300">
          {source === 'offline'
            ? 'GitHub unavailable · saved snapshot'
            : source === 'cache'
              ? 'Cached profile'
              : 'GitHub'}{' '}
          · Updated {new Date(fetched).toLocaleString()}
        </p>
      )}
      {profile && (
        <>
          {/* Profile Card */}
          <div className="bg-white dark:bg-dark-card rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
            {/* Cover */}
            <div className="h-32 bg-gradient-to-r from-gray-800 to-gray-900" />

            <div className="px-6 pb-6">
              {/* Avatar & Basic Info */}
              <div className="flex flex-col md:flex-row gap-6 -mt-16">
                <img
                  src={profile.avatar_url}
                  alt={profile.name || profile.login}
                  className="w-32 h-32 rounded-2xl border-4 border-white dark:border-dark-card shadow-lg"
                />

                <div className="flex-1 pt-16 md:pt-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {profile.name || profile.login}
                      </h2>
                      <a
                        href={profile.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:text-primary-700 flex items-center gap-1"
                      >
                        <Github className="w-4 h-4" />@{profile.login}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="flex gap-2">
                      {profile.login !== user?.githubUsername && (
                        <button onClick={handleSaveToProfile} className="btn-secondary text-sm">
                          Save to Profile
                        </button>
                      )}
                      <button
                        onClick={() => fetchGitHubData(profile.login, true)}
                        disabled={loading}
                        className="btn-primary text-sm flex items-center gap-2"
                      >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                      </button>
                    </div>
                  </div>

                  {profile.bio && (
                    <p className="text-gray-600 dark:text-gray-400 mt-3">{profile.bio}</p>
                  )}

                  {/* Meta Info */}
                  <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-500 dark:text-gray-400">
                    {profile.company && (
                      <span className="flex items-center gap-1">
                        <Building className="w-4 h-4" />
                        {profile.company}
                      </span>
                    )}
                    {profile.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {profile.location}
                      </span>
                    )}
                    {profile.blog && (
                      <a
                        href={
                          profile.blog.startsWith('http') ? profile.blog : `https://${profile.blog}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-primary-600 hover:text-primary-700"
                      >
                        <LinkIcon className="w-4 h-4" />
                        {profile.blog}
                      </a>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      Joined {formatDate(profile.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {profile.public_repos}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Repositories</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {profile.followers}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Followers</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {profile.following}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Following</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {profile.public_gists}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Gists</p>
                </div>
              </div>
            </div>
          </div>

          {/* Repositories */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Recent Repositories
            </h3>

            <div className="grid md:grid-cols-2 gap-4">
              {repos.map((repo) => (
                <a
                  key={repo.id}
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white dark:bg-dark-card rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <Code2 className="w-5 h-5 text-gray-400" />
                      <h4 className="font-semibold text-gray-900 dark:text-white">{repo.name}</h4>
                    </div>
                    <ExternalLink className="w-4 h-4 text-gray-400" />
                  </div>

                  {repo.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2">
                      {repo.description}
                    </p>
                  )}

                  <div className="flex items-center gap-4 mt-4 text-sm text-gray-500 dark:text-gray-400">
                    {repo.language && (
                      <span className="flex items-center gap-1">
                        <span className="w-3 h-3 rounded-full bg-primary-500" />
                        {repo.language}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Star className="w-4 h-4" />
                      {repo.stargazers_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-4 h-4" />
                      {repo.forks_count}
                    </span>
                  </div>
                </a>
              ))}
            </div>

            {repos.length === 0 && (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400 bg-white dark:bg-dark-card rounded-xl">
                No public repositories found
              </div>
            )}
          </div>
        </>
      )}

      {!profile && !loading && (
        <div className="text-center py-16 bg-white dark:bg-dark-card rounded-2xl border border-gray-100 dark:border-gray-700">
          <Github className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Search for a GitHub Profile
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            Enter a GitHub username to view their profile and repositories
          </p>
        </div>
      )}
    </div>
  )
}

export default GitHubStats
