from datetime import datetime,timezone

DONE={"completed","applied"}
def progress(nodes:list[dict])->dict:
    total=len(nodes);completed=sum(1 for n in nodes if str(n.get("status")) in DONE);practical=[n for n in nodes if n.get("kind") in {"project","assessment"}]
    return {"overall":round(100*completed/total) if total else 0,"completed":completed,"total":total,"practical":round(100*sum(1 for n in practical if str(n.get("status")) in DONE)/len(practical)) if practical else 0}
def next_step(nodes:list[dict],edges:list[dict])->dict|None:
    complete={n["id"] for n in nodes if str(n.get("status")) in DONE};prereqs={n["id"]:set() for n in nodes}
    for edge in edges:prereqs.setdefault(edge["target_id"],set()).add(edge["source_id"])
    eligible=[n for n in nodes if n["id"] not in complete and not n.get("optional") and prereqs.get(n["id"],set())<=complete]
    eligible.sort(key=lambda n:(n.get("kind") not in {"project","assessment"},n.get("confidence",0)))
    return eligible[0] if eligible else None
def tutorial_hell(saved:int,completed_resources:int,practice:int,projects:int)->dict:
    consumption=max(0,saved-completed_resources);risk=min(100,consumption*8+max(0,3-practice)*12+max(0,1-projects)*15)
    return {"risk":risk,"level":"high" if risk>=65 else "medium" if risk>=35 else "low","signals":{"uncompleted_resources":consumption,"practice_actions":practice,"project_actions":projects}}
