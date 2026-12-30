import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import {
  LayoutGrid,
  ListChecks,
  Timer,
  Github,
  ChartNoAxesColumn,
  Sun,
  Moon,
  ChevronDown,
  LogOut,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
export function Brand() {
  return (
    <Link href="/" className="brand">
      <svg width="35" height="32" viewBox="0 0 36 26" fill="currentColor" aria-hidden="true">
        <path d="M0 25 12 1h7L7 25zm10 0L22 1h7L17 25zm10 0 9-18 4 7-5.5 11z" />
      </svg>
      DevTrack
    </Link>
  )
}
const items = [
  ['Overview', '', LayoutGrid],
  ['Tasks', '/tasks', ListChecks],
  ['Timer', '/timer', Timer],
  ['Analytics', '/analytics', ChartNoAxesColumn],
  ['GitHub', '/github', Github],
]
export default function Navbar() {
  const { user, logout } = useAuth(),
    router = useRouter()
  const [open, setOpen] = useState(false)
  const [light, setLight] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('light')
  )
  const box = useRef(null)
  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current?.contains(e.target)))
        setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])
  function theme() {
    document.documentElement.classList.toggle('light', !light)
    localStorage.setItem('theme', light ? 'dark' : 'light')
    setLight(!light)
  }
  return (
    <header className="mast">
      <div className="wrap">
        <Brand />
        <nav aria-label="Workspace">
          {items.map(([name, route, Icon]) => (
            <Link
              href={'/dashboard' + route}
              key={name}
              aria-label={name}
              aria-current={router.pathname === '/dashboard' + route ? 'page' : undefined}
            >
              <Icon size={17} />
              <span>
                <b data-label={name}>{name}</b>
              </span>
            </Link>
          ))}
        </nav>
        <div className="tools" ref={box}>
          <button className="theme" aria-label="Toggle color theme" onClick={theme}>
            {light ? <Moon size={19} /> : <Sun size={19} />}
          </button>
          <button
            className="person"
            aria-label="Account menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <strong>
              {user.name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase()}
            </strong>
            <ChevronDown size={15} />
          </button>
          {open && (
            <aside>
              <small>{user.name}</small>
              <Link href="/dashboard/profile" onClick={() => setOpen(false)}>
                <UserRound size={16} />
                Profile settings
              </Link>
              <button onClick={logout}>
                <LogOut size={16} />
                Sign out
              </button>
            </aside>
          )}
        </div>
      </div>
    </header>
  )
}
