import pytest
from app.services.graph import validate_graph,graph_diff,layered_layout
from app.services.intelligence import progress,next_step,tutorial_hell
from app.core.security import hash_password,verify_password

def test_graph_rejects_cycle():
    nodes=[{"client_id":x} for x in "abc"]
    with pytest.raises(ValueError):validate_graph(nodes,[{"source":"a","target":"b"},{"source":"b","target":"c"},{"source":"c","target":"a"}])
def test_graph_rejects_orphan():
    with pytest.raises(ValueError):validate_graph([{"client_id":x} for x in "abc"],[{"source":"a","target":"b"}])
def test_progress_and_next_step_are_deterministic():
    nodes=[{"id":"a","status":"completed","kind":"topic"},{"id":"b","status":"not_started","kind":"topic","confidence":20},{"id":"c","status":"not_started","kind":"project","confidence":0}]
    edges=[{"source_id":"a","target_id":"b"},{"source_id":"b","target_id":"c"}]
    assert progress(nodes)["overall"]==33
    assert next_step(nodes,edges)["id"]=="b"
def test_tutorial_hell_explains_signals():assert tutorial_hell(12,2,0,0)["level"]=="high"
def test_password_hashing():
    hashed=hash_password("correct horse battery staple");assert hashed!="correct horse battery staple";assert verify_password("correct horse battery staple",hashed)
def test_version_diff():
    old={"nodes":[{"id":"a","title":"A"}],"edges":[]};new={"nodes":[{"id":"a","title":"Changed"},{"id":"b","title":"B"}],"edges":[]}
    result=graph_diff(old,new);assert len(result["added_nodes"])==1;assert len(result["changed_nodes"])==1

def test_layered_layout_uses_real_pixel_spacing():
    nodes=[{"client_id":x} for x in "abcd"];edges=[{"source":"a","target":"b"},{"source":"a","target":"c"},{"source":"b","target":"d"},{"source":"c","target":"d"}]
    layout=layered_layout(nodes,edges)
    assert layout["b"][0]-layout["a"][0]>=300
    assert abs(layout["b"][1]-layout["c"][1])>=180
    assert layout["d"][0]>layout["b"][0]

def test_shortcut_edge_creates_a_separate_alternate_lane():
    nodes=[{"client_id":x} for x in ["milestone","assessment","topic","project"]]
    edges=[{"source":"milestone","target":"project"},{"source":"milestone","target":"assessment"},{"source":"assessment","target":"topic"},{"source":"topic","target":"project"}]
    layout=layered_layout(nodes,edges)
    assert layout["milestone"][1]==layout["project"][1]==0
    assert layout["assessment"][1]==layout["topic"][1]<0
