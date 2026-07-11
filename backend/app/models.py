import enum
import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db import Base

def now() -> datetime: return datetime.now(timezone.utc)
def uid() -> str: return str(uuid.uuid4())

class NodeKind(str, enum.Enum):
    section="section"; topic="topic"; project="project"; milestone="milestone"; assessment="assessment"; resource="resource"; custom="custom"
class NodeStatus(str, enum.Enum):
    not_started="not_started"; exploring="exploring"; learning="learning"; practising="practising"; applied="applied"; completed="completed"; needs_review="needs_review"

class User(Base):
    __tablename__="users"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid)
    username: Mapped[str]=mapped_column(String(32), unique=True, index=True)
    email: Mapped[str]=mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str|None]=mapped_column(String(255))
    google_subject: Mapped[str|None]=mapped_column(String(255), unique=True)
    timezone: Mapped[str]=mapped_column(String(64), default="Asia/Calcutta")
    theme: Mapped[str]=mapped_column(String(16), default="system")
    density: Mapped[str]=mapped_column(String(16), default="comfortable")
    is_demo: Mapped[bool]=mapped_column(Boolean, default=False)
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)

class Session(Base):
    __tablename__="sessions"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid)
    user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    refresh_hash: Mapped[str]=mapped_column(String(64), unique=True, index=True)
    expires_at: Mapped[datetime]=mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True))

class Roadmap(Base):
    __tablename__="roadmaps"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid)
    user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str]=mapped_column(String(180)); description: Mapped[str]=mapped_column(Text, default="")
    goal: Mapped[str]=mapped_column(Text); status: Mapped[str]=mapped_column(String(24), default="active")
    revision: Mapped[int]=mapped_column(Integer, default=1); archived: Mapped[bool]=mapped_column(Boolean, default=False)
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)
    updated_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, onupdate=now)
    nodes: Mapped[list["RoadmapNode"]]=relationship(back_populates="roadmap", cascade="all, delete-orphan")
    edges: Mapped[list["RoadmapEdge"]]=relationship(back_populates="roadmap", cascade="all, delete-orphan")

class RoadmapNode(Base):
    __tablename__="roadmap_nodes"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid)
    roadmap_id: Mapped[str]=mapped_column(ForeignKey("roadmaps.id", ondelete="CASCADE"), index=True)
    parent_id: Mapped[str|None]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="SET NULL"))
    title: Mapped[str]=mapped_column(String(180)); description: Mapped[str]=mapped_column(Text, default="")
    kind: Mapped[NodeKind]=mapped_column(Enum(NodeKind)); status: Mapped[NodeStatus]=mapped_column(Enum(NodeStatus), default=NodeStatus.not_started)
    objectives: Mapped[list]=mapped_column(JSON, default=list); optional: Mapped[bool]=mapped_column(Boolean, default=False)
    x: Mapped[float]=mapped_column(Float, default=0); y: Mapped[float]=mapped_column(Float, default=0)
    confidence: Mapped[int]=mapped_column(Integer, default=0); position_revision: Mapped[int]=mapped_column(Integer, default=1)
    roadmap: Mapped[Roadmap]=relationship(back_populates="nodes")

class RoadmapEdge(Base):
    __tablename__="roadmap_edges"; __table_args__=(UniqueConstraint("roadmap_id","source_id","target_id"),)
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid)
    roadmap_id: Mapped[str]=mapped_column(ForeignKey("roadmaps.id", ondelete="CASCADE"), index=True)
    source_id: Mapped[str]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE")); target_id: Mapped[str]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE"))
    relation: Mapped[str]=mapped_column(String(24), default="prerequisite"); roadmap: Mapped[Roadmap]=relationship(back_populates="edges")

class Resource(Base):
    __tablename__="resources"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    node_id: Mapped[str|None]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE"), index=True); title: Mapped[str]=mapped_column(String(300)); url: Mapped[str]=mapped_column(Text)
    provider: Mapped[str]=mapped_column(String(32)); resource_type: Mapped[str]=mapped_column(String(32)); status: Mapped[str]=mapped_column(String(24), default="recommended")
    fallback_reason: Mapped[str|None]=mapped_column(Text); score: Mapped[float]=mapped_column(Float, default=0); metadata_json: Mapped[dict]=mapped_column(JSON, default=dict)

class ResourceFeedback(Base):
    __tablename__="resource_feedback"; __table_args__=(UniqueConstraint("user_id","resource_id"),)
    id: Mapped[str]=mapped_column(String(36),primary_key=True,default=uid);user_id: Mapped[str]=mapped_column(ForeignKey("users.id",ondelete="CASCADE"),index=True);resource_id: Mapped[str]=mapped_column(ForeignKey("resources.id",ondelete="CASCADE"),index=True)
    reason: Mapped[str]=mapped_column(String(32));created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now)

class ResourceDiscoveryJob(Base):
    __tablename__="resource_discovery_jobs"
    id: Mapped[str]=mapped_column(String(36),primary_key=True,default=uid);user_id: Mapped[str]=mapped_column(ForeignKey("users.id",ondelete="CASCADE"),index=True);node_id: Mapped[str]=mapped_column(ForeignKey("roadmap_nodes.id",ondelete="CASCADE"),index=True)
    status: Mapped[str]=mapped_column(String(24),default="queued");progress: Mapped[int]=mapped_column(Integer,default=0);stage: Mapped[str]=mapped_column(String(80),default="Queued");error_code: Mapped[str|None]=mapped_column(String(64));error_message: Mapped[str|None]=mapped_column(Text);created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now)

class DiagnosticEvent(Base):
    __tablename__="diagnostic_events"
    id: Mapped[str]=mapped_column(String(36),primary_key=True,default=uid);user_id: Mapped[str|None]=mapped_column(ForeignKey("users.id",ondelete="CASCADE"),index=True);level: Mapped[str]=mapped_column(String(16),default="info");category: Mapped[str]=mapped_column(String(48),index=True);code: Mapped[str|None]=mapped_column(String(64));message: Mapped[str]=mapped_column(Text);details: Mapped[dict]=mapped_column(JSON,default=dict);created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now,index=True)

class Note(Base):
    __tablename__="notes"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    node_id: Mapped[str|None]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE")); roadmap_id: Mapped[str|None]=mapped_column(ForeignKey("roadmaps.id", ondelete="CASCADE"))
    title: Mapped[str]=mapped_column(String(180)); content: Mapped[dict]=mapped_column(JSON, default=dict); revision: Mapped[int]=mapped_column(Integer, default=1); updated_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, onupdate=now)

class Task(Base):
    __tablename__="tasks"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    roadmap_id: Mapped[str|None]=mapped_column(ForeignKey("roadmaps.id", ondelete="CASCADE")); node_id: Mapped[str|None]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE"))
    title: Mapped[str]=mapped_column(String(240)); description: Mapped[str]=mapped_column(Text, default=""); task_type: Mapped[str]=mapped_column(String(24), default="practice")
    status: Mapped[str]=mapped_column(String(24), default="todo"); priority: Mapped[str]=mapped_column(String(16), default="medium"); due_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True)); estimated_minutes: Mapped[int|None]=mapped_column(Integer)

class Project(Base):
    __tablename__="projects"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    roadmap_id: Mapped[str|None]=mapped_column(ForeignKey("roadmaps.id", ondelete="CASCADE")); title: Mapped[str]=mapped_column(String(180)); description: Mapped[str]=mapped_column(Text, default="")
    status: Mapped[str]=mapped_column(String(24), default="planned"); repository_url: Mapped[str|None]=mapped_column(Text); progress: Mapped[int]=mapped_column(Integer, default=0); requirements: Mapped[list]=mapped_column(JSON, default=list); milestones: Mapped[list]=mapped_column(JSON, default=list)

class Assessment(Base):
    __tablename__="assessments"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True); node_id: Mapped[str]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE"), index=True)
    title: Mapped[str]=mapped_column(String(180)); kind: Mapped[str]=mapped_column(String(32)); prompt: Mapped[dict]=mapped_column(JSON); attempts: Mapped[list]=mapped_column(JSON, default=list)

class Evidence(Base):
    __tablename__="evidence"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    node_id: Mapped[str|None]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE")); project_id: Mapped[str|None]=mapped_column(ForeignKey("projects.id", ondelete="CASCADE"))
    title: Mapped[str]=mapped_column(String(180)); evidence_type: Mapped[str]=mapped_column(String(24)); object_key: Mapped[str|None]=mapped_column(Text); url: Mapped[str|None]=mapped_column(Text); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)

class Activity(Base):
    __tablename__="activities"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    action: Mapped[str]=mapped_column(String(64)); entity_type: Mapped[str]=mapped_column(String(32)); entity_id: Mapped[str]=mapped_column(String(36)); details: Mapped[dict]=mapped_column(JSON, default=dict); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now, index=True)

class RoadmapVersion(Base):
    __tablename__="roadmap_versions"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True); roadmap_id: Mapped[str]=mapped_column(ForeignKey("roadmaps.id", ondelete="CASCADE"), index=True)
    revision: Mapped[int]=mapped_column(Integer); label: Mapped[str]=mapped_column(String(120)); snapshot: Mapped[dict]=mapped_column(JSON); semantic_change: Mapped[bool]=mapped_column(Boolean, default=True); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)

class GenerationJob(Base):
    __tablename__="generation_jobs"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    goal: Mapped[str]=mapped_column(Text); preferences: Mapped[dict]=mapped_column(JSON, default=dict); status: Mapped[str]=mapped_column(String(24), default="queued"); progress: Mapped[int]=mapped_column(Integer, default=0); stage: Mapped[str]=mapped_column(String(80), default="Queued"); roadmap_id: Mapped[str|None]=mapped_column(ForeignKey("roadmaps.id", ondelete="SET NULL")); error_code: Mapped[str|None]=mapped_column(String(64)); error_message: Mapped[str|None]=mapped_column(Text); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)

class PasswordReset(Base):
    __tablename__="password_resets"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str]=mapped_column(String(64), unique=True, index=True); expires_at: Mapped[datetime]=mapped_column(DateTime(timezone=True)); used_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True))

class ScheduledWork(Base):
    __tablename__="scheduled_work"
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str]=mapped_column(String(240)); work_type: Mapped[str]=mapped_column(String(24)); entity_type: Mapped[str|None]=mapped_column(String(32)); entity_id: Mapped[str|None]=mapped_column(String(36)); starts_at: Mapped[datetime]=mapped_column(DateTime(timezone=True)); duration_minutes: Mapped[int]=mapped_column(Integer, default=30); completed: Mapped[bool]=mapped_column(Boolean, default=False)

class KnowledgeState(Base):
    __tablename__="knowledge_states"; __table_args__=(UniqueConstraint("user_id","node_id"),)
    id: Mapped[str]=mapped_column(String(36), primary_key=True, default=uid); user_id: Mapped[str]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True); node_id: Mapped[str]=mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE"), index=True)
    confidence: Mapped[int]=mapped_column(Integer, default=0); risk_score: Mapped[float]=mapped_column(Float, default=0); last_reviewed_at: Mapped[datetime|None]=mapped_column(DateTime(timezone=True)); signals: Mapped[dict]=mapped_column(JSON, default=dict)
