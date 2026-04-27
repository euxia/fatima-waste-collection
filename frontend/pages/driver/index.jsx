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
  const driverId = 1  // Replace with session user ID

  useEffect(() => {
    axios.get('/api/nodes').then(res => setNodes(res.data))
  }, [])

  const startRoute = async () => {
    const res = await axios.post('/api/optimize')
    setRoute(res.data.route)
    setTotalDist(res.data.total_distance_m)
    setStarted(true)
  }

  const markCollected = async (bin) => {
    await axios.post('/api/log', {
      node_id: bin.id,
      driver_id: driverId,
      status: 'collected'
    })
    setCollected(prev => [...prev, bin.id])
  }

  const bins = nodes.filter(n => n.type === 'bin')
  const remaining = bins.filter(b => !collected.includes(b.id))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#0f172a', color: 'white', fontFamily: 'sans-serif' }}>

      {/* Top Bar */}
      <div style={{ padding: '16px 20px', background: '#1e293b', borderBottom: '1px solid #334155', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: '16px', fontWeight: '700' }}>🚛 Driver Navigation</div>
          <div style={{ fontSize: '12px', color: '#64748b' }}>
            {started ? `${collected.length}/${bins.length} collected · ${(totalDist/1000).toFixed(2)}km total` : 'Press Start to begin'}
          </div>
        </div>
        {!started ? (
          <button onClick={startRoute} style={{ padding: '10px 20px', background: '#22c55e', color: '#0f172a', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>
            Start Route
          </button>
        ) : (
          <div style={{ fontSize: '13px', color: '#22c55e' }}>
            ✓ {collected.length} done · {remaining.length} left
          </div>
        )}
      </div>

      {/* Map */}
      <div style={{ flex: 1, position: 'relative' }}>
        <MapView nodes={nodes} route={route} mode="driver" onBinClick={markCollected} />
      </div>

      {/* Bottom Stop List */}
      {started && (
        <div style={{ height: '160px', background: '#1e293b', borderTop: '1px solid #334155', overflowX: 'auto', display: 'flex', gap: '10px', padding: '12px 16px', alignItems: 'center' }}>
          {bins.map((bin, i) => (
            <div
              key={bin.id}
              onClick={() => !collected.includes(bin.id) && markCollected(bin)}
              style={{
                minWidth: '120px', padding: '12px', borderRadius: '10px', cursor: 'pointer', textAlign: 'center', flexShrink: 0,
                background: collected.includes(bin.id) ? '#14532d' : '#334155',
                border: collected.includes(bin.id) ? '1px solid #22c55e' : '1px solid #475569',
                opacity: collected.includes(bin.id) ? 0.6 : 1
              }}
            >
              <div style={{ fontSize: '24px', marginBottom: '4px' }}>{collected.includes(bin.id) ? '✅' : '🗑'}</div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>Stop {i+1}</div>
              <div style={{ fontSize: '12px', fontWeight: '600' }}>{bin.name}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}