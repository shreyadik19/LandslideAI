// Sample data for Phase 1. Shapes mirror the backend database columns so that
// these arrays can be replaced by API responses later without page rewrites.
// None of this is observed data and none of it is a real prediction.

const NOW = new Date()

function daysAgo(days, hours = 0) {
  const value = new Date(NOW)
  value.setUTCDate(value.getUTCDate() - days)
  value.setUTCHours(value.getUTCHours() - hours)
  return value.toISOString()
}

function dayStart(daysAgoValue) {
  const value = new Date(NOW)
  value.setUTCDate(value.getUTCDate() - daysAgoValue)
  value.setUTCHours(0, 0, 0, 0)
  return value.toISOString()
}

export const locations = [
  { id: 1, name: 'Gangtok', state: 'Sikkim', latitude: 27.3389, longitude: 88.6065, elevation_m: 1650, created_at: daysAgo(60) },
  { id: 2, name: 'Kohima', state: 'Nagaland', latitude: 25.6751, longitude: 94.1086, elevation_m: 1444, created_at: daysAgo(60) },
  { id: 3, name: 'Aizawl', state: 'Mizoram', latitude: 23.7271, longitude: 92.7176, elevation_m: 1132, created_at: daysAgo(60) },
  { id: 4, name: 'Imphal', state: 'Manipur', latitude: 24.817, longitude: 93.9368, elevation_m: 786, created_at: daysAgo(60) },
  { id: 5, name: 'Shillong', state: 'Meghalaya', latitude: 25.5788, longitude: 91.8933, elevation_m: 1496, created_at: daysAgo(60) },
  { id: 6, name: 'Itanagar', state: 'Arunachal Pradesh', latitude: 27.0844, longitude: 93.6053, elevation_m: 440, created_at: daysAgo(60) },
  { id: 7, name: 'Agartala', state: 'Tripura', latitude: 23.8315, longitude: 91.2868, elevation_m: 12, created_at: daysAgo(60) },
  { id: 8, name: 'Guwahati', state: 'Assam', latitude: 26.1445, longitude: 91.7362, elevation_m: 55, created_at: daysAgo(60) },
  { id: 9, name: 'Tawang', state: 'Arunachal Pradesh', latitude: 27.5861, longitude: 91.8594, elevation_m: 3048, created_at: daysAgo(60) },
  { id: 10, name: 'Cherrapunji', state: 'Meghalaya', latitude: 25.3, longitude: 91.7, elevation_m: 1484, created_at: daysAgo(60) },
  { id: 11, name: 'Dibrugarh', state: 'Assam', latitude: 27.4728, longitude: 94.912, elevation_m: 108, created_at: daysAgo(60) },
  { id: 12, name: 'Lunglei', state: 'Mizoram', latitude: 22.887, longitude: 92.736, elevation_m: 722, created_at: daysAgo(60) },
  { id: 13, name: 'Namchi', state: 'Sikkim', latitude: 27.1667, longitude: 88.35, elevation_m: 1315, created_at: daysAgo(60) },
  { id: 14, name: 'Ukhrul', state: 'Manipur', latitude: 25.048, longitude: 94.358, elevation_m: 1662, created_at: daysAgo(60) },
]

export const riskPredictions = [
  {
    id: 1,
    location_id: 1,
    rainfall_mm: 180.5,
    soil_moisture: 78,
    slope_deg: 28,
    elevation_m: 1650,
    landslide_history: 3,
    rainfall_soil_index: 140.79,
    steep_slope_flag: true,
    heavy_rainfall_flag: true,
    probability: 0.78,
    risk_category: 'High',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(0, 2),
    created_at: daysAgo(0, 2),
  },
  {
    id: 2,
    location_id: 2,
    rainfall_mm: 95,
    soil_moisture: 62,
    slope_deg: 22,
    elevation_m: 1444,
    landslide_history: 2,
    rainfall_soil_index: 58.9,
    steep_slope_flag: false,
    heavy_rainfall_flag: false,
    probability: 0.45,
    risk_category: 'Moderate',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(1, 4),
    created_at: daysAgo(1, 4),
  },
  {
    id: 3,
    location_id: 3,
    rainfall_mm: 260,
    soil_moisture: 88,
    slope_deg: 35,
    elevation_m: 1132,
    landslide_history: 5,
    rainfall_soil_index: 228.8,
    steep_slope_flag: true,
    heavy_rainfall_flag: true,
    probability: 0.93,
    risk_category: 'Critical',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(0, 6),
    created_at: daysAgo(0, 6),
  },
  {
    id: 4,
    location_id: 4,
    rainfall_mm: 42,
    soil_moisture: 48,
    slope_deg: 8,
    elevation_m: 786,
    landslide_history: 0,
    rainfall_soil_index: 20.16,
    steep_slope_flag: false,
    heavy_rainfall_flag: false,
    probability: 0.15,
    risk_category: 'Low',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(2, 3),
    created_at: daysAgo(2, 3),
  },
  {
    id: 5,
    location_id: 5,
    rainfall_mm: 210,
    soil_moisture: 85,
    slope_deg: 30,
    elevation_m: 1496,
    landslide_history: 4,
    rainfall_soil_index: 178.5,
    steep_slope_flag: true,
    heavy_rainfall_flag: true,
    probability: 0.82,
    risk_category: 'High',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(1, 1),
    created_at: daysAgo(1, 1),
  },
  {
    id: 6,
    location_id: 6,
    rainfall_mm: 120,
    soil_moisture: 65,
    slope_deg: 18,
    elevation_m: 440,
    landslide_history: 1,
    rainfall_soil_index: 78,
    steep_slope_flag: false,
    heavy_rainfall_flag: false,
    probability: 0.38,
    risk_category: 'Moderate',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(2, 5),
    created_at: daysAgo(2, 5),
  },
  {
    id: 7,
    location_id: 7,
    rainfall_mm: 55,
    soil_moisture: 55,
    slope_deg: 5,
    elevation_m: 12,
    landslide_history: 0,
    rainfall_soil_index: 30.25,
    steep_slope_flag: false,
    heavy_rainfall_flag: false,
    probability: 0.1,
    risk_category: 'Low',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(3, 2),
    created_at: daysAgo(3, 2),
  },
  {
    id: 8,
    location_id: 9,
    rainfall_mm: 175,
    soil_moisture: 80,
    slope_deg: 38,
    elevation_m: 3048,
    landslide_history: 3,
    rainfall_soil_index: 140,
    steep_slope_flag: true,
    heavy_rainfall_flag: true,
    probability: 0.9,
    risk_category: 'Critical',
    model_version: 'sample-rule-v0',
    is_sample: true,
    predicted_at: daysAgo(0, 1),
    created_at: daysAgo(0, 1),
  },
]

const WEATHER_LOCATION_IDS = [1, 2, 3, 4, 5, 8]

export const weatherData = WEATHER_LOCATION_IDS.flatMap((locationId, locationIndex) =>
  Array.from({ length: 7 }, (_, dayOffset) => {
    const rainfall = Number(
      (12 + ((dayOffset * 7 + locationIndex * 5) % 35) + locationIndex * 2.5).toFixed(2),
    )
    const temperature = Number((24 - locationIndex * 0.8 + (dayOffset % 4) * 0.6).toFixed(2))
    const humidity = Number((74 + ((dayOffset * 3 + locationIndex * 4) % 18)).toFixed(2))

    return {
      id: locationIndex * 7 + dayOffset + 1,
      location_id: locationId,
      rainfall_mm: rainfall,
      temperature_c: temperature,
      humidity_pct: humidity,
      source: 'Simulated seed data',
      is_simulated: true,
      recorded_at: dayStart(dayOffset),
      created_at: dayStart(dayOffset),
    }
  }),
)

export const citizenReports = [
  {
    id: 1,
    user_id: 2,
    incident_type: 'Road blockage',
    latitude: 27.331,
    longitude: 88.612,
    description: 'Fallen trees and mud across the road after overnight rain.',
    severity: 'High',
    image_path: null,
    status: 'Pending',
    created_at: daysAgo(0, 5),
  },
  {
    id: 2,
    user_id: 2,
    incident_type: 'Slope crack',
    latitude: 23.73,
    longitude: 92.72,
    description: 'Long crack visible on a cut slope above the main road.',
    severity: 'Medium',
    image_path: null,
    status: 'Under Review',
    created_at: daysAgo(1, 7),
  },
  {
    id: 3,
    user_id: 2,
    incident_type: 'Mudflow',
    latitude: 25.582,
    longitude: 91.896,
    description: 'Small mudflow reached the roadside; no injuries reported.',
    severity: 'High',
    image_path: null,
    status: 'Verified',
    created_at: daysAgo(3, 2),
  },
  {
    id: 4,
    user_id: 2,
    incident_type: 'Retaining wall damage',
    latitude: 25.68,
    longitude: 94.11,
    description: 'Retaining wall bulging near a residential lane.',
    severity: 'Medium',
    image_path: null,
    status: 'Pending',
    created_at: daysAgo(4, 4),
  },
  {
    id: 5,
    user_id: 2,
    incident_type: 'Debris on road',
    latitude: 27.09,
    longitude: 93.61,
    description: 'Rocks and debris partially blocking one lane.',
    severity: 'Low',
    image_path: null,
    status: 'Rejected',
    created_at: daysAgo(6, 3),
  },
]

export const alerts = [
  {
    id: 1,
    location_id: 3,
    risk_level: 'Critical',
    message: 'Sample alert: heavy rainfall and steep slopes indicate elevated landslide risk.',
    recommended_action: 'Avoid travel on hilly roads. Follow district administration advisories.',
    status: 'Active',
    is_sample: true,
    issued_at: daysAgo(0, 2),
    created_at: daysAgo(0, 2),
  },
  {
    id: 2,
    location_id: 1,
    risk_level: 'High',
    message: 'Sample alert: sustained rainfall has increased slope instability.',
    recommended_action: 'Avoid unstable slopes and report new cracks to local authorities.',
    status: 'Acknowledged',
    is_sample: true,
    issued_at: daysAgo(0, 8),
    created_at: daysAgo(0, 8),
  },
  {
    id: 3,
    location_id: 9,
    risk_level: 'Critical',
    message: 'Sample alert: high elevation and intense rainfall raise landslide risk.',
    recommended_action: 'Keep away from steep road cuts until conditions improve.',
    status: 'Active',
    is_sample: true,
    issued_at: daysAgo(1, 3),
    created_at: daysAgo(1, 3),
  },
  {
    id: 4,
    location_id: 5,
    risk_level: 'High',
    message: 'Sample alert: saturated soil on steep slopes may trigger minor slides.',
    recommended_action: 'Drive carefully and avoid freshly cut slopes.',
    status: 'Resolved',
    is_sample: true,
    issued_at: daysAgo(3, 6),
    created_at: daysAgo(3, 6),
  },
]

export function getLocationById(locationId) {
  return locations.find((location) => location.id === locationId) || null
}

export function getLatestPrediction(locationId) {
  const matching = riskPredictions
    .filter((prediction) => prediction.location_id === locationId)
    .sort((a, b) => new Date(b.predicted_at) - new Date(a.predicted_at))

  return matching[0] || null
}

export const riskCategories = ['Low', 'Moderate', 'High', 'Critical']
