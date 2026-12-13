import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isAxiosError } from 'axios'
import Brand from '../components/Brand'
import { useAuthStore } from '../store'
import './login.css'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const login = useAuthStore(state => state.login)

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault()
    if (loading) return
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

  return <div className="signin industrial">
    <header><Brand /><Link to="/">← Back home</Link></header>
    <main>
      <aside>
        <span className="story-label">Alert investigation</span>
        <a href="/#features">See how evidence is traced ↗</a>
      </aside>
      <form onSubmit={handleLogin}>
        <h1>Sign in</h1>
        <p>Access your ThreatWeave workspace.</p>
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
        <Link to="/demo/dashboard">Explore the demo</Link>
      </form>
    </main>
  </div>
}
