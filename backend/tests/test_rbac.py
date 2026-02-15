"""Tests for RBAC permissions."""
import pytest
from app.rbac import rbac, SECTION_EDIT_PERMISSIONS
from app.models import Role, PIDStatus


class TestSectionEditPermissions:
    """Test section-level edit permissions."""
    
    def test_initiator_can_edit_all_in_draft(self):
        """Initiator can edit all sections in draft status."""
        for section in ["identification", "overview", "financial", "sourcing"]:
            assert rbac.can_edit_section(Role.INITIATOR, section, PIDStatus.DRAFT) is True
    
    def test_initiator_cannot_edit_after_submission_except_allowed_sections(self):
        """Initiator can still edit identification after submission (section permission applies)."""
        # Initiator is in SECTION_EDIT_PERMISSIONS for identification
        assert rbac.can_edit_section(Role.INITIATOR, "identification", PIDStatus.PM_REVIEW) is True
        # But cannot edit financial
        assert rbac.can_edit_section(Role.INITIATOR, "financial", PIDStatus.PM_REVIEW) is False
    
    def test_initiator_can_edit_when_changes_requested(self):
        """Initiator can edit sections when changes are requested."""
        for section in ["identification", "overview", "financial", "sourcing"]:
            assert rbac.can_edit_section(Role.INITIATOR, section, PIDStatus.CHANGES_REQUESTED) is True
    
    def test_pm_can_edit_overview_and_sourcing(self):
        """PM can edit overview and sourcing sections."""
        assert rbac.can_edit_section(Role.PM, "overview", PIDStatus.PM_REVIEW) is True
        assert rbac.can_edit_section(Role.PM, "sourcing", PIDStatus.PM_REVIEW) is True
    
    def test_pm_cannot_edit_financial(self):
        """PM cannot edit financial section."""
        assert rbac.can_edit_section(Role.PM, "financial", PIDStatus.PM_REVIEW) is False
    
    def test_finance_can_edit_financial(self):
        """Finance can edit financial section."""
        assert rbac.can_edit_section(Role.FINANCE, "financial", PIDStatus.FINANCE_REVIEW) is True
    
    def test_finance_cannot_edit_overview(self):
        """Finance cannot edit overview section."""
        assert rbac.can_edit_section(Role.FINANCE, "overview", PIDStatus.FINANCE_REVIEW) is False
    
    def test_hr_can_edit_overview(self):
        """HR can edit overview section (for resource plan fields)."""
        assert rbac.can_edit_section(Role.HR, "overview", PIDStatus.HR_REVIEW) is True
    
    def test_qmc_cannot_edit_any_section(self):
        """QMC is read-only and cannot edit any section."""
        for section in ["identification", "overview", "financial", "sourcing"]:
            assert rbac.can_edit_section(Role.QMC, section, PIDStatus.QMC_REVIEW) is False


class TestFieldLevelPermissions:
    """Test field-level edit permissions for HR and EPMO."""
    
    def test_hr_can_edit_resource_plan_fields(self):
        """HR can edit resource plan fields in overview."""
        assert rbac.can_edit_field(Role.HR, "overview", "resource_plan", PIDStatus.HR_REVIEW) is True
        assert rbac.can_edit_field(Role.HR, "overview", "team_size", PIDStatus.HR_REVIEW) is True
        assert rbac.can_edit_field(Role.HR, "overview", "hiring_needs", PIDStatus.HR_REVIEW) is True
    
    def test_hr_cannot_edit_other_overview_fields(self):
        """HR cannot edit non-resource fields in overview."""
        assert rbac.can_edit_field(Role.HR, "overview", "objectives", PIDStatus.HR_REVIEW) is False
        assert rbac.can_edit_field(Role.HR, "overview", "scope", PIDStatus.HR_REVIEW) is False
    
    def test_epmo_can_edit_governance_fields(self):
        """EPMO can edit governance fields in overview."""
        assert rbac.can_edit_field(Role.EPMO, "overview", "governance_score", PIDStatus.EPMO_REVIEW) is True
        assert rbac.can_edit_field(Role.EPMO, "overview", "strategic_alignment", PIDStatus.EPMO_REVIEW) is True
        assert rbac.can_edit_field(Role.EPMO, "overview", "risk_rating", PIDStatus.EPMO_REVIEW) is True
    
    def test_epmo_cannot_edit_other_overview_fields(self):
        """EPMO cannot edit non-governance fields in overview."""
        assert rbac.can_edit_field(Role.EPMO, "overview", "objectives", PIDStatus.EPMO_REVIEW) is False


class TestViewPermissions:
    """Test view permissions."""
    
    def test_all_roles_can_view_all_sections(self):
        """All roles can view all sections."""
        roles = [Role.INITIATOR, Role.PM, Role.DEPT_MANAGER, Role.HR, Role.FINANCE, Role.EPMO, Role.QMC]
        sections = ["identification", "overview", "financial", "sourcing"]
        
        for role in roles:
            for section in sections:
                assert rbac.can_view_section(role, section) is True


class TestActionPermissions:
    """Test workflow action permissions."""
    
    def test_pm_can_take_action_at_pm_review(self):
        """PM can take action at PM review stage."""
        assert rbac.can_take_action(Role.PM, PIDStatus.PM_REVIEW) is True
    
    def test_pm_cannot_take_action_at_finance_review(self):
        """PM cannot take action at finance review stage."""
        assert rbac.can_take_action(Role.PM, PIDStatus.FINANCE_REVIEW) is False
    
    def test_finance_can_take_action_at_finance_review(self):
        """Finance can take action at finance review stage."""
        assert rbac.can_take_action(Role.FINANCE, PIDStatus.FINANCE_REVIEW) is True
    
    def test_qmc_can_take_action_at_qmc_review(self):
        """QMC can take action at QMC review stage."""
        assert rbac.can_take_action(Role.QMC, PIDStatus.QMC_REVIEW) is True


class TestEditableSections:
    """Test getting editable sections for a role."""
    
    def test_initiator_editable_sections_in_draft(self):
        """Initiator can edit all sections in draft."""
        sections = rbac.get_editable_sections(Role.INITIATOR, PIDStatus.DRAFT)
        assert sections == {"identification", "overview", "financial", "sourcing"}
    
    def test_finance_editable_sections(self):
        """Finance can only edit financial section."""
        sections = rbac.get_editable_sections(Role.FINANCE, PIDStatus.FINANCE_REVIEW)
        assert "financial" in sections


class TestFieldFiltering:
    """Test field filtering for partial editors."""
    
    def test_hr_filtered_fields(self):
        """HR only gets resource plan fields."""
        data = {
            "objectives": "Test",
            "scope": "Test",
            "resource_plan": "5 developers",
            "team_size": 5
        }
        filtered = rbac.filter_editable_fields(Role.HR, "overview", data, PIDStatus.HR_REVIEW)
        assert "resource_plan" in filtered
        assert "team_size" in filtered
        assert "objectives" not in filtered
        assert "scope" not in filtered
