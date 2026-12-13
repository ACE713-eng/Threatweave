import { Link, NavLink } from 'react-router-dom'
import Brand from './Brand'
import './workspace.css'

interface LayoutProps {
  children: React.ReactNode
  onLogout: () => void
  username?: string
  demo?: boolean
}

export default function Layout({ children, onLogout, username, demo }: LayoutProps) {
  return <div className="workspace">
    <header className="work-header">
      <Brand />
      <nav aria-label="Workspace">
        <NavLink to={demo ? '/demo/dashboard' : '/dashboard'}>Overview</NavLink>
        {demo ? <a href="#recent">Recent alerts</a> : <NavLink to="/alerts">Alerts</NavLink>}
      </nav>
      <div className="account">
        {demo ? <><span>Sample data</span><Link to="/" className="pill compact">Exit demo</Link></>
          : <><span>{username}</span><button className="pill compact" onClick={onLogout}>Sign out</button></>}
      </div>
    </header>
    <main className="work-content">{children}</main>
  </div>
}
