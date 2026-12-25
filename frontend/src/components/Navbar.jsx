import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/AuthContext'

const NAV_LINKS = [
  { to: '/', label: 'Dashboard' },
  { to: '/predict', label: 'Risk Prediction' },
  { to: '/map', label: 'Map' },
  { to: '/weather', label: 'Weather' },
  { to: '/reports', label: 'Reports' },
  { to: '/alerts', label: 'Alerts' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function closeNav() {
    setOpen(false)
  }

  function handleLogout() {
    logout()
    closeNav()
    navigate('/login')
  }

  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : 'AI'

  return (
    <nav className="navbar navbar-inverse navbar-fixed-top app-navbar">
      <div className="container">
        <div className="navbar-header">
          <Link className="navbar-brand" to="/" onClick={closeNav}>
            <span className="brand-mark" aria-hidden="true">
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2.5 19 9 7.5l4 7 2.5-4L21.5 19Z" />
                <path d="m14.5 14.5 3-3" />
              </svg>
            </span>
            <span className="brand-name">
              Landslide<span className="brand-ai">AI</span>
            </span>
          </Link>
          <button
            type="button"
            className="navbar-toggle collapsed"
            aria-expanded={open}
            aria-controls="main-navbar"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">Toggle navigation</span>
            <span className="icon-bar" />
            <span className="icon-bar" />
            <span className="icon-bar" />
          </button>
        </div>

        <div
          className={`collapse navbar-collapse${open ? ' in' : ''}`}
          id="main-navbar"
        >
          <ul className="nav navbar-nav main-nav">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.to === '/'} onClick={closeNav}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <ul className="nav navbar-nav navbar-right nav-account">
            {user ? (
              <>
                <li className="user-chip">
                  <span className="user-avatar">{initials}</span>
                  <span className="user-meta">
                    <span className="user-name">{user.username}</span>
                    <span className="user-role">
                      {user.role === 'admin' ? 'Administrator' : 'Field user'}
                    </span>
                  </span>
                </li>
                <li>
                  <button
                    type="button"
                    className="btn btn-logout"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink to="/login" onClick={closeNav}>
                    Login
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/register" onClick={closeNav}>
                    Register
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  )
}
