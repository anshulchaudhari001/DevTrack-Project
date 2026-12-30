import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import '@fontsource-variable/manrope'
import '@fontsource/ibm-plex-mono/500.css'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import '../src/index.css'
import { AuthProvider } from '../src/context/AuthContext'
import { useAuth } from '../src/context/useAuth'
import Navbar, { Brand } from '../src/components/Navbar'
import Terrain from '../src/components/Terrain'

function Shell({ children }) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const path = router.pathname
  const privatePage = path.startsWith('/dashboard')
  const auth = path === '/login' || path === '/register'
  const redirect = privatePage && !user ? '/login' : auth && user ? '/dashboard' : ''
  useEffect(() => {
    if (!loading && redirect) router.replace(redirect)
  }, [loading, redirect, router])
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('light', localStorage.getItem('theme') === 'light')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let engine
    const nav = () => {
      const y = window.scrollY
      root.classList.toggle('compact', y > 45)
      root.style.setProperty('--scroll', y / Math.max(1, root.scrollHeight - innerHeight))
    }
    const init = () => {
      engine?.destroy()
      if (!reduce.matches)
        engine = new Lenis({
          autoRaf: true,
          lerp: 0.105,
          smoothWheel: true,
          anchors: { offset: -96 },
          allowNestedScroll: true,
        })
    }
    const reset = () => {
      engine?.scrollTo(0, { immediate: true, force: true })
      nav()
    }
    init()
    nav()
    window.addEventListener('scroll', nav, { passive: true })
    router.events.on('routeChangeComplete', reset)
    reduce.addEventListener('change', init)
    return () => {
      engine?.destroy()
      window.removeEventListener('scroll', nav)
      router.events.off('routeChangeComplete', reset)
      reduce.removeEventListener('change', init)
    }
  }, [router.events])
  if ((auth || privatePage) && (loading || redirect))
    return (
      <div className="wait">
        <Brand />
      </div>
    )
  if (auth)
    return (
      <main className="gate">
        <div>
          <Brand />
          <h2>
            Make your
            <br />
            work <em>visible.</em>
          </h2>
          <Terrain />
        </div>
        <section>{children}</section>
      </main>
    )
  if (!privatePage) return children
  return (
    <>
      <Navbar />
      <main className="workspace" key={path}>
        {children}
      </main>
      <footer className="wrap">
        <span>DevTrack / {user?.expiresAt ? 'Private demo' : 'Personal workspace'}</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </>
  )
}
export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>DevTrack — Developer workspace</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="icon" href="/favicon.svg" />
      </Head>
      <div id="top" />
      <AuthProvider>
        <Shell>
          <Component {...pageProps} />
        </Shell>
        <ToastContainer position="bottom-right" autoClose={2600} theme="dark" />
      </AuthProvider>
    </>
  )
}
