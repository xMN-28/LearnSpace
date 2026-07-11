from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from app.models import NodeKind, NodeStatus

class ErrorBody(BaseModel):
    code: str; message: str; request_id: str; fields: dict[str,str]|None=None
class UserOut(BaseModel):
    model_config=ConfigDict(from_attributes=True)
    id:str; username:str; email:EmailStr; timezone:str; theme:str; density:str; is_demo:bool
class RegisterIn(BaseModel):
    username:str=Field(pattern=r"^[a-zA-Z0-9_]{3,24}$"); email:EmailStr; password:str=Field(min_length=8,max_length=128)
class LoginIn(BaseModel): identifier:str; password:str
class TokenOut(BaseModel): access_token:str; refresh_token:str; user:UserOut
class RefreshIn(BaseModel): refresh_token:str
class PreferencesIn(BaseModel): timezone:str|None=None; theme:str|None=None; density:str|None=None
class UsernameIn(BaseModel): username:str=Field(pattern=r"^[a-zA-Z0-9_]{3,24}$")
class RecoveryRequest(BaseModel): email:EmailStr
class PasswordResetIn(BaseModel): token:str; password:str=Field(min_length=8,max_length=128)
class GoogleConfirmIn(BaseModel): token:str; username:str=Field(pattern=r"^[a-zA-Z0-9_]{3,24}$")
class RoadmapCreate(BaseModel): title:str=Field(min_length=2,max_length=180); goal:str=Field(min_length=5); description:str=""
class NodeIn(BaseModel):
    title:str; description:str=""; kind:NodeKind=NodeKind.topic; status:NodeStatus=NodeStatus.not_started; parent_id:str|None=None; objectives:list[str]=[]; optional:bool=False; x:float=0; y:float=0
class NodeOut(NodeIn):
    model_config=ConfigDict(from_attributes=True); id:str; roadmap_id:str; confidence:int; position_revision:int
class EdgeIn(BaseModel): source_id:str; target_id:str; relation:str="prerequisite"
class EdgeOut(EdgeIn):
    model_config=ConfigDict(from_attributes=True); id:str; roadmap_id:str
class RoadmapOut(BaseModel):
    model_config=ConfigDict(from_attributes=True)
    id:str; title:str; description:str; goal:str; status:str; revision:int; archived:bool; created_at:datetime; updated_at:datetime
class RoadmapGraph(RoadmapOut): nodes:list[NodeOut]; edges:list[EdgeOut]
class GenerationIn(BaseModel): goal:str=Field(min_length=5,max_length=1000); level:str="beginner"; style:str="balanced"; weekly_hours:int=5
class JobOut(BaseModel):
    model_config=ConfigDict(from_attributes=True); id:str; status:str; progress:int; stage:str; roadmap_id:str|None; error_code:str|None; error_message:str|None
class TaskIn(BaseModel): title:str; description:str=""; task_type:str="practice"; priority:str="medium"; roadmap_id:str|None=None; node_id:str|None=None; due_at:datetime|None=None; estimated_minutes:int|None=None
class TaskOut(TaskIn): model_config=ConfigDict(from_attributes=True); id:str; status:str
class NoteIn(BaseModel): title:str; content:dict={}; roadmap_id:str|None=None; node_id:str|None=None; revision:int=1
class NoteOut(NoteIn): model_config=ConfigDict(from_attributes=True); id:str; updated_at:datetime
class ResourceIn(BaseModel): title:str; url:str; provider:str="manual"; resource_type:str="article"; node_id:str|None=None
class ResourceOut(ResourceIn): model_config=ConfigDict(from_attributes=True); id:str; status:str; fallback_reason:str|None; score:float; metadata_json:dict
class ResourceFeedbackIn(BaseModel): reason:str=Field(pattern=r"^(too_long|too_basic|too_advanced|outdated|theoretical|poor_production|irrelevant|already_watched|helpful)$")
class ResourceJobOut(BaseModel):
    model_config=ConfigDict(from_attributes=True);id:str;node_id:str;status:str;progress:int;stage:str;error_code:str|None;error_message:str|None
class ProjectIn(BaseModel): title:str; description:str=""; roadmap_id:str|None=None; repository_url:str|None=None
class ProjectOut(ProjectIn): model_config=ConfigDict(from_attributes=True); id:str; status:str; progress:int; requirements:list; milestones:list
