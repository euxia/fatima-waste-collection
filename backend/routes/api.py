from flask import Blueprint, jsonify, request
from extensions import db
from models import Node, Edge, CollectionLog, User
from dijkstra import build_graph, get_full_route, block_road_and_reroute
from datetime import date

api_bp = Blueprint('api', __name__)

# --- GET ALL NODES ---
@api_bp.route('/nodes', methods=['GET'])
def get_nodes():
    nodes = Node.query.filter_by(is_active=True).all()
    return jsonify([n.to_dict() for n in nodes])

# --- ADD A NODE ---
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

# --- DELETE NODE ---
@api_bp.route('/nodes/<int:node_id>', methods=['DELETE'])
def delete_node(node_id):
    node = Node.query.get_or_404(node_id)
    node.is_active = False  # Soft delete
    db.session.commit()
    return jsonify({'message': 'deleted'})

# --- ADD EDGE (road segment) ---
@api_bp.route('/edges', methods=['POST'])
def add_edge():
    data = request.json
    edge = Edge(
        from_node=data['from_node'],
        to_node=data['to_node'],
        distance_m=data['distance_m']
    )
    db.session.add(edge)
    db.session.commit()
    return jsonify({'message': 'edge added'}), 201

# --- OPTIMIZE ROUTE (main endpoint) ---
@api_bp.route('/optimize', methods=['POST'])
def optimize():
    nodes = Node.query.filter_by(is_active=True).all()
    edges = Edge.query.filter_by(is_blocked=False).all()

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