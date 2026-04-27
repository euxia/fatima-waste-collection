from flask import Blueprint, jsonify, request
from extensions import db
from models import Node, Edge, CollectionLog, User
from dijkstra import build_graph, get_full_route, block_road_and_reroute, validate_route_feasibility
from datetime import date
from math import radians, cos, sin, asin, sqrt

api_bp = Blueprint('api', __name__)

# Helper: Calculate distance between two coordinates (haversine formula)
def haversine_distance(lat1, lng1, lat2, lng2):
    """Calculate distance in meters between two coordinates"""
    lat1, lng1, lat2, lng2 = map(radians, [lat1, lng1, lat2, lng2])
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlng/2)**2
    c = 2 * asin(sqrt(a))
    r = 6371000  # Radius of earth in meters
    return c * r

# --- GET ALL NODES ---
@api_bp.route('/nodes', methods=['GET'])
def get_nodes():
    nodes = Node.query.filter_by(is_active=True).all()
    return jsonify([n.to_dict() for n in nodes])

# --- ADD A NODE (BIN PINNING) ---
@api_bp.route('/nodes', methods=['POST'])
def add_node():
    data = request.json
    node = Node(
        name=data['name'],
        latitude=data['lat'],
        longitude=data['lng'],
        node_type=data.get('type', 'bin')
    )
    db.session.add(node)
    db.session.commit()
    return jsonify(node.to_dict()), 201

# --- UPDATE NODE (EDIT BIN) ---
@api_bp.route('/nodes/<int:node_id>', methods=['PUT'])
def update_node(node_id):
    node = Node.query.get_or_404(node_id)
    data = request.json
    node.name = data.get('name', node.name)
    node.latitude = data.get('lat', node.latitude)
    node.longitude = data.get('lng', node.longitude)
    db.session.commit()
    return jsonify(node.to_dict())

# --- DELETE NODE ---
@api_bp.route('/nodes/<int:node_id>', methods=['DELETE'])
def delete_node(node_id):
    node = Node.query.get_or_404(node_id)
    node.is_active = False  # Soft delete
    db.session.commit()
    return jsonify({'message': 'deleted'})

# --- GET ALL EDGES (ROAD NETWORK) ---
@api_bp.route('/edges', methods=['GET'])
def get_edges():
    edges = Edge.query.all()
    result = []
    for e in edges:
        result.append({
            'id': e.id,
            'from_node': e.from_node,
            'to_node': e.to_node,
            'distance_m': e.distance_m,
            'is_blocked': e.is_blocked
        })
    return jsonify(result)

# --- ADD EDGE (ROAD SEGMENT) ---
@api_bp.route('/edges', methods=['POST'])
def add_edge():
    data = request.json
    
    # Auto-calculate distance if not provided
    if 'distance_m' not in data or data['distance_m'] is None:
        node1 = Node.query.get(data['from_node'])
        node2 = Node.query.get(data['to_node'])
        if node1 and node2:
            dist = haversine_distance(node1.latitude, node1.longitude, node2.latitude, node2.longitude)
            data['distance_m'] = dist
        else:
            return jsonify({'error': 'Invalid node IDs'}), 400
    
    edge = Edge(
        from_node=data['from_node'],
        to_node=data['to_node'],
        distance_m=data['distance_m']
    )
    db.session.add(edge)
    db.session.commit()
    return jsonify({'message': 'edge added', 'id': edge.id}), 201

# --- TOGGLE ROAD BLOCKAGE ---
@api_bp.route('/edges/<int:edge_id>/block', methods=['POST'])
def toggle_block_road(edge_id):
    edge = Edge.query.get_or_404(edge_id)
    data = request.json
    edge.is_blocked = data.get('is_blocked', not edge.is_blocked)
    db.session.commit()
    return jsonify({'message': 'road status updated', 'is_blocked': edge.is_blocked})

# --- DELETE EDGE ---
@api_bp.route('/edges/<int:edge_id>', methods=['DELETE'])
def delete_edge(edge_id):
    edge = Edge.query.get_or_404(edge_id)
    db.session.delete(edge)
    db.session.commit()
    return jsonify({'message': 'edge deleted'})

# --- CHECK ROUTE FEASIBILITY ---
@api_bp.route('/optimize/feasibility', methods=['POST'])
def check_feasibility():
    nodes = Node.query.filter_by(is_active=True).all()
    edges = Edge.query.all()

    G = build_graph(nodes, edges)

    depot = next((n for n in nodes if n.node_type == 'depot'), None)
    bins  = [n for n in nodes if n.node_type == 'bin']

    if not depot:
        return jsonify({'error': 'No depot node found.'}), 400
    if not bins:
        return jsonify({'error': 'No bin nodes found.'}), 400

    bin_ids = [b.id for b in bins]
    result  = validate_route_feasibility(G, depot.id, bin_ids)
    return jsonify(result)

# --- OPTIMIZE ROUTE (main endpoint) ---
@api_bp.route('/optimize', methods=['POST'])
def optimize():
    nodes = Node.query.filter_by(is_active=True).all()
    edges = Edge.query.all()

    G = build_graph(nodes, edges)

    depot = next((n for n in nodes if n.node_type == 'depot'), None)
    bins  = [n for n in nodes if n.node_type == 'bin']

    if not depot:
        return jsonify({'error': 'No depot node found. Add one first.'}), 400
    if not bins:
        return jsonify({'error': 'No bin nodes found.'}), 400

    bin_ids = [b.id for b in bins]
    result  = get_full_route(G, depot.id, bin_ids)
    return jsonify(result)

# --- REROUTE AFTER ROAD BLOCKAGE ---
@api_bp.route('/optimize/reroute', methods=['POST'])
def reroute_after_blockage():
    data = request.json
    blocked_from = data.get('from_node')
    blocked_to = data.get('to_node')
    
    nodes = Node.query.filter_by(is_active=True).all()
    edges = Edge.query.all()

    G = build_graph(nodes, edges)

    depot = next((n for n in nodes if n.node_type == 'depot'), None)
    bins  = [n for n in nodes if n.node_type == 'bin']

    if not depot or not bins:
        return jsonify({'error': 'Invalid graph setup'}), 400

    bin_ids = [b.id for b in bins]
    result = block_road_and_reroute(G, blocked_from, blocked_to, depot.id, bin_ids)
    result['blockage_reported'] = {'from': blocked_from, 'to': blocked_to}
    return jsonify(result)

# --- LOG COLLECTION STATUS ---
@api_bp.route('/log', methods=['POST'])
def log_collection():
    data = request.json
    log = CollectionLog(
        node_id=data['node_id'],
        driver_id=data['driver_id'],
        status=data['status'],
        date=date.today()
    )
    db.session.add(log)
    db.session.commit()
    return jsonify({'message': 'logged'}), 201

# --- GET COLLECTION LOGS ---
@api_bp.route('/logs', methods=['GET'])
def get_logs():
    today = request.args.get('date', date.today())
    logs = CollectionLog.query.filter_by(date=today).all()
    result = []
    for log in logs:
        result.append({
            'id': log.id,
            'node_id': log.node_id,
            'driver_id': log.driver_id,
            'status': log.status,
            'collected_at': log.collected_at.isoformat() if log.collected_at else None,
            'date': log.date.isoformat() if log.date else None
        })
    return jsonify(result)

# --- STATS ---
@api_bp.route('/stats', methods=['GET'])
def get_stats():
    today_logs = CollectionLog.query.filter_by(date=date.today()).all()
    total = len(today_logs)
    collected = len([l for l in today_logs if l.status == 'collected'])
    return jsonify({
        'total_bins': total,
        'collected': collected,
        'completion_pct': round((collected / total * 100) if total else 0, 1)
    })
