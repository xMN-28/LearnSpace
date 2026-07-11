import uuid
import boto3
from fastapi import APIRouter,Depends,HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import current_user
from app.core.config import get_settings
from app.db import get_session
from app.models import Evidence,User

router=APIRouter(prefix="/evidence",tags=["evidence"])
def client():
    s=get_settings();return boto3.client("s3",endpoint_url=s.s3_endpoint_url,aws_access_key_id=s.s3_access_key,aws_secret_access_key=s.s3_secret_key,region_name="us-east-1")
@router.post("/upload-url")
async def upload_url(body:dict,user:User=Depends(current_user)):
    s=get_settings();name=str(body.get("filename","evidence.bin")).replace("/","_");key=f"{user.id}/{uuid.uuid4()}/{name}"
    try:url=client().generate_presigned_url("put_object",Params={"Bucket":s.s3_bucket,"Key":key,"ContentType":body.get("content_type","application/octet-stream")},ExpiresIn=900)
    except Exception as exc:raise HTTPException(503,"Object storage is unavailable") from exc
    return {"upload_url":url,"object_key":key,"expires_in":900}
@router.post("",status_code=201)
async def confirm(body:dict,user:User=Depends(current_user),db:AsyncSession=Depends(get_session)):
    item=Evidence(user_id=user.id,title=body["title"],evidence_type=body.get("evidence_type","upload"),object_key=body.get("object_key"),url=body.get("url"),node_id=body.get("node_id"),project_id=body.get("project_id"));db.add(item);await db.commit();await db.refresh(item);return {"id":item.id}
