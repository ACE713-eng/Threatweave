import { Link } from 'react-router-dom'

export default function Brand() {
  return <Link to="/" className="brand" aria-label="ThreatWeave home">
    <span className="weave" aria-hidden="true"><i /><i /><i /></span>
    ThreatWeave
  </Link>
}
