from datetime import datetime, timezone
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import current_user
from app.db import SessionLocal,get_session
from app.models import Activity, Assessment,DiagnosticEvent, Note, Project, Resource,ResourceDiscoveryJob,ResourceFeedback,Roadmap, RoadmapNode, ScheduledWork, Task, User
from app.schemas import NoteIn, NoteOut, ProjectIn, ProjectOut, ResourceFeedbackIn,ResourceIn, ResourceJobOut,ResourceOut, TaskIn, TaskOut
from app.providers.resources import DiscoveryError,ResourceDiscovery
from app.services.intelligence import next_step,progress,tutorial_hell

router=APIRouter(tags=["learning"])

async def user_item(db,model,item_id,user):
    item=await db.scalar(select(model).where(model.id==item_id,model.user_id==user.id))
    if not item: raise HTTPException(404,"Item not found")
    return item

@router.get("/tasks",response_model=list[TaskOut])
async def tasks(status:str|None=None,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    q=select(Task).where(Task.user_id==user.id)
    if status:q=q.where(Task.status==status)
    return list((await db.scalars(q.order_by(Task.due_at.asc().nullslast()))).all())
@router.post("/tasks",response_model=TaskOut,status_code=201)
async def task_create(body:TaskIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=Task(user_id=user.id,**body.model_dump());db.add(item);await db.commit();await db.refresh(item);return item
@router.patch("/tasks/{item_id}",response_model=TaskOut)
async def task_update(item_id:str,body:dict,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await user_item(db,Task,item_id,user)
    for k,v in body.items():
        if k in {"title","description","task_type","status","priority","due_at","estimated_minutes"}:setattr(item,k,v)
    await db.commit();return item
@router.delete("/tasks/{item_id}",status_code=204)
async def task_delete(item_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):await db.delete(await user_item(db,Task,item_id,user));await db.commit()

@router.get("/notes",response_model=list[NoteOut])
async def notes(node_id:str|None=None,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    q=select(Note).where(Note.user_id==user.id)
    if node_id:q=q.where(Note.node_id==node_id)
    return list((await db.scalars(q.order_by(Note.updated_at.desc()))).all())
@router.post("/notes",response_model=NoteOut,status_code=201)
async def note_create(body:NoteIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=Note(user_id=user.id,**body.model_dump(exclude={"revision"}));db.add(item);await db.commit();await db.refresh(item);return item
@router.put("/notes/{item_id}",response_model=NoteOut)
async def note_save(item_id:str,body:NoteIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await user_item(db,Note,item_id,user)
    if body.revision!=item.revision:raise HTTPException(409,"This note changed in another session")
    item.title=body.title;item.content=body.content;item.revision+=1;await db.commit();return item
@router.delete("/notes/{item_id}",status_code=204)
async def note_delete(item_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):await db.delete(await user_item(db,Note,item_id,user));await db.commit()

@router.get("/resources",response_model=list[ResourceOut])
async def resources(node_id:str|None=None,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    q=select(Resource).where(Resource.user_id==user.id)
    if node_id:q=q.where(Resource.node_id==node_id)
    return list((await db.scalars(q.order_by(Resource.score.desc()))).all())
@router.post("/resources",response_model=ResourceOut,status_code=201)
async def resource_create(body:ResourceIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=Resource(user_id=user.id,**body.model_dump());db.add(item);await db.commit();await db.refresh(item);return item
@router.patch("/resources/{item_id}",response_model=ResourceOut)
async def resource_update(item_id:str,body:dict,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await user_item(db,Resource,item_id,user)
    for k,v in body.items():
        if k in {"status","title","url","fallback_reason"}:setattr(item,k,v)
    await db.commit();return item
@router.delete("/resources/{item_id}",status_code=204)
async def resource_delete(item_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):await db.delete(await user_item(db,Resource,item_id,user));await db.commit()

async def discover_node_resources(job_id:str):
    async with SessionLocal() as db:
        job=await db.get(ResourceDiscoveryJob,job_id)
        if not job:return
        try:
            job.status="running";job.progress=15;job.stage="Searching YouTube";await db.commit()
            node=await db.get(RoadmapNode,job.node_id);roadmap=await db.get(Roadmap,node.roadmap_id)
            feedback=list((await db.scalars(select(ResourceFeedback.reason).join(Resource).where(ResourceFeedback.user_id==job.user_id,Resource.node_id==node.id).order_by(ResourceFeedback.created_at.desc()).limit(5))).all())
            results=await ResourceDiscovery().discover(node.title,node.objectives,"beginner",roadmap.goal,feedback)
            job.progress=80;job.stage="Saving recommendations";await db.commit()
            old=list((await db.scalars(select(Resource).where(Resource.user_id==job.user_id,Resource.node_id==node.id,Resource.provider.in_(["youtube","documentation"]),Resource.status.notin_(["completed","watched"])))).all())
            for item in old:await db.delete(item)
            for item in results:db.add(Resource(user_id=job.user_id,node_id=node.id,**item))
            job.status="completed";job.progress=100;job.stage="Ready";await db.commit()
        except DiscoveryError as exc:
            await db.rollback();job=await db.get(ResourceDiscoveryJob,job_id);job.status="failed";job.error_code=str(exc);job.error_message="YouTube search is temporarily unavailable. Try again shortly.";await db.commit()
        except Exception:
            await db.rollback();job=await db.get(ResourceDiscoveryJob,job_id);job.status="failed";job.error_code="RESOURCE_DISCOVERY_FAILED";job.error_message="Could not refresh recommendations. Existing resources were preserved.";await db.commit()

@router.post("/nodes/{node_id}/resource-discovery",response_model=ResourceJobOut,status_code=202)
async def resource_discovery(node_id:str,tasks:BackgroundTasks,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    node=await db.scalar(select(RoadmapNode).join(Roadmap).where(RoadmapNode.id==node_id,Roadmap.user_id==user.id))
    if not node:raise HTTPException(404,"Node not found")
    active=await db.scalar(select(ResourceDiscoveryJob).where(ResourceDiscoveryJob.node_id==node_id,ResourceDiscoveryJob.user_id==user.id,ResourceDiscoveryJob.status.in_(["queued","running"])))
    if active:return active
    job=ResourceDiscoveryJob(user_id=user.id,node_id=node_id);db.add(job);await db.commit();await db.refresh(job);tasks.add_task(discover_node_resources,job.id);return job

@router.get("/resource-discovery/{job_id}",response_model=ResourceJobOut)
async def resource_job(job_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    job=await db.scalar(select(ResourceDiscoveryJob).where(ResourceDiscoveryJob.id==job_id,ResourceDiscoveryJob.user_id==user.id))
    if not job:raise HTTPException(404,"Discovery job not found")
    return job

@router.post("/resources/{item_id}/feedback",status_code=201)
async def resource_feedback(item_id:str,body:ResourceFeedbackIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await user_item(db,Resource,item_id,user);feedback=await db.scalar(select(ResourceFeedback).where(ResourceFeedback.resource_id==item.id,ResourceFeedback.user_id==user.id))
    if feedback:feedback.reason=body.reason
    else:db.add(ResourceFeedback(user_id=user.id,resource_id=item.id,reason=body.reason))
    if body.reason=="already_watched":item.status="watched"
    elif body.reason=="helpful":item.status="saved"
    else:item.status="rejected"
    await db.commit();return {"status":item.status,"reason":body.reason}

@router.get("/projects",response_model=list[ProjectOut])
async def projects(user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):return list((await db.scalars(select(Project).where(Project.user_id==user.id))).all())
@router.post("/projects",response_model=ProjectOut,status_code=201)
async def project_create(body:ProjectIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=Project(user_id=user.id,**body.model_dump());db.add(item);await db.commit();await db.refresh(item);return item
@router.patch("/projects/{item_id}",response_model=ProjectOut)
async def project_update(item_id:str,body:dict,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await user_item(db,Project,item_id,user)
    for k,v in body.items():
        if k in {"title","description","status","repository_url","progress","requirements","milestones"}:setattr(item,k,v)
    await db.commit();return item
@router.delete("/projects/{item_id}",status_code=204)
async def project_delete(item_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):await db.delete(await user_item(db,Project,item_id,user));await db.commit()

@router.post("/assessments",status_code=201)
async def assessment_create(body:dict,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=Assessment(user_id=user.id,node_id=body["node_id"],title=body["title"],kind=body.get("kind","reflection"),prompt=body.get("prompt",{}));db.add(item);await db.commit();await db.refresh(item);return {"id":item.id}
@router.post("/assessments/{item_id}/attempts")
async def assessment_attempt(item_id:str,body:dict,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await user_item(db,Assessment,item_id,user);item.attempts=[*item.attempts,{**body,"submitted_at":datetime.now(timezone.utc).isoformat()}];await db.commit();return {"attempts":item.attempts}

@router.get("/dashboard")
async def dashboard(user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    roadmaps=list((await db.scalars(select(Roadmap).where(Roadmap.user_id==user.id,Roadmap.archived==False))).all())
    nodes=list((await db.scalars(select(RoadmapNode).join(Roadmap).where(Roadmap.user_id==user.id))).all())
    tasks=list((await db.scalars(select(Task).where(Task.user_id==user.id,Task.status!="done").order_by(Task.due_at.asc().nullslast()).limit(8))).all())
    projects=list((await db.scalars(select(Project).where(Project.user_id==user.id,Project.status!="completed").limit(6))).all())
    completed=sum(1 for n in nodes if n.status.value=="completed")
    return {"empty":not roadmaps,"counts":{"roadmaps":len(roadmaps),"nodes":len(nodes),"completed_nodes":completed,"tasks":len(tasks),"projects":len(projects)},"progress":round(completed/len(nodes)*100) if nodes else 0,"roadmaps":[{"id":r.id,"title":r.title,"updated_at":r.updated_at} for r in roadmaps[:6]],"tasks":[{"id":t.id,"title":t.title,"due_at":t.due_at,"status":t.status} for t in tasks],"projects":[{"id":p.id,"title":p.title,"progress":p.progress} for p in projects]}

@router.get("/search")
async def search(q:str=Query(min_length=2),limit:int=Query(20,le=50),user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    pattern=f"%{q}%";results=[]
    for model,kind,fields in [(Roadmap,"roadmap",[Roadmap.title,Roadmap.description]),(Task,"task",[Task.title,Task.description]),(Project,"project",[Project.title,Project.description]),(Resource,"resource",[Resource.title,Resource.url]),(Note,"note",[Note.title])]:
        rows=(await db.scalars(select(model).where(model.user_id==user.id,or_(*[f.ilike(pattern) for f in fields])).limit(limit))).all()
        results.extend({"id":x.id,"type":kind,"title":getattr(x,"title",kind)} for x in rows)
    node_rows=(await db.scalars(select(RoadmapNode).join(Roadmap).where(Roadmap.user_id==user.id,or_(RoadmapNode.title.ilike(pattern),RoadmapNode.description.ilike(pattern))).limit(limit))).all()
    results.extend({"id":x.id,"type":"node","title":x.title,"roadmap_id":x.roadmap_id} for x in node_rows)
    return {"items":results[:limit],"next_cursor":None}

@router.get("/activity")
async def activity(limit:int=Query(30,le=100),user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    rows=(await db.scalars(select(Activity).where(Activity.user_id==user.id).order_by(Activity.created_at.desc()).limit(limit))).all();return rows

@router.get("/diagnostics")
async def diagnostics(limit:int=Query(50,le=200),user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    rows=(await db.scalars(select(DiagnosticEvent).where(DiagnosticEvent.user_id==user.id).order_by(DiagnosticEvent.created_at.desc()).limit(limit))).all()
    return [{"id":x.id,"level":x.level,"category":x.category,"code":x.code,"message":x.message,"details":x.details,"created_at":x.created_at} for x in rows]

@router.get("/roadmaps/{roadmap_id}/progress")
async def roadmap_progress(roadmap_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    roadmap=await db.scalar(select(Roadmap).where(Roadmap.id==roadmap_id,Roadmap.user_id==user.id));
    if not roadmap:raise HTTPException(404,"Roadmap not found")
    rows=(await db.scalars(select(RoadmapNode).where(RoadmapNode.roadmap_id==roadmap_id))).all();return progress([{"status":n.status.value,"kind":n.kind.value} for n in rows])

@router.get("/recommendations/next-step")
async def smart_next(roadmap_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    from app.models import RoadmapEdge
    roadmap=await db.scalar(select(Roadmap).where(Roadmap.id==roadmap_id,Roadmap.user_id==user.id));
    if not roadmap:raise HTTPException(404,"Roadmap not found")
    nodes=(await db.scalars(select(RoadmapNode).where(RoadmapNode.roadmap_id==roadmap_id))).all();edges=(await db.scalars(select(RoadmapEdge).where(RoadmapEdge.roadmap_id==roadmap_id))).all()
    item=next_step([{"id":n.id,"title":n.title,"status":n.status.value,"kind":n.kind.value,"optional":n.optional,"confidence":n.confidence} for n in nodes],[{"source_id":e.source_id,"target_id":e.target_id} for e in edges]);return {"node":item,"reason":"All prerequisites are complete and this is the strongest eligible practical next step." if item else "No eligible next step is available."}
