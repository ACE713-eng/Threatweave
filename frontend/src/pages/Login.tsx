import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { demoOnly } from '../services/api'
import { useAuthStore } from '../store'
import './login.css'

export default function Login() {
  return <div className="signin industrial">
    <main><SignInPanel /></main>
  </div>
}

export function SignInPanel({ embedded = false }: { embedded?: boolean }) {
  const Heading = embedded ? 'h2' : 'h1'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const login = useAuthStore(state => state.login)

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault()
    if (demoOnly || loading) return
    setError('')
    setLoading(true)
    try {
      await login(username, password)
      navigate('/dashboard', { replace: true })
    } catch (reason) {
      setError(isAxiosError(reason) && reason.response?.status === 401
        ? 'Check your username and password and try again.'
        : 'Could not reach the sign-in service. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="signin-panel">
    <aside>
      <img src="/datacenter-3400.webp" alt="" loading={embedded ? 'lazy' : 'eager'}
        srcSet="/datacenter-1080.webp 1080w, /datacenter-3400.webp 3400w"
        sizes="(max-width: 760px) 100vw, max(55vw, 165vh)" />
      <span className="story-label">Alert investigation</span>
      <Link to="/#features">See how evidence is traced ↗</Link>
    </aside>
    <form onSubmit={handleLogin}>
      <Heading className="signin-title">{demoOnly ? 'Workspace sign in' : 'Sign in'}</Heading>
      {demoOnly ? <>
        <p>This public demo has no account server. If you run ThreatWeave on this computer, open your local workspace to sign in.</p>
        <div>
          <a className="system-action" href="http://localhost:3000/login">
            <span aria-hidden="true">?</span><strong>Open local sign in</strong>
          </a>
        </div>
        <p>On another device? Explore sample alerts without an account.</p>
      </> : <>
      <p>Use your workspace username and password to review stored alerts. Choose the demo below to try sample data without an account.</p>
      <label htmlFor="username">Username</label>
      <input id="username" value={username} onChange={event => setUsername(event.target.value)}
        autoComplete="username" autoCapitalize="none" placeholder="Enter username" required />
      <label htmlFor="password">Password</label>
      <div className="password-field">
        <input id="password" type={visible ? 'text' : 'password'} value={password}
          onChange={event => setPassword(event.target.value)} autoComplete="current-password"
          placeholder="Enter password" required />
        <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
      </div>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="system-action" disabled={loading}>
        <span aria-hidden="true">→</span><strong>{loading ? 'Signing in…' : 'Sign in'}</strong>
      </button>
      </>}
      <Link to={embedded ? '/#demo' : '/demo/dashboard'}>Explore the demo</Link>
    </form>
  </div>
}
