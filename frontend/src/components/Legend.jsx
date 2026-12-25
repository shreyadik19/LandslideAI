import L from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

export const RISK_COLORS = {
  Low: '#10b981',
  Moderate: '#f59e0b',
  High: '#f97316',
  Critical: '#ef4444',
  'No Data': '#94a3b8',
}

const LEGEND_ROWS = ['Low', 'Moderate', 'High', 'Critical', 'No Data']

export default function Legend() {
  const map = useMap()

  useEffect(() => {
    const control = L.control({ position: 'bottomleft' })

    control.onAdd = () => {
      const container = L.DomUtil.create('div', 'legend-box')
      const heading = L.DomUtil.create('div', '', container)
      heading.innerHTML = '<strong>Landslide risk (sample)</strong>'

      LEGEND_ROWS.forEach((label) => {
        const row = L.DomUtil.create('div', '', container)
        const swatch = L.DomUtil.create('span', 'legend-swatch', row)
        swatch.style.backgroundColor = RISK_COLORS[label]
        row.appendChild(document.createTextNode(label))
      })

      return container
    }

    control.addTo(map)
    return () => {
      control.remove()
    }
  }, [map])

  return null
}
