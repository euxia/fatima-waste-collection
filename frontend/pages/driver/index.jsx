import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import axios from 'axios'

const MapView = dynamic(() => import('../../components/Mapview'), { ssr: false })

export default function DriverPage() {
  const [nodes, setNodes] = useState([])
  const [route, setRoute] = useState([])
  const [started, setStarted] = useState(false)
  const [collected, setCollected] = useState([])
  const [totalDist, setTotalDist] = useState(0)
  const [totalTime, setTotalTime] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [driverLocation, setDriverLocation] = useState(null)
  const [blockedRoad, setBlockedRoad] = useState(null)
  const [routeDetails, setRouteDetails] = useState(null)
  const driverId = 1  // Replace with session user ID

  useEffect(() => {
    const fetchNodes = async () => {
      try {
        const res = await axios.get('/api/nodes')
        setNodes(res.data)
      } catch (err) {
        setError('Failed to load nodes')
      }
    }
    fetchNodes()

    // Simulate GPS location update every 5 seconds
    const gpsInterval = setInterval(() => {
      if (started && route.length > 0) {
        const randomPoint = route[Math.floor(Math.random() * route.length)]
        setDriverLocation(randomPoint)
      }
    }, 5000)

    return () => clearInterval(gpsInterval)
  }, [started, route])

  const startRoute = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await axios.post('/api/optimize')
      setRoute(res.data.route)
      setTotalDist(res.data.total_distance_m)
      setTotalTime(res.data.estimated_time_hours || 0)
      setRouteDetails(res.data)
      setStarted(true)
      // Set initial location at depot
      if (res.data.route.length > 0) {
        setDriverLocation(res.data.route[0])
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate route')
    } finally {
      setLoading(false)
    }
  }

  const markCollected = async (bin) => {
    try {
      await axios.post('/api/log', {
        node_id: bin.id,
        driver_id: driverId,
        status: 'collected'
      })
      setCollected(prev => [...prev, bin.id])
    } catch (err) {
      console.error('Failed to mark collected:', err)
    }
  }

  const reportBlockedRoad = async () => {
    if (!blockedRoad) return
    setLoading(true)
    setError(null)
    try {
      const res = await axios.post('/api/optimize/reroute', {
        from_node: blockedRoad.from,
        to_node: blockedRoad.to
      })
      setRoute(res.data.route)
      setTotalDist(res.data.total_distance_m)
      setBlockedRoad(null)
      setError(null)
    } catch (err) {
      setError('Failed to generate alternate route')
    } finally {
      setLoading(false)
    }
  }

  const bins = nodes.filter(n => n.type === 'bin')
  const remaining = bins.filter(b => !collected.includes(b.id))
  const progress = bins.length > 0 ? Math.round((collected.length / bins.length) * 100) : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#0f172a', color: 'white', fontFamily: 'sans-serif' }}>

      {/* Top Bar */}
      <div style={{ padding: '16px 20px', background: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '16px', fontWeight: '700', marginBottom: '4px' }}>Driver Navigation</div>
          {error && <div style={{ fontSize: '12px', color: '#ef4444', marginBottom: '4px' }}>⚠ {error}</div>}
          {started ? (
            <>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px' }}>
                {collected.length}/{bins.length} collected · {(totalDist/1000).toFixed(1)}km · {totalTime.toFixed(1)}h est
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div style={{ height: '6px', flex: 1, background: '#334155', borderRadius: '3px', maxWidth: '200px' }}>
                  <div style={{ height: '100%', background: '#22c55e', borderRadius: '3px', width: `${progress}%`, transition: 'width 0.3s' }}></div>
                </div>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#22c55e' }}>{progress}%</span>
              </div>
            </>
          ) : (
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>Click Start Route to begin</div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {!started ? (
            <button
              onClick={startRoute}
              disabled={loading}
              style={{
                padding: '10px 20px',
                background: loading ? '#64748b' : '#22c55e',
                color: '#0f172a',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '700',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Loading...' : 'Start Route'}
            </button>
          ) : (
            <>
              <button
                onClick={() => setBlockedRoad({ from: 1, to: 2 })}
                style={{
                  padding: '8px 14px',
                  background: '#ef4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
                title="Report a blocked road"
              >
                Road Blocked
              </button>
            </>
          )}
        </div>
      </div>

      {/* Road Blockage Modal */}
      {blockedRoad && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '8px',
          padding: '20px',
          zIndex: 1000,
          minWidth: '300px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
        }}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: '700' }}>Report Road Blockage</h3>
            <p style={{ margin: '0', fontSize: '12px', color: '#94a3b8' }}>
              Calculating alternate route...
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={reportBlockedRoad}
              disabled={loading}
              style={{
                flex: 1,
                padding: '10px',
                background: '#22c55e',
                color: '#0f172a',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '12px'
              }}
            >
              {loading ? 'Recalculating...' : 'Reroute'}
            </button>
            <button
              onClick={() => setBlockedRoad(null)}
              style={{
                flex: 1,
                padding: '10px',
                background: '#334155',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '12px'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Map */}
      <div style={{ flex: 1, position: 'relative' }}>
        <MapView
          nodes={nodes}
          route={route}
          mode="driver"
          onBinClick={markCollected}
          collectedBins={collected}
          driverLocation={driverLocation}
        />
      </div>

      {/* Bottom Stop List */}
      {started && (
        <div style={{ height: '140px', background: '#1e293b', borderTop: '1px solid #334155', overflowX: 'auto', display: 'flex', gap: '10px', padding: '12px 16px', alignItems: 'center', scrollBehavior: 'smooth' }}>
          {bins.map((bin, i) => {
            const isCollected = collected.includes(bin.id)
            return (
              <div
                key={bin.id}
                onClick={() => !isCollected && markCollected(bin)}
                style={{
                  minWidth: '110px',
                  padding: '12px 10px',
                  borderRadius: '10px',
                  cursor: isCollected ? 'default' : 'pointer',
                  textAlign: 'center',
                  flexShrink: 0,
                  background: isCollected ? '#14532d' : '#334155',
                  border: isCollected ? '1px solid #22c55e' : '1px solid #475569',
                  opacity: isCollected ? 0.7 : 1,
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ fontSize: '22px', marginBottom: '4px' }}>{isCollected ? '✅' : '🗑'}</div>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>Stop {i + 1}</div>
                <div style={{ fontSize: '11px', fontWeight: '600', color: isCollected ? '#22c55e' : 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {bin.name.length > 12 ? bin.name.slice(0, 10) + '...' : bin.name}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
