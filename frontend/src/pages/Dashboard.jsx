import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import api from '../api/client'
import Panel from '../components/Panel'
import RiskLabel from '../components/RiskLabel'
import SampleBadge from '../components/SampleBadge'
import {
  alerts,
  citizenReports,
  getLocationById,
  locations,
  riskCategories,
  riskPredictions,
} from '../data/placeholderData'

const CHART_COLORS = {
  Low: '#10b981',
  Moderate: '#f59e0b',
  High: '#f97316',
  Critical: '#ef4444',
}

const STAT_META = {
  locations: {
    tone: 'teal',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z" />
        <circle cx="12" cy="10" r="2.4" />
      </svg>
    ),
  },
  predictions: {
    tone: 'blue',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 17l5-6 4 4 6-8" />
        <path d="M14 7h4v4" />
      </svg>
    ),
  },
  alerts: {
    tone: 'rose',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </svg>
    ),
  },
  reports: {
    tone: 'amber',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6" />
        <path d="M9 17h4" />
      </svg>
    ),
  },
}

function formatDateTime(value) {
  if (!value) {
    return 'None'
  }
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function Dashboard() {
  const [health, setHealth] = useState({
    state: 'checking',
    database: null,
    checkedAt: null,
  })

  async function checkHealth() {
    setHealth((current) => ({ ...current, state: 'checking' }))
    try {
      const response = await api.get('/api/health')
      setHealth({
        state: 'connected',
        database: response.data.database,
        checkedAt: new Date(),
      })
    } catch {
      setHealth({ state: 'unreachable', database: null, checkedAt: new Date() })
    }
  }

  useEffect(() => {
    checkHealth()
  }, [])

  const activeAlerts = alerts.filter((alert) => alert.status === 'Active').length
  const pendingReports = citizenReports.filter(
    (report) => report.status === 'Pending',
  ).length

  const recentPredictions = [...riskPredictions].sort(
    (a, b) => new Date(b.predicted_at) - new Date(a.predicted_at),
  )

  const riskDistribution = riskCategories.map((category) => ({
    category,
    count: riskPredictions.filter(
      (prediction) => prediction.risk_category === category,
    ).length,
  }))

  const counts = [
    { label: 'Locations', value: locations.length, ...STAT_META.locations },
    {
      label: 'Sample predictions',
      value: riskPredictions.length,
      ...STAT_META.predictions,
    },
    { label: 'Active alerts', value: activeAlerts, ...STAT_META.alerts },
    { label: 'Pending reports', value: pendingReports, ...STAT_META.reports },
  ]

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p className="lead">
          Overview of the Northeast India landslide monitoring prototype.
        </p>
      </div>

      <div className="alert alert-warning">
        <strong>Sample data.</strong> Counts, charts and predictions on this page are
        placeholders for Phase 1. No machine-learning model is connected yet.
      </div>

      <div className="row">
        {counts.map((item) => (
          <div className="col-md-3 col-sm-6" key={item.label}>
            <div className={`panel panel-default stat-card stat-${item.tone}`}>
              <div className="panel-body">
                <span className="stat-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <p className="stat-number">{item.value}</p>
                <p className="stat-label">{item.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row">
        <div className="col-md-7">
          <Panel
            title={
              <>
                Recent sample predictions <SampleBadge />
              </>
            }
          >
            <div className="table-responsive">
              <table className="table table-striped table-bordered table-condensed">
                <thead>
                  <tr>
                    <th>Location</th>
                    <th>State</th>
                    <th>Rainfall (mm)</th>
                    <th>Risk</th>
                    <th>Probability</th>
                    <th>Predicted at</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPredictions.map((prediction) => {
                    const location = getLocationById(prediction.location_id)
                    return (
                      <tr key={prediction.id}>
                        <td>{location?.name || 'Unknown'}</td>
                        <td>{location?.state || '-'}</td>
                        <td>{prediction.rainfall_mm}</td>
                        <td>
                          <RiskLabel level={prediction.risk_category} />
                        </td>
                        <td>{Math.round(prediction.probability * 100)}%</td>
                        <td className="nowrap">
                          {formatDateTime(prediction.predicted_at)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="col-md-5">
          <Panel
            title={
              <>
                Risk distribution <SampleBadge />
              </>
            }
          >
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={riskDistribution}
                margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="4 4" stroke="#e3e9f1" vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#e3e9f1' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip cursor={{ fill: 'rgba(13, 148, 136, 0.06)' }} />
                <Bar dataKey="count" name="Predictions" radius={[8, 8, 0, 0]}>
                  {riskDistribution.map((entry) => (
                    <Cell key={entry.category} fill={CHART_COLORS[entry.category]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-muted section-note">
              Illustrative distribution of the sample predictions only. No model is
              connected in Phase 1.
            </p>
          </Panel>
        </div>
      </div>

      <div className="row">
        <div className="col-md-7">
          <Panel title="System status">
            {health.state === 'checking' ? (
              <div className="alert alert-info">Checking backend connection...</div>
            ) : null}
            {health.state === 'connected' ? (
              <div className="alert alert-success">
                Backend API is reachable.
              </div>
            ) : null}
            {health.state === 'unreachable' ? (
              <div className="alert alert-danger">
                Backend API is not reachable. Start the FastAPI server and check the
                <code> VITE_API_BASE_URL</code> setting.
              </div>
            ) : null}

            <table className="table table-bordered table-condensed">
              <tbody>
                <tr>
                  <th style={{ width: '40%' }}>Frontend</th>
                  <td>
                    <span className="label label-success">Running</span>
                  </td>
                </tr>
                <tr>
                  <th>Backend API</th>
                  <td>
                    {health.state === 'checking' ? (
                      <span className="label label-default">Checking</span>
                    ) : health.state === 'connected' ? (
                      <span className="label label-success">Connected</span>
                    ) : (
                      <span className="label label-danger">Not reachable</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>Database</th>
                  <td>
                    {health.database === 'connected' ? (
                      <span className="label label-success">Connected</span>
                    ) : health.database === 'unreachable' ? (
                      <span className="label label-danger">Unreachable</span>
                    ) : (
                      <span className="label label-default">Unknown</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>Last check</th>
                  <td>
                    {health.checkedAt
                      ? health.checkedAt.toLocaleString('en-IN')
                      : 'Not checked yet'}
                  </td>
                </tr>
              </tbody>
            </table>

            <button
              type="button"
              className="btn btn-default btn-sm"
              onClick={checkHealth}
              disabled={health.state === 'checking'}
            >
              Check again
            </button>
          </Panel>
        </div>

        <div className="col-md-5">
          <Panel title="About this dashboard">
            <p>
              LandslideAI is an academic decision-support prototype for the eight
              northeastern states. Phase 1 covers accounts, the database and the user
              interface only.
            </p>
            <p>
              Predictions, weather, reports and alerts are all sample records. Locations
              without a prediction are shown as <strong>No Data</strong>; no risk level is
              invented for them.
            </p>
            <div className="well well-sm">
              Academic prototype. Not an official government warning system.
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
