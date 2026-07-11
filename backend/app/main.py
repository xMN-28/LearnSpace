import uuid
from fastapi import FastAPI,HTTPException,Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.api import auth,learning,roadmaps,uploads
from app.core.config import get_settings

s=get_settings();app=FastAPI(title=s.app_name,version="1.0.0")
app.add_middleware(CORSMiddleware,allow_origins=[s.frontend_url],allow_credentials=True,allow_methods=["*"],allow_headers=["*"])
def error(code,message,request_id,fields=None,status=400):return JSONResponse(status_code=status,content={"code":code,"message":message,"request_id":request_id,"fields":fields})
@app.middleware("http")
async def request_id(request:Request,call_next):
    rid=request.headers.get("x-request-id",str(uuid.uuid4()));request.state.request_id=rid;response=await call_next(request);response.headers["x-request-id"]=rid;return response
@app.exception_handler(HTTPException)
async def http_error(request:Request,exc:HTTPException):return error(f"HTTP_{exc.status_code}",str(exc.detail),request.state.request_id,status=exc.status_code)
@app.exception_handler(RequestValidationError)
async def validation_error(request:Request,exc:RequestValidationError):return error("VALIDATION_ERROR","Please correct the highlighted fields",request.state.request_id,{".".join(map(str,e["loc"])):e["msg"] for e in exc.errors()},422)
@app.get("/health")
async def health():return {"status":"ok"}
for router in (auth.router,roadmaps.router,learning.router,uploads.router):app.include_router(router,prefix="/api/v1")
