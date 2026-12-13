import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store'
import apiClient from '../services/api'
import './guide.css'

const topics = {
  start: 'Where should I begin?',
  about: 'What is ThreatWeave?',
  demo: 'Is the demo real data?',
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
  if (/what (is|does) threatweave|what does (it|this site) do|how does (threatweave|it) work/.test(text)) return 'about'
  if (/sample data|demo data|real data|is.*demo|without.*(account|login|sign)|need.*account/.test(text)) return 'demo'
  if (/success rate|accuracy|successful result/.test(text)) return 'rate'
  if (/anomaly|score|risk level/.test(text)) return 'score'
  if (/privacy|private|gemini|share|send.*data|who sees/.test(text)) return 'privacy'
  if (/register|create.*account|sign ?up|setup|install|configure|access.*workspace|unreachable/.test(text)) return 'setup'
  if (/\bdocs?\b|documentation|manual|instructions|readme|tutorial/.test(text)) return 'docs'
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
    about: ['ThreatWeave helps analysts trace alerts to the original log records. It groups forwarded copies, checks source quality and suggests which records to look at next.', 'See an investigation', '/#features'],
    demo: ['The public demo uses fictional records. You can filter alerts, simulate losing a source and try a check without an account. Sign in to work with stored records.', 'Explore sample data', '/#demo'],
    docs: ['Search the documentation for the task you want to complete. Start with the walkthrough of alert #42 or jump to a specific feature.', 'Open documentation', '/docs'],
    rate: ['Success rate is the share of logs whose result is success. For example, 95 successful events out of 100 records gives 95%. This measures recorded outcomes, not model accuracy.', 'Read about metrics', '/docs#overview'],
    score: ['The anomaly score is a numeric signal attached to an alert. Severity sets its review priority. Compare the source records and timing before deciding what happened.', 'Understand alert fields', '/docs#alerts'],
    privacy: ['The assistant uses built-in answers. If you enable Gemini, it receives your typed question and a list of topics. Your workspace records are never attached. Keep private details out of the question.', 'Read about the assistant', '/docs#assistant'],
    setup: ['Ask your administrator for an account. For local development, register a user in the FastAPI reference. You can use the demo immediately without signing in.', 'See workspace setup', '/docs#workspace'],
    start: live
      ? ['Start with Open alerts on the overview. Then open Alerts and select View evidence on a row.', 'Open overview', '/dashboard']
      : ['Start with the sample overview. Then open Alerts and choose Unusual login location to see its original records. No account needed.', 'Try the demo', overview],
    overview: ['The overview shows log volume, open alerts, severity and the busiest source IPs. Use the alerts list to review individual records.', 'See overview', overview],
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

const welcomeKey = 'threatweave-assistant-seen'

function AssistantIcon() {
  return <svg className="assistant-icon" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M5 16.5C5 10.7 9.3 7 15.6 7S26 10.7 26 16.5 21.7 26 15.6 26c-1.6 0-3-.2-4.3-.7L6 27l1.1-4.5A9.4 9.4 0 0 1 5 16.5Z" fill="currentColor" />
    <g className="assistant-eyes" stroke="#74ffe1" strokeWidth="2.6" strokeLinecap="round">
      <path d="M12.2 15v3M19 15v3" />
    </g>
    <path d="M25 1c.7 3.9 1.8 5 5.6 5.8-3.8.8-4.9 1.9-5.6 5.8-.8-3.9-1.9-5-5.7-5.8C23.1 6 24.2 4.9 25 1Z" fill="#fff" stroke="#08342c" strokeWidth="1.2" />
  </svg>
}

export default function Guide({ onOpen, menuOpen }: { onOpen: () => void; menuOpen: boolean }) {
  const location = useLocation()
  const signedIn = useAuthStore(state => state.isAuthenticated)
  const live = signedIn && !location.pathname.startsWith('/demo/')
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [welcome, setWelcome] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const invitation = useRef<HTMLDivElement>(null)
  const [available, setAvailable] = useState(false)
  const [optIn, setOptIn] = useState(false)
  const [query, setQuery] = useState('')
  const [conversation, setConversation] = useState<{question: string; topic?: Topic; notice?: string}[]>([])
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController>()
  const body = useRef<HTMLDivElement>(null)
  const last = conversation[conversation.length - 1]?.topic
  const choices: Topic[] = (location.pathname.endsWith('/alerts') || ['#alerts', '#sample-42'].includes(location.hash))
    ? ['evidence', 'quality', 'dependence', 'checks']
    : (location.pathname.endsWith('/dashboard') || location.hash === '#demo') ? ['alerts', 'overview', 'evidence'] : location.pathname === '/docs' ? ['rate', 'score', 'privacy']
    : location.pathname === '/login' || location.hash === '#signin' ? ['setup', 'login', 'start']
    : ['start', 'alerts', 'research']

  useEffect(() => {
    if (open || menuOpen || location.pathname !== '/' || location.hash) {
      setWelcome(false)
      return
    }
    if (sessionStorage.getItem(welcomeKey)) return

    const show = window.setTimeout(() => {
      if (window.scrollY > 30 || document.hidden) return
      sessionStorage.setItem(welcomeKey, 'yes')
      setWelcome(true)
    }, 2200)
    return () => window.clearTimeout(show)
  }, [location.pathname, location.hash, menuOpen, open])

  useEffect(() => {
    if (!welcome) return
    function hide() {
      if (!invitation.current?.contains(document.activeElement)) setWelcome(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') dismissWelcome()
    }
    const timeout = window.setTimeout(hide, 8000)
    window.addEventListener('scroll', hide, {passive: true})
    window.addEventListener('keydown', escape)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('scroll', hide)
      window.removeEventListener('keydown', escape)
    }
  }, [welcome])

  function dismissWelcome() {
    if (invitation.current?.contains(document.activeElement)) trigger.current?.focus()
    setWelcome(false)
  }

  function openAssistant() {
    sessionStorage.setItem(welcomeKey, 'yes')
    dismissWelcome()
    onOpen()
    setOpen(true)
    dialog.current?.showModal()
  }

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
    if (panel) panel.scrollTop = panel.scrollHeight
  }, [conversation, busy])

  function respond(question: string, topic?: Topic, notice?: string) {
    setConversation(previous => [...previous.slice(-9), { question, topic, notice }])
    setQuery('')
  }

  function reset() {
    pending.current?.abort()
    setOpen(false)
    setAvailable(false)
    setOptIn(false)
    setQuery('')
    setConversation([])
    setBusy(false)
  }

  async function ask(event: React.FormEvent) {
    event.preventDefault()
    const question = query.trim()
    if (!question || busy) return
    setQuery('')
    let topic = localMatch(question)
    if (last && /^(what('s| is)? next|next|then what|and then)\??$/i.test(question)) {
      const next: Partial<Record<Topic, Topic>> = {
        start: 'overview', overview: 'alerts', alerts: 'evidence', evidence: 'quality',
        quality: 'dependence', dependence: 'checks', checks: 'research', setup: 'login', login: 'overview',
      }
      respond(question, next[last] ?? 'docs')
      return
    }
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
    respond(question, topic, message)
  }

  return <>
    <button ref={trigger} className={welcome ? 'guide-toggle greeting' : 'guide-toggle'}
      aria-label="Assistant" aria-haspopup="dialog" aria-expanded={open} onClick={openAssistant}>
      <AssistantIcon /><span>Assistant</span>
    </button>
    {welcome && <div ref={invitation} className="guide-invite">
      <button onClick={openAssistant} aria-haspopup="dialog"><strong>Need help?</strong> Ask me <span aria-hidden="true">↗</span></button>
      <button aria-label="Dismiss invitation" onClick={dismissWelcome}>×</button>
    </div>}
    <dialog ref={dialog} className="guide industrial" aria-labelledby="guide-title" onClose={reset}>
      <header><AssistantIcon /><h2 id="guide-title">ThreatWeave assistant</h2>
        <button aria-label="Close assistant" onClick={() => dialog.current?.close()}>×</button>
      </header>
      <div className="guide-body" ref={body}>
        <h3>What are you looking for?</h3>
        {choices.map(key => <button key={key} disabled={busy}
          onClick={() => respond(topics[key], key)}>{topics[key]} <span aria-hidden="true">↗</span></button>)}
        <div role="log" aria-label="Conversation">
          {conversation.map(({question, topic, notice}, index) => {
            const [reply, label, destination] = topic ? guidance(topic, live, location.pathname === '/')
              : ['I can help with ThreatWeave alerts, evidence, sign-in and setup. Try asking “How do I trace a log?”', 'Browse documentation', '/docs']
            return <div key={index} className="exchange">
              <p className="visitor">{question}</p>
              {notice && <small>{notice}</small>}
              <p>{reply}</p>
              <Link to={destination} onClick={() => dialog.current?.close()}>{label} →</Link>
            </div>
          })}
        </div>
        {busy && <div role="status">Finding an answer…</div>}
      </div>
      <form onSubmit={ask}>
        {available && <label><input type="checkbox" checked={optIn} disabled={busy}
          onChange={event => setOptIn(event.target.checked)} /> Send typed questions to Gemini</label>}
        <small>{optIn ? 'Leave out passwords, IP addresses and log details.' : 'Questions stay in this browser.'}</small>
        <div><input value={query} onChange={event => setQuery(event.target.value)} maxLength={240}
          aria-label="Ask the assistant" placeholder={conversation.length ? 'Ask another question' : 'Ask about ThreatWeave'} autoComplete="off" />
          <button type="submit" disabled={busy || !query.trim()} aria-label="Send question">↑</button></div>
      </form>
    </dialog>
  </>
}
