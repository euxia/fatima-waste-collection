import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'

// Custom icons
const binIcon = L.divIcon({
  html: `<div style="
    background:#22c55e; color:white; border-radius:50%;
    width:28px; height:28px; display:flex; align-items:center;
    justify-content:center; font-size:14px; border:2px solid white;
    box-shadow:0 2px 6px rgba(0,0,0,0.3);">🗑</div>`,
  className: '', iconSize: [28, 28], iconAnchor: [14, 14]
})

const depotIcon = L.divIcon({
  html: `<div style="
    background:#3b82f6; color:white; border-radius:6px;
    width:32px; height:32px; display:flex; align-items:center;
    justify-content:center; font-size:16px; border:2px solid white;
    box-shadow:0 2px 6px rgba(0,0,0,0.4);">🏠</div>`,
  className: '', iconSize: [32, 32], iconAnchor: [16, 16]
})

// Auto-fit map to route bounds
function FitBounds({ route }) {
  const map = useMap()
  useEffect(() => {
    if (route.length > 0) {
      const bounds = route.map(p => [p.lat, p.lng])
      map.fitBounds(bounds, { padding: [40, 40] })
    }
  }, [route, map])
  return null
}

export default function MapView({ nodes = [], route = [], onBinClick, mode = 'admin' }) {
  // Barangay Fatima, General Santos City
  const center = [6.074, 125.114]

  const bins = nodes.filter(n => n.type === 'bin')
  const depot = nodes.find(n => n.type === 'depot')

  return (
    <MapContainer
      center={center}
      zoom={16}
      style={{ height: '100%', width: '100%', minHeight: '400px' }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://openstreetmap.org">OSM</a>'
        maxZoom={19}
      />

      {route.length > 0 && <FitBounds route={route} />}

      {/* Optimized route polyline */}
      {route.length > 1 && (
        <Polyline
          positions={route.map(p => [p.lat, p.lng])}
          color="#3b82f6"
          weight={4}
          opacity={0.8}
          dashArray={mode === 'driver' ? "10 5" : undefined}
        />
      )}

      {/* Depot marker */}
      {depot && (
        <Marker position={[depot.lat, depot.lng]} icon={depotIcon}>
          <Popup><strong>🏠 Depot (Start/End)</strong><br/>{depot.name}</Popup>
        </Marker>
      )}

      {/* Bin markers */}
      {bins.map(bin => (
        <Marker
          key={bin.id}
          position={[bin.lat, bin.lng]}
          icon={binIcon}
          eventHandlers={{ click: () => onBinClick && onBinClick(bin) }}
        >
          <Popup>
            <strong>🗑 {bin.name}</strong><br/>
            {mode === 'driver' && (
              <button
                onClick={() => onBinClick && onBinClick(bin)}
                style={{ marginTop: '8px', padding: '4px 12px', background: '#22c55e', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Mark Collected ✓
              </button>
            )}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}