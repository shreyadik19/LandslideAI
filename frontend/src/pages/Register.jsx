import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { getApiErrorMessage } from '../api/errors'
import { useAuth } from '../auth/AuthContext'

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const INITIAL_FORM = {
  fullName: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
}

export default function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate to="/" replace />
  }

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function validate() {
    const errors = {}

    if (form.fullName.trim().length < 2) {
      errors.fullName = 'Enter your full name (at least 2 characters).'
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    if (!USERNAME_PATTERN.test(form.username.trim())) {
      errors.username =
        'Use 3 to 30 letters, digits or underscores. No spaces.'
    }
    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.'
    } else if (new TextEncoder().encode(form.password).length > 72) {
      errors.password = 'Password must be at most 72 bytes when UTF-8 encoded.'
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!validate()) {
      return
    }

    setSubmitting(true)
    try {
      await register({
        full_name: form.fullName.trim(),
        email: form.email.trim(),
        username: form.username.trim(),
        password: form.password,
      })
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'Registration failed. Please check your details and try again.',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  function fieldClass(name) {
    return fieldErrors[name] ? 'form-group has-error' : 'form-group'
  }

  return (
    <div className="row auth-wrapper">
      <div className="col-md-6 col-md-offset-3 col-sm-8 col-sm-offset-2">
        <h2 className="text-center auth-heading">Create a LandslideAI account</h2>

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
              <h3 className="panel-title">Create your account</h3>
              <p className="auth-subtitle">Join the landslide monitoring platform</p>
            </div>
          </div>
          <div className="panel-body">
            {error ? (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate>
              <div className={fieldClass('fullName')}>
                <label htmlFor="fullName">Full name</label>
                <input
                  type="text"
                  className="form-control"
                  id="fullName"
                  name="fullName"
                  value={form.fullName}
                  autoComplete="name"
                  onChange={updateField}
                />
                {fieldErrors.fullName ? (
                  <span className="help-block">{fieldErrors.fullName}</span>
                ) : null}
              </div>

              <div className={fieldClass('email')}>
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  className="form-control"
                  id="email"
                  name="email"
                  value={form.email}
                  autoComplete="email"
                  onChange={updateField}
                />
                {fieldErrors.email ? (
                  <span className="help-block">{fieldErrors.email}</span>
                ) : null}
              </div>

              <div className={fieldClass('username')}>
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  className="form-control"
                  id="username"
                  name="username"
                  value={form.username}
                  autoComplete="username"
                  onChange={updateField}
                />
                {fieldErrors.username ? (
                  <span className="help-block">{fieldErrors.username}</span>
                ) : (
                  <span className="help-block">
                    3 to 30 letters, digits or underscores.
                  </span>
                )}
              </div>

              <div className={fieldClass('password')}>
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  className="form-control"
                  id="password"
                  name="password"
                  value={form.password}
                  autoComplete="new-password"
                  onChange={updateField}
                />
                {fieldErrors.password ? (
                  <span className="help-block">{fieldErrors.password}</span>
                ) : (
                  <span className="help-block">At least 8 characters.</span>
                )}
              </div>

              <div className={fieldClass('confirmPassword')}>
                <label htmlFor="confirmPassword">Confirm password</label>
                <input
                  type="password"
                  className="form-control"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={form.confirmPassword}
                  autoComplete="new-password"
                  onChange={updateField}
                />
                {fieldErrors.confirmPassword ? (
                  <span className="help-block">{fieldErrors.confirmPassword}</span>
                ) : null}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={submitting}
              >
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <p className="text-center section-note">
              Already registered? <Link to="/login">Login</Link>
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
