from datetime import datetime, timedelta, timezone
import smtplib
from email.message import EmailMessage
import httpx
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import RedirectResponse
from sqlalchemy import or_, select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from app.db import get_session
from app.models import PasswordReset, Session, User
from app.schemas import GoogleConfirmIn, LoginIn, PasswordResetIn, PreferencesIn, RecoveryRequest, RefreshIn, RegisterIn, TokenOut, UserOut, UsernameIn
from app.core.config import get_settings
from app.core.security import access_token, hash_password, new_refresh_token, token_hash, verify_password
from app.api.deps import current_user

router=APIRouter(prefix="/auth",tags=["auth"])
@router.get("/providers")
async def providers():
    settings=get_settings();return {"password":{"enabled":True},"google":{"enabled":bool(settings.google_client_id and settings.google_client_secret),"message":None if settings.google_client_id and settings.google_client_secret else "Add Google OAuth credentials to enable Google sign-in."},"youtube":{"enabled":True,"mode":"data_api" if settings.youtube_api_key and settings.youtube_use_data_api else "quota_free_ai"}}
async def issue(user:User, db:AsyncSession)->TokenOut:
    raw=new_refresh_token(); s=get_settings()
    db.add(Session(user_id=user.id,refresh_hash=token_hash(raw),expires_at=datetime.now(timezone.utc)+timedelta(days=s.refresh_token_days)))
    await db.commit(); return TokenOut(access_token=access_token(user.id),refresh_token=raw,user=UserOut.model_validate(user))

@router.post("/register",response_model=TokenOut,status_code=201)
async def register(body:RegisterIn,db:AsyncSession=Depends(get_session)):
    exists=await db.scalar(select(User.id).where(or_(User.username==body.username.lower(),User.email==body.email.lower())))
    if exists: raise HTTPException(409,"Username or email is already in use")
    user=User(username=body.username.lower(),email=body.email.lower(),password_hash=hash_password(body.password)); db.add(user); await db.flush(); return await issue(user,db)

@router.post("/login",response_model=TokenOut)
async def login(body:LoginIn,db:AsyncSession=Depends(get_session)):
    user=await db.scalar(select(User).where(or_(User.username==body.identifier.lower(),User.email==body.identifier.lower())))
    if not user or not user.password_hash or not verify_password(body.password,user.password_hash): raise HTTPException(401,"Incorrect username or password")
    return await issue(user,db)

@router.get("/me",response_model=UserOut)
async def me(user:User=Depends(current_user)): return user

@router.post("/refresh",response_model=TokenOut)
async def refresh(body:RefreshIn,db:AsyncSession=Depends(get_session)):
    session=await db.scalar(select(Session).where(Session.refresh_hash==token_hash(body.refresh_token),Session.revoked_at==None,Session.expires_at>datetime.now(timezone.utc)))
    if not session:raise HTTPException(401,"Session expired")
    user=await db.get(User,session.user_id);session.revoked_at=datetime.now(timezone.utc);return await issue(user,db)

@router.post("/logout",status_code=204)
async def logout(body:RefreshIn,db:AsyncSession=Depends(get_session)):
    session=await db.scalar(select(Session).where(Session.refresh_hash==token_hash(body.refresh_token)))
    if session:session.revoked_at=datetime.now(timezone.utc);await db.commit()
    return Response(status_code=204)

@router.post("/logout-all",status_code=204)
async def logout_all(user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    await db.execute(delete(Session).where(Session.user_id==user.id)); await db.commit(); return Response(status_code=204)

@router.patch("/username",response_model=UserOut)
async def username(body:UsernameIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    if await db.scalar(select(User.id).where(User.username==body.username.lower(),User.id!=user.id)): raise HTTPException(409,"Username is unavailable")
    user.username=body.username.lower(); await db.commit(); await db.refresh(user); return user

@router.patch("/preferences",response_model=UserOut)
async def preferences(body:PreferencesIn,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    for key,value in body.model_dump(exclude_none=True).items():
        if key=="theme" and value not in {"light","dark","system"}:raise HTTPException(422,"Invalid theme")
        if key=="density" and value not in {"compact","comfortable","large"}:raise HTTPException(422,"Invalid density")
        setattr(user,key,value)
    await db.commit();await db.refresh(user);return user

@router.delete("/account",status_code=204)
async def delete_account(user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    if user.is_demo: raise HTTPException(403,"The demo account cannot be deleted")
    await db.delete(user); await db.commit(); return Response(status_code=204)

@router.get("/export")
async def export_account(user:User=Depends(current_user)): return {"user":UserOut.model_validate(user),"format":"learnspace-export-v1"}

@router.post("/recover")
async def recover(body:RecoveryRequest,db:AsyncSession=Depends(get_session)):
    user=await db.scalar(select(User).where(User.email==body.email.lower()))
    if user:
        raw=new_refresh_token();settings=get_settings();db.add(PasswordReset(user_id=user.id,token_hash=token_hash(raw),expires_at=datetime.now(timezone.utc)+timedelta(hours=1)));await db.commit()
        message=EmailMessage();message["From"]=settings.mail_from;message["To"]=user.email;message["Subject"]="Reset your LearnSpace password";message.set_content(f"Reset your password: {settings.frontend_url}/reset-password?token={raw}")
        try:
            with smtplib.SMTP(settings.smtp_host,settings.smtp_port,timeout=3) as smtp:smtp.send_message(message)
        except OSError: pass
    return {"message":"If an account exists, a recovery link has been sent."}

@router.post("/reset-password",status_code=204)
async def reset_password(body:PasswordResetIn,db:AsyncSession=Depends(get_session)):
    item=await db.scalar(select(PasswordReset).where(PasswordReset.token_hash==token_hash(body.token),PasswordReset.used_at==None,PasswordReset.expires_at>datetime.now(timezone.utc)))
    if not item:raise HTTPException(400,"This recovery link is invalid or expired")
    user=await db.get(User,item.user_id);user.password_hash=hash_password(body.password);item.used_at=datetime.now(timezone.utc);await db.execute(delete(Session).where(Session.user_id==user.id));await db.commit();return Response(status_code=204)

@router.get("/google/start")
async def google_start():
    s=get_settings()
    if not s.google_client_id or not s.google_client_secret:raise HTTPException(503,"Google sign-in is not configured")
    redirect=f"http://localhost:8000/api/v1/auth/google/callback";url="https://accounts.google.com/o/oauth2/v2/auth?"+httpx.QueryParams({"client_id":s.google_client_id,"redirect_uri":redirect,"response_type":"code","scope":"openid email profile","access_type":"online"}).__str__();return RedirectResponse(url)

@router.get("/google/callback")
async def google_callback(code:str,db:AsyncSession=Depends(get_session)):
    s=get_settings();redirect=f"http://localhost:8000/api/v1/auth/google/callback"
    async with httpx.AsyncClient(timeout=15) as client:
        token=(await client.post("https://oauth2.googleapis.com/token",data={"code":code,"client_id":s.google_client_id,"client_secret":s.google_client_secret,"redirect_uri":redirect,"grant_type":"authorization_code"})).json()
        info=(await client.get("https://openidconnect.googleapis.com/v1/userinfo",headers={"Authorization":f"Bearer {token.get('access_token','')}"})).json()
    if not info.get("email_verified"):raise HTTPException(400,"Google did not provide a verified email")
    existing=await db.scalar(select(User).where(or_(User.google_subject==info["sub"],User.email==info["email"].lower())))
    if existing:return RedirectResponse(f"{s.frontend_url}/auth/google?token={access_token(existing.id)}")
    pending=access_token(f"google:{info['sub']}:{info['email'].lower()}",minutes=10);suggestion=info["email"].split("@")[0].replace(".","_")[:24]
    return RedirectResponse(f"{s.frontend_url}/auth/google?pending={pending}&suggested={suggestion}")

@router.post("/google/confirm",response_model=TokenOut,status_code=201)
async def google_confirm(body:GoogleConfirmIn,db:AsyncSession=Depends(get_session)):
    from jwt import decode,InvalidTokenError
    try:subject=decode(body.token,get_settings().session_secret,algorithms=["HS256"])["sub"]
    except InvalidTokenError:raise HTTPException(400,"Google confirmation expired")
    if not subject.startswith("google:"):raise HTTPException(400,"Invalid Google confirmation")
    _,google_subject,email=subject.split(":",2)
    if await db.scalar(select(User.id).where(or_(User.username==body.username.lower(),User.email==email))):raise HTTPException(409,"Username or email is already in use")
    user=User(username=body.username.lower(),email=email,google_subject=google_subject);db.add(user);await db.flush();return await issue(user,db)
