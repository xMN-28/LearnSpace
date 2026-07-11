from arq.connections import RedisSettings
from app.core.config import get_settings
from app.services.generation import run_generation
from app.db import SessionLocal

async def generate_roadmap(ctx,job_id:str):
    async with SessionLocal() as db:await run_generation(job_id,db)
class WorkerSettings:
    functions=[generate_roadmap]
    redis_settings=RedisSettings.from_dsn(get_settings().redis_url)
    max_jobs=4
    job_timeout=300
