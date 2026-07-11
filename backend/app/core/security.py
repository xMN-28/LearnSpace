import hashlib, secrets
from datetime import datetime, timedelta, timezone
import jwt
from pwdlib import PasswordHash
from app.core.config import get_settings

passwords = PasswordHash.recommended()
def hash_password(value: str) -> str: return passwords.hash(value)
def verify_password(value: str, hashed: str) -> bool: return passwords.verify(value, hashed)
def token_hash(value: str) -> str: return hashlib.sha256(value.encode()).hexdigest()
def new_refresh_token() -> str: return secrets.token_urlsafe(48)
def access_token(user_id: str, minutes: int | None = None) -> str:
    s=get_settings(); now=datetime.now(timezone.utc)
    return jwt.encode({"sub":user_id,"iat":now,"exp":now+timedelta(minutes=minutes or s.access_token_minutes),"type":"access"},s.session_secret,algorithm="HS256")
def decode_access(value: str) -> str:
    payload=jwt.decode(value,get_settings().session_secret,algorithms=["HS256"])
    if payload.get("type")!="access": raise jwt.InvalidTokenError()
    return str(payload["sub"])
