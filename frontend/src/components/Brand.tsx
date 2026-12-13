import { Link } from 'react-router-dom'
import Mark from './Mark'

export default function Brand() {
  return <Link to="/" className="brand" aria-label="ThreatWeave home">
    <Mark />
    ThreatWeave
  </Link>
}
