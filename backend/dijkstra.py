import networkx as nx
from geopy.distance import geodesic

def build_graph(nodes, edges):
    """
    Build a weighted directed graph from DB records.
    Respects blocked roads by excluding them from the graph.
    nodes: list of Node model objects
    edges: list of Edge model objects
    """
    G = nx.DiGraph()

    for node in nodes:
        G.add_node(node.id, lat=node.latitude, lng=node.longitude, name=node.name, type=node.node_type)

    # Add edges, excluding blocked roads
    for edge in edges:
        if not edge.is_blocked:
            G.add_edge(edge.from_node, edge.to_node, weight=edge.distance_m, edge_id=edge.id)
            # Add reverse edge for bidirectional routing (unless specified as one-way)
            G.add_edge(edge.to_node, edge.from_node, weight=edge.distance_m, edge_id=edge.id)

    return G


def nearest_neighbor_order(G, depot_id, bin_ids):
    """
    Nearest Neighbor Heuristic (Greedy):
    Start at depot, repeatedly visit closest unvisited bin.
    Returns ordered list of bin IDs.
    """
    current = depot_id
    unvisited = set(bin_ids)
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
            except (nx.NetworkXNoPath, nx.NetworkXError):
                continue

        if closest is None:
            # Unreachable bins remain (road blockage isolation)
            ordered.extend(sorted(unvisited))  # Add in order as fallback
            break

        ordered.append(closest)
        current = closest
        unvisited.remove(closest)

    return ordered


def get_full_route(G, depot_id, bin_ids):
    """
    Build full coordinate route with path details:
    depot → bin1 → bin2 → ... → binN → depot
    Returns dict with route coordinates, stop sequence, and metrics.
    """
    ordered_bins = nearest_neighbor_order(G, depot_id, bin_ids)
    full_path = []
    total_distance = 0
    stops_sequence = [depot_id] + ordered_bins + [depot_id]
    segment_details = []

    for i in range(len(stops_sequence) - 1):
        source = stops_sequence[i]
        target = stops_sequence[i + 1]
        try:
            path = nx.dijkstra_path(G, source, target, weight='weight')
            dist = nx.dijkstra_path_length(G, source, target, weight='weight')
            total_distance += dist

            # Store segment info
            segment_details.append({
                'from': source,
                'to': target,
                'distance_m': round(dist, 2),
                'waypoints': len(path) - 1
            })

            # Convert path node IDs to coordinates
            segment_coords = []
            for node_id in path:
                node_data = G.nodes[node_id]
                coord = {
                    'lat': node_data['lat'],
                    'lng': node_data['lng'],
                    'node_id': node_id,
                    'name': node_data.get('name', ''),
                    'type': node_data.get('type', 'intersection')
                }
                full_path.append(coord)
                segment_coords.append(coord)
                
        except (nx.NetworkXNoPath, nx.NetworkXError):
            # Handle unreachable nodes
            segment_details.append({
                'from': source,
                'to': target,
                'distance_m': 0,
                'error': 'No path found (road blockage?)'
            })
            continue

    return {
        'route': full_path,
        'ordered_bins': ordered_bins,
        'total_distance_m': round(total_distance, 2),
        'total_distance_km': round(total_distance / 1000, 2),
        'total_stops': len(ordered_bins),
        'segments': segment_details,
        'estimated_time_hours': round(total_distance / 1000 / 30, 2)  # Assume 30 km/h average
    }


def block_road_and_reroute(G, from_node, to_node, depot_id, bin_ids):
    """
    Dynamically reroute when driver reports road blockage.
    Temporarily removes edge and recalculates optimal route.
    """
    # Remove blocked edge(s)
    if G.has_edge(from_node, to_node):
        G.remove_edge(from_node, to_node)
    if G.has_edge(to_node, from_node):
        G.remove_edge(to_node, from_node)
    
    return get_full_route(G, depot_id, bin_ids)


def validate_route_feasibility(G, depot_id, bin_ids):
    """
    Check if all bins are reachable from depot with current road network.
    Returns feasibility status and list of isolated bins.
    """
    isolated = []
    
    for bin_id in bin_ids:
        try:
            nx.dijkstra_path_length(G, depot_id, bin_id, weight='weight')
        except (nx.NetworkXNoPath, nx.NetworkXError):
            isolated.append(bin_id)
    
    return {
        'is_feasible': len(isolated) == 0,
        'reachable_bins': len(bin_ids) - len(isolated),
        'total_bins': len(bin_ids),
        'isolated_bins': isolated
    }
