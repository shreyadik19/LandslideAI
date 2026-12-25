import TopoMap from '../components/TopoMap'
import SampleBadge from '../components/SampleBadge'

export default function MapPage() {
  return (
    <div>
      <div className="page-header">
        <h1>
          Landslide Risk Map <SampleBadge />
        </h1>
        <p className="lead">
          Northeast India, topographic view. Use the layer control at the top right to
          switch between Topographic, Terrain / Hillshade and Satellite base maps.
        </p>
      </div>

      <div className="alert alert-info">
        All markers and boundaries are sample data for this academic prototype. State
        boundaries are simplified placeholders and must be replaced with Survey of India
        GeoJSON before any real use.
      </div>

      <TopoMap />

      <div className="well section-note">
        <strong>Map notes</strong>
        <ul>
          <li>
            Circle markers show the latest sample risk category per location. Locations
            without a prediction are shown in grey as <strong>No Data</strong>.
          </li>
          <li>
            Sample boundaries, to be replaced with Survey of India GeoJSON. The map code
            loads <code>src/data/ne_states_sample.geojson</code>, so the real file can
            replace it without code changes.
          </li>
          <li>
            Base tiles are loaded from free public tile services and require an internet
            connection. Attribution is shown on the map.
          </li>
        </ul>
      </div>
    </div>
  )
}
