import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  ComposedChart,
  Legend as ChartLegend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import Panel from '../components/Panel'
import SampleBadge from '../components/SampleBadge'
import { getLocationById, locations, weatherData } from '../data/placeholderData'

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function shortDate(value) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  })
}

export default function Weather() {
  const weatherLocationIds = [...new Set(weatherData.map((row) => row.location_id))]
  const [locationId, setLocationId] = useState(String(weatherLocationIds[0]))

  const selectedLocation = getLocationById(Number(locationId))

  const rows = useMemo(
    () =>
      weatherData
        .filter((row) => row.location_id === Number(locationId))
        .sort((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at)),
    [locationId],
  )

  const chartData = rows.map((row) => ({
    label: shortDate(row.recorded_at),
    rainfall: row.rainfall_mm,
    temperature: row.temperature_c,
    humidity: row.humidity_pct,
  }))

  return (
    <div>
      <div className="page-header">
        <h1>
          Weather <SampleBadge text="Simulated data" />
        </h1>
        <p className="lead">
          Simulated daily weather for sample locations. No live weather API is connected
          in Phase 1.
        </p>
      </div>

      <div className="alert alert-warning">
        <strong>Simulated data.</strong> These rainfall, temperature and humidity values
        are invented for demonstration. They are not observations and must not be used for
        safety decisions.
      </div>

      <div className="row">
        <div className="col-md-4">
          <Panel title="Select location">
            <div className="form-group">
              <label htmlFor="weatherLocation">Location</label>
              <select
                className="form-control"
                id="weatherLocation"
                value={locationId}
                onChange={(event) => setLocationId(event.target.value)}
              >
                {weatherLocationIds.map((id) => {
                  const location = getLocationById(id)
                  return (
                    <option key={id} value={id}>
                      {location ? `${location.name}, ${location.state}` : `Location ${id}`}
                    </option>
                  )
                })}
              </select>
              <span className="help-block">
                Simulated records cover the last seven days.
              </span>
            </div>

            <dl className="dl-horizontal">
              <dt>State</dt>
              <dd>{selectedLocation?.state || '-'}</dd>
              <dt>Elevation</dt>
              <dd>{selectedLocation ? `${selectedLocation.elevation_m} m` : '-'}</dd>
              <dt>Source</dt>
              <dd>Simulated seed data</dd>
            </dl>
          </Panel>

          <div className="well well-sm">
            Weather data must either come from a verified source or be clearly labelled
            <strong> Simulated</strong>. Phase 1 uses simulated values only.
          </div>
        </div>

        <div className="col-md-8">
          <Panel
            title={
              <>
                Rainfall, temperature and humidity <SampleBadge text="Simulated" />
              </>
            }
          >
            {rows.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke="#e3e9f1" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={{ stroke: '#e3e9f1' }}
                  />
                  <YAxis
                    yAxisId="rain"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    label={{
                      value: 'Rainfall (mm)',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fontSize: 11, fill: '#64748b', textAnchor: 'middle' },
                    }}
                  />
                  <YAxis
                    yAxisId="percent"
                    orientation="right"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip />
                  <ChartLegend />
                  <Line
                    yAxisId="rain"
                    type="monotone"
                    dataKey="rainfall"
                    name="Rainfall (mm)"
                    stroke="#0d9488"
                    strokeWidth={2.4}
                    dot={{ r: 3, strokeWidth: 2, fill: '#ffffff' }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    yAxisId="percent"
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature (C)"
                    stroke="#f97316"
                    strokeWidth={2.4}
                    dot={{ r: 3, strokeWidth: 2, fill: '#ffffff' }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    yAxisId="percent"
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity (%)"
                    stroke="#2563eb"
                    strokeWidth={2.4}
                    dot={{ r: 3, strokeWidth: 2, fill: '#ffffff' }}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="alert alert-info">
                No sample weather data for this location.
              </div>
            )}
            <p className="text-muted section-note">
              Chart uses simulated values only. Temperature is in degrees Celsius and
              humidity in percent.
            </p>
          </Panel>
        </div>
      </div>

      <Panel title="Simulated daily records">
        <div className="table-responsive">
          <table className="table table-striped table-bordered table-condensed">
            <thead>
              <tr>
                <th>Date</th>
                <th>Location</th>
                <th>Rainfall (mm)</th>
                <th>Temperature (C)</th>
                <th>Humidity (%)</th>
                <th>Source</th>
                <th>Label</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="nowrap">{formatDate(row.recorded_at)}</td>
                  <td>
                    {selectedLocation
                      ? `${selectedLocation.name}, ${selectedLocation.state}`
                      : '-'}
                  </td>
                  <td>{row.rainfall_mm}</td>
                  <td>{row.temperature_c}</td>
                  <td>{row.humidity_pct}</td>
                  <td>{row.source}</td>
                  <td>
                    <span className="label label-info">Simulated</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 ? (
          <p className="text-muted">No sample rows for this location.</p>
        ) : null}
      </Panel>
    </div>
  )
}
