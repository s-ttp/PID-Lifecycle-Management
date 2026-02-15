"""Tests for workflow state machine."""
import pytest
from app.workflow import workflow_engine, WORKFLOW_TRANSITIONS
from app.models import PIDStatus, Decision, Role


class TestWorkflowTransitions:
    """Test workflow state transitions."""
    
    def test_submit_from_draft_allowed_for_initiator(self):
        """Initiator can submit from draft."""
        can, next_status = workflow_engine.can_transition(
            PIDStatus.DRAFT, Decision.SUBMITTED, Role.INITIATOR
        )
        assert can is True
        assert next_status == PIDStatus.SUBMITTED
    
    def test_submit_from_draft_not_allowed_for_pm(self):
        """PM cannot submit from draft (only initiator can)."""
        can, _ = workflow_engine.can_transition(
            PIDStatus.DRAFT, Decision.SUBMITTED, Role.PM
        )
        assert can is False
    
    def test_pm_can_approve_at_pm_review(self):
        """PM can approve at PM review stage."""
        can, next_status = workflow_engine.can_transition(
            PIDStatus.PM_REVIEW, Decision.APPROVED, Role.PM
        )
        assert can is True
        assert next_status == PIDStatus.DEPT_MANAGER_REVIEW
    
    def test_finance_cannot_approve_at_pm_review(self):
        """Finance cannot approve at PM review stage."""
        can, _ = workflow_engine.can_transition(
            PIDStatus.PM_REVIEW, Decision.APPROVED, Role.FINANCE
        )
        assert can is False
    
    def test_finance_can_approve_at_finance_review(self):
        """Finance can approve at finance review stage."""
        can, next_status = workflow_engine.can_transition(
            PIDStatus.FINANCE_REVIEW, Decision.APPROVED, Role.FINANCE
        )
        assert can is True
        assert next_status == PIDStatus.EPMO_REVIEW
    
    def test_qmc_final_approval(self):
        """QMC can give final approval."""
        can, next_status = workflow_engine.can_transition(
            PIDStatus.QMC_REVIEW, Decision.APPROVED, Role.QMC
        )
        assert can is True
        assert next_status == PIDStatus.APPROVED
    
    def test_any_reviewer_can_request_changes(self):
        """PM can request changes at PM review."""
        can, next_status = workflow_engine.can_transition(
            PIDStatus.PM_REVIEW, Decision.CHANGES_REQUESTED, Role.PM
        )
        assert can is True
        assert next_status == PIDStatus.CHANGES_REQUESTED
    
    def test_any_reviewer_can_reject(self):
        """HR can reject at HR review."""
        can, next_status = workflow_engine.can_transition(
            PIDStatus.HR_REVIEW, Decision.REJECTED, Role.HR
        )
        assert can is True
        assert next_status == PIDStatus.REJECTED
    
    def test_resubmit_from_changes_requested(self):
        """Initiator can resubmit after changes requested."""
        can, next_status = workflow_engine.can_transition(
            PIDStatus.CHANGES_REQUESTED, Decision.RESUBMITTED, Role.INITIATOR
        )
        assert can is True
        assert next_status == PIDStatus.SUBMITTED
    
    def test_no_action_from_approved_status(self):
        """No further actions possible from approved status."""
        actions = workflow_engine.get_available_actions(PIDStatus.APPROVED, Role.QMC)
        assert actions == []
    
    def test_no_action_from_rejected_status(self):
        """No further actions possible from rejected status."""
        actions = workflow_engine.get_available_actions(PIDStatus.REJECTED, Role.PM)
        assert actions == []


class TestStageRoleMapping:
    """Test stage to role mappings."""
    
    def test_pm_responsible_for_pm_review(self):
        """PM is responsible for PM review stage."""
        role = workflow_engine.get_responsible_role(PIDStatus.PM_REVIEW)
        assert role == Role.PM
    
    def test_finance_responsible_for_finance_review(self):
        """Finance is responsible for finance review stage."""
        role = workflow_engine.get_responsible_role(PIDStatus.FINANCE_REVIEW)
        assert role == Role.FINANCE
    
    def test_qmc_responsible_for_qmc_review(self):
        """QMC is responsible for QMC review stage."""
        role = workflow_engine.get_responsible_role(PIDStatus.QMC_REVIEW)
        assert role == Role.QMC


class TestAvailableActions:
    """Test available actions per role per stage."""
    
    def test_pm_actions_at_pm_review(self):
        """PM has approve, reject, request_changes at PM review."""
        actions = workflow_engine.get_available_actions(PIDStatus.PM_REVIEW, Role.PM)
        assert Decision.APPROVED in actions
        assert Decision.REJECTED in actions
        assert Decision.CHANGES_REQUESTED in actions
    
    def test_finance_no_actions_at_pm_review(self):
        """Finance has no actions at PM review."""
        actions = workflow_engine.get_available_actions(PIDStatus.PM_REVIEW, Role.FINANCE)
        assert actions == []
    
    def test_initiator_can_submit_from_draft(self):
        """Initiator can submit from draft."""
        actions = workflow_engine.get_available_actions(PIDStatus.DRAFT, Role.INITIATOR)
        assert Decision.SUBMITTED in actions
