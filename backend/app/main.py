"""Main FastAPI application with all routes."""
from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from datetime import datetime

from .config import get_settings
from .store import store
from .models import (
    LoginRequest, DemoLoginRequest, TokenResponse, UserResponse,
    PIDCreate, PIDUpdate, SectionUpdate, PIDResponse, PIDListItem,
    WorkflowAction, TaskItem, DashboardStats, Role, PIDStatus, Decision,
    AIDraftRequest, AICheckRequest, AISummaryRequest, AIChangesRequest, AIResponse
)
from .auth import (
    create_access_token, get_current_user, authenticate_user, 
    authenticate_demo_user, get_password_hash
)
from .workflow import workflow_engine, STAGE_NAMES
from .rbac import rbac
from .ai_service import ai_service

settings = get_settings()
app = FastAPI(title="PID Lifecycle Management", version="1.0.0")

# CORS middleware - allow all origins for demo
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for external access
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============== Auth Routes ==============

@app.post("/auth/login", response_model=TokenResponse)
async def login(request: LoginRequest):
    """Login with email and password."""
    user = authenticate_user(request.email, request.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    token = create_access_token({"sub": str(user["id"])})
    return TokenResponse(access_token=token)


@app.post("/auth/demo-login", response_model=TokenResponse)
async def demo_login(request: DemoLoginRequest):
    """Login as demo user by role."""
    user = authenticate_demo_user(request.role)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No demo user found for role: {request.role}"
        )
    token = create_access_token({"sub": str(user["id"])})
    return TokenResponse(access_token=token)


@app.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user."""
    return UserResponse(
        id=current_user["id"],
        name=current_user["name"],
        email=current_user["email"],
        role=Role(current_user["role"]),
        department=current_user["department"]
    )


# ============== PID Routes ==============

def enrich_pid(pid: dict) -> dict:
    """Add user names to PID for display."""
    creator = store.get_user_by_id(pid["created_by"])
    pid["created_by_name"] = creator["name"] if creator else "Unknown"
    
    # Enrich history entries with user names
    for entry in pid.get("history", []):
        user = store.get_user_by_id(entry.get("by"))
        entry["by_name"] = user["name"] if user else "Unknown"
    
    return pid


@app.get("/pids", response_model=List[PIDListItem])
async def list_pids(
    status: Optional[PIDStatus] = None,
    department: Optional[str] = None,
    created_by: Optional[int] = None,
    current_user: dict = Depends(get_current_user)
):
    """List PIDs with optional filters."""
    pids = store.get_pids()
    
    if status:
        pids = [p for p in pids if p["status"] == status.value]
    if department:
        pids = [p for p in pids if p["department"] == department]
    if created_by:
        pids = [p for p in pids if p["created_by"] == created_by]
    
    # Enrich with user names
    for pid in pids:
        creator = store.get_user_by_id(pid["created_by"])
        pid["created_by_name"] = creator["name"] if creator else "Unknown"
    
    return pids


@app.post("/pids", response_model=PIDResponse)
async def create_pid(
    request: PIDCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new PID in draft status."""
    now = datetime.utcnow().isoformat() + "Z"
    
    pid_data = {
        "title": request.title,
        "department": request.department,
        "created_by": current_user["id"],
        "status": PIDStatus.DRAFT.value,
        "current_stage": PIDStatus.DRAFT.value,
        "created_at": now,
        "updated_at": now,
        "sections": {},
        "section_versions": {},
        "section_history": {},
        "history": [
            {
                "stage": PIDStatus.DRAFT.value,
                "decision": Decision.CREATED.value,
                "by": current_user["id"],
                "at": now,
                "comment": None
            }
        ],
        "return_to_stage": None
    }
    
    pid = store.create_pid(pid_data)
    
    # Audit
    store.add_audit_event({
        "pid_id": pid["id"],
        "event": "pid_created",
        "payload": {"title": request.title, "user_id": current_user["id"]}
    })
    
    return enrich_pid(pid)


@app.get("/pids/{pid_id}", response_model=PIDResponse)
async def get_pid(
    pid_id: int,
    current_user: dict = Depends(get_current_user)
):
    """Get PID by ID."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    return enrich_pid(pid)


@app.patch("/pids/{pid_id}", response_model=PIDResponse)
async def update_pid(
    pid_id: int,
    request: PIDUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update PID metadata (title, department)."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    # Check permission
    user_role = Role(current_user["role"])
    pid_status = PIDStatus(pid["status"])
    
    if pid_status not in [PIDStatus.DRAFT, PIDStatus.CHANGES_REQUESTED]:
        raise HTTPException(status_code=403, detail="Cannot edit PID in current status")
    
    if pid_status == PIDStatus.DRAFT and pid["created_by"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only creator can edit draft PID")
    
    updates = {}
    if request.title:
        updates["title"] = request.title
    if request.department:
        updates["department"] = request.department
    
    if updates:
        pid = store.update_pid(pid_id, updates)
        store.add_audit_event({
            "pid_id": pid_id,
            "event": "pid_updated",
            "payload": {"updates": updates, "user_id": current_user["id"]}
        })
    
    return enrich_pid(pid)


# ============== Section Routes ==============

@app.get("/pids/{pid_id}/sections/{section_key}")
async def get_section(
    pid_id: int,
    section_key: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a specific section of a PID."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    user_role = Role(current_user["role"])
    if not rbac.can_view_section(user_role, section_key):
        raise HTTPException(status_code=403, detail="Cannot view this section")
    
    section_data = pid.get("sections", {}).get(section_key, {})
    version = pid.get("section_versions", {}).get(section_key, 0)
    
    return {
        "data": section_data,
        "version": version,
        "can_edit": rbac.can_edit_section(user_role, section_key, PIDStatus(pid["status"]))
    }


@app.put("/pids/{pid_id}/sections/{section_key}")
async def update_section(
    pid_id: int,
    section_key: str,
    request: SectionUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a specific section of a PID."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    user_role = Role(current_user["role"])
    pid_status = PIDStatus(pid["status"])
    
    if not rbac.can_edit_section(user_role, section_key, pid_status):
        raise HTTPException(
            status_code=403, 
            detail=f"Role {user_role.value} cannot edit {section_key} section in {pid_status.value} status"
        )
    
    # For HR and EPMO, filter to only allowed fields
    data_to_save = rbac.filter_editable_fields(user_role, section_key, request.data, pid_status)
    
    # Merge with existing data if partial update
    existing = pid.get("sections", {}).get(section_key, {})
    merged_data = {**existing, **data_to_save}
    
    store.update_pid_section(pid_id, section_key, merged_data)
    
    # Record in history
    version = pid.get("section_versions", {}).get(section_key, 0) + 1
    store.add_pid_history(pid_id, {
        "stage": pid["status"],
        "decision": Decision.UPDATED.value,
        "by": current_user["id"],
        "at": datetime.utcnow().isoformat() + "Z",
        "comment": f"Updated {section_key} section (v{version})"
    })
    
    store.add_audit_event({
        "pid_id": pid_id,
        "event": "section_updated",
        "payload": {
            "section": section_key,
            "version": version,
            "user_id": current_user["id"]
        }
    })
    
    return {"success": True, "version": version}


# ============== Workflow Routes ==============

@app.post("/pids/{pid_id}/submit")
async def submit_pid(
    pid_id: int,
    current_user: dict = Depends(get_current_user)
):
    """Submit PID to start workflow."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    user_role = Role(current_user["role"])
    pid_status = PIDStatus(pid["status"])
    
    if pid_status != PIDStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Can only submit from draft status")
    
    if pid["created_by"] != current_user["id"] and user_role != Role.PM:
        raise HTTPException(status_code=403, detail="Only creator or PM can submit")
    
    now = datetime.utcnow().isoformat() + "Z"
    
    # Transition to submitted, then auto-advance to PM review
    store.update_pid(pid_id, {
        "status": PIDStatus.PM_REVIEW.value,
        "current_stage": PIDStatus.PM_REVIEW.value
    })
    
    store.add_pid_history(pid_id, {
        "stage": PIDStatus.SUBMITTED.value,
        "decision": Decision.SUBMITTED.value,
        "by": current_user["id"],
        "at": now,
        "comment": None
    })
    
    store.add_audit_event({
        "pid_id": pid_id,
        "event": "pid_submitted",
        "payload": {"user_id": current_user["id"]}
    })
    
    return {"success": True, "new_status": PIDStatus.PM_REVIEW.value}


@app.post("/pids/{pid_id}/approve")
async def approve_pid(
    pid_id: int,
    request: WorkflowAction,
    current_user: dict = Depends(get_current_user)
):
    """Approve PID at current stage."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    user_role = Role(current_user["role"])
    pid_status = PIDStatus(pid["status"])
    
    can_transition, next_status = workflow_engine.can_transition(pid_status, Decision.APPROVED, user_role)
    
    if not can_transition:
        raise HTTPException(
            status_code=403, 
            detail=f"Role {user_role.value} cannot approve at stage {pid_status.value}"
        )
    
    now = datetime.utcnow().isoformat() + "Z"
    
    store.update_pid(pid_id, {
        "status": next_status.value,
        "current_stage": next_status.value
    })
    
    store.add_pid_history(pid_id, {
        "stage": pid_status.value,
        "decision": Decision.APPROVED.value,
        "by": current_user["id"],
        "at": now,
        "comment": request.comment
    })
    
    store.add_audit_event({
        "pid_id": pid_id,
        "event": "pid_approved",
        "payload": {
            "stage": pid_status.value,
            "user_id": current_user["id"],
            "comment": request.comment
        }
    })
    
    return {"success": True, "new_status": next_status.value}


@app.post("/pids/{pid_id}/reject")
async def reject_pid(
    pid_id: int,
    request: WorkflowAction,
    current_user: dict = Depends(get_current_user)
):
    """Reject PID at current stage."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    if not request.comment:
        raise HTTPException(status_code=400, detail="Rejection reason is required")
    
    user_role = Role(current_user["role"])
    pid_status = PIDStatus(pid["status"])
    
    can_transition, next_status = workflow_engine.can_transition(pid_status, Decision.REJECTED, user_role)
    
    if not can_transition:
        raise HTTPException(
            status_code=403, 
            detail=f"Role {user_role.value} cannot reject at stage {pid_status.value}"
        )
    
    now = datetime.utcnow().isoformat() + "Z"
    
    store.update_pid(pid_id, {
        "status": PIDStatus.REJECTED.value,
        "current_stage": PIDStatus.REJECTED.value
    })
    
    store.add_pid_history(pid_id, {
        "stage": pid_status.value,
        "decision": Decision.REJECTED.value,
        "by": current_user["id"],
        "at": now,
        "comment": request.comment
    })
    
    store.add_audit_event({
        "pid_id": pid_id,
        "event": "pid_rejected",
        "payload": {
            "stage": pid_status.value,
            "user_id": current_user["id"],
            "comment": request.comment
        }
    })
    
    return {"success": True, "new_status": PIDStatus.REJECTED.value}


@app.post("/pids/{pid_id}/request-changes")
async def request_changes(
    pid_id: int,
    request: WorkflowAction,
    current_user: dict = Depends(get_current_user)
):
    """Request changes to PID."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    if not request.comment:
        raise HTTPException(status_code=400, detail="Change request reason is required")
    
    user_role = Role(current_user["role"])
    pid_status = PIDStatus(pid["status"])
    
    can_transition, _ = workflow_engine.can_transition(pid_status, Decision.CHANGES_REQUESTED, user_role)
    
    if not can_transition:
        raise HTTPException(
            status_code=403, 
            detail=f"Role {user_role.value} cannot request changes at stage {pid_status.value}"
        )
    
    now = datetime.utcnow().isoformat() + "Z"
    
    store.update_pid(pid_id, {
        "status": PIDStatus.CHANGES_REQUESTED.value,
        "current_stage": PIDStatus.CHANGES_REQUESTED.value,
        "return_to_stage": pid_status.value  # Remember where to return after changes
    })
    
    store.add_pid_history(pid_id, {
        "stage": pid_status.value,
        "decision": Decision.CHANGES_REQUESTED.value,
        "by": current_user["id"],
        "at": now,
        "comment": request.comment
    })
    
    store.add_audit_event({
        "pid_id": pid_id,
        "event": "changes_requested",
        "payload": {
            "stage": pid_status.value,
            "user_id": current_user["id"],
            "comment": request.comment
        }
    })
    
    return {"success": True, "new_status": PIDStatus.CHANGES_REQUESTED.value}


@app.post("/pids/{pid_id}/resubmit")
async def resubmit_pid(
    pid_id: int,
    request: WorkflowAction,
    current_user: dict = Depends(get_current_user)
):
    """Resubmit PID after making changes."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    user_role = Role(current_user["role"])
    pid_status = PIDStatus(pid["status"])
    
    if pid_status != PIDStatus.CHANGES_REQUESTED:
        raise HTTPException(status_code=400, detail="Can only resubmit from changes_requested status")
    
    if user_role not in [Role.INITIATOR, Role.PM]:
        raise HTTPException(status_code=403, detail="Only Initiator or PM can resubmit")
    
    now = datetime.utcnow().isoformat() + "Z"
    
    # Return to the stage that requested changes
    return_stage = pid.get("return_to_stage", PIDStatus.PM_REVIEW.value)
    
    store.update_pid(pid_id, {
        "status": return_stage,
        "current_stage": return_stage,
        "return_to_stage": None
    })
    
    store.add_pid_history(pid_id, {
        "stage": PIDStatus.CHANGES_REQUESTED.value,
        "decision": Decision.RESUBMITTED.value,
        "by": current_user["id"],
        "at": now,
        "comment": request.comment
    })
    
    store.add_audit_event({
        "pid_id": pid_id,
        "event": "pid_resubmitted",
        "payload": {
            "user_id": current_user["id"],
            "return_to": return_stage,
            "comment": request.comment
        }
    })
    
    return {"success": True, "new_status": return_stage}


@app.get("/pids/{pid_id}/history")
async def get_pid_history(
    pid_id: int,
    current_user: dict = Depends(get_current_user)
):
    """Get complete history and audit trail for a PID."""
    pid = store.get_pid_by_id(pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    # Get approval history
    history = pid.get("history", [])
    for entry in history:
        user = store.get_user_by_id(entry.get("by"))
        entry["by_name"] = user["name"] if user else "Unknown"
    
    # Get audit events
    audit = store.get_audit_events(pid_id)
    
    return {
        "history": history,
        "audit": audit
    }


# ============== Task Routes ==============

@app.get("/tasks/my", response_model=List[TaskItem])
async def get_my_tasks(current_user: dict = Depends(get_current_user)):
    """Get pending tasks for current user based on role."""
    user_role = Role(current_user["role"])
    pids = store.get_pids()
    tasks = []
    
    for pid in pids:
        pid_status = PIDStatus(pid["status"])
        responsible_role = workflow_engine.get_responsible_role(pid_status)
        
        if responsible_role == user_role:
            # Find when it entered this stage
            waiting_since = pid["updated_at"]
            for entry in reversed(pid.get("history", [])):
                if entry.get("stage") == pid_status.value:
                    waiting_since = entry.get("at", pid["updated_at"])
                    break
            
            action = "Review and Approve/Reject"
            if pid_status == PIDStatus.CHANGES_REQUESTED:
                action = "Edit and Resubmit"
            elif pid_status == PIDStatus.DRAFT:
                action = "Complete and Submit"
            
            tasks.append(TaskItem(
                pid_id=pid["id"],
                pid_title=pid["title"],
                department=pid["department"],
                current_stage=STAGE_NAMES.get(pid_status, pid_status.value),
                action_required=action,
                waiting_since=datetime.fromisoformat(waiting_since.replace("Z", "+00:00"))
            ))
    
    return tasks


# ============== Dashboard Routes ==============

@app.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    """Get dashboard statistics."""
    pids = store.get_pids()
    
    # Count by status
    by_status = {}
    for pid in pids:
        status = pid["status"]
        by_status[status] = by_status.get(status, 0) + 1
    
    # Calculate average cycle time for approved PIDs
    approved_pids = [p for p in pids if p["status"] == PIDStatus.APPROVED.value]
    total_days = 0
    if approved_pids:
        for pid in approved_pids:
            created = datetime.fromisoformat(pid["created_at"].replace("Z", "+00:00"))
            updated = datetime.fromisoformat(pid["updated_at"].replace("Z", "+00:00"))
            total_days += (updated - created).days
        avg_cycle = total_days / len(approved_pids)
    else:
        avg_cycle = 0
    
    # Count stuck items (more than 3 days in current stage)
    now = datetime.utcnow()
    stuck_count = 0
    for pid in pids:
        if pid["status"] in [PIDStatus.APPROVED.value, PIDStatus.REJECTED.value]:
            continue
        updated = datetime.fromisoformat(pid["updated_at"].replace("Z", "+00:00"))
        if (now - updated.replace(tzinfo=None)).days > 3:
            stuck_count += 1
    
    return DashboardStats(
        total_pids=len(pids),
        by_status=by_status,
        avg_cycle_days=round(avg_cycle, 1),
        stuck_count=stuck_count
    )


@app.get("/dashboard/my-pids", response_model=List[PIDListItem])
async def get_my_pids(current_user: dict = Depends(get_current_user)):
    """Get PIDs created by current user."""
    pids = store.get_pids()
    my_pids = [p for p in pids if p["created_by"] == current_user["id"]]
    
    for pid in my_pids:
        pid["created_by_name"] = current_user["name"]
    
    return my_pids


# ============== AI Routes ==============

@app.post("/ai/draft", response_model=AIResponse)
async def ai_draft(
    request: AIDraftRequest,
    current_user: dict = Depends(get_current_user)
):
    """Generate draft content for a section using AI."""
    if not settings.ai_enabled:
        raise HTTPException(status_code=503, detail="AI features are disabled")
    
    result = await ai_service.generate_draft(request.section, request.brief, request.context)
    return AIResponse(
        success=result.get("success", False),
        content=result.get("content") or result.get("error")
    )


@app.post("/ai/check", response_model=AIResponse)
async def ai_check(
    request: AICheckRequest,
    current_user: dict = Depends(get_current_user)
):
    """Check PID sections for completeness and consistency."""
    if not settings.ai_enabled:
        raise HTTPException(status_code=503, detail="AI features are disabled")
    
    result = await ai_service.check_completeness(request.sections)
    return AIResponse(
        success=result.get("success", False),
        content=result.get("content") or result.get("error")
    )


@app.post("/ai/summary", response_model=AIResponse)
async def ai_summary(
    request: AISummaryRequest,
    current_user: dict = Depends(get_current_user)
):
    """Generate executive summary for approvers."""
    if not settings.ai_enabled:
        raise HTTPException(status_code=503, detail="AI features are disabled")
    
    pid = store.get_pid_by_id(request.pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    result = await ai_service.generate_summary(pid)
    return AIResponse(
        success=result.get("success", False),
        content=result.get("content") or result.get("error")
    )


@app.post("/ai/changes", response_model=AIResponse)
async def ai_changes(
    request: AIChangesRequest,
    current_user: dict = Depends(get_current_user)
):
    """Summarize changes between section versions."""
    if not settings.ai_enabled:
        raise HTTPException(status_code=503, detail="AI features are disabled")
    
    pid = store.get_pid_by_id(request.pid_id)
    if not pid:
        raise HTTPException(status_code=404, detail="PID not found")
    
    current_data = pid.get("sections", {}).get(request.section, {})
    history = pid.get("section_history", {}).get(request.section, [])
    
    if not history:
        return AIResponse(success=True, content="No previous version to compare.")
    
    previous_data = history[-1].get("data", {})
    
    result = await ai_service.summarize_changes(current_data, previous_data, request.section)
    return AIResponse(
        success=result.get("success", False),
        content=result.get("content") or result.get("error")
    )


@app.get("/ai/status")
async def ai_status():
    """Check if AI features are enabled."""
    return {
        "enabled": settings.ai_enabled,
        "model": settings.kimi_model if settings.ai_enabled else None
    }


# ============== Chat Routes ==============

from .chat_service import chat_service
from pydantic import BaseModel

class ChatRequest(BaseModel):
    message: str
    pid_id: Optional[int] = None
    conversation_history: Optional[List[dict]] = None


class ChatResponse(BaseModel):
    response: str
    actions: List[dict]
    pid_id: Optional[int]


@app.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user)
):
    """Process a chat message for natural language PID operations."""
    if not settings.ai_enabled:
        raise HTTPException(status_code=503, detail="Chat features require AI to be enabled")
    
    result = await chat_service.process_message(
        message=request.message,
        user_id=current_user["id"],
        pid_id=request.pid_id,
        conversation_history=request.conversation_history
    )
    
    return ChatResponse(
        response=result["response"],
        actions=result["actions"],
        pid_id=result["pid_id"]
    )


# ============== Health Check ==============

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "1.0.0"}
