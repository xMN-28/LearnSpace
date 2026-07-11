import asyncio
from datetime import datetime,timedelta,timezone
from app.core.security import hash_password
from app.db import Base,SessionLocal,engine
from app.models import Note,NodeKind,Project,Resource,Roadmap,RoadmapEdge,RoadmapNode,Task,User
from app.services.graph import layered_layout

async def seed_roadmap(db,user,title,goal,description,node_specs,edge_specs):
    roadmap=Roadmap(user_id=user.id,title=title,goal=goal,description=description);db.add(roadmap);await db.flush()
    layout=layered_layout([{"client_id":item[0]} for item in node_specs],[{"source":a,"target":b} for a,b in edge_specs]);nodes={}
    for key,node_title,kind,summary in node_specs:
        x,y=layout[key];node=RoadmapNode(roadmap_id=roadmap.id,title=node_title,description=summary,kind=NodeKind(kind),objectives=[summary],x=x,y=y);db.add(node);await db.flush();nodes[key]=node
    for source,target in edge_specs:db.add(RoadmapEdge(roadmap_id=roadmap.id,source_id=nodes[source].id,target_id=nodes[target].id))
    return roadmap,nodes

async def main():
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all);await connection.run_sync(Base.metadata.create_all)
    async with SessionLocal() as db:
        demo=User(username="demo",email="demo@learnspace.example.com",password_hash=hash_password("demo"),is_demo=True,density="comfortable");db.add(demo);await db.flush()
        ai,ai_nodes=await seed_roadmap(db,demo,"Generative AI Engineer","Become a practical generative AI engineer","A project-led path through LLM foundations, RAG, evaluation, agents, and production delivery.",[
            ("foundations","LLM Foundations","topic","Understand tokens, context windows, prompting, and model behavior."),("rag","Build a Retrieval Pipeline","project","Build ingestion, retrieval, reranking, and grounded generation."),("eval","Assessment: RAG Quality & Grounding","assessment","Evaluate relevance, faithfulness, and failure cases."),("improve","RAG Improvements","topic","Improve retrieval quality, robustness, and observability."),("agents","Tool-Using Agents","topic","Design bounded tool use, state, and recovery."),("capstone","Project: Production AI Assistant","project","Ship an evaluated assistant with monitoring and evidence.")],[
            ("foundations","rag"),("rag","eval"),("eval","improve"),("rag","agents"),("improve","capstone"),("agents","capstone"),("rag","capstone")])
        creator,creator_nodes=await seed_roadmap(db,demo,"YouTube Content Creator","Build a sustainable educational YouTube channel","Learn positioning, scripting, production, packaging, analytics, and repeatable publishing.",[
            ("position","Audience & Channel Positioning","topic","Define a clear audience, promise, and repeatable content pillars."),("script","Scripting for Retention","topic","Structure hooks, pacing, payoff, and calls to action."),("produce","Project: Publish a Test Video","project","Plan, record, edit, package, and publish one complete video."),("analytics","YouTube Analytics Basics","assessment","Interpret retention, click-through rate, and traffic sources."),("series","Project: Three-Video Series","project","Use feedback and analytics to publish a connected series.")],[
            ("position","script"),("script","produce"),("produce","analytics"),("analytics","series"),("produce","series")])
        now=datetime.now(timezone.utc)
        for task in [
            Task(user_id=demo.id,roadmap_id=ai.id,node_id=ai_nodes["rag"].id,title="Sketch a RAG architecture",task_type="practice",priority="high",due_at=now+timedelta(days=1),estimated_minutes=35),
            Task(user_id=demo.id,roadmap_id=ai.id,node_id=ai_nodes["eval"].id,title="Write five grounding test cases",task_type="assessment",due_at=now+timedelta(days=3),estimated_minutes=45),
            Task(user_id=demo.id,roadmap_id=creator.id,node_id=creator_nodes["script"].id,title="Draft a 60-second opening hook",task_type="practice",due_at=now+timedelta(days=2),estimated_minutes=25),
            Task(user_id=demo.id,roadmap_id=creator.id,node_id=creator_nodes["produce"].id,title="Record the first test video",task_type="project",priority="high",due_at=now+timedelta(days=5),estimated_minutes=120),
        ]:db.add(task)
        db.add(Project(user_id=demo.id,roadmap_id=ai.id,title="Grounded Research Assistant",description="A cited RAG assistant with evaluation and monitoring.",status="active",progress=35,requirements=["Retrieval","Citations","Evaluation"],milestones=["Prototype","Eval set","Deploy"]))
        db.add(Project(user_id=demo.id,roadmap_id=creator.id,title="Three-Video Learning Series",description="A coherent beginner series with analytics review.",status="planned",progress=15,requirements=["Scripts","Thumbnails","Analytics"],milestones=["Plan","Publish","Review"]))
        db.add(Note(user_id=demo.id,roadmap_id=ai.id,node_id=ai_nodes["foundations"].id,title="LLM foundations — key ideas",content={"type":"doc","content":[{"type":"paragraph","text":"Models predict tokens from context; reliable products require evaluation and bounded behavior."}]}))
        db.add(Note(user_id=demo.id,roadmap_id=creator.id,node_id=creator_nodes["position"].id,title="Channel promise",content={"type":"doc","content":[{"type":"paragraph","text":"Help curious beginners build practical skills through short, project-led explanations."}]}))
        db.add(Resource(user_id=demo.id,node_id=ai_nodes["foundations"].id,title="Introduction to large language models",url="https://developers.google.com/machine-learning/resources/intro-llms",provider="manual",resource_type="article",status="saved",score=.9,metadata_json={"explanation":"A concise conceptual introduction from Google."}))
        db.add(Resource(user_id=demo.id,node_id=creator_nodes["analytics"].id,title="YouTube Analytics help",url="https://support.google.com/youtube/topic/9257895",provider="manual",resource_type="docs",status="saved",score=.9,metadata_json={"explanation":"Official YouTube analytics guidance."}))
        await db.commit()
    print("Demo reset complete: 1 account, 2 roadmaps, 2 projects, 4 tasks, 2 notes, 2 resources.")
if __name__=="__main__":asyncio.run(main())
