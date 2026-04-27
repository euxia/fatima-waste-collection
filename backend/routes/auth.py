from flask import Blueprint, jsonify, request, session
from app import db, bcrypt
from models import User

auth_bp = Blueprint('auth', __name__)

# --- REGISTER (Admin only, run once) ---
@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.json
    existing = User.query.filter_by(username=data['username']).first()
    if existing:
        return jsonify({'error': 'Username taken'}), 409

    hashed_pw = bcrypt.generate_password_hash(data['password']).decode('utf-8')
    user = User(
        username=data['username'],
        password=hashed_pw,
        role=data.get('role', 'driver')
    )
    db.session.add(user)
    db.session.commit()
    return jsonify({'message': 'User created', 'id': user.id}), 201

# --- LOGIN ---
@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data['username']).first()

    if not user or not bcrypt.check_password_hash(user.password, data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401

    session['user_id'] = user.id
    session['role'] = user.role
    return jsonify({
        'message': 'Login successful',
        'user_id': user.id,
        'role': user.role,
        'username': user.username
    })

# --- LOGOUT ---
@auth_bp.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out'})

# --- CHECK SESSION ---
@auth_bp.route('/me', methods=['GET'])
def me():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not logged in'}), 401
    user = User.query.get(user_id)
    return jsonify({'user_id': user.id, 'role': user.role, 'username': user.username})