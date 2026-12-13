import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store'
import './docs.css'

const chapters = [
  {
    id: 'start', title: 'Your first investigation',
    intro: 'Follow one unusual login from alert to evidence. The public demo uses fictional records and runs in your browser without an account.',
    steps: [
      'Open sample alert #42, Unusual login location. Expand Identity to compare logs #301 and #302.',
      'Both collectors report event 8241 from the same source. Count one login, even though two copies arrived.',
      'Expand Source dependence and simulate losing the identity feed. Notice which observation remains.',
      'Open Suggested checks and analyst feedback. Run the sample check and rate it. Closing the alert resets your example rating.',
    ],
    action: 'Inspect sample #42', to: '/#sample-42',
  },
  {
    id: 'overview', title: 'Read the overview',
    intro: 'Start with the open alert count. Use the severity chart to decide which category to review first.',
    steps: [
      'Total logs counts stored records. Unique source IPs counts distinct addresses, which may represent several people or devices.',
      'Success rate is the percentage of records with a successful result. It measures recorded outcomes, not model accuracy.',
      'The severity chart includes resolved alerts. In the demo, eight total alerts minus two resolved leaves six open.',
      'Most active source IPs ranks addresses by log volume. A high count alone does not establish risk.',
    ],
    action: 'Explore sample metrics', to: '/#demo',
  },
  {
    id: 'alerts', title: 'Find and review alerts',
    intro: 'Use the queue to narrow an investigation. Severity describes the assigned priority. The anomaly score is a separate numeric signal.',
    steps: [
      'Choose Open and Critical, or search by title, IP address in the description, alert ID or log ID. Include the # when searching for an ID.',
      'Search covers loaded rows. If a record is missing, clear both filters and use Load more when available.',
      'Select View evidence to read the description, timestamp and records. Check the source before treating similar records as independent.',
      'In the signed-in workspace, choose Resolve only after completing your review. Set the status filter to Resolved to find it again.',
    ],
    action: 'Open the sample queue', to: '/#alerts',
  },
  {
    id: 'sources', title: 'Trace a source',
    intro: 'A log is a stored record. An event is the original observation. A collector forwards a record and may create another copy.',
    steps: [
      'Evidence origins groups records with the same source and event ID. Records without a declared event ID stay separate.',
      'Source quality checks samples of up to 100 records for duplicates, conflicting results and timing problems. More than 15 minutes of delay counts as late.',
      'Source dependence previews how losing a feed would affect the review queue without removing any records.',
    ],
    action: 'Compare the evidence views', to: '/#features',
  },
  {
    id: 'checks', title: 'Choose the next check',
    intro: 'In a signed-in investigation, select Find fresh evidence checks. Compare the two ways of ordering suggested searches.',
    steps: [
      'Alert coverage favors checks that can help several open alerts.',
      'Analyst feedback uses previous ratings for this alert type, source quality, severity and review effort. With no relevant history, start with coverage.',
      'Run a search before rating it Useful or Unhelpful. The signed-in workspace saves a rating for the alert and source. A different rating for the same pair is rejected.',
    ],
    action: 'Read about the method', to: '/#research',
  },
  {
    id: 'workspace', title: 'Access your workspace',
    intro: 'The public demo and the API-backed workspace have different data. Use your workspace username and password to review stored records.',
    steps: [
      'Ask the project administrator for access. For local development, register a test account in the FastAPI API reference under POST /api/v1/auth/register.',
      'If sign-in fails, check the username and password. If the service is unreachable, confirm that the API is running and the frontend has the correct API URL.',
      'An empty workspace can mean no logs or alerts have been recorded. Refresh the overview after importing records.',
    ],
    action: 'Sign in', to: '/login',
  },
  {
    id: 'assistant', title: 'Ask the assistant',
    intro: 'Ask a short question such as “What does success rate mean?” or “Where can I find a log?” Follow the suggested link to see the relevant screen.',
    steps: [
      'Quick questions and local matching work in your browser. The assistant cannot see your records or resolve an alert.',
      'If the server has Gemini configured, you can choose to send typed questions for topic matching. Keep credentials, log contents and private identifiers out of your question.',
      'Closing the assistant clears its conversation and turns off Gemini matching. The local guide remains available if the provider is unreachable.',
    ],
    action: 'Read the setup guide', to: 'https://github.com/ACE713-eng/Threatweave/blob/main/GUIDE.md',
  },
]

export default function Docs() {
  const { key } = useLocation()
  // A chapter link from the assistant may point outside the current search results.
  return <Documentation key={key} />
}

function Documentation() {
  const [query, setQuery] = useState('')
  const signedIn = useAuthStore(state => state.isAuthenticated)
  const matches = chapters.filter(chapter =>
    [chapter.title, chapter.intro, ...chapter.steps].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <main className="industrial docs">
    <header>
      <h1>Documentation</h1>
      <p>Trace a login, check the source and decide what to review next.</p>
    </header>
    <div className="doc-layout">
      <nav aria-label="Documentation chapters">
        <label htmlFor="search-docs">Search documentation</label>
        <input type="search" id="search-docs" placeholder="Try “source quality”"
          value={query} onChange={event => setQuery(event.target.value)} />
        {matches.map(section => <Link key={section.id} to={'/docs#' + section.id}>{section.title}</Link>)}
      </nav>
      <div className="chapters">
        {!matches.length && <p role="status">No matching sections. <button onClick={() => setQuery('')}>Clear search</button></p>}
        {matches.map(section => {
          const account = signedIn && section.id === 'workspace'
          return <section id={section.id} key={section.id}>
            <h2>{section.title}</h2>
            <p>{section.intro}</p>
            <ul>{section.steps.map(step => <li key={step}>{step}</li>)}</ul>
            <Link to={account ? '/dashboard' : section.to}>{account ? 'Open workspace' : section.action} ↗</Link>
          </section>
        })}
      </div>
    </div>
  </main>
}
