import Link from 'next/link'
import { ArrowUpRight, ArrowDown, Timer, ListChecks, ChartNoAxesColumn } from 'lucide-react'
import { Brand } from '../components/Navbar'
import Terrain from '../components/Terrain'
import { useAuth } from '../context/useAuth'
export default function Landing() {
  const { user } = useAuth()
  return (
    <div className="landing">
      <header className="mast">
        <div className="wrap">
          <Brand />
          <a className="sub" href="#features">
            Features <ArrowDown size={14} />
          </a>
          <Link className="btn-secondary" href={user ? '/dashboard' : '/login'}>
            {user ? 'Dashboard' : 'Sign in'} <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <Terrain />
          <div className="hero-copy">
            <div className="eyebrow">Developer workspace</div>
            <h1>
              Track your time.
              <br />
              <em>Show your work.</em>
            </h1>
            <p>Connect tasks, focus sessions and GitHub pull requests in one weekly report.</p>
            <div className="actions">
              <Link className="btn-primary" href={user ? '/dashboard' : '/register'}>
                {user ? 'Open dashboard' : 'Get started'} <ArrowUpRight size={18} />
              </Link>
              <a href="#features" className="sub">
                Explore <ArrowDown size={15} />
              </a>
            </div>
          </div>
        </section>
        <section id="features">
          <h2>One week, from start to finish.</h2>
          <div className="overview">
            {[
              [
                ListChecks,
                'Plan your work',
                'Set priorities and link each task to a commit or pull request.',
              ],
              [
                Timer,
                'Track your focus',
                'Start a timer and pick up where you left off after a refresh.',
              ],
              [
                ChartNoAxesColumn,
                'Share your progress',
                'Review your activity and export your weekly notes as Markdown.',
              ],
            ].map(([Icon, name, text]) => (
              <article className="surface panel" key={name}>
                <Icon />
                <h3>{name}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <Link href="/login" className="btn-primary">
            Try a private demo <ArrowUpRight size={16} />
          </Link>
        </section>
      </main>
    </div>
  )
}
