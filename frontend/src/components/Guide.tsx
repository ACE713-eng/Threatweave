import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store'
import apiClient from '../services/api'
import Mark from './Mark'
import './guide.css'

const topics = {
  start: 'Where should I begin?',
  docs: 'Where are the instructions?',
  rate: 'What does success rate mean?',
  score: 'What does the alert score mean?',
  privacy: 'What does the assistant share?',
  setup: 'How do I get an account?',
  overview: 'Where are my statistics?',
  alerts: 'How do I find an alert?',
  evidence: 'How do I trace a log?',
  quality: 'Can I trust a source?',
  dependence: 'What if a feed goes offline?',
  checks: 'Which check comes next?',
  research: 'How does the research work?',
  login: 'How do I sign in?',
}
type Topic = keyof typeof topics

function localMatch(value: string): Topic | undefined {
  const text = value.toLowerCase()
  if (/success rate|accuracy|successful result/.test(text)) return 'rate'
  if (/anomaly|score|risk level/.test(text)) return 'score'
  if (/privacy|private|gemini|share|send.*data|who sees/.test(text)) return 'privacy'
  if (/register|create.*account|sign ?up|setup|install|configure|access.*workspace|unreachable/.test(text)) return 'setup'
  if (/docs?|documentation|manual|instructions|readme|tutorial/.test(text)) return 'docs'
  if (/sign ?in|log ?in\b|password|account|credential/.test(text) && !/alert|evidence|event|location/.test(text)) return 'login'
  if (/research|paper|method|github|algorithm|repository/.test(text)) return 'research'
  if (/depend|offline|unavailable|lose a|loss|without|goes down/.test(text)) return 'dependence'
  if (/reliab|quality|trust|\blate\b|missing|accurac/.test(text)) return 'quality'
  if (/next|suggest|feedback|recommend|useful|check/.test(text)) return 'checks'
  if (/evidence|origin|collector|trace|copies|duplicate|investigat|\blogs?\b/.test(text)) return 'evidence'
  if (/overview|dashboard|chart|stat|metric|summary|source ip/.test(text)) return 'overview'
  if (/alert|filter|severity|critical|resolved|queue|search/.test(text)) return 'alerts'
  if (/begin|start|tour|first|demo|help|hello|how to use|what is|^hi\b/.test(text)) return 'start'
}

function guidance(topic: Topic, live: boolean, home: boolean) {
  const base = live ? '' : '/demo'
  const evidence = live ? '/alerts' : home ? '/#sample-42' : '/demo/alerts?sample=42'
  const overview = home && !live ? '/#demo' : base + '/dashboard'
  const alerts = home && !live ? '/#alerts' : base + '/alerts'
  const examples: Record<Topic, [string, string, string]> = {
    docs: ['Search the documentation for the task you want to complete. Start with the walkthrough of alert #42 or jump to a specific feature.', 'Open documentation', '/docs'],
    rate: ['Success rate is the share of logs whose result is success. For example, 95 successful events out of 100 records gives 95%. This measures recorded outcomes, not model accuracy.', 'Read about metrics', '/docs#overview'],
    score: ['The anomaly score is a numeric signal attached to an alert. Severity sets its review priority. Compare the source records and timing before deciding what happened.', 'Understand alert fields', '/docs#alerts'],
    privacy: ['The assistant uses built-in answers. If you enable Gemini, it receives your typed question and a list of topics. Your workspace records are never attached. Keep private details out of the question.', 'Read about the assistant', '/docs#assistant'],
    setup: ['Ask your administrator for an account. For local development, register a user in the FastAPI reference. You can use the demo immediately without signing in.', 'See workspace setup', '/docs#workspace'],
    start: live
      ? ['Start with Open alerts on the overview. Then open Alerts and select View evidence on a row.', 'Open overview', '/dashboard']
      : ['Start with the sample overview. Check Open alerts, then follow Unusual login location to its original records. No account needed.', 'Try the demo', overview],
    overview: ['The overview shows log volume, open alerts, severity and the busiest source IPs. Scroll down for recent alerts.', 'See overview', overview],
    alerts: ['Open Alerts and filter by severity or status. Search the loaded rows by title, IP or log ID. Select View evidence for details.', 'Find alerts', alerts],
    evidence: live
      ? ['Choose View evidence, then expand a log under its original event to see the collector, time and related findings.', 'Inspect alerts', evidence]
      : ['In sample alert #42, expand Identity. Logs #301 and #302 are two copies of event 8241, so they describe one login.', 'Inspect sample #42', evidence],
    quality: [live ? 'Open View evidence and choose Check evidence reliability to compare source quality across samples.' : 'Expand Source quality in the example. See how many identity records passed and how many arrived late or as copies.', 'Review evidence', evidence],
    dependence: [live ? 'Choose View evidence, then Preview source dependence. Compare the queue with and without a feed.' : 'Expand Source dependence and check the box to see what remains if the identity feed goes offline.', 'Compare sources', evidence],
    checks: [live ? 'Under View evidence, choose Find fresh evidence checks. Run a suggested search and rate its usefulness.' : 'Open Suggested checks and analyst feedback. Run the sample check, then rate the example Useful or Unhelpful. It resets when you close the alert.', live ? 'Find checks' : 'Try a sample check', evidence],
    research: ['See how one login produces two records. Try the five evidence views, then follow Explore the method to GitHub.', 'See the example', '/#features'],
    login: live ? ['You are signed in. Open your overview to see your workspace.', 'Open workspace', '/dashboard'] : ['Use your workspace credentials on the sign-in page. For sample data, choose Explore the demo instead.', 'Go to sign in', home ? '/#signin' : '/login'],
  }
  return examples[topic]
}

export default function Guide() {
  const location = useLocation()
  const signedIn = useAuthStore(state => state.isAuthenticated)
  const live = signedIn && !location.pathname.startsWith('/demo/')
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [available, setAvailable] = useState(false)
  const [optIn, setOptIn] = useState(false)
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<Topic>()
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController>()
  const body = useRef<HTMLDivElement>(null)
  const result = answer && guidance(answer, live, location.pathname === '/')
  const choices: Topic[] = (location.pathname.endsWith('/alerts') || ['#alerts', '#sample-42'].includes(location.hash))
    ? ['evidence', 'quality', 'dependence', 'checks']
    : (location.pathname.endsWith('/dashboard') || location.hash === '#demo') ? ['alerts', 'overview', 'evidence'] : ['start', 'alerts', 'research']

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    apiClient.get('/guide/status', { signal: controller.signal, timeout: 2000 })
      .then(({ data }) => setAvailable(data.available === true)).catch(() => {})
    return () => {
      controller.abort()
      pending.current?.abort()
    }
  }, [open])

  useEffect(() => {
    const panel = body.current
    if (panel && (answer || notice || busy)) panel.scrollTop = panel.scrollHeight
  }, [answer, notice, busy])

  function reset() {
    pending.current?.abort()
    setOpen(false)
    setAvailable(false)
    setOptIn(false)
    setQuery('')
    setAnswer(undefined)
    setNotice('')
    setBusy(false)
  }

  async function ask(event: React.FormEvent) {
    event.preventDefault()
    const question = query.trim()
    if (!question || busy) return
    setQuery('')
    let topic = localMatch(question)
    let message = ''
    if (optIn && available) {
      const request = new AbortController()
      pending.current = request
      setBusy(true)
      try {
        const { data } = await apiClient.post('/guide', { question }, { timeout: 6500, signal: request.signal })
        if (typeof data.topic === 'string' && Object.prototype.hasOwnProperty.call(topics, data.topic)) {
          topic = data.topic
          message = 'Matched by Gemini'
        }
      } catch {
        if (request.signal.aborted) return
      }
      if (request.signal.aborted) return
      setBusy(false)
      if (!message) message = 'Using local guidance'
    }
    setAnswer(topic)
    setNotice(topic ? message : 'Try asking about alerts, source quality, the demo or signing in.')
  }

  return <>
    <button className="guide-toggle" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { setOpen(true); dialog.current?.showModal() }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M4 3h16q2 0 2 2v11q0 2-2 2H9l-6 4V5q0-2 1-2Z" /><path d="M7 9h11m-11 4h7"/>
      </svg>Guide
    </button>
    <dialog ref={dialog} className="guide industrial" aria-labelledby="guide-title" onClose={reset}>
      <header><Mark /><h2 id="guide-title">ThreatWeave guide</h2>
        <button aria-label="Close guide" onClick={() => dialog.current?.close()}>×</button>
      </header>
      <div className="guide-body" ref={body}>
        <h3>What are you looking for?</h3>
        {choices.map(key => <button key={key} disabled={busy}
          onClick={() => { setAnswer(key); setNotice(''); setQuery('') }}>{topics[key]} <span aria-hidden="true">↗</span></button>)}
        <div role="status">
          {busy ? 'Finding a destination…' : <>
            {notice && <small>{notice}</small>}
            {result && <p>{result[0]}</p>}
          </>}
        </div>
        {result && !busy && <Link to={result[2]} onClick={() => dialog.current?.close()}>{result[1]} →</Link>}
      </div>
      <form onSubmit={ask}>
        {available && <label><input type="checkbox" checked={optIn} disabled={busy}
          onChange={event => setOptIn(event.target.checked)} /> Send typed questions to Gemini</label>}
        <small>{optIn ? 'Leave out passwords, IP addresses and log details.' : 'Questions stay in this browser.'}</small>
        <div><input value={query} onChange={event => setQuery(event.target.value)} maxLength={240}
          aria-label="Ask the guide" placeholder="Ask about ThreatWeave" autoComplete="off" />
          <button type="submit" disabled={busy || !query.trim()} aria-label="Send question">↑</button></div>
      </form>
    </dialog>
  </>
}
