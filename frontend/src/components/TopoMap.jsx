import { useState } from 'react'
import {
  CircleMarker,
  GeoJSON,
  LayerGroup,
  LayersControl,
  MapContainer,
  Popup,
  ScaleControl,
  TileLayer,
  useMapEvents,
} from 'react-leaflet'

import boundarySource from '../data/ne_states_sample.geojson?raw'
import { getLatestPrediction, locations } from '../data/placeholderData'
import Legend, { RISK_COLORS } from './Legend'
import RiskLabel from './RiskLabel'
import SampleBadge from './SampleBadge'

const { BaseLayer, Overlay } = LayersControl

const boundaryData = JSON.parse(boundarySource)

const OPENTOPO_URL = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
const OPENTOPO_ATTRIBUTION =
  'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap (CC-BY-SA)'

const ESRI_TOPO_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'
const ESRI_TOPO_ATTRIBUTION =
  'Tiles: Esri, HERE, Garmin, FAO, NOAA, USGS, and the GIS User Community'

const ESRI_HILLSHADE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}'
const ESRI_HILLSHADE_ATTRIBUTION = 'Tiles: Esri, USGS, NOAA'

const ESRI_IMAGERY_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
const ESRI_IMAGERY_ATTRIBUTION =
  'Tiles: Esri, Maxar, Earthstar Geographics, and the GIS User Community'

function formatDateTime(value) {
  if (!value) {
    return 'None'
  }
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function boundaryStyle() {
  return {
    color: '#0f766e',
    weight: 1.5,
    dashArray: '5 4',
    fillColor: '#14b8a6',
    fillOpacity: 0.08,
  }
}

function onEachBoundary(feature, layer) {
  const stateName = feature?.properties?.state || 'State'
  layer.bindTooltip(`Sample boundary: ${stateName}`)
}

function CursorTracker() {
  const [position, setPosition] = useState(null)

  useMapEvents({
    mousemove(event) {
      setPosition(event.latlng)
    },
    mouseout() {
      setPosition(null)
    },
  })

  return (
    <div
      className="cursor-readout"
      style={{
        position: 'absolute',
        right: '10px',
        bottom: '26px',
        zIndex: 1000,
        pointerEvents: 'none',
      }}
    >
      {position
        ? `Lat ${position.lat.toFixed(4)}, Lon ${position.lng.toFixed(4)}`
        : 'Lat --, Lon --'}
    </div>
  )
}

export default function TopoMap() {
  return (
    <div className="map-wrapper">
      <MapContainer
        center={[26.5, 92.5]}
        zoom={7}
        scrollWheelZoom
        style={{ height: '100%', width: '100%' }}
      >
        <LayersControl position="topright">
          <BaseLayer checked name="Topographic">
            <TileLayer
              url={OPENTOPO_URL}
              attribution={OPENTOPO_ATTRIBUTION}
              maxZoom={17}
            />
          </BaseLayer>

          <BaseLayer name="Terrain / Hillshade">
            <LayerGroup>
              <TileLayer
                url={ESRI_TOPO_URL}
                attribution={ESRI_TOPO_ATTRIBUTION}
                maxZoom={19}
              />
              <TileLayer
                url={ESRI_HILLSHADE_URL}
                attribution={ESRI_HILLSHADE_ATTRIBUTION}
                maxZoom={19}
                opacity={0.55}
              />
            </LayerGroup>
          </BaseLayer>

          <BaseLayer name="Satellite">
            <TileLayer
              url={ESRI_IMAGERY_URL}
              attribution={ESRI_IMAGERY_ATTRIBUTION}
              maxZoom={19}
            />
          </BaseLayer>

          <Overlay checked name="State boundaries (sample)">
            <GeoJSON
              data={boundaryData}
              style={boundaryStyle}
              onEachFeature={onEachBoundary}
            />
          </Overlay>

          <Overlay checked name="Sample locations">
            <LayerGroup>
              {locations.map((location) => {
                const prediction = getLatestPrediction(location.id)
                const risk = prediction?.risk_category || 'No Data'

                return (
                  <CircleMarker
                    key={location.id}
                    center={[location.latitude, location.longitude]}
                    radius={9}
                    pathOptions={{
                      color: '#ffffff',
                      weight: 2,
                      fillColor: RISK_COLORS[risk],
                      fillOpacity: 0.95,
                    }}
                  >
                    <Popup>
                      <strong>{location.name}</strong>
                      <br />
                      <span className="text-muted">{location.state}</span>
                      <br />
                      Elevation: {location.elevation_m} m
                      <br />
                      Risk: <RiskLabel level={prediction?.risk_category} />
                      <br />
                      Last prediction: {formatDateTime(prediction?.predicted_at)}
                      <br />
                      <SampleBadge />
                    </Popup>
                  </CircleMarker>
                )
              })}
            </LayerGroup>
          </Overlay>
        </LayersControl>

        <ScaleControl position="bottomleft" imperial={false} />
        <Legend />
        <CursorTracker />
      </MapContainer>
    </div>
  )
}
