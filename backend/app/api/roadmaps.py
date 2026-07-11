from fastapi import APIRouter,BackgroundTasks,Depends,HTTPException,Query
from arq import create_pool
from arq.connections import RedisSettings
from sqlalchemy import select,delete
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.db import get_session,SessionLocal
from app.api.deps import current_user
from app.models import User,Roadmap,RoadmapNode,RoadmapEdge,GenerationJob,RoadmapVersion
from app.schemas import RoadmapCreate,RoadmapOut,RoadmapGraph,NodeIn,NodeOut,EdgeIn,EdgeOut,GenerationIn,JobOut
from app.services.graph import validate_graph,graph_diff
from app.core.config import get_settings
from app.services.generation import run_generation

router=APIRouter(tags=["roadmaps"])
async def owned(db:AsyncSession,user:User,roadmap_id:str,graph:bool=False)->Roadmap:
    query=select(Roadmap).where(Roadmap.id==roadmap_id,Roadmap.user_id==user.id)
    if graph:query=query.options(selectinload(Roadmap.nodes),selectinload(Roadmap.edges))
    roadmap=await db.scalar(query)
    if not roadmap:raise HTTPException(404,"Roadmap not found")
    return roadmap

@router.get("/roadmaps",response_model=list[RoadmapOut])
async def list_roadmaps(user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):return list((await db.scalars(select(Roadmap).where(Roadmap.user_id==user.id,Roadmap.archived==False).order_by(Roadmap.updated_at.desc()))).all())
@router.post("/roadmaps",response_model=RoadmapOut,status_code=201)
async def create_roadmap(body:RoadmapCreate,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=Roadmap(user_id=user.id,**body.model_dump());db.add(item);await db.commit();await db.refresh(item);return item
@router.get("/roadmaps/{roadmap_id}",response_model=RoadmapGraph)
async def get_roadmap(roadmap_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):return await owned(db,user,roadmap_id,True)
@router.patch("/roadmaps/{roadmap_id}",response_model=RoadmapOut)
async def rename_roadmap(roadmap_id:str,body:RoadmapCreate,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id);item.title=body.title;item.description=body.description;item.goal=body.goal;item.revision+=1;await db.commit();return item
@router.delete("/roadmaps/{roadmap_id}",status_code=204)
async def remove_roadmap(roadmap_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id);await db.delete(item);await db.commit()
@router.post("/roadmaps/{roadmap_id}/duplicate",response_model=RoadmapGraph,status_code=201)
async def duplicate(roadmap_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    original=await owned(db,user,roadmap_id,True);copy=Roadmap(user_id=user.id,title=f"{original.title} copy",description=original.description,goal=original.goal);db.add(copy);await db.flush();mapping={}
    for node in original.nodes:
        clone=RoadmapNode(roadmap_id=copy.id,title=node.title,description=node.description,kind=node.kind,status=node.status,objectives=node.objectives,optional=node.optional,x=node.x,y=node.y,confidence=node.confidence);db.add(clone);await db.flush();mapping[node.id]=clone.id
    for edge in original.edges:db.add(RoadmapEdge(roadmap_id=copy.id,source_id=mapping[edge.source_id],target_id=mapping[edge.target_id],relation=edge.relation))
    await db.commit();return await owned(db,user,copy.id,True)

@router.post("/roadmaps/{roadmap_id}/nodes",response_model=NodeOut,status_code=201)
async def add_node(roadmap_id:str,body:NodeIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id);node=RoadmapNode(roadmap_id=item.id,**body.model_dump());db.add(node);item.revision+=1;await db.commit();await db.refresh(node);return node
@router.patch("/roadmaps/{roadmap_id}/nodes/{node_id}",response_model=NodeOut)
async def update_node(roadmap_id:str,node_id:str,body:NodeIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id);node=await db.scalar(select(RoadmapNode).where(RoadmapNode.id==node_id,RoadmapNode.roadmap_id==item.id));
    if not node:raise HTTPException(404,"Node not found")
    for key,value in body.model_dump().items():setattr(node,key,value)
    item.revision+=1;await db.commit();return node
@router.post("/roadmaps/{roadmap_id}/nodes/positions")
async def positions(roadmap_id:str,updates:list[dict],revision:int=Query(...),user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id)
    if revision!=item.revision:raise HTTPException(409,"Roadmap was changed in another session")
    for update in updates:
        node=await db.scalar(select(RoadmapNode).where(RoadmapNode.id==update.get("id"),RoadmapNode.roadmap_id==item.id))
        if node:node.x=float(update["x"]);node.y=float(update["y"]);node.position_revision+=1
    await db.commit();return {"revision":item.revision}
@router.delete("/roadmaps/{roadmap_id}/nodes/{node_id}",status_code=204)
async def delete_node(roadmap_id:str,node_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id);node=await db.scalar(select(RoadmapNode).where(RoadmapNode.id==node_id,RoadmapNode.roadmap_id==item.id))
    if not node:raise HTTPException(404,"Node not found")
    await db.execute(delete(RoadmapEdge).where(RoadmapEdge.roadmap_id==item.id,((RoadmapEdge.source_id==node_id)|(RoadmapEdge.target_id==node_id))))
    await db.delete(node);item.revision+=1;await db.commit()
@router.post("/roadmaps/{roadmap_id}/edges",response_model=EdgeOut,status_code=201)
async def add_edge(roadmap_id:str,body:EdgeIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id,True);proposed=[{"client_id":n.id} for n in item.nodes];edges=[{"source":e.source_id,"target":e.target_id} for e in item.edges]+[{"source":body.source_id,"target":body.target_id}];validate_graph(proposed,edges);edge=RoadmapEdge(roadmap_id=item.id,**body.model_dump());db.add(edge);item.revision+=1;await db.commit();await db.refresh(edge);return edge
@router.delete("/roadmaps/{roadmap_id}/edges/{edge_id}",status_code=204)
async def delete_edge(roadmap_id:str,edge_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=await owned(db,user,roadmap_id);edge=await db.scalar(select(RoadmapEdge).where(RoadmapEdge.id==edge_id,RoadmapEdge.roadmap_id==item.id))
    if not edge:raise HTTPException(404,"Connection not found")
    await db.delete(edge);item.revision+=1;await db.commit()

@router.post("/generation-jobs",response_model=JobOut,status_code=202)
async def generate(body:GenerationIn,tasks:BackgroundTasks,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    job=GenerationJob(user_id=user.id,goal=body.goal,preferences=body.model_dump(exclude={"goal"}));db.add(job);await db.commit();await db.refresh(job)
    if get_settings().inline_jobs:
        async def execute_inline():
            async with SessionLocal() as worker_db:await run_generation(job.id,worker_db)
        tasks.add_task(execute_inline);return job
    try:
        redis=await create_pool(RedisSettings.from_dsn(get_settings().redis_url));await redis.enqueue_job("generate_roadmap",job.id);await redis.close()
    except Exception as exc:
        job.status="failed";job.error_code="QUEUE_UNAVAILABLE";job.error_message="Roadmap generation is temporarily unavailable because the job service is offline.";await db.commit();raise HTTPException(503,job.error_message) from exc
    return job
@router.get("/generation-jobs/{job_id}",response_model=JobOut)
async def job_status(job_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    job=await db.scalar(select(GenerationJob).where(GenerationJob.id==job_id,GenerationJob.user_id==user.id));
    if not job:raise HTTPException(404,"Generation job not found")
    return job

@router.get("/roadmaps/{roadmap_id}/versions")
async def versions(roadmap_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    await owned(db,user,roadmap_id);return list((await db.scalars(select(RoadmapVersion).where(RoadmapVersion.roadmap_id==roadmap_id,RoadmapVersion.user_id==user.id).order_by(RoadmapVersion.revision.desc()))).all())
@router.get("/roadmaps/{roadmap_id}/versions/{left_id}/compare/{right_id}")
async def compare(roadmap_id:str,left_id:str,right_id:str,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    await owned(db,user,roadmap_id);left=await db.get(RoadmapVersion,left_id);right=await db.get(RoadmapVersion,right_id)
    if not left or not right or left.user_id!=user.id or right.user_id!=user.id:raise HTTPException(404,"Version not found")
    return graph_diff(left.snapshot,right.snapshot)
