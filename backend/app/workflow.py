"""Workflow state machine for PID approval process."""
from typing import Dict, List, Optional, Tuple
from .models import PIDStatus, Role, Decision


# Define workflow transitions: current_status -> [(action, next_status, allowed_roles)]
WORKFLOW_TRANSITIONS: Dict[PIDStatus, List[Tuple[Decision, PIDStatus, List[Role]]]] = {
    PIDStatus.DRAFT: [
        (Decision.SUBMITTED, PIDStatus.SUBMITTED, [Role.INITIATOR]),
    ],
    PIDStatus.SUBMITTED: [
        # Auto-transition to PM review
    ],
    PIDStatus.PM_REVIEW: [
        (Decision.APPROVED, PIDStatus.DEPT_MANAGER_REVIEW, [Role.PM]),
        (Decision.REJECTED, PIDStatus.REJECTED, [Role.PM]),
        (Decision.CHANGES_REQUESTED, PIDStatus.CHANGES_REQUESTED, [Role.PM]),
    ],
    PIDStatus.DEPT_MANAGER_REVIEW: [
        (Decision.APPROVED, PIDStatus.HR_REVIEW, [Role.DEPT_MANAGER]),
        (Decision.REJECTED, PIDStatus.REJECTED, [Role.DEPT_MANAGER]),
        (Decision.CHANGES_REQUESTED, PIDStatus.CHANGES_REQUESTED, [Role.DEPT_MANAGER]),
    ],
    PIDStatus.HR_REVIEW: [
        (Decision.APPROVED, PIDStatus.FINANCE_REVIEW, [Role.HR]),
        (Decision.REJECTED, PIDStatus.REJECTED, [Role.HR]),
        (Decision.CHANGES_REQUESTED, PIDStatus.CHANGES_REQUESTED, [Role.HR]),
    ],
    PIDStatus.FINANCE_REVIEW: [
        (Decision.APPROVED, PIDStatus.EPMO_REVIEW, [Role.FINANCE]),
        (Decision.REJECTED, PIDStatus.REJECTED, [Role.FINANCE]),
        (Decision.CHANGES_REQUESTED, PIDStatus.CHANGES_REQUESTED, [Role.FINANCE]),
    ],
    PIDStatus.EPMO_REVIEW: [
        (Decision.APPROVED, PIDStatus.QMC_REVIEW, [Role.EPMO]),
        (Decision.REJECTED, PIDStatus.REJECTED, [Role.EPMO]),
        (Decision.CHANGES_REQUESTED, PIDStatus.CHANGES_REQUESTED, [Role.EPMO]),
    ],
    PIDStatus.QMC_REVIEW: [
        (Decision.APPROVED, PIDStatus.APPROVED, [Role.QMC]),
        (Decision.REJECTED, PIDStatus.REJECTED, [Role.QMC]),
        (Decision.CHANGES_REQUESTED, PIDStatus.CHANGES_REQUESTED, [Role.QMC]),
    ],
    PIDStatus.CHANGES_REQUESTED: [
        (Decision.RESUBMITTED, PIDStatus.SUBMITTED, [Role.INITIATOR, Role.PM]),
    ],
    PIDStatus.APPROVED: [],
    PIDStatus.REJECTED: [],
}

# Map stages to responsible roles
STAGE_ROLE_MAP: Dict[PIDStatus, Role] = {
    PIDStatus.DRAFT: Role.INITIATOR,
    PIDStatus.PM_REVIEW: Role.PM,
    PIDStatus.DEPT_MANAGER_REVIEW: Role.DEPT_MANAGER,
    PIDStatus.HR_REVIEW: Role.HR,
    PIDStatus.FINANCE_REVIEW: Role.FINANCE,
    PIDStatus.EPMO_REVIEW: Role.EPMO,
    PIDStatus.QMC_REVIEW: Role.QMC,
    PIDStatus.CHANGES_REQUESTED: Role.INITIATOR,
}

# Stage display names
STAGE_NAMES: Dict[PIDStatus, str] = {
    PIDStatus.DRAFT: "Draft",
    PIDStatus.SUBMITTED: "Submitted",
    PIDStatus.PM_REVIEW: "PM Review",
    PIDStatus.DEPT_MANAGER_REVIEW: "Department Manager Review",
    PIDStatus.HR_REVIEW: "HR Review",
    PIDStatus.FINANCE_REVIEW: "Finance Review",
    PIDStatus.EPMO_REVIEW: "EPMO Review",
    PIDStatus.QMC_REVIEW: "QMC Final Approval",
    PIDStatus.APPROVED: "Approved",
    PIDStatus.REJECTED: "Rejected",
    PIDStatus.CHANGES_REQUESTED: "Changes Requested",
}


class WorkflowEngine:
    """State machine engine for PID workflow."""
    
    @staticmethod
    def can_transition(current_status: PIDStatus, action: Decision, user_role: Role) -> Tuple[bool, Optional[PIDStatus]]:
        """Check if a transition is allowed and return the next status."""
        transitions = WORKFLOW_TRANSITIONS.get(current_status, [])
        
        for trans_action, next_status, allowed_roles in transitions:
            if trans_action == action and user_role in allowed_roles:
                return True, next_status
        
        return False, None
    
    @staticmethod
    def get_next_status_after_submit(current_status: PIDStatus) -> PIDStatus:
        """Get the next status after submission (auto-transition from SUBMITTED)."""
        if current_status == PIDStatus.SUBMITTED:
            return PIDStatus.PM_REVIEW
        return current_status
    
    @staticmethod
    def get_responsible_role(status: PIDStatus) -> Optional[Role]:
        """Get the role responsible for the current stage."""
        return STAGE_ROLE_MAP.get(status)
    
    @staticmethod
    def is_action_allowed(pid_status: PIDStatus, action: Decision, user_role: Role) -> bool:
        """Check if an action is allowed for the given role at the current status."""
        can_do, _ = WorkflowEngine.can_transition(pid_status, action, user_role)
        return can_do
    
    @staticmethod
    def get_available_actions(status: PIDStatus, user_role: Role) -> List[Decision]:
        """Get list of available actions for a role at current status."""
        transitions = WORKFLOW_TRANSITIONS.get(status, [])
        return [action for action, _, roles in transitions if user_role in roles]
    
    @staticmethod
    def get_stage_order() -> List[PIDStatus]:
        """Get ordered list of workflow stages for timeline display."""
        return [
            PIDStatus.DRAFT,
            PIDStatus.SUBMITTED,
            PIDStatus.PM_REVIEW,
            PIDStatus.DEPT_MANAGER_REVIEW,
            PIDStatus.HR_REVIEW,
            PIDStatus.FINANCE_REVIEW,
            PIDStatus.EPMO_REVIEW,
            PIDStatus.QMC_REVIEW,
            PIDStatus.APPROVED,
        ]
    
    @staticmethod
    def get_return_stage_after_changes(pid: dict) -> PIDStatus:
        """Determine which stage to return to after changes are made.
        
        Default: return to the stage that requested changes.
        """
        history = pid.get("history", [])
        # Find the last changes_requested entry
        for entry in reversed(history):
            if entry.get("decision") == Decision.CHANGES_REQUESTED.value:
                return PIDStatus(entry.get("stage", PIDStatus.PM_REVIEW.value))
        return PIDStatus.PM_REVIEW


workflow_engine = WorkflowEngine()
