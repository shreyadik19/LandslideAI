import { useRef, useState } from 'react'

import { useAuth } from '../auth/AuthContext'
import Panel from '../components/Panel'
import SampleBadge from '../components/SampleBadge'
import { citizenReports } from '../data/placeholderData'

const INCIDENT_TYPES = [
  'Road blockage',
  'Slope crack',
  'Mudflow',
  'Retaining wall damage',
  'Debris on road',
  'Other',
]

const SEVERITIES = ['Low', 'Medium', 'High']

const STATUS_LABELS = {
  Pending: 'label-warning',
  'Under Review': 'label-info',
  Verified: 'label-success',
  Rejected: 'label-danger',
}

const SEVERITY_LABELS = {
  Low: 'label-success',
  Medium: 'label-warning',
  High: 'label-danger',
}

const MAX_FILE_BYTES = 2 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png']

const INITIAL_FORM = {
  incidentType: INCIDENT_TYPES[0],
  latitude: '',
  longitude: '',
  description: '',
  severity: 'Medium',
}

function formatDateTime(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function Reports() {
  const { user } = useAuth()
  const fileInputRef = useRef(null)

  const [reports, setReports] = useState(() =>
    citizenReports.map((report) => ({ ...report, sample: true })),
  )
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [notice, setNotice] = useState('')

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function handleFileChange(event) {
    const selected = event.target.files?.[0] || null
    setFileError('')
    setNotice('')

    if (!selected) {
      setFile(null)
      return
    }
    if (!ALLOWED_IMAGE_TYPES.includes(selected.type)) {
      setFile(null)
      setFileError('Photo must be a JPG or PNG image.')
      return
    }
    if (selected.size > MAX_FILE_BYTES) {
      setFile(null)
      setFileError('Photo must be 2 MB or smaller.')
      return
    }
    setFile(selected)
  }

  function validate() {
    const nextErrors = {}
    const latitude = Number(form.latitude)
    const longitude = Number(form.longitude)

    if (!form.incidentType) {
      nextErrors.incidentType = 'Select an incident type.'
    }
    if (
      form.latitude === '' ||
      Number.isNaN(latitude) ||
      latitude < -90 ||
      latitude > 90
    ) {
      nextErrors.latitude = 'Enter latitude between -90 and 90.'
    }
    if (
      form.longitude === '' ||
      Number.isNaN(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      nextErrors.longitude = 'Enter longitude between -180 and 180.'
    }
    if (form.description.trim().length < 10) {
      nextErrors.description = 'Describe the incident in at least 10 characters.'
    }
    if (!SEVERITIES.includes(form.severity)) {
      nextErrors.severity = 'Select a severity.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleSubmit(event) {
    event.preventDefault()
    setNotice('')

    if (fileError) {
      return
    }
    if (!validate()) {
      return
    }

    const nextId = Math.max(0, ...reports.map((report) => report.id)) + 1
    const newReport = {
      id: nextId,
      user_id: user?.id || 0,
      incident_type: form.incidentType,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      description: form.description.trim(),
      severity: form.severity,
      image_path: file ? file.name : null,
      status: 'Pending',
      created_at: new Date().toISOString(),
      sample: false,
    }

    setReports((current) => [newReport, ...current])
    setForm(INITIAL_FORM)
    setErrors({})
    setFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    setNotice(
      'Report added to this page only. It is not saved to the database or sent to any authority yet.',
    )
  }

  function fieldClass(name) {
    return errors[name] ? 'form-group has-error' : 'form-group'
  }

  return (
    <div>
      <div className="page-header">
        <h1>
          Citizen Reports <SampleBadge />
        </h1>
        <p className="lead">
          Submit a landslide-related observation and review sample reports.
        </p>
      </div>

      <div className="alert alert-info">
        The existing reports in the table are <strong>sample data</strong>. A new report
        submitted here is kept only in browser memory for Phase 1 and disappears on
        refresh. No file is uploaded.
      </div>

      <div className="row">
        <div className="col-md-5">
          <Panel title="Submit a report">
            {notice ? (
              <div className="alert alert-success">{notice}</div>
            ) : null}
            {fileError ? (
              <div className="alert alert-danger">{fileError}</div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate>
              <div className={fieldClass('incidentType')}>
                <label htmlFor="incidentType">Incident type</label>
                <select
                  className="form-control"
                  id="incidentType"
                  name="incidentType"
                  value={form.incidentType}
                  onChange={updateField}
                >
                  {INCIDENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {errors.incidentType ? (
                  <span className="help-block">{errors.incidentType}</span>
                ) : null}
              </div>

              <div className="row">
                <div className="col-sm-6">
                  <div className={fieldClass('latitude')}>
                    <label htmlFor="latitude">Latitude</label>
                    <input
                      type="number"
                      className="form-control"
                      id="latitude"
                      name="latitude"
                      min="-90"
                      max="90"
                      step="any"
                      value={form.latitude}
                      onChange={updateField}
                    />
                    {errors.latitude ? (
                      <span className="help-block">{errors.latitude}</span>
                    ) : null}
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className={fieldClass('longitude')}>
                    <label htmlFor="longitude">Longitude</label>
                    <input
                      type="number"
                      className="form-control"
                      id="longitude"
                      name="longitude"
                      min="-180"
                      max="180"
                      step="any"
                      value={form.longitude}
                      onChange={updateField}
                    />
                    {errors.longitude ? (
                      <span className="help-block">{errors.longitude}</span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className={fieldClass('description')}>
                <label htmlFor="description">Description</label>
                <textarea
                  className="form-control"
                  id="description"
                  name="description"
                  rows="3"
                  value={form.description}
                  onChange={updateField}
                />
                {errors.description ? (
                  <span className="help-block">{errors.description}</span>
                ) : (
                  <span className="help-block">
                    Describe what you saw and where. At least 10 characters.
                  </span>
                )}
              </div>

              <div className={fieldClass('severity')}>
                <label htmlFor="severity">Severity</label>
                <select
                  className="form-control"
                  id="severity"
                  name="severity"
                  value={form.severity}
                  onChange={updateField}
                >
                  {SEVERITIES.map((severity) => (
                    <option key={severity} value={severity}>
                      {severity}
                    </option>
                  ))}
                </select>
                {errors.severity ? (
                  <span className="help-block">{errors.severity}</span>
                ) : null}
              </div>

              <div className="form-group">
                <label htmlFor="photo">Photo (optional)</label>
                <input
                  type="file"
                  className="form-control"
                  id="photo"
                  name="photo"
                  accept="image/jpeg,image/png"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                />
                <span className="help-block">
                  JPG or PNG, maximum 2 MB. The file is checked in the browser and is not
                  uploaded in Phase 1.
                </span>
                {file ? (
                  <p className="help-block">
                    Selected file: <strong>{file.name}</strong>
                  </p>
                ) : null}
              </div>

              <button type="submit" className="btn btn-primary">
                Submit report
              </button>
            </form>
          </Panel>
        </div>

        <div className="col-md-7">
          <Panel title="How reports are handled in Phase 1">
            <p>
              Phase 1 demonstrates the form and the report table only. There is no upload
              endpoint, no moderation workflow and no alert is generated from a report.
            </p>
            <p>
              In a later phase, reports will be stored with a user reference, reviewed by
              an administrator, and only verified reports will be used as supporting
              evidence.
            </p>
            <ul>
              <li>Status values: Pending, Under Review, Verified, Rejected.</li>
              <li>Severity values: Low, Medium, High.</li>
              <li>Photo limits: JPG or PNG, 2 MB maximum.</li>
            </ul>
            <div className="well well-sm">
              Academic prototype. Not an official government warning system.
            </div>
          </Panel>
        </div>
      </div>

      <Panel
        title={
          <>
            Reports <SampleBadge />
          </>
        }
      >
        <div className="table-responsive">
          <table className="table table-striped table-bordered table-condensed">
            <thead>
              <tr>
                <th>ID</th>
                <th>Incident</th>
                <th>Coordinates</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Record</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>{report.id}</td>
                  <td>{report.incident_type}</td>
                  <td className="nowrap">
                    {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
                  </td>
                  <td>
                    <span className={`label ${SEVERITY_LABELS[report.severity] || 'label-default'}`}>
                      {report.severity}
                    </span>
                  </td>
                  <td>
                    <span className={`label ${STATUS_LABELS[report.status] || 'label-default'}`}>
                      {report.status}
                    </span>
                  </td>
                  <td className="nowrap">{formatDateTime(report.created_at)}</td>
                  <td>
                    {report.sample ? (
                      <SampleBadge />
                    ) : (
                      <span className="label label-default">Not saved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted section-note">
          Sample report rows are placeholders. Reports submitted on this page are not
          persisted.
        </p>
      </Panel>
    </div>
  )
}
