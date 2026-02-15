// API client for backend communication

// Use the same host as the current page, but port 8081 for the backend
const API_BASE = typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:8080`
    : 'http://localhost:8080';

class ApiClient {
    private token: string | null = null;

    setToken(token: string | null) {
        this.token = token;
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
    }

    getToken(): string | null {
        if (!this.token) {
            this.token = localStorage.getItem('token');
        }
        return this.token;
    }

    private async request<T>(
        path: string,
        options: RequestInit = {}
    ): Promise<T> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...((options.headers as Record<string, string>) || {}),
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers,
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
            throw new Error(error.detail || `HTTP ${response.status}`);
        }

        return response.json();
    }

    // Auth
    async login(email: string, password: string): Promise<{ access_token: string }> {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    }

    async demoLogin(role: string): Promise<{ access_token: string }> {
        return this.request('/auth/demo-login', {
            method: 'POST',
            body: JSON.stringify({ role }),
        });
    }

    async getMe(): Promise<import('./types').User> {
        return this.request('/auth/me');
    }

    // PIDs
    async listPIDs(params?: {
        status?: string;
        department?: string;
        created_by?: number;
    }): Promise<import('./types').PIDListItem[]> {
        const searchParams = new URLSearchParams();
        if (params?.status) searchParams.set('status', params.status);
        if (params?.department) searchParams.set('department', params.department);
        if (params?.created_by) searchParams.set('created_by', params.created_by.toString());

        const query = searchParams.toString();
        return this.request(`/pids${query ? `?${query}` : ''}`);
    }

    async createPID(title: string, department: string): Promise<import('./types').PID> {
        return this.request('/pids', {
            method: 'POST',
            body: JSON.stringify({ title, department }),
        });
    }

    async getPID(id: number): Promise<import('./types').PID> {
        return this.request(`/pids/${id}`);
    }

    async updatePID(id: number, data: { title?: string; department?: string }): Promise<import('./types').PID> {
        return this.request(`/pids/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    // Sections
    async getSection(pidId: number, sectionKey: string): Promise<{
        data: Record<string, unknown>;
        version: number;
        can_edit: boolean;
    }> {
        return this.request(`/pids/${pidId}/sections/${sectionKey}`);
    }

    async updateSection(pidId: number, sectionKey: string, data: Record<string, unknown>): Promise<{ success: boolean; version: number }> {
        return this.request(`/pids/${pidId}/sections/${sectionKey}`, {
            method: 'PUT',
            body: JSON.stringify({ data }),
        });
    }

    // Workflow
    async submitPID(id: number): Promise<{ success: boolean; new_status: string }> {
        return this.request(`/pids/${id}/submit`, { method: 'POST' });
    }

    async approvePID(id: number, comment?: string): Promise<{ success: boolean; new_status: string }> {
        return this.request(`/pids/${id}/approve`, {
            method: 'POST',
            body: JSON.stringify({ comment }),
        });
    }

    async rejectPID(id: number, comment: string): Promise<{ success: boolean; new_status: string }> {
        return this.request(`/pids/${id}/reject`, {
            method: 'POST',
            body: JSON.stringify({ comment }),
        });
    }

    async requestChanges(id: number, comment: string): Promise<{ success: boolean; new_status: string }> {
        return this.request(`/pids/${id}/request-changes`, {
            method: 'POST',
            body: JSON.stringify({ comment }),
        });
    }

    async resubmitPID(id: number, comment?: string): Promise<{ success: boolean; new_status: string }> {
        return this.request(`/pids/${id}/resubmit`, {
            method: 'POST',
            body: JSON.stringify({ comment }),
        });
    }

    async getPIDHistory(id: number): Promise<{
        history: import('./types').HistoryEntry[];
        audit: unknown[];
    }> {
        return this.request(`/pids/${id}/history`);
    }

    // Tasks & Dashboard
    async getMyTasks(): Promise<import('./types').TaskItem[]> {
        return this.request('/tasks/my');
    }

    async getDashboardStats(): Promise<import('./types').DashboardStats> {
        return this.request('/dashboard/stats');
    }

    async getMyPIDs(): Promise<import('./types').PIDListItem[]> {
        return this.request('/dashboard/my-pids');
    }

    // AI
    async getAIStatus(): Promise<{ enabled: boolean; model?: string }> {
        return this.request('/ai/status');
    }

    async aiDraft(section: string, brief: string, context?: Record<string, unknown>): Promise<import('./types').AIResponse> {
        return this.request('/ai/draft', {
            method: 'POST',
            body: JSON.stringify({ section, brief, context }),
        });
    }

    async aiCheck(sections: Record<string, Record<string, unknown>>): Promise<import('./types').AIResponse> {
        return this.request('/ai/check', {
            method: 'POST',
            body: JSON.stringify({ sections }),
        });
    }

    async aiSummary(pidId: number): Promise<import('./types').AIResponse> {
        return this.request('/ai/summary', {
            method: 'POST',
            body: JSON.stringify({ pid_id: pidId }),
        });
    }

    async aiChanges(pidId: number, section: string): Promise<import('./types').AIResponse> {
        return this.request('/ai/changes', {
            method: 'POST',
            body: JSON.stringify({ pid_id: pidId, section }),
        });
    }

    // Chat
    async chat(
        message: string,
        pidId?: number,
        conversationHistory?: Array<{ role: string; content: string }>
    ): Promise<{
        response: string;
        actions: Array<{
            function: string;
            args: Record<string, unknown>;
            result: Record<string, unknown>;
        }>;
        pid_id?: number;
    }> {
        return this.request('/chat', {
            method: 'POST',
            body: JSON.stringify({
                message,
                pid_id: pidId,
                conversation_history: conversationHistory,
            }),
        });
    }
}

export const api = new ApiClient();
