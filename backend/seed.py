import json
from extensions import db
from app import create_app
from models import Node, Edge

app = create_app()

with app.app_context():
    with open('data/fatima_nodes.json') as f:
        data = json.load(f)

    # Add nodes
    node_map = {}
    for n in data['nodes']:
        node = Node(name=n['name'], latitude=n['lat'], longitude=n['lng'], node_type=n['type'])
        db.session.add(node)
        db.session.flush()
        node_map[n['name']] = node.id

    # Add edges if they exist
    if 'edges' in data:
        for e in data['edges']:
            from_id = node_map[e['from']]
            to_id   = node_map[e['to']]
            db.session.add(Edge(from_node=from_id, to_node=to_id, distance_m=e['distance_m']))
            db.session.add(Edge(from_node=to_id, to_node=from_id, distance_m=e['distance_m']))

    db.session.commit()
    print(f"Seeded {len(data['nodes'])} nodes.")

# Run with: python seed.py