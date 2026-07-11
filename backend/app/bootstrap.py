import asyncio
from sqlalchemy import select
from app.core.security import hash_password
from app.db import Base,SessionLocal,engine
from app.models import User

async def main():
    async with engine.begin() as connection:await connection.run_sync(Base.metadata.create_all)
    async with SessionLocal() as db:
        demo=await db.scalar(select(User).where(User.username=="demo"))
        if not demo:db.add(User(username="demo",email="demo@learnspace.example.com",password_hash=hash_password("demo"),is_demo=True))
        elif demo.email.endswith(".local"):demo.email="demo@learnspace.example.com"
        await db.commit()
if __name__=="__main__":asyncio.run(main())
