import asyncio
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.db import SessionLocal
from app.models import Roadmap
from app.services.graph import layered_layout

async def main():
    updated=0
    async with SessionLocal() as db:
        roadmaps=(await db.scalars(select(Roadmap).options(selectinload(Roadmap.nodes),selectinload(Roadmap.edges)))).all()
        for roadmap in roadmaps:
            if not roadmap.nodes:continue
            positions=layered_layout([{"id":node.id} for node in roadmap.nodes],[{"source_id":edge.source_id,"target_id":edge.target_id} for edge in roadmap.edges])
            for node in roadmap.nodes:node.x,node.y=positions[node.id];node.position_revision+=1
            updated+=1
        await db.commit()
    print(f"Relayout completed for {updated} roadmaps.")
if __name__=="__main__":asyncio.run(main())
