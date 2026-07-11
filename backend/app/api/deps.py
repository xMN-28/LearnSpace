from fastapi import Depends, Header, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import jwt
from app.db import get_session
from app.models import User
from app.core.security import decode_access

async def current_user(authorization:str|None=Header(default=None), session:AsyncSession=Depends(get_session))->User:
    if not authorization or not authorization.startswith("Bearer "): raise HTTPException(401,"Authentication required")
    try: user_id=decode_access(authorization[7:])
    except jwt.PyJWTError: raise HTTPException(401,"Invalid or expired session")
    user=await session.scalar(select(User).where(User.id==user_id))
    if not user: raise HTTPException(401,"Account not found")
    return user

