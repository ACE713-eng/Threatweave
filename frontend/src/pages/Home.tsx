import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand'
import Mark from '../components/Mark'
import { useAuthStore } from '../store'
import { SignInPanel } from './Login'
import { DemoOverview } from './Dashboard'
import { AlertQueue } from './Alerts'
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

const prefersStill = window.matchMedia('(prefers-reduced-motion: reduce)')

export default function Home() {
  const signedIn = useAuthStore(state => state.isAuthenticated)
  const [selected, setSelected] = useState(0)
  const [paused, setPaused] = useState(() => prefersStill.matches || localStorage.getItem('skyPaused') === 'yes')
  const root = useRef<HTMLDivElement>(null)
  const feature = features[selected]

  useEffect(() => {
    const followSystem = () => setPaused(prefersStill.matches || localStorage.getItem('skyPaused') === 'yes')
    prefersStill.addEventListener('change', followSystem)
    return () => prefersStill.removeEventListener('change', followSystem)
  }, [])

  useEffect(() => {
    const scene = root.current!
    const track = scene.querySelector<HTMLElement>('.trace-track')!
    const diagram = track.querySelector<HTMLElement>('.signal-flow')!
    if (paused) {
      delete diagram.dataset.step
      diagram.style.removeProperty('--progress')
      return
    }
    let frame = 0
    function update() {
      frame = 0
      const scroll = Math.min(1, window.scrollY / window.innerHeight)
      const start = window.innerHeight * .64
      const pinnedDistance = track.offsetHeight - diagram.offsetHeight
      const distance = start - 100 + pinnedDistance * .85
      const fraction = (start - track.getBoundingClientRect().top) / Math.max(1, distance)
      diagram.dataset.step = fraction < .33 ? '1' : fraction < .8 ? '2' : '3'
      scene.style.setProperty('--travel', String(scroll))
      diagram.style.setProperty('--progress', String(Math.min(1, Math.max(0, fraction))))
    }
    function move() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('resize', move)
    window.addEventListener('scroll', move, {passive: true})
    return () => {
      window.removeEventListener('scroll', move)
      window.removeEventListener('resize', move)
      cancelAnimationFrame(frame)
    }
  }, [paused])

  function toggleMotion() {
    localStorage.setItem('skyPaused', paused ? 'no' : 'yes')
    setPaused(!paused)
  }

  return <div className={paused ? 'industrial landing still' : 'industrial landing'} ref={root}>
    <main>
      <section id="intro" className="machine">
        <picture className="rack" aria-hidden="true">
          <source media="(max-width: 960px), (max-width: 1600px) and (max-resolution: 1dppx)" srcSet="/network-rack-small.webp" />
          <img src="/network-rack.webp" alt="" />
        </picture>
        <div className="machine-grid">
          <h1><span>Trace the evidence</span> behind <em>every alert.</em></h1>
          <Link className="trace-label" to="/#sample-42">Event 8241</Link>
          <Link className="trace-label alert-link" to="/#alerts">View alerts ↓</Link>
          <button type="button" className="toggle-motion" hidden={prefersStill.matches} onClick={toggleMotion}
            aria-label={paused ? 'Play background animation' : 'Pause background animation'}>
            {paused ? '▷ Play' : 'Ⅱ Pause'}
          </button>
          <div className="machine-summary">
            <p>Follow an alert back to its original logs, check source quality and choose what to investigate next.</p>
            <Link className="system-action" to="/#demo"><span aria-hidden="true">→</span><strong>Explore demo</strong></Link>
          </div>
          <a className="scroll-cue" href="#features">(Scroll down)</a>
        </div>
      </section>
      <section className="signal-story" id="features">
        <div className="story-heading">
          <div className="story-label">Sample investigation · Select a feature to compare the records</div>
          <h2>Two records.<br /><span>One login.</span></h2>
        </div>
        <div className="trace-track">
          <figure className="signal-flow">
            <div className="trace-map">
              <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                {[24, 76].map(y => <g key={y}>
                  {['rail', 'route', 'pulse'].map(layer => <path key={layer} className={layer}
                    pathLength="1"
                    d={`M16 50 H26 C34 50 30 ${y} 39 ${y} H61 C70 ${y} 66 50 74 50 H84`} />)}
                </g>)}
              </svg>
              <div className="trace-node origin">Login <small>Event 8241</small></div>
              <div className="trace-node copy-a">Collector A <small>Log #301</small></div>
              <div className="trace-node copy-b">Collector B <small>Log #302</small></div>
              <Link className="trace-node destination" to="/#sample-42">Alert #42 ↗<small>Unusual location</small></Link>
            </div>
            <figcaption>
              <span><b>01 / Source</b>The identity service records a single login as event 8241.</span>
              <span><b>02 / Collection</b>Each collector forwards a copy with its own log number.</span>
              <span><b>03 / Review</b>Both logs share a source and event ID. Count the login once.</span>
            </figcaption>
          </figure>
        </div>
        <div className="inspector">
          <div className="feature-list">{features.map((item, index) =>
            <button key={item.name} aria-pressed={index === selected} onClick={() => setSelected(index)}>
              {item.name}<span aria-hidden="true">↗</span>
            </button>)}</div>
          <div className="readout" aria-live="polite">
            <p key={feature.name}>{feature.detail}</p>
            <dl>{feature.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            <Link className="sample-jump" to="/#sample-42">Investigate sample alert #42 ↓</Link>
          </div>
        </div>
      </section>
      <section id="demo" className="workspace home-demo" aria-label="Interactive demo">
        <div className="story-label">Interactive demo · Sample data</div>
        <div className="work-content">
          <div className="demo-heading">
            <h2>Security overview</h2>
            <Link to="/#alerts">Inspect alerts ↓</Link>
          </div>
          <DemoOverview />
          <div className="demo-heading" id="alerts">
            <h2>Security alerts</h2>
            <Link to="/#demo">Overview ↑</Link>
          </div>
          <p className="demo-help">Filter the examples, then select View evidence. Expand Suggested checks to try a search and rate the result.</p>
          <AlertQueue demo embedded />
        </div>
      </section>
      <section id="research" className="study">
        <div className="story-label">Research</div>
        <h2>Which evidence should you check first?</h2>
        <p>Compare searches by how many alerts they cover, or factor in analyst feedback, source quality, urgency and review effort.</p>
        <a className="system-action" href="https://github.com/ACE713-eng/Threatweave/pull/11"><span aria-hidden="true">↗</span><strong>Explore the method</strong></a>
      </section>
      {!signedIn && <section className="signin home-signin" id="signin" aria-label="Sign in">
        <SignInPanel embedded />
      </section>}
    </main>
    <footer className="site-end">
      <div className="end-grid">
        <div>
          <Brand />
          <p>ThreatWeave helps you investigate security alerts. Find the original event, check the reliability of each source and decide what to review next.</p>
          <Link className="end-cta" to="/#sample-42">Try a sample investigation →</Link>
        </div>
        <nav aria-label="Learn ThreatWeave">
          <h3>How it works</h3>
          <Link to="/docs#start">Your first investigation</Link>
          <Link to="/docs#sources">Trace a log to its source</Link>
          <Link to="/docs#checks">Choose your next check</Link>
          <Link to="/#research">Research method</Link>
        </nav>
        <nav aria-label="External learning resources">
          <h3>Further reading & tools</h3>
          <a href="https://csrc.nist.gov/pubs/sp/800/92/final">NIST · Managing security logs ↗</a>
          <a href="https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html">OWASP · What to log ↗</a>
          <a href="https://documentation.wazuh.com/current/getting-started/index.html">Wazuh · Monitor your endpoints ↗</a>
        </nav>
      </div>
      <div className="end-links">
        <a href="https://github.com/ACE713-eng/Threatweave">GitHub ↗</a>
        <a href="https://github.com/ACE713-eng/Threatweave/issues">Report an issue ↗</a>
        <a href="#intro">Back to top ↑</a>
      </div>
    </footer>
    <div className="curtain" aria-hidden="true"><span>Threat</span><Mark /><span>Weave</span></div>
  </div>
}