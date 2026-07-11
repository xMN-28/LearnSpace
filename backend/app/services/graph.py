from collections import deque

class GraphValidationError(ValueError): pass
def validate_graph(nodes:list[dict],edges:list[dict])->None:
    ids={n["client_id"] for n in nodes}
    if not 3<=len(nodes)<=150: raise GraphValidationError("Roadmap size must be between 3 and 150 nodes")
    if len(ids)!=len(nodes): raise GraphValidationError("Duplicate node identifiers")
    incoming={node_id:0 for node_id in ids}; outgoing={node_id:[] for node_id in ids}
    for edge in edges:
        source,target=edge["source"],edge["target"]
        if source not in ids or target not in ids: raise GraphValidationError("Edge references an unknown node")
        if source==target: raise GraphValidationError("Self-referencing prerequisite")
        outgoing[source].append(target); incoming[target]+=1
    connected={edge["source"] for edge in edges}|{edge["target"] for edge in edges}
    if connected!=ids:raise GraphValidationError("Roadmap contains an orphan node")
    queue=deque(node_id for node_id,count in incoming.items() if count==0); visited=0
    while queue:
        node=queue.popleft(); visited+=1
        for target in outgoing[node]:
            incoming[target]-=1
            if incoming[target]==0: queue.append(target)
    if visited!=len(nodes): raise GraphValidationError("Roadmap contains a prerequisite cycle")

def graph_diff(before:dict,after:dict)->dict:
    old={n["id"]:n for n in before.get("nodes",[])}; new={n["id"]:n for n in after.get("nodes",[])}
    added=[new[k] for k in new.keys()-old.keys()];removed=[old[k] for k in old.keys()-new.keys()];changed=[{"before":old[k],"after":new[k]} for k in old.keys()&new.keys() if old[k]!=new[k]]
    return {"added":added,"removed":removed,"changed":changed,"added_nodes":added,"removed_nodes":removed,"changed_nodes":changed}

def layered_layout(nodes:list[dict],edges:list[dict])->dict[str,tuple[float,float]]:
    ids=[str(n.get("client_id") or n.get("id")) for n in nodes];incoming={node_id:[] for node_id in ids};outgoing={node_id:[] for node_id in ids}
    for edge in edges:
        source=str(edge.get("source") or edge.get("source_id"));target=str(edge.get("target") or edge.get("target_id"))
        if source in outgoing and target in incoming:outgoing[source].append(target);incoming[target].append(source)
    layer={node_id:0 for node_id in ids};queue=[node_id for node_id in ids if not incoming[node_id]];seen=set()
    while queue:
        current=queue.pop(0);seen.add(current)
        for target in outgoing[current]:
            layer[target]=max(layer[target],layer[current]+1)
            if all(parent in seen for parent in incoming[target]) and target not in queue:queue.append(target)
    grouped={}
    for node_id in ids:grouped.setdefault(layer[node_id],[]).append(node_id)
    positions={}
    for depth,members in grouped.items():
        total=(len(members)-1)*240
        for index,node_id in enumerate(members):positions[node_id]=(depth*410.0,index*240.0-total/2)
    def reaches(start:str,goal:str,skip:tuple[str,str]|None=None)->bool:
        pending=[start];visited=set()
        while pending:
            current=pending.pop()
            if current==goal:return True
            if current in visited:continue
            visited.add(current)
            pending.extend(target for target in outgoing[current] if skip!=(current,target))
        return False
    shortcut_index=0
    for source in ids:
        for target in outgoing[source]:
            if layer[target]-layer[source]<2:continue
            alternate=[node_id for node_id in ids if layer[source]<layer[node_id]<layer[target] and reaches(source,node_id,(source,target)) and reaches(node_id,target,(source,target))]
            if not alternate:continue
            lane=-280.0 if shortcut_index%2==0 else 280.0
            for node_id in alternate:
                x,y=positions[node_id];positions[node_id]=(x,y+lane)
            shortcut_index+=1
    return positions
