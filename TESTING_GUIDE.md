# Testing Guide - Barangay Fatima Waste Collection System

## How to Test Each Feature

### 1. Admin Dashboard - Bin Pinning (Like Google Maps)

**Steps:**
1. Navigate to `/admin`
2. Click on the **Bins** tab
3. Click **"Pin New Bin on Map"** button (turns red)
4. The cursor changes to crosshair - **click anywhere on the map**
5. A **yellow pin marker (📍)** appears on the map at your click location
6. The sidebar shows "Coordinates Selected" form
7. Enter a bin name (e.g., "Purok 1 - Bin A")
8. Click **"Add Bin"** button
9. The bin is saved with exact coordinates you clicked - **no manual coordinate entry needed**
10. The pin marker disappears and the bin appears in the "Bins" list

**Expected Result:**
- Pin marker appears exactly where you clicked
- Coordinates auto-captured from click location
- New bin appears in sidebar list with auto-coordinates

---

### 2. Road Network Management - Block/Unblock Roads

**Steps:**
1. Navigate to `/admin`
2. Click on the **Roads** tab
3. You'll see a list of available roads (edges) with Block/Unblock buttons
4. Click **"Block"** on any road
5. Road status changes: text becomes red, shows "(BLOCKED)"
6. The road is excluded from route optimization calculations
7. Click **"Unblock"** to re-enable the road

**Expected Result:**
- Road toggles between active (green) and blocked (red)
- Status updates immediately
- Next route generation will avoid blocked roads

---

### 3. Route Optimization (Uses Dijkstra Algorithm)

**Steps:**
1. Pin at least 2 bins on the map (see Bin Pinning above)
2. Click **Overview** tab
3. Click **"Generate Optimized Route"** button
4. The system runs Dijkstra's algorithm to find the shortest path visiting all bins
5. A blue line appears on the map showing the optimized route
6. Route details displayed: number of stops, total distance

**Expected Result:**
- Bins are visited in optimal order (nearest-neighbor + Dijkstra)
- Blue polyline shows the complete route from depot → bin1 → bin2 → ... → depot
- Distance and time estimates calculated

---

### 4. Driver Mobile Interface

**Steps:**
1. Navigate to `/driver`
2. Ensure bins are pinned in admin panel (see step 1)
3. Click **"Start Route"** button
4. The optimized route loads
5. At bottom: list of collection stops appears
6. Click any stop to **"Mark Collected"**
7. Progress bar shows completion percentage
8. When driver encounters a blocked road:
   - Click **"Road Blocked"** button
   - Modal appears for re-routing
   - Click **"Reroute"** to generate new optimal path avoiding the blockage
9. Reroute completes and map updates with new path

**Expected Result:**
- Route optimized with all bins
- Bins can be marked collected individually
- Progress tracked in real-time
- Re-routing works dynamically when roads are blocked

---

## Testing Workflow (Complete Demo)

### Setup Phase (5 minutes)
1. Go to Admin Dashboard
2. Click "Pin New Bin on Map"
3. Click 5 different locations on the map
4. Enter names: "Purok 1", "Purok 2", "Purok 3", "Purok 4", "Purok 5"

### Block a Road (1 minute)
1. Go to Roads tab
2. Click "Block" on any road to see it marked as inaccessible

### Generate Route (2 minutes)
1. Go to Overview tab
2. Click "Generate Optimized Route"
3. Watch the blue line appear - this is your Dijkstra route
4. Note: Blocked roads are automatically excluded from the path

### Run a Delivery (3 minutes)
1. Go to Driver Dashboard
2. Click "Start Route"
3. See all 5 stops in the bottom list
4. Click each one to mark as collected
5. Watch progress bar increase
6. (Optional) Test "Road Blocked" → "Reroute" feature

---

## Expected Behaviors

### Map Pinning ✓
- Yellow marker appears on click
- Coordinates captured from click position
- No manual entry needed
- Similar to Google Maps pin interface

### Road Obstruction ✓
- Roads can be blocked/unblocked
- Blocked roads appear in red in the Road list
- Blocked roads are **excluded** from route calculation
- Route recalculates when roads change

### Route Optimization ✓
- Dijkstra algorithm finds shortest path
- Nearest-neighbor heuristic orders bins optimally
- Route shown as blue polyline on map
- Respects blocked roads

### Real-time Updates ✓
- Bins update immediately after adding
- Roads toggle block status instantly
- Route regenerates when conditions change
- Driver progress updates as bins are marked

---

## API Endpoints Used

### For Bin Pinning:
- `POST /api/nodes` - Create new bin at coordinates
- `GET /api/nodes` - List all bins

### For Road Management:
- `POST /api/edges/{id}/block` - Toggle road blockage
- `GET /api/edges` - List all roads
- `GET /admin/roads/health` - Road network statistics

### For Route Optimization:
- `POST /api/optimize` - Generate optimized route
- `POST /api/optimize/reroute` - Reroute after blockage

### For Driver Operations:
- `POST /api/log` - Log collection event
- `GET /api/stats` - Get completion statistics

---

## Troubleshooting

**If pin doesn't appear:**
- Make sure "Pin New Bin on Map" is in pinning mode (button is red)
- Ensure you're clicking on the map (not outside it)
- Check browser console for errors

**If road blocking doesn't work:**
- Ensure you're in the Roads tab
- Block button must be clicked fully
- Check that edge list is loaded

**If route won't generate:**
- Ensure at least 1 bin is pinned
- Ensure a depot exists (added by default)
- Check that not all roads are blocked (would create no path)

---

## Architecture Overview

```
Admin Flow:
Admin clicks map → Coordinates captured → Bin created at that location
                 ↓
           Dijkstra runs
                 ↓
      Optimized route displayed → Blue line on map

Driver Flow:
Start route → Shows optimized stops → Mark each as collected
                                   ↓
                          (If road blocked)
                                   ↓
                        Request reroute
                                   ↓
                        New optimal path calculated
```

---
