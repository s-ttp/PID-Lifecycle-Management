// TypeScript types for the PID application

export type Role = 'initiator' | 'pm' | 'dept_manager' | 'hr' | 'finance' | 'epmo' | 'qmc';

export type PIDStatus =
    | 'draft'
    | 'submitted'
    | 'pm_review'
    | 'dept_manager_review'
    | 'hr_review'
    | 'finance_review'
    | 'epmo_review'
    | 'qmc_review'
    | 'approved'
    | 'rejected'
    | 'changes_requested';

export type Decision =
    | 'created'
    | 'submitted'
    | 'approved'
    | 'rejected'
    | 'changes_requested'
    | 'resubmitted'
    | 'updated';

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    department: string;
}

export interface HistoryEntry {
    stage: string;
    decision: Decision;
    by: number;
    by_name?: string;
    at: string;
    comment?: string;
}

export interface PID {
    id: number;
    title: string;
    department: string;
    created_by: number;
    created_by_name?: string;
    status: PIDStatus;
    current_stage: string;
    created_at: string;
    updated_at: string;
    sections: Record<string, Record<string, unknown>>;
    section_versions: Record<string, number>;
    history: HistoryEntry[];
    return_to_stage?: string;
}

export interface PIDListItem {
    id: number;
    title: string;
    department: string;
    created_by: number;
    created_by_name?: string;
    status: PIDStatus;
    current_stage: string;
    created_at: string;
    updated_at: string;
}

export interface TaskItem {
    pid_id: number;
    pid_title: string;
    department: string;
    current_stage: string;
    action_required: string;
    waiting_since: string;
}

export interface DashboardStats {
    total_pids: number;
    by_status: Record<string, number>;
    avg_cycle_days: number;
    stuck_count: number;
}

export interface AIResponse {
    success: boolean;
    content: string;
    disclaimer: string;
}

// Form data types for each section
export interface IdentificationSection {
    project_name?: string;
    project_code?: string;
    sponsor?: string;
    project_owner?: string;
    start_date?: string;
    end_date?: string;
}

export interface OverviewSection {
    objectives?: string;
    scope?: string;
    benefits?: string;
    deliverables?: string;
    success_criteria?: string;
    resource_plan?: string;
    team_size?: number;
    hiring_needs?: string;
    contractor_needs?: string;
    governance_score?: number;
    strategic_alignment?: string;
    risk_rating?: string;
}

export interface FinancialSection {
    budget?: number;
    currency?: string;
    cost_breakdown?: Record<string, number>;
    funding_source?: string;
    roi_estimate?: string;
}

export interface SourcingSection {
    approach?: string;
    vendor_criteria?: string;
    make_vs_buy?: string;
}

// Role display names
export const ROLE_NAMES: Record<Role, string> = {
    initiator: 'Initiator',
    pm: 'Project Manager',
    dept_manager: 'Department Manager',
    hr: 'HR',
    finance: 'Finance',
    epmo: 'EPMO',
    qmc: 'QMC',
};

// Status display names
export const STATUS_NAMES: Record<PIDStatus, string> = {
    draft: 'Draft',
    submitted: 'Submitted',
    pm_review: 'PM Review',
    dept_manager_review: 'Dept Manager Review',
    hr_review: 'HR Review',
    finance_review: 'Finance Review',
    epmo_review: 'EPMO Review',
    qmc_review: 'QMC Final Approval',
    approved: 'Approved',
    rejected: 'Rejected',
    changes_requested: 'Changes Requested',
};

// Status colors for UI
export const STATUS_COLORS: Record<PIDStatus, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
    draft: 'default',
    submitted: 'info',
    pm_review: 'primary',
    dept_manager_review: 'primary',
    hr_review: 'primary',
    finance_review: 'primary',
    epmo_review: 'primary',
    qmc_review: 'warning',
    approved: 'success',
    rejected: 'error',
    changes_requested: 'warning',
};
