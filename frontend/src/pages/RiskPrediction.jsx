import { useState } from 'react'

import Panel from '../components/Panel'
import RiskLabel from '../components/RiskLabel'
import SampleBadge from '../components/SampleBadge'
import { getLocationById, locations } from '../data/placeholderData'

// Phase 1 placeholder only. This fixed arithmetic rule is isolated here so that the
// real API call can replace it later. It is not a trained model and its output is not
// a calibrated landslide probability.
export function estimateRiskPlaceholder({
  rainfallMm,
  soilMoisture,
  slopeDeg,
  landslideHistory,
}) {
  const rainfallScore = Math.min(Math.max(rainfallMm, 0) / 250, 1) * 0.35
  const soilScore = Math.min(Math.max(soilMoisture, 0) / 100, 1) * 0.25
  const slopeScore = Math.min(Math.max(slopeDeg, 0) / 45, 1) * 0.25
  const historyScore = Math.min(Math.max(landslideHistory, 0) / 5, 1) * 0.15

  const probability = Math.min(
    Number((rainfallScore + soilScore + slopeScore + historyScore).toFixed(4)),
    0.99,
  )

  let riskCategory = 'Low'
  if (probability >= 0.85) {
    riskCategory = 'Critical'
  } else if (probability >= 0.65) {
    riskCategory = 'High'
  } else if (probability >= 0.35) {
    riskCategory = 'Moderate'
  }

  return {
    probability,
    risk_category: riskCategory,
    model_version: 'placeholder-rule-v0',
    is_sample: true,
  }
}

const INITIAL_FORM = {
  locationId: String(locations[0].id),
  rainfallMm: '',
  soilMoisture: '',
  slopeDeg: '',
  elevationM: String(locations[0].elevation_m),
  landslideHistory: '',
}

export default function RiskPrediction() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [result, setResult] = useState(null)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function handleLocationChange(event) {
    const locationId = event.target.value
    const location = getLocationById(Number(locationId))
    setForm((current) => ({
      ...current,
      locationId,
      elevationM: location ? String(location.elevation_m) : '',
    }))
  }

  function validate() {
    const nextErrors = {}
    const rainfall = Number(form.rainfallMm)
    const soil = Number(form.soilMoisture)
    const slope = Number(form.slopeDeg)
    const elevation = Number(form.elevationM)
    const history = Number(form.landslideHistory)

    if (!form.locationId) {
      nextErrors.locationId = 'Select a location.'
    }
    if (form.rainfallMm === '' || Number.isNaN(rainfall) || rainfall < 0 || rainfall > 1000) {
      nextErrors.rainfallMm = 'Enter rainfall between 0 and 1000 mm.'
    }
    if (form.soilMoisture === '' || Number.isNaN(soil) || soil < 0 || soil > 100) {
      nextErrors.soilMoisture = 'Enter soil moisture between 0 and 100 percent.'
    }
    if (form.slopeDeg === '' || Number.isNaN(slope) || slope < 0 || slope > 90) {
      nextErrors.slopeDeg = 'Enter slope between 0 and 90 degrees.'
    }
    if (form.elevationM === '' || Number.isNaN(elevation) || elevation < 0 || elevation > 9000) {
      nextErrors.elevationM = 'Enter elevation between 0 and 9000 m.'
    }
    if (
      form.landslideHistory === '' ||
      Number.isNaN(history) ||
      !Number.isInteger(history) ||
      history < 0 ||
      history > 100
    ) {
      nextErrors.landslideHistory = 'Enter a whole number between 0 and 100.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (!validate()) {
      setResult(null)
      return
    }

    setResult(
      estimateRiskPlaceholder({
        rainfallMm: Number(form.rainfallMm),
        soilMoisture: Number(form.soilMoisture),
        slopeDeg: Number(form.slopeDeg),
        landslideHistory: Number(form.landslideHistory),
      }),
    )
  }

  const selectedLocation = getLocationById(Number(form.locationId))

  function fieldClass(name) {
    return errors[name] ? 'form-group has-error' : 'form-group'
  }

  return (
    <div>
      <div className="page-header">
        <h1>
          Risk Prediction <SampleBadge />
        </h1>
        <p className="lead">
          Enter slope and rainfall conditions to see a placeholder risk estimate.
        </p>
      </div>

      <div className="alert alert-warning">
        <strong>Sample estimate, ML model not connected yet.</strong> The result is
        produced by a fixed arithmetic rule in the browser. It is not a trained model and
        must not be read as a calibrated landslide probability.
      </div>

      <div className="row">
        <div className="col-md-5">
          <Panel title="Input conditions">
            <form onSubmit={handleSubmit} noValidate>
              <div className={fieldClass('locationId')}>
                <label htmlFor="locationId">Location</label>
                <select
                  className="form-control"
                  id="locationId"
                  name="locationId"
                  value={form.locationId}
                  onChange={handleLocationChange}
                >
                  <option value="">Select a sample location</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}, {location.state}
                    </option>
                  ))}
                </select>
                {errors.locationId ? (
                  <span className="help-block">{errors.locationId}</span>
                ) : null}
              </div>

              <div className={fieldClass('rainfallMm')}>
                <label htmlFor="rainfallMm">Rainfall (mm, 24 hours)</label>
                <input
                  type="number"
                  className="form-control"
                  id="rainfallMm"
                  name="rainfallMm"
                  min="0"
                  max="1000"
                  step="0.1"
                  value={form.rainfallMm}
                  onChange={updateField}
                />
                {errors.rainfallMm ? (
                  <span className="help-block">{errors.rainfallMm}</span>
                ) : (
                  <span className="help-block">Range 0 to 1000 mm.</span>
                )}
              </div>

              <div className={fieldClass('soilMoisture')}>
                <label htmlFor="soilMoisture">Soil moisture (%)</label>
                <input
                  type="number"
                  className="form-control"
                  id="soilMoisture"
                  name="soilMoisture"
                  min="0"
                  max="100"
                  step="0.1"
                  value={form.soilMoisture}
                  onChange={updateField}
                />
                {errors.soilMoisture ? (
                  <span className="help-block">{errors.soilMoisture}</span>
                ) : (
                  <span className="help-block">Volumetric soil moisture, 0 to 100.</span>
                )}
              </div>

              <div className={fieldClass('slopeDeg')}>
                <label htmlFor="slopeDeg">Slope (degrees)</label>
                <input
                  type="number"
                  className="form-control"
                  id="slopeDeg"
                  name="slopeDeg"
                  min="0"
                  max="90"
                  step="0.1"
                  value={form.slopeDeg}
                  onChange={updateField}
                />
                {errors.slopeDeg ? (
                  <span className="help-block">{errors.slopeDeg}</span>
                ) : (
                  <span className="help-block">Terrain slope, 0 to 90 degrees.</span>
                )}
              </div>

              <div className={fieldClass('elevationM')}>
                <label htmlFor="elevationM">Elevation (m)</label>
                <input
                  type="number"
                  className="form-control"
                  id="elevationM"
                  name="elevationM"
                  min="0"
                  max="9000"
                  step="1"
                  value={form.elevationM}
                  onChange={updateField}
                />
                {errors.elevationM ? (
                  <span className="help-block">{errors.elevationM}</span>
                ) : (
                  <span className="help-block">
                    Prefilled from the selected sample location; editable.
                  </span>
                )}
              </div>

              <div className={fieldClass('landslideHistory')}>
                <label htmlFor="landslideHistory">
                  Past landslide count near the location
                </label>
                <input
                  type="number"
                  className="form-control"
                  id="landslideHistory"
                  name="landslideHistory"
                  min="0"
                  max="100"
                  step="1"
                  value={form.landslideHistory}
                  onChange={updateField}
                />
                {errors.landslideHistory ? (
                  <span className="help-block">{errors.landslideHistory}</span>
                ) : (
                  <span className="help-block">Whole number, 0 to 100.</span>
                )}
              </div>

              <button type="submit" className="btn btn-primary">
                Calculate estimate
              </button>
              <button
                type="button"
                className="btn btn-default"
                style={{ marginLeft: '8px' }}
                onClick={() => {
                  setForm(INITIAL_FORM)
                  setErrors({})
                  setResult(null)
                }}
              >
                Reset
              </button>
            </form>

            <p className="text-muted section-note">
              Inputs are not saved in Phase 1. This form will later call the prediction
              API.
            </p>
          </Panel>
        </div>

        <div className="col-md-7">
          <Panel title="Placeholder result">
            {result ? (
              <div>
                <div className="alert alert-warning">
                  Sample estimate, ML model not connected yet. This is not a calibrated
                  real-world probability.
                </div>

                <table className="table table-bordered table-condensed">
                  <tbody>
                    <tr>
                      <th style={{ width: '45%' }}>Location</th>
                      <td>
                        {selectedLocation
                          ? `${selectedLocation.name}, ${selectedLocation.state}`
                          : 'Not selected'}
                      </td>
                    </tr>
                    <tr>
                      <th>Sample risk level</th>
                      <td>
                        <RiskLabel level={result.risk_category} />
                      </td>
                    </tr>
                    <tr>
                      <th>Rule score (not probability)</th>
                      <td>{Math.round(result.probability * 100)}%</td>
                    </tr>
                    <tr>
                      <th>Method</th>
                      <td>
                        Fixed placeholder rule, version {result.model_version}
                      </td>
                    </tr>
                    <tr>
                      <th>Saved?</th>
                      <td>No. Phase 1 does not store predictions from this form.</td>
                    </tr>
                  </tbody>
                </table>

                <p className="text-muted">
                  The score combines rainfall, soil moisture, slope and past-event count
                  with fixed weights. It does not use a trained model.
                </p>
              </div>
            ) : (
              <div className="alert alert-info">
                Fill in the form and click <strong>Calculate estimate</strong> to see the
                placeholder result.
              </div>
            )}

            <div className="well well-sm">
              A location with no stored prediction is always shown as <strong>No Data</strong>.
              No risk level is assigned without a prediction.
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
