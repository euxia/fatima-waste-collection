# API Specification - Barangay Fatima Waste Collection System

Base URL: `http://localhost:5000`

---

## Authentication Endpoints

### Register User
**POST** `/auth/register`

Request:
```json
{
  "username": "admin",
  "password": "admin123",
  "role": "admin"  // or "driver"
}
```

Response (201):
```json
{
  "message": "User created",
  "id": 1
}
```

---

### Login
**POST** `/auth/login`

Request:
```json
{
  "username": "admin",
  "password": "admin123"
}
```

Response (200):
```json
{
  "message": "Login successful",
  "user_id": 1,
  "role": "admin",
  "username": "admin"
}
```

Sets session cookie for subsequent requests.

---

### Logout
**POST** `/auth/logout`

Response (200):
```json
{
  "message": "Logged out"
}
```

---

### Check Session
**GET** `/auth/me`

Response (200):
```json
{
  "user_id": 1,
  "role": "admin",
  "username": "admin"
}
```

---

## Node Endpoints

### Get All Nodes
**GET** `/api/nodes`

Response (200):
```json
[
  {
    "id": 1,
    "name": "LGU Maintenance Yard",
    "lat": 6.074,
    "lng": 125.114,
    "type": "depot",
    "active": true
  },
  {
    "id": 2,
    "name": "Purok 1 Bin A",
    "lat": 6.0751,
    "lng": 125.1142,
    "type": "bin",
    "active": true
  }
]
```

---

### Create Node (Bin)
**POST** `/api/nodes`

Request:
```json
{
  "name": "Purok 1 Bin A",
  "lat": 6.0751,
  "lng": 125.1142,
  "type": "bin"
}
```

Response (201):
```json
{
  "id": 2,
  "name": "Purok 1 Bin A",
  "lat": 6.0751,
  "lng": 125.1142,
  "type": "bin",
  "active": true
}
```

---

### Update Node
**PUT** `/api/nodes/<id>`

Request:
```json
{
  "name": "Purok 1 Bin A (Updated)",
  "lat": 6.0752,
  "lng": 125.1143
}
```

Response (200):
```json
{
  "id": 2,
  "name": "Purok 1 Bin A (Updated)",
  "lat": 6.0752,
  "lng": 125.1143,
  "type": "bin",
  "active": true
}
```

---

### Delete Node
**DELETE** `/api/nodes/<id>`

Response (200):
```json
{
  "message": "deleted"
}
```

Note: Soft delete (sets is_active = false)

---

## Edge Endpoints

### Get All Edges (Roads)
**GET** `/api/edges`

Response (200):
```json
[
  {
    "id": 1,
    "from_node": 1,
    "to_node": 2,
    "distance_m": 450,
    "is_blocked": false
  },
  {
    "id": 2,
    "from_node": 2,
    "to_node": 3,
    "distance_m": 320,
    "is_blocked": true
  }
]
```

---

### Create Edge
**POST** `/api/edges`

Request (auto-calculate distance):
```json
{
  "from_node": 1,
  "to_node": 2
}
```

Request (manual distance):
```json
{
  "from_node": 1,
  "to_node": 2,
  "distance_m": 450
}
```

Response (201):
```json
{
  "message": "edge added",
  "id": 1
}
```

Note: Distance auto-calculated using haversine formula if not provided.

---

### Toggle Road Blockage
**POST** `/api/edges/<id>/block`

Request:
```json
{
  "is_blocked": true
}
```

Response (200):
```json
{
  "message": "road status updated",
  "is_blocked": true
}
```

---

### Delete Edge
**DELETE** `/api/edges/<id>`

Response (200):
```json
{
  "message": "edge deleted"
}
```

---

## Route Optimization Endpoints

### Generate Optimized Route
**POST** `/api/optimize`

Request: (empty body)
```json
{}
```

Response (200):
```json
{
  "route": [
    {
      "lat": 6.074,
      "lng": 125.114,
      "node_id": 1,
      "name": "LGU Maintenance Yard",
      "type": "depot"
    },
    {
      "lat": 6.0751,
      "lng": 125.1142,
      "node_id": 2,
      "name": "Purok 1 Bin A",
      "type": "bin"
    }
  ],
  "ordered_bins": [2, 3, 4, 5],
  "total_distance_m": 12500,
  "total_distance_km": 12.5,
  "total_stops": 4,
  "estimated_time_hours": 0.42,
  "segments": [
    {
      "from": 1,
      "to": 2,
      "distance_m": 450,
      "waypoints": 2
    }
  ]
}
```

Error (400):
```json
{
  "error": "No depot node found. Add one first."
}
```

---

### Check Route Feasibility
**POST** `/api/optimize/feasibility`

Response (200):
```json
{
  "is_feasible": true,
  "reachable_bins": 4,
  "total_bins": 4,
  "isolated_bins": []
}
```

If blocked roads isolate bins:
```json
{
  "is_feasible": false,
  "reachable_bins": 3,
  "total_bins": 4,
  "isolated_bins": [5]
}
```

---

### Generate Reroute on Blockage
**POST** `/api/optimize/reroute`

Request:
```json
{
  "from_node": 2,
  "to_node": 3
}
```

Response (200):
```json
{
  "route": [...],
  "ordered_bins": [...],
  "total_distance_m": 13500,
  "total_distance_km": 13.5,
  "total_stops": 4,
  "estimated_time_hours": 0.45,
  "blockage_reported": {
    "from": 2,
    "to": 3
  },
  "segments": [...]
}
```

---

## Collection Logging Endpoints

### Log Collection Status
**POST** `/api/log`

Request:
```json
{
  "node_id": 2,
  "driver_id": 1,
  "status": "collected"
}
```

Status values: `"pending"`, `"collected"`, `"missed"`

Response (201):
```json
{
  "message": "logged"
}
```

---

### Get Collection Logs
**GET** `/api/logs?date=2026-04-28`

Query Parameters:
- `date` (optional): Date in YYYY-MM-DD format

Response (200):
```json
[
  {
    "id": 1,
    "node_id": 2,
    "driver_id": 1,
    "status": "collected",
    "collected_at": "2026-04-28T10:30:00",
    "date": "2026-04-28"
  },
  {
    "id": 2,
    "node_id": 3,
    "driver_id": 1,
    "status": "missed",
    "collected_at": null,
    "date": "2026-04-28"
  }
]
```

---

### Get Daily Stats
**GET** `/api/stats`

Response (200):
```json
{
  "total_bins": 4,
  "collected": 3,
  "completion_pct": 75.0
}
```

---

## Admin Endpoints

### Get All Drivers
**GET** `/admin/drivers`

Requires: `role == "admin"`

Response (200):
```json
[
  {
    "id": 2,
    "username": "driver1",
    "role": "driver"
  },
  {
    "id": 3,
    "username": "driver2",
    "role": "driver"
  }
]
```

---

### Get Driver History
**GET** `/admin/drivers/<driver_id>/history`

Requires: `role == "admin"`

Response (200):
```json
[
  {
    "id": 1,
    "node_id": 2,
    "status": "collected",
    "collected_at": "2026-04-28T10:30:00",
    "date": "2026-04-28"
  },
  {
    "id": 2,
    "node_id": 3,
    "status": "missed",
    "collected_at": null,
    "date": "2026-04-28"
  }
]
```

---

### Get Performance Metrics
**GET** `/admin/metrics`

Requires: `role == "admin"`

Response (200):
```json
{
  "total_collections": 50,
  "successful": 48,
  "missed": 2,
  "success_rate": 96.0,
  "total_bins": 10,
  "average_per_route": 5.0
}
```

---

### Get Road Network Health
**GET** `/admin/roads/health`

Requires: `role == "admin"`

Response (200):
```json
{
  "total_roads": 15,
  "blocked_roads": 2,
  "active_roads": 13,
  "efficiency": 86.7
}
```

---

### Bulk Add Bins
**POST** `/admin/bins/bulk`

Requires: `role == "admin"`

Request:
```json
{
  "bins": [
    {"name": "Purok 1 Bin A", "lat": 6.0751, "lng": 125.1142},
    {"name": "Purok 2 Bin B", "lat": 6.0760, "lng": 125.1150},
    {"name": "Purok 3 Bin C", "lat": 6.0770, "lng": 125.1160}
  ]
}
```

Response (201):
```json
{
  "message": "3 bins added",
  "bins": [
    {"id": 2, "name": "Purok 1 Bin A", "lat": 6.0751, "lng": 125.1142, "type": "bin", "active": true},
    {"id": 3, "name": "Purok 2 Bin B", "lat": 6.0760, "lng": 125.1150, "type": "bin", "active": true},
    {"id": 4, "name": "Purok 3 Bin C", "lat": 6.0770, "lng": 125.1160, "type": "bin", "active": true}
  ]
}
```

---

### Get Daily Report
**GET** `/admin/reports/daily?date=2026-04-28`

Requires: `role == "admin"`

Query Parameters:
- `date` (optional): Date in YYYY-MM-DD format

Response (200):
```json
{
  "date": "2026-04-28",
  "total_bins": 10,
  "collected": 8,
  "missed": 1,
  "completion_pct": 80.0,
  "total_roads": 15,
  "blocked_roads": 2,
  "collections": [
    {
      "node_id": 2,
      "driver_id": 1,
      "status": "collected",
      "time": "2026-04-28T10:30:00"
    }
  ]
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Invalid node IDs"
}
```

### 401 Unauthorized
```json
{
  "error": "Invalid credentials"
}
```

### 403 Forbidden
```json
{
  "error": "Admin access required"
}
```

### 404 Not Found
```json
{
  "error": "404 Not Found"
}
```

### 409 Conflict
```json
{
  "error": "Username taken"
}
```

---

## Rate Limiting

Currently disabled. Can be added with Flask-Limiter:

```python
from flask_limiter import Limiter
limiter = Limiter(app, key_func=lambda: session.get('user_id'))
```

---

## Pagination

Not implemented. For large datasets, add:

```python
@api_bp.route('/nodes', methods=['GET'])
def get_nodes():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    nodes = Node.query.paginate(page=page, per_page=per_page)
    return jsonify({
        'items': [n.to_dict() for n in nodes.items],
        'total': nodes.total,
        'pages': nodes.pages
    })
```

---

## CORS Configuration

Enabled for `http://localhost:3000` in production, update `backend/config.py`:

```python
CORS_ORIGINS = [
    "http://localhost:3000",
    "https://yourdomain.com"
]
```

---

**Version**: 1.0.0  
**Last Updated**: April 28, 2026  
**Status**: Complete
