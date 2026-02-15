"""Pydantic models for API schemas."""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from enum import Enum


class Role(str, Enum):
    """User roles in the system."""
    INITIATOR = "initiator"
    PM = "pm"
    DEPT_MANAGER = "dept_manager"
    HR = "hr"
    FINANCE = "finance"
    EPMO = "epmo"
    QMC = "qmc"


class PIDStatus(str, Enum):
    """PID workflow statuses."""
    DRAFT = "draft"
    SUBMITTED = "submitted"
    PM_REVIEW = "pm_review"
    DEPT_MANAGER_REVIEW = "dept_manager_review"
    HR_REVIEW = "hr_review"
    FINANCE_REVIEW = "finance_review"
    EPMO_REVIEW = "epmo_review"
    QMC_REVIEW = "qmc_review"
    APPROVED = "approved"
    REJECTED = "rejected"
    CHANGES_REQUESTED = "changes_requested"


class Decision(str, Enum):
    """Approval decisions."""
    CREATED = "created"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    REJECTED = "rejected"
    CHANGES_REQUESTED = "changes_requested"
    RESUBMITTED = "resubmitted"
    UPDATED = "updated"


# Auth schemas
class LoginRequest(BaseModel):
    email: str
    password: str


class DemoLoginRequest(BaseModel):
    role: Role


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: Role
    department: str


# PID schemas
class PIDCreate(BaseModel):
    title: str
    department: str


class PIDUpdate(BaseModel):
    title: Optional[str] = None
    department: Optional[str] = None


class SectionUpdate(BaseModel):
    data: Dict[str, Any]


class HistoryEntry(BaseModel):
    stage: str
    decision: Decision
    by: int
    by_name: Optional[str] = None
    at: datetime
    comment: Optional[str] = None


class PIDResponse(BaseModel):
    id: int
    title: str
    department: str
    created_by: int
    created_by_name: Optional[str] = None
    status: PIDStatus
    current_stage: str
    created_at: datetime
    updated_at: datetime
    sections: Dict[str, Dict[str, Any]] = {}
    section_versions: Dict[str, int] = {}
    history: List[HistoryEntry] = []
    return_to_stage: Optional[str] = None


class PIDListItem(BaseModel):
    id: int
    title: str
    department: str
    created_by: int
    created_by_name: Optional[str] = None
    status: PIDStatus
    current_stage: str
    created_at: datetime
    updated_at: datetime


class WorkflowAction(BaseModel):
    comment: Optional[str] = None


# AI schemas
class AIDraftRequest(BaseModel):
    section: str
    brief: str
    context: Optional[Dict[str, Any]] = None


class AICheckRequest(BaseModel):
    sections: Dict[str, Dict[str, Any]]


class AISummaryRequest(BaseModel):
    pid_id: int


class AIChangesRequest(BaseModel):
    pid_id: int
    section: str


class AIResponse(BaseModel):
    success: bool
    content: Any
    disclaimer: str = "AI suggestions may be inaccurate—review before submitting."


# Task schemas
class TaskItem(BaseModel):
    pid_id: int
    pid_title: str
    department: str
    current_stage: str
    action_required: str
    waiting_since: datetime


# Dashboard schemas
class DashboardStats(BaseModel):
    total_pids: int
    by_status: Dict[str, int]
    avg_cycle_days: float
    stuck_count: int
