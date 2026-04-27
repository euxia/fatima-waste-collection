from app import db, login_manager
from flask_login import UserMixin
from datetime import datetime

# --- USER ---
class User(UserMixin, db.Model):
    id       = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    role     = db.Column(db.String(20), default='driver')
    # role: 'admin' or 'driver'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- NODE (collection point or intersection) ---
class Node(db.Model):
    id        = db.Column(db.Integer, primary_key=True)
    name      = db.Column(db.String(100), nullable=False)
    latitude  = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    node_type = db.Column(db.String(20), default='bin')
    # node_type: 'depot', 'bin', 'intersection'
    is_active = db.Column(db.Boolean, default=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'lat': self.latitude,
            'lng': self.longitude,
            'type': self.node_type,
            'active': self.is_active
        }

# --- EDGE (road segment between two nodes) ---
class Edge(db.Model):
    id          = db.Column(db.Integer, primary_key=True)
    from_node   = db.Column(db.Integer, db.ForeignKey('node.id'), nullable=False)
    to_node     = db.Column(db.Integer, db.ForeignKey('node.id'), nullable=False)
    distance_m  = db.Column(db.Float, nullable=False)
    is_blocked  = db.Column(db.Boolean, default=False)

# --- COLLECTION LOG ---
class CollectionLog(db.Model):
    id         = db.Column(db.Integer, primary_key=True)
    node_id    = db.Column(db.Integer, db.ForeignKey('node.id'), nullable=False)
    driver_id  = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    status     = db.Column(db.String(20), default='pending')
    # status: 'pending', 'collected', 'missed'
    collected_at = db.Column(db.DateTime, default=datetime.utcnow)
    date       = db.Column(db.Date, default=datetime.utcnow)