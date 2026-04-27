import networkx as nx
from geopy.distance import geodesic

def build_graph(nodes, edges):
    """
    Build a weighted directed graph from DB records.
    nodes: list of Node model objects
    edges: list of Edge model objects
    """
    G = nx.DiGraph()

    for node in nodes:
        G.add_node(node.id, lat=node.latitude, lng=node.longitude, name=node.name)

    for edge in edges:
        if not edge.is_blocked:
            G.add_edge(edge.from_node, edge.to_node, weight=edge.distance_m)

    return G


def nearest_neighbor_order(G, depot_id, bin_ids):
    """
    Nearest Neighbor Heuristic:
    Sort bins by greedy closest-next order starting from depot.
    Returns ordered list of bin IDs.
    """
    current = depot_id
    unvisited = list(bin_ids)
    ordered = []

    while unvisited:
        closest = None
        min_dist = float('inf')

        for bin_id in unvisited:
            try:
                dist = nx.dijkstra_path_length(G, current, bin_id, weight='weight')
                if dist < min_dist:
                    min_dist = dist
                    closest = bin_id
            except nx.NetworkXNoPath:
                continue

        if closest is None:
            break  # No reachable bins left

        ordered.append(closest)
        current = closest
        unvisited.remove(closest)

    return ordered


def get_full_route(G, depot_id, bin_ids):
    """
    Build full coordinate route:
    depot → bin1 → bin2 → ... → binN → depot
    Returns list of {lat, lng, node_id} dicts for Leaflet.
    """
    ordered_bins = nearest_neighbor_order(G, depot_id, bin_ids)
    full_path = []
    total_distance = 0
    stops_sequence = [depot_id] + ordered_bins + [depot_id]

    for i in range(len(stops_sequence) - 1):
        source = stops_sequence[i]
        target = stops_sequence[i + 1]
        try:
            path = nx.dijkstra_path(G, source, target, weight='weight')
            dist = nx.dijkstra_path_length(G, source, target, weight='weight')
            total_distance += dist

            # Convert node IDs to coordinates
            for node_id in path:
                node_data = G.nodes[node_id]
                full_path.append({
                    'lat': node_data['lat'],
                    'lng': node_data['lng'],
                    'node_id': node_id,
                    'name': node_data.get('name', '')
                })
        except nx.NetworkXNoPath:
            continue

    return {
        'route': full_path,
        'ordered_bins': ordered_bins,
        'total_distance_m': round(total_distance, 2),
        'total_stops': len(ordered_bins)
    }


def block_road_and_reroute(G, from_node, to_node, depot_id, bin_ids):
    """
    Dynamically reroute when driver reports road blockage.
    Sets edge weight to infinity and recalculates.
    """
    if G.has_edge(from_node, to_node):
        G[from_node][to_node]['weight'] = float('inf')
    return get_full_route(G, depot_id, bin_ids)