import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import axios from 'axios'

const MapView = dynamic(() => import('../../components/Mapview'), { ssr: false })

export default function AdminDashboard() {
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [route, setRoute] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [pinningMode, setPinningMode] = useState(false)
  const [pinnedCoords, setPinnedCoords] = useState(null)
  const [binName, setBinName] = useState('')
  const [selectedEdge, setSelectedEdge] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [roadStats, setRoadStats] = useState({})

  const fetchNodes = async () => {
    try {
      const res = await axios.get('/api/nodes')
      setNodes(res.data)
    } catch (e) {
      setError('Failed to load nodes')
      console.error(e)
    }
  }

  const fetchEdges = async () => {
    try {
      const res = await axios.get('/api/edges')
      setEdges(res.data)
    } catch (e) {
      console.error('Failed to load edges:', e)
    }
  }

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/stats')
      setStats(res.data)
    } catch (e) {
      console.error(e)
    }
  }

  const fetchRoadStats = async () => {
    try {
      const res = await axios.get('/admin/roads/health')
      setRoadStats(res.data)
    } catch (e) {
      console.error('Failed to load road stats:', e)
    }
  }

  useEffect(() => {
    fetchNodes()
    fetchEdges()
    fetchStats()
    fetchRoadStats()
    
    const interval = setInterval(() => {
      fetchStats()
    }, 10000) // Refresh stats every 10 seconds
    
    return () => clearInterval(interval)
  }, [])

  const handleMapClick = async (lat, lng) => {
    if (!pinningMode) return
    setPinnedCoords({ lat, lng })
  }

  const addBinFromPin = async () => {
    if (!pinnedCoords || !binName.trim()) {
      setError('Please enter bin name')
      return
    }

    try {
      await axios.post('/api/nodes', {
        name: binName,
        lat: pinnedCoords.lat,
        lng: pinnedCoords.lng,
        type: 'bin'
      })
      
      setBinName('')
      setPinnedCoords(null)
      setPinningMode(false)
      fetchNodes()
      setError(null)
    } catch (e) {
      setError('Failed to add bin')
      console.error(e)
    }
  }

  const deleteNode = async (id) => {
    if (!confirm('Delete this bin?')) return
    try {
      await axios.delete(`/api/nodes/${id}`)
      fetchNodes()
    } catch (e) {
      setError('Failed to delete bin')
      console.error(e)
    }
  }

  const toggleRoadBlockage = async (edgeId, currentState) => {
    try {
      await axios.post(`/api/edges/${edgeId}/block`, {
        is_blocked: !currentState
      })
      fetchEdges()
      fetchRoadStats()
    } catch (e) {
      setError('Failed to update road status')
      console.error(e)
    }
  }

  const generateRoute = async () => {
    const bins = nodes.filter(n => n.type === 'bin')
    const depot = nodes.find(n => n.type === 'depot')
    
    if (!depot || bins.length === 0) {
      setError('Need depot and at least one bin to generate route')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await axios.post('/api/optimize')
      setRoute(res.data.route)
      setError(null)
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to generate route')
    } finally {
      setLoading(false)
    }
  }

  const bins = nodes.filter(n => n.type === 'bin')
  const depot = nodes.find(n => n.type === 'depot')

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif', background: '#0f172a', color: 'white' }}>

      {/* Sidebar */}
      <div style={{ width: '360px', background: '#1e293b', overflowY: 'auto', borderRight: '1px solid #334155', display: 'flex', flexDirection: 'column' }}>
        
        {/* Header */}
        <div style={{ padding: '20px', borderBottom: '1px solid #334155' }}>
          <h1 style={{ fontSize: '18px', margin: '0 0 4px', fontWeight: '700' }}>Admin Dashboard</h1>
          <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Barangay Fatima Manager</p>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #334155', padding: '0 10px' }}>
          {['overview', 'bins', 'roads'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                flex: 1,
                padding: '12px',
                background: activeTab === tab ? '#0f172a' : 'transparent',
                border: 'none',
                color: activeTab === tab ? '#22c55e' : '#64748b',
                borderBottom: activeTab === tab ? '2px solid #22c55e' : 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '600',
                textTransform: 'capitalize'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, padding: '16px', overflowY: 'auto' }}>
          {error && (
            <div style={{ background: '#7f1d1d', border: '1px solid #dc2626', borderRadius: '6px', padding: '10px', marginBottom: '16px', fontSize: '12px', color: '#fecaca' }}>
              {error}
            </div>
          )}

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div>
              <h3 style={{ fontSize: '12px', color: '#94a3b8', margin: '0 0 12px', textTransform: 'uppercase' }}>Status</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                {[
                  ['Total Bins', bins.length],
                  ['Collected', stats.collected || 0],
                  ['Completion', `${stats.completion_pct || 0}%`],
                  ['Roads', `${roadStats.total_roads || 0}/${roadStats.active_roads || 0}`]
                ].map(([label, val]) => (
                  <div key={label} style={{ background: '#0f172a', borderRadius: '8px', padding: '12px' }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{label}</div>
                    <div style={{ fontSize: '20px', fontWeight: '700', color: '#22c55e', marginTop: '4px' }}>{val}</div>
                  </div>
                ))}
              </div>

              <button
                onClick={generateRoute}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: loading ? '#334155' : '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '700',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  marginBottom: '16px',
                  fontSize: '13px'
                }}
              >
                {loading ? 'Optimizing Route...' : 'Generate Optimized Route'}
              </button>

              {route.length > 0 && (
                <div style={{ background: '#0f172a', borderRadius: '8px', padding: '12px' }}>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>Route Details</div>
                  <div style={{ fontSize: '13px', lineHeight: '1.6' }}>
                    <div>Stops: {route.filter(p => p.type === 'bin').length}</div>
                    <div>Total Distance: {(route.length * 0.05).toFixed(1)}km</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bins Tab */}
          {activeTab === 'bins' && (
            <div>
              <div style={{ marginBottom: '16px' }}>
                <button
                  onClick={() => {
                    setPinningMode(!pinningMode)
                    setPinnedCoords(null)
                    setBinName('')
                  }}
                  style={{
                    width: '100%',
                    padding: '10px',
                    background: pinningMode ? '#ef4444' : '#22c55e',
                    color: pinningMode ? 'white' : '#0f172a',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '700',
                    fontSize: '12px',
                    marginBottom: '10px'
                  }}
                >
                  {pinningMode ? 'Cancel Pinning' : 'Pin New Bin on Map'}
                </button>

                {pinningMode && pinnedCoords && (
                  <div style={{ background: '#0f172a', borderRadius: '8px', padding: '12px', marginBottom: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px' }}>Coordinates Selected</div>
                    <input
                      type="text"
                      placeholder="Bin name (e.g., Purok 1 Bin A)"
                      value={binName}
                      onChange={e => setBinName(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px',
                        background: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: '6px',
                        color: 'white',
                        marginBottom: '8px',
                        fontSize: '12px',
                        boxSizing: 'border-box'
                      }}
                    />
                    <button
                      onClick={addBinFromPin}
                      style={{
                        width: '100%',
                        padding: '8px',
                        background: '#22c55e',
                        color: '#0f172a',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        fontSize: '12px'
                      }}
                    >
                      Add Bin
                    </button>
                  </div>
                )}
              </div>

              <h3 style={{ fontSize: '12px', color: '#94a3b8', margin: '0 0 10px', textTransform: 'uppercase' }}>Bins ({bins.length})</h3>
              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {bins.map(bin => (
                  <div key={bin.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: '#0f172a', borderRadius: '6px', marginBottom: '6px', fontSize: '12px' }}>
                    <div>
                      <div style={{ fontWeight: '600' }}>{bin.name}</div>
                      <div style={{ color: '#64748b', fontSize: '10px' }}>{bin.lat.toFixed(4)}, {bin.lng.toFixed(4)}</div>
                    </div>
                    <button
                      onClick={() => deleteNode(bin.id)}
                      style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '14px' }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {bins.length === 0 && <p style={{ color: '#64748b', fontSize: '12px' }}>No bins. Click map to pin.</p>}
              </div>
            </div>
          )}

          {/* Roads Tab */}
          {activeTab === 'roads' && (
            <div>
              <h3 style={{ fontSize: '12px', color: '#94a3b8', margin: '0 0 12px', textTransform: 'uppercase' }}>Road Network</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                {[
                  ['Total Roads', roadStats.total_roads || 0],
                  ['Blocked', roadStats.blocked_roads || 0],
                  ['Active', roadStats.active_roads || 0],
                  ['Health', `${roadStats.efficiency || 0}%`]
                ].map(([label, val]) => (
                  <div key={label} style={{ background: '#0f172a', borderRadius: '8px', padding: '10px' }}>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>{label}</div>
                    <div style={{ fontSize: '18px', fontWeight: '700', color: label === 'Blocked' ? '#ef4444' : '#22c55e', marginTop: '4px' }}>{val}</div>
                  </div>
                ))}
              </div>

              <h3 style={{ fontSize: '12px', color: '#94a3b8', margin: '0 0 10px', textTransform: 'uppercase' }}>Active Roads</h3>
              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {edges.map(edge => (
                  <div key={edge.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: edge.is_blocked ? '#7f1d1d' : '#0f172a', borderRadius: '6px', marginBottom: '6px', fontSize: '11px', border: `1px solid ${edge.is_blocked ? '#dc2626' : '#334155'}` }}>
                    <div>
                      <div style={{ fontWeight: '600' }}>{`Road ${edge.from_node} → ${edge.to_node}`}</div>
                      <div style={{ color: '#64748b' }}>{(edge.distance_m / 1000).toFixed(2)}km {edge.is_blocked ? '(BLOCKED)' : ''}</div>
                    </div>
                    <button
                      onClick={() => toggleRoadBlockage(edge.id, edge.is_blocked)}
                      style={{
                        padding: '6px 10px',
                        background: edge.is_blocked ? '#15803d' : '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '10px',
                        fontWeight: '600'
                      }}
                    >
                      {edge.is_blocked ? 'Unblock' : 'Block'}
                    </button>
                  </div>
                ))}
                {edges.length === 0 && <p style={{ color: '#64748b', fontSize: '12px' }}>No roads configured.</p>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Map */}
      <div style={{ flex: 1, position: 'relative', cursor: pinningMode ? 'crosshair' : 'auto' }}>
        <MapView 
          nodes={nodes} 
          route={route} 
          mode="admin"
          onMapClick={handleMapClick}
          pinnedLocation={pinnedCoords}
        />
        {pinningMode && (
          <div style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: '#1e293b',
            border: '2px solid #22c55e',
            borderRadius: '8px',
            padding: '12px 16px',
            fontSize: '12px',
            color: 'white',
            fontWeight: '600',
            zIndex: 100
          }}>
            📍 Click map to pin bin location
          </div>
        )}
      </div>
    </div>
  )
}
