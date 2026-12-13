import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store'
import Brand from './Brand'
import Guide from './Guide'
import './site-header.css'

export default function SiteHeader() {
  const { pathname, hash } = useLocation()
  const signedIn = useAuthStore(state => state.isAuthenticated)
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const workspace = pathname === '/alerts' || pathname === '/dashboard'

  useEffect(() => {
    if (!open) return
    function dismiss(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return <header className="industrial site-header" ref={header}>
    <nav aria-label="Main" onClick={event => {
      if ((event.target as HTMLElement).closest('a')) setOpen(false)
    }}>
      <Brand />
      <a className="repo-link" href="https://github.com/ACE713-eng/Threatweave" aria-label="GitHub repository"
        target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
      <NavLink to="/docs">Docs</NavLink>
      <button className="menu-toggle" ref={toggle} aria-expanded={open} aria-controls="site-sections"
        aria-label={open ? 'Close menu' : 'Menu'} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">{open ? '×' : '☰'}</span>
      </button>
      <div id="site-sections" className={open ? 'sections expanded' : 'sections'}>
        <Link to="/#features" className={hash === '#features' ? 'active' : ''}>Features</Link>
        <Link to="/#demo" className={hash === '#demo' ? 'active' : ''}>Demo</Link>
        <Link to="/#alerts" className={hash === '#alerts' ? 'active' : ''}>Sample alerts</Link>
        <Link to="/#research" className={hash === '#research' ? 'active' : ''}>Research</Link>
        {!workspace && pathname !== '/login' && <Link className="site-access" to={signedIn ? '/dashboard' : '/#signin'}>
          {signedIn ? 'Dashboard' : 'Sign in'}
        </Link>}
      </div>
    </nav>
    <Guide key={pathname} menuOpen={open} onOpen={() => setOpen(false)} />
  </header>
}
