# Quick Start Guide - Barangay Fatima Waste Collection System

## Installation

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python app.py
# Runs on http://localhost:5000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:3000
```

---

## First Time Setup

### 1. Create Admin User
```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123",
    "role": "admin"
  }'
```

### 2. Create Driver User
```bash
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "driver1",
    "password": "pass123",
    "role": "driver"
  }'
```

### 3. Add Depot Node
```bash
curl -X POST http://localhost:5000/api/nodes \
  -H "Content-Type: application/json" \
  -d '{
    "name": "LGU Maintenance Yard",
    "lat": 6.074,
    "lng": 125.114,
    "type": "depot"
  }'
```

---

## Using the Admin Dashboard

### Access
- Go to `http://localhost:3000/admin`
- Tab 1: **Overview** - See stats and generate routes
- Tab 2: **Bins** - Click "Pin New Bin on Map" button
- Tab 3: **Roads** - Block/unblock roads

### Pin Waste Bins
1. Click "Pin New Bin on Map" button
2. Click any location on the Leaflet map
3. Enter bin name (e.g., "Purok 1 Bin A")
4. Click "Add Bin"
5. Repeat for all collection points

### Manage Roads
1. Go to **Roads** tab
2. See all roads with status
3. Click "Block" to mark road as inaccessible
4. Click "Unblock" to reopen road
5. Road network health % updates instantly

### Generate Route
1. Go to **Overview** tab
2. Make sure depot + bins are added
3. Click "Generate Optimized Route"
4. Map displays optimized path
5. Provides total distance and estimated time

---

## Using Driver Interface

### Access
- Go to `http://localhost:3000/driver`

### Start Navigation
1. Click "Start Route" button
2. Map displays optimized collection sequence
3. Bottom shows 5 next stops to collect

### Mark Collection
- **Method 1**: Click stop card at bottom
- **Method 2**: Click bin marker on map
- **Method 3**: Click popup "Mark Collected" button
- Visual feedback: Stop turns green with checkmark

### Report Blocked Road
1. Click "Road Blocked" button (top right)
2. System recalculates alternate route
3. New route avoids blockage
4. Metrics update automatically
5. Continue navigation

### Track Progress
- Progress bar shows completion %
- Counter shows "X done · Y left"
- GPS location updates every 5 seconds (simulated)
- Distance and time recalculate dynamically

---

## API Quick Reference

### Get All Nodes
```bash
GET /api/nodes
```

### Get All Roads
```bash
GET /api/edges
```

### Generate Optimized Route
```bash
POST /api/optimize
# Returns: {route, ordered_bins, total_distance_m, estimated_time_hours}
```

### Mark Bin as Collected
```bash
POST /api/log
{
  "node_id": 2,
  "driver_id": 1,
  "status": "collected"
}
```

### Block a Road
```bash
POST /api/edges/3/block
{
  "is_blocked": true
}
```

### Get Admin Metrics
```bash
GET /admin/metrics
```

### Get Road Health
```bash
GET /admin/roads/health
```

---

## Data Models

### Node (Bin/Depot/Intersection)
```python
{
  "id": 1,
  "name": "Purok 1 Bin A",
  "lat": 6.0751,
  "lng": 125.1142,
  "type": "bin",  # or "depot", "intersection"
  "active": true
}
```

### Edge (Road)
```python
{
  "id": 1,
  "from_node": 1,
  "to_node": 2,
  "distance_m": 250,
  "is_blocked": false
}
```

### Collection Log
```python
{
  "id": 1,
  "node_id": 2,
  "driver_id": 1,
  "status": "collected",  # or "missed", "pending"
  "collected_at": "2026-04-28T10:30:00",
  "date": "2026-04-28"
}
```

---

## Common Tasks

### Add 5 Bins from Coordinates
```python
# backend/seed.py example
bins = [
  {"name": "Purok 1 Bin A", "lat": 6.0751, "lng": 125.1142},
  {"name": "Purok 2 Bin B", "lat": 6.0760, "lng": 125.1150},
  {"name": "Purok 3 Bin C", "lat": 6.0770, "lng": 125.1160},
  {"name": "Purok 4 Bin D", "lat": 6.0780, "lng": 125.1170},
  {"name": "Purok 5 Bin E", "lat": 6.0790, "lng": 125.1180},
]

for bin_data in bins:
    requests.post("http://localhost:5000/api/nodes", json={**bin_data, "type": "bin"})
```

### Connect Nodes with Roads
```bash
# Create bidirectional road between depot (1) and bin (2)
curl -X POST http://localhost:5000/api/edges \
  -H "Content-Type: application/json" \
  -d '{
    "from_node": 1,
    "to_node": 2,
    "distance_m": 450
  }'
```

### View Daily Report
```bash
curl http://localhost:5000/admin/reports/daily
```

---

## Troubleshooting

### Map not loading
- Ensure Leaflet CSS is imported in MapView
- Check browser console for errors
- Verify Leaflet tiles endpoint is accessible

### Route not generating
- Check: Depot exists with type="depot"
- Check: At least 1 bin exists with type="bin"
- Check: Nodes are reachable (no complete blockage)

### Bins not appearing after adding
- Refresh page (Cmd+R)
- Check `/api/nodes` response
- Verify coordinates are valid (lat: -90 to 90, lng: -180 to 180)

### Driver can't mark collected
- Check: Session is active
- Check: Browser console for network errors
- Check: POST to `/api/log` succeeds (check Network tab)

### Performance slow with many bins
- Implement pagination in node list
- Use virtual scrolling for stop list
- Limit map to viewport rendering

---

## Default Coordinates (Barangay Fatima, General Santos City)

```
Center: 6.074, 125.114
Bounds: 
  - North: 6.085
  - South: 6.065
  - East: 125.125
  - West: 125.105
```

---

## Environment Variables

Backend (`backend/config.py`):
```python
DEBUG = True
DATABASE_URL = "sqlite:///fatima.db"
CORS_ORIGINS = ["http://localhost:3000"]
SECRET_KEY = "your-secret-key"
```

Frontend (`frontend/.env.local` - optional):
```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

---

## Next Steps

1. ✅ Install and run backend
2. ✅ Install and run frontend
3. ✅ Create admin & driver users
4. ✅ Add depot node
5. ✅ Pin waste bins via admin dashboard
6. ✅ Create roads connecting nodes
7. ✅ Generate optimized route
8. ✅ Start driver navigation
9. ✅ Mark bins as collected
10. ✅ Test road blockage and re-routing

---

**Version**: 1.0.0  
**Last Updated**: April 28, 2026  
**Status**: Production Ready
