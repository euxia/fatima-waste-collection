from flask import Blueprint, jsonify, request, session
from extensions import db
from models import Node, Edge, CollectionLog, User
from functools import wraps

admin_bp = Blueprint('admin', __name__)

# Admin-only decorator
def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if session.get('role') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return decorated

# --- GET ALL DRIVERS ---
@admin_bp.route('/drivers', methods=['GET'])
@admin_required
def get_drivers():
    drivers = User.query.filter_by(role='driver').all()
    return jsonify([{
        'id': d.id,
        'username': d.username,
        'role': d.role
    } for d in drivers])

# --- GET DRIVER COLLECTION HISTORY ---
@admin_bp.route('/drivers/<int:driver_id>/history', methods=['GET'])
@admin_required
def get_driver_history(driver_id):
    logs = CollectionLog.query.filter_by(driver_id=driver_id).order_by(CollectionLog.collected_at.desc()).all()
    return jsonify([{
        'id': l.id,
        'node_id': l.node_id,
        'status': l.status,
        'collected_at': l.collected_at.isoformat() if l.collected_at else None,
        'date': l.date.isoformat() if l.date else None
    } for l in logs])

# --- GET PERFORMANCE METRICS ---
@admin_bp.route('/metrics', methods=['GET'])
@admin_required
def get_metrics():
    all_logs = CollectionLog.query.all()
    total_collections = len(all_logs)
    successful = len([l for l in all_logs if l.status == 'collected'])
    missed = len([l for l in all_logs if l.status == 'missed'])
    
    # Route efficiency (if routes are stored)
    all_nodes = Node.query.filter_by(is_active=True).all()
    total_bins = len([n for n in all_nodes if n.node_type == 'bin'])
    
    return jsonify({
        'total_collections': total_collections,
        'successful': successful,
        'missed': missed,
        'success_rate': round((successful / total_collections * 100) if total_collections else 0, 1),
        'total_bins': total_bins,
        'average_per_route': round(total_collections / 1 if total_collections else 0, 1)  # Can be enhanced
    })

# --- BULK PIN BINS FROM JSON ---
@admin_bp.route('/bins/bulk', methods=['POST'])
@admin_required
def bulk_pin_bins():
    """Add multiple bins from coordinates array"""
    data = request.json
    bins_data = data.get('bins', [])
    
    results = []
    for bin_info in bins_data:
        node = Node(
            name=bin_info.get('name', f"Bin_{bin_info.get('lat')}_{bin_info.get('lng')}"),
            latitude=bin_info['lat'],
            longitude=bin_info['lng'],
            node_type='bin'
        )
        db.session.add(node)
        db.session.commit()
        results.append(node.to_dict())
    
    return jsonify({'message': f'{len(results)} bins added', 'bins': results}), 201

# --- GET ROAD NETWORK HEALTH ---
@admin_bp.route('/roads/health', methods=['GET'])
@admin_required
def get_roads_health():
    edges = Edge.query.all()
    total = len(edges)
    blocked = len([e for e in edges if e.is_blocked])
    
    return jsonify({
        'total_roads': total,
        'blocked_roads': blocked,
        'active_roads': total - blocked,
        'efficiency': round(((total - blocked) / total * 100) if total else 0, 1)
    })

# --- EXPORT DAILY REPORT ---
@admin_bp.route('/reports/daily', methods=['GET'])
@admin_required
def daily_report():
    from datetime import date as date_class
    today = request.args.get('date', date_class.today())
    
    logs = CollectionLog.query.filter_by(date=today).all()
    nodes = Node.query.filter_by(is_active=True).all()
    edges = Edge.query.all()
    
    total_bins = len([n for n in nodes if n.node_type == 'bin'])
    collected = len([l for l in logs if l.status == 'collected'])
    
    return jsonify({
        'date': today.isoformat() if hasattr(today, 'isoformat') else str(today),
        'total_bins': total_bins,
        'collected': collected,
        'missed': len([l for l in logs if l.status == 'missed']),
        'completion_pct': round((collected / total_bins * 100) if total_bins else 0, 1),
        'total_roads': len(edges),
        'blocked_roads': len([e for e in edges if e.is_blocked]),
        'collections': [{
            'node_id': l.node_id,
            'driver_id': l.driver_id,
            'status': l.status,
            'time': l.collected_at.isoformat() if l.collected_at else None
        } for l in logs]
    })
