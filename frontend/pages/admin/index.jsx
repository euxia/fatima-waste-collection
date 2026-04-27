import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import axios from 'axios'

const MapView = dynamic(() => import('../../components/Mapview'), {
  ssr: false
})

export default function AdminDashboard() {
  const [nodes, setNodes] = useState([])
  const [route, setRoute] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(false)
  const [newBin, setNewBin] = useState({ name: '', lat: '', lng: '' })
  const [totalDistance, setTotalDistance] = useState(0)

  const fetchNodes = async () => {
    try {
      const res = await axios.get('/api/nodes')
      setNodes(res.data)
    } catch (e) {
      console.error(e)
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

  useEffect(() => {
    let isMounted = true
    
    const loadData = async () => {
      try {
        const res = await axios.get('/api/nodes')
        if (isMounted) setNodes(res.data)
      } catch (e) {
        if (isMounted) console.error(e)
      }
    }

    const loadStats = async () => {
      try {
        const res = await axios.get('/api/stats')
        if (isMounted) setStats(res.data)
      } catch (e) {
        if (isMounted) console.error(e)
      }
    }
    
    loadData()
    loadStats()
    
    return () => { isMounted = false }
  }, [])

  const addBin = async () => {
    await axios.post('/api/nodes', {
      name: newBin.name,
      lat: parseFloat(newBin.lat),
      lng: parseFloat(newBin.lng),
      type: 'bin'
    })

    setNewBin({ name: '', lat: '', lng: '' })
    fetchNodes() // ✅ now works
  }

  const deleteNode = async (id) => {
    await axios.delete(`/api/nodes/${id}`)
    fetchNodes() // ✅ now works
  }

  const generateRoute = async () => {
    if (nodes.length === 0) {
      alert('No nodes available to generate route')
      return
    }

    setLoading(true)
    try {
      const res = await axios.post('/api/route', {
        nodes: nodes.map(n => ({ id: n.id, lat: n.lat, lng: n.lng }))
      })
      setRoute(res.data.route)
      setTotalDistance(res.data.distance || 0)
    } catch (e) {
      console.error('Route generation failed:', e)
      alert('Failed to generate route')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'sans-serif' }}>

      {/* Sidebar */}
      <div style={{ width: '320px', background: '#0f172a', color: 'white', padding: '20px', overflowY: 'auto' }}>
        <h1 style={{ fontSize: '18px', marginBottom: '4px' }}>🗺️ Admin Dashboard</h1>
        <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '20px' }}>Barangay Fatima Route Manager</p>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
          {[
            ['Total Bins', nodes.filter(n=>n.type==='bin').length],
            ['Collected', stats.collected || '—'],
            ['Completion', (stats.completion_pct || '0') + '%'],
            ['Distance', totalDistance > 0 ? (totalDistance/1000).toFixed(2)+'km' : '—']
          ].map(([label, val]) => (
            <div key={label} style={{ background: '#1e293b', borderRadius: '8px', padding: '12px' }}>
              <div style={{ fontSize: '11px', color: '#64748b' }}>{label}</div>
              <div style={{ fontSize: '20px', fontWeight: '700', color: '#22c55e' }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Generate Route Button */}
        <button
          onClick={generateRoute}
          disabled={loading}
          style={{ width: '100%', padding: '12px', background: loading ? '#1e293b' : '#22c55e', color: loading ? '#64748b' : '#0f172a', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', marginBottom: '20px', fontSize: '14px' }}
        >
          {loading ? '⏳ Calculating...' : '⚡ Generate Optimized Route'}
        </button>

        {/* Add Bin Form */}
        <h3 style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Add Bin</h3>
        {['name', 'lat', 'lng'].map(field => (
          <input
            key={field}
            placeholder={field === 'name' ? 'Bin Name (e.g. Purok 1 Bin A)' : field === 'lat' ? 'Latitude (e.g. 6.1110)' : 'Longitude (e.g. 125.1720)'}
            value={newBin[field]}
            onChange={e => setNewBin({...newBin, [field]: e.target.value})}
            style={{ width: '100%', padding: '8px 12px', background: '#1e293b', border: '1px solid #334155', borderRadius: '6px', color: 'white', marginBottom: '8px', fontSize: '13px', boxSizing: 'border-box' }}
          />
        ))}
        <button onClick={addBin} style={{ width: '100%', padding: '8px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}>
          + Add Bin
        </button>

        {/* Node List */}
        <h3 style={{ fontSize: '13px', color: '#94a3b8', margin: '20px 0 10px', textTransform: 'uppercase' }}>Nodes ({nodes.length})</h3>
        {nodes.map(n => (
          <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: '#1e293b', borderRadius: '6px', marginBottom: '6px' }}>
            <div>
              <div style={{ fontSize: '13px' }}>{n.type === 'depot' ? '🏠' : '🗑'} {n.name}</div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>{n.lat.toFixed(5)}, {n.lng.toFixed(5)}</div>
            </div>
            {n.type !== 'depot' && (
              <button onClick={() => deleteNode(n.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '16px' }}>✕</button>
            )}
          </div>
        ))}
      </div>

      {/* Map */}
      <div style={{ flex: 1 }}>
        <MapView nodes={nodes} route={route} mode="admin" />
      </div>
    </div>
  )
}