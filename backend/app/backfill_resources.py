import asyncio
from sqlalchemy import select
from app.db import SessionLocal
from app.models import Resource,Roadmap,RoadmapNode
from app.providers.resources import DiscoveryError,ResourceDiscovery

async def main():
    discovery=ResourceDiscovery();updated=0;failed=0
    async with SessionLocal() as db:
        nodes=(await db.scalars(select(RoadmapNode).join(Roadmap).where(RoadmapNode.kind=="topic"))).all()
        for node in nodes:
            roadmap=await db.get(Roadmap,node.roadmap_id)
            try:results=await discovery.discover(node.title,node.objectives,"beginner",roadmap.goal)
            except DiscoveryError:
                failed+=1;continue
            old=(await db.scalars(select(Resource).where(Resource.node_id==node.id,Resource.provider.in_(["youtube","documentation"]),Resource.status.notin_(["completed","watched"])))).all()
            for resource in old:await db.delete(resource)
            for item in results:db.add(Resource(user_id=roadmap.user_id,node_id=node.id,**item))
            updated+=1;await db.commit()
    print(f"Rebuilt {updated} topics; {failed} provider failures.")
if __name__=="__main__":asyncio.run(main())
