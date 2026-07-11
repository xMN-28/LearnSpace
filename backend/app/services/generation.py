from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import DiagnosticEvent,GenerationJob,Roadmap,RoadmapNode,RoadmapEdge,NodeKind,NodeStatus,RoadmapVersion
from app.providers.openai import OpenAIRoadmapProvider
from app.services.graph import layered_layout,validate_graph

async def run_generation(job_id:str,db:AsyncSession)->None:
    job=await db.scalar(select(GenerationJob).where(GenerationJob.id==job_id))
    if not job:return
    try:
        job.status="running";job.progress=10;job.stage="Understanding your goal";await db.commit()
        graph=await OpenAIRoadmapProvider().generate(job.goal,job.preferences);validate_graph(graph["nodes"],graph["edges"]);layout=layered_layout(graph["nodes"],graph["edges"])
        roadmap=Roadmap(user_id=job.user_id,title=graph["title"],description=graph["description"],goal=job.goal);db.add(roadmap);await db.flush()
        mapping={}
        for item in graph["nodes"]:
            x,y=layout[item["client_id"]];node=RoadmapNode(roadmap_id=roadmap.id,title=item["title"],description=item["description"],kind=NodeKind(item["kind"]),status=NodeStatus.not_started,objectives=item["objectives"],optional=item["optional"],x=x,y=y);db.add(node);await db.flush();mapping[item["client_id"]]=node
        for edge in graph["edges"]: db.add(RoadmapEdge(roadmap_id=roadmap.id,source_id=mapping[edge["source"]].id,target_id=mapping[edge["target"]].id))
        snapshot={"title":roadmap.title,"nodes":[{"id":n.id,"title":n.title,"kind":n.kind.value} for n in mapping.values()],"edges":[{"source_id":mapping[e["source"]].id,"target_id":mapping[e["target"]].id} for e in graph["edges"]]}
        db.add(RoadmapVersion(user_id=job.user_id,roadmap_id=roadmap.id,revision=1,label="Generated roadmap",snapshot=snapshot))
        job.roadmap_id=roadmap.id;job.status="completed";job.progress=100;job.stage="Ready — choose a node to find resources";await db.commit()
    except Exception as exc:
        await db.rollback();job=await db.scalar(select(GenerationJob).where(GenerationJob.id==job_id));code=str(exc)[:64] if str(exc).isupper() else "GENERATION_FAILED";messages={"OPENAI_CONNECTION_FAILED":"Could not reach OpenAI after three attempts. Check the connection and retry.","OPENAI_AUTH_FAILED":"The configured OpenAI API key was rejected.","OPENAI_BILLING_QUOTA":"The OpenAI account has no available API credit.","OPENAI_RATE_LIMITED":"OpenAI is rate limiting requests. Wait briefly and retry."};job.status="failed";job.error_code=code;job.error_message=messages.get(code,"Roadmap generation failed before it could be saved.");db.add(DiagnosticEvent(user_id=job.user_id,level="error",category="roadmap_generation",code=code,message=str(exc)[:500],details={"job_id":job.id,"goal":job.goal}));await db.commit()
