import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { getApiErrorMessage } from '../api/errors'
import { useAuth } from '../auth/AuthContext'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!identifier.trim()) {
      setError('Enter your username or email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }

    setSubmitting(true)
    try {
      await login(identifier.trim(), password)
      navigate(from, { replace: true })
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Login failed. Check your username/email and password.',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="row auth-wrapper">
      <div className="col-md-6 col-md-offset-3 col-sm-8 col-sm-offset-2">
        <h2 className="text-center auth-heading">Sign in to LandslideAI</h2>

        <div className="panel panel-default">
          <div className="panel-heading auth-panel-heading">
            <span className="auth-mark" aria-hidden="true">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2.5 19 9 7.5l4 7 2.5-4L21.5 19Z" />
              </svg>
            </span>
            <div>
              <h3 className="panel-title">Welcome back</h3>
              <p className="auth-subtitle">Sign in to your monitoring workspace</p>
            </div>
          </div>
          <div className="panel-body">
            {error ? (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="identifier">Username or email</label>
                <input
                  type="text"
                  className="form-control"
                  id="identifier"
                  name="identifier"
                  value={identifier}
                  autoComplete="username"
                  onChange={(event) => setIdentifier(event.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  className="form-control"
                  id="password"
                  name="password"
                  value={password}
                  autoComplete="current-password"
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={submitting}
              >
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <p className="text-center section-note">
              No account? <Link to="/register">Register</Link>
            </p>
          </div>
          <div className="panel-footer">
            <small className="text-muted">
              Academic prototype. Not an official government warning system.
            </small>
          </div>
        </div>
      </div>
    </div>
  )
}
