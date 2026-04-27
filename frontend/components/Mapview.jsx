import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, Tooltip } from 'react-leaflet'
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

const collectedIcon = L.divIcon({
  html: `<div style="
    background:#15803d; color:white; border-radius:50%;
    width:28px; height:28px; display:flex; align-items:center;
    justify-content:center; font-size:14px; border:2px solid white;
    box-shadow:0 2px 6px rgba(0,0,0,0.3);">✓</div>`,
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

const driverLocationIcon = L.divIcon({
  html: `<div style="
    background:#ef4444; color:white; border-radius:50%;
    width:24px; height:24px; display:flex; align-items:center;
    justify-content:center; font-size:12px; border:3px solid white;
    box-shadow:0 2px 8px rgba(239,68,68,0.5); animation: pulse 2s infinite;">🚛</div>`,
  className: '', iconSize: [24, 24], iconAnchor: [12, 12]
})

const pinMarkerIcon = L.divIcon({
  html: `<div style="
    background:#f59e0b; color:white; border-radius:50%;
    width:32px; height:32px; display:flex; align-items:center;
    justify-content:center; font-size:18px; border:3px solid white;
    box-shadow:0 2px 8px rgba(245,158,11,0.6);">📍</div>`,
  className: '', iconSize: [32, 32], iconAnchor: [16, 32]
})

// Auto-fit map to route bounds
function FitBounds({ route }) {
  const map = useMap()
  useEffect(() => {
    if (route.length > 1) {
      const bounds = route.map(p => [p.lat, p.lng])
      map.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [route, map])
  return null
}

export default function MapView({ 
  nodes = [], 
  route = [], 
  onBinClick, 
  mode = 'admin',
  collectedBins = [],
  driverLocation = null,
  onMapClick = null,
  pinnedLocation = null
}) {
  // Barangay Fatima, General Santos City
  const center = [6.074, 125.114]

  const bins = nodes.filter(n => n.type === 'bin')
  const depot = nodes.find(n => n.type === 'depot')

  return (
    <>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `}</style>
      <MapContainer
        center={center}
        zoom={16}
        style={{ height: '100%', width: '100%', minHeight: '400px' }}
        onClick={(e) => {
          if (mode === 'admin' && onMapClick) {
            onMapClick(e.latlng.lat, e.latlng.lng)
          }
        }}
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
            <Popup>
              <strong>Depot (Start/End)</strong>
              <br />{depot.name}
            </Popup>
            <Tooltip direction="top" offset={[0, -15]} permanent={false}>
              Depot
            </Tooltip>
          </Marker>
        )}

        {/* Bin markers */}
        {bins.map((bin, idx) => {
          const isCollected = collectedBins.includes(bin.id)
          return (
            <Marker
              key={bin.id}
              position={[bin.lat, bin.lng]}
              icon={isCollected ? collectedIcon : binIcon}
              eventHandlers={{ click: () => onBinClick && onBinClick(bin) }}
            >
              <Popup>
                <div style={{ fontSize: '12px' }}>
                  <strong>{bin.name}</strong>
                  <br />
                  Stop #{idx + 1}
                  {isCollected && <br />}
                  {isCollected && <span style={{ color: '#15803d' }}>✓ Collected</span>}
                  {mode === 'driver' && !isCollected && (
                    <>
                      <br />
                      <button
                        onClick={() => onBinClick && onBinClick(bin)}
                        style={{
                          marginTop: '8px',
                          padding: '6px 12px',
                          background: '#22c55e',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: 'bold'
                        }}
                      >
                        Mark Collected
                      </button>
                    </>
                  )}
                </div>
              </Popup>
              <Tooltip direction="top" offset={[0, -10]} permanent={false}>
                {bin.name} {isCollected ? '✓' : ''}
              </Tooltip>
            </Marker>
          )
        })}

        {/* Driver current location */}
        {driverLocation && mode === 'driver' && (
          <Marker position={[driverLocation.lat, driverLocation.lng]} icon={driverLocationIcon}>
            <Popup>
              <strong>You are here</strong>
              <br />
              Updated just now
            </Popup>
          </Marker>
        )}

        {/* Pinned location for new bin (admin mode) */}
        {pinnedLocation && mode === 'admin' && (
          <Marker position={[pinnedLocation.lat, pinnedLocation.lng]} icon={pinMarkerIcon}>
            <Popup>
              <strong>New Bin Location</strong>
              <br />
              {pinnedLocation.lat.toFixed(4)}, {pinnedLocation.lng.toFixed(4)}
              <br />
              <small style={{ color: '#94a3b8' }}>Enter bin name in sidebar</small>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </>
  )
}
