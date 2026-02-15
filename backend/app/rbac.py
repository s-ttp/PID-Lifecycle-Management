"""Role-Based Access Control for PID sections."""
from typing import Dict, Set
from .models import Role, PIDStatus


# Define which roles can edit which sections
# Format: section_key -> set of roles that can edit
SECTION_EDIT_PERMISSIONS: Dict[str, Set[Role]] = {
    "identification": {Role.INITIATOR, Role.PM},
    "overview": {Role.INITIATOR, Role.PM, Role.HR, Role.EPMO},
    "financial": {Role.INITIATOR, Role.FINANCE},
    "sourcing": {Role.INITIATOR, Role.PM},
}

# Special permissions for HR (only resource_plan fields in overview)
HR_EDITABLE_FIELDS = {"resource_plan", "team_size", "hiring_needs", "contractor_needs"}

# Special permissions for EPMO (only governance fields in overview)
EPMO_EDITABLE_FIELDS = {"governance_score", "strategic_alignment", "risk_rating"}


class RBACService:
    """Service for checking role-based access control."""
    
    @staticmethod
    def can_edit_section(role: Role, section_key: str, pid_status: PIDStatus) -> bool:
        """Check if a role can edit a specific section."""
        # In draft status, initiator can edit everything
        if pid_status == PIDStatus.DRAFT and role == Role.INITIATOR:
            return True
        
        # In changes_requested, initiator and PM can edit
        if pid_status == PIDStatus.CHANGES_REQUESTED and role in [Role.INITIATOR, Role.PM]:
            return True
        
        # Check section-specific permissions
        allowed_roles = SECTION_EDIT_PERMISSIONS.get(section_key, set())
        return role in allowed_roles
    
    @staticmethod
    def can_edit_field(role: Role, section_key: str, field_name: str, pid_status: PIDStatus) -> bool:
        """Check if a role can edit a specific field within a section."""
        # In draft, initiator can edit everything
        if pid_status == PIDStatus.DRAFT and role == Role.INITIATOR:
            return True
        
        # HR can only edit specific fields in overview
        if role == Role.HR and section_key == "overview":
            return field_name in HR_EDITABLE_FIELDS
        
        # EPMO can only edit governance fields in overview
        if role == Role.EPMO and section_key == "overview":
            return field_name in EPMO_EDITABLE_FIELDS
        
        # For other roles, check section-level permission
        return RBACService.can_edit_section(role, section_key, pid_status)
    
    @staticmethod
    def can_view_section(role: Role, section_key: str) -> bool:
        """Check if a role can view a section. All roles can view all sections."""
        return True
    
    @staticmethod
    def can_take_action(role: Role, pid_status: PIDStatus) -> bool:
        """Check if a role can take workflow actions at the current stage."""
        from .workflow import STAGE_ROLE_MAP
        
        # Check if this role is responsible for the current stage
        responsible_role = STAGE_ROLE_MAP.get(pid_status)
        return responsible_role == role
    
    @staticmethod
    def get_editable_sections(role: Role, pid_status: PIDStatus) -> Set[str]:
        """Get set of sections a role can edit at current status."""
        if pid_status == PIDStatus.DRAFT and role == Role.INITIATOR:
            return set(SECTION_EDIT_PERMISSIONS.keys())
        
        if pid_status == PIDStatus.CHANGES_REQUESTED and role in [Role.INITIATOR, Role.PM]:
            return set(SECTION_EDIT_PERMISSIONS.keys())
        
        editable = set()
        for section, roles in SECTION_EDIT_PERMISSIONS.items():
            if role in roles:
                editable.add(section)
        return editable
    
    @staticmethod
    def filter_editable_fields(role: Role, section_key: str, data: dict, pid_status: PIDStatus) -> dict:
        """Filter data to only include fields the role can edit."""
        if pid_status == PIDStatus.DRAFT and role == Role.INITIATOR:
            return data
        
        if role == Role.HR and section_key == "overview":
            return {k: v for k, v in data.items() if k in HR_EDITABLE_FIELDS}
        
        if role == Role.EPMO and section_key == "overview":
            return {k: v for k, v in data.items() if k in EPMO_EDITABLE_FIELDS}
        
        return data


rbac = RBACService()
