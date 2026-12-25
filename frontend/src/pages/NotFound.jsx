import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="notfound-page">
      <p className="notfound-code">404</p>
      <h1>Page not found</h1>
      <p>
        The page you requested does not exist or may have moved. Head back to the
        dashboard to continue monitoring.
      </p>
      <Link className="btn btn-primary" to="/">
        Return to dashboard
      </Link>
    </div>
  )
}
