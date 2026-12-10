import { Link } from 'react-router'
import { PageHeader } from '../components/PageHeader'

export function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <div className="panel empty">
        <strong>There's nothing at this address.</strong>
        <Link to="/">Go to the dashboard</Link>
      </div>
    </>
  )
}
