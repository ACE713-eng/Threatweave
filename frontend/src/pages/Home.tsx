import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand'
import { useAuthStore } from '../store'
import './home.css'

const features = [
  { name: 'Evidence origins', detail: 'Trace two forwarded records back to a single login.', rows: [
    ['Original event', 'Identity · 8241'], ['Log #301', 'Collector A'], ['Log #302', 'Collector B']
  ] },
  { name: 'Source quality', detail: 'Check which records arrived on time and without duplication or conflicts.', rows: [
    ['Identity', '96 of 100 passed'], ['Forwarded copies', '3 records'], ['Late arrivals', '1 record']
  ] },
  { name: 'Source dependence', detail: 'See how the review queue changes when a feed becomes unavailable.', rows: [
    ['Current position', '#3 of 18'], ['Without identity', '#7 of 18'], ['Without network', '#5 of 18']
  ] },
  { name: 'Suggested checks', detail: 'Find one search that could help several open investigations.', rows: [
    ['Suggested source', 'Endpoint'], ['Time window', '12:00–12:15 UTC'], ['Related alerts', '#42, #47, #51']
  ] },
  { name: 'Analyst feedback', detail: 'Use past ratings to prioritize checks for similar alerts.', rows: [
    ['Previous checks', '8 ratings'], ['Marked useful', '7 checks'], ['Estimated usefulness', '80%']
  ] }
]

export default function Home() {
  const signedIn = useAuthStore(state => state.isAuthenticated)
  const [selected, setSelected] = useState(0)
  const feature = features[selected]
  useEffect(() => {
    if (window.location.hash === '#features') document.getElementById('features')?.scrollIntoView()
  }, [])
  return <div className="landing">
    <header className="public-nav">
      <Brand />
      <nav aria-label="Main">
        <a href="#features">Features</a>
        <a href="#research">Research</a>
        <a href="https://github.com/ACE713-eng/Threatweave" target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
      </nav>
      <Link className="pill compact" to={signedIn ? '/dashboard' : '/login'}>{signedIn ? 'Dashboard' : 'Sign in'} <span aria-hidden="true">↗</span></Link>
    </header>
    <main>
      <section className="hero">
        <div className="hero-copy">
          <h1>ThreatWeave</h1>
          <p>Trace security alerts to their source, assess evidence quality, and decide what to investigate next.</p>
          <div className="hero-actions">
            <Link className="pill primary" to="/dashboard">Open dashboard <span aria-hidden="true">→</span></Link>
            <Link className="pill" to="/demo/dashboard"><i className="play-glyph" aria-hidden="true" />Explore demo</Link>
          </div>
        </div>
        <a href="#features" className="discover">Explore features <i aria-hidden="true" /></a>
      </section>
      <section className="feature-section" id="features">
        <div className="feature-inner">
          <p className="eyebrow">Interactive demo · Sample data</p>
          <h2>Investigate an unusual login</h2>
          <div className="feature-grid">
            <div className="feature-list">{features.map((item, index) =>
              <button key={item.name} aria-pressed={index === selected} onClick={() => setSelected(index)}>
                {item.name} <span aria-hidden="true">→</span>
              </button>)}</div>
            <div className="case-preview" aria-live="polite">
              <h3>{feature.name}</h3>
              <p>{feature.detail}</p>
              <dl>{feature.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            </div>
          </div>
          <section id="research">
            <p className="eyebrow">Research</p>
            <h2>Which evidence should you check first?</h2>
            <p>ThreatWeave compares two ways to prioritize a search. One counts the alerts it could help. The other also weighs analyst feedback, source quality, urgency and review effort.</p>
            <a className="pill" href="https://github.com/ACE713-eng/Threatweave/pull/11">Explore the method <span aria-hidden="true">↗</span></a>
          </section>
        </div>
      </section>
    </main>
  </div>
}
