import { EmailStatus, EmailSyncChange, TrackerApplication, ProfileResponse, MasterProfile, AnalyzeResponse, GenerateResponse, JdResponse, ResumeSaveData, UsageResponse, SectionAnalysis } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const getHeaders = (token?: string | null, isMultipart: boolean = false): HeadersInit => {
    const headers: HeadersInit = {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    if (!isMultipart) {
        // multipart/form-data boundary is set automatically by browser
        headers['Content-Type'] = 'application/json';
    }
    return headers;
};

export const api = {
    checkUsage: async (token?: string | null): Promise<UsageResponse> => {
        const headers = getHeaders(token);
        // Remove Content-Type for GET requests usually, but standard fetch handles it.
        // Explicitly cleaning it up for correctness if we were being strict, but empty {} is fine.
        const res = await fetch(`${API_BASE_URL}/api/usage`, { headers });
        if (!res.ok) throw new Error('Failed to fetch usage');
        return res.json();
    },

    fetchJD: async (url: string): Promise<JdResponse> => {
        const formData = new FormData();
        formData.append('url', url);
        const res = await fetch(`${API_BASE_URL}/fetch-jd`, {
            method: 'POST',
            body: formData,
        });
        if (!res.ok) throw new Error('Failed to fetch JD');
        return res.json();
    },

    analyzeResume: async (file: File, jobDescription: string, token?: string | null): Promise<AnalyzeResponse> => {
        const formData = new FormData();
        formData.append('resume', file);
        formData.append('job_description', jobDescription);

        const res = await fetch(`${API_BASE_URL}/analyze`, {
            method: 'POST',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}, // No Content-Type for FormData
            body: formData,
        });

        if (res.status === 403) {
            throw new Error('LIMIT_REACHED');
        }
        if (!res.ok) throw new Error('Analysis failed');
        return res.json();
    },

    generateResume: async (filename: string, sections: SectionAnalysis[]): Promise<GenerateResponse> => {
        const res = await fetch(`${API_BASE_URL}/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                filename,
                sections: sections.map(sec => ({
                    ...sec,
                    edits: sec.edits.filter(e => e.status !== 'rejected')
                }))
            }),
        });
        if (!res.ok) throw new Error('Generation failed');
        return res.json();
    },

    saveResume: async (data: ResumeSaveData, token: string): Promise<{ id: number; application_id?: number }> => {
        const res = await fetch(`${API_BASE_URL}/api/resume/save`, {
            method: 'POST',
            headers: getHeaders(token),
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Save failed');
        return res.json();
    },

    generateCoverLetter: async (data: {
        resume_text: string;
        job_description: string;
        company_name?: string;
        job_role?: string;
        tone?: string;
        extra_instructions?: string;
    }, token?: string | null): Promise<{ cover_letter: string; used_profile?: boolean }> => {
        const res = await fetch(`${API_BASE_URL}/api/cover-letter`, {
            method: 'POST',
            headers: getHeaders(token),
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Cover letter generation failed');
        return res.json();
    },

    updateApplicationStatus: async (applicationId: number, status: string, token: string) => {
        const formData = new FormData();
        formData.append('status', status);
        const res = await fetch(`${API_BASE_URL}/applications/${applicationId}/status`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData,
        });
        if (!res.ok) throw new Error('Status update failed');
        return res.json();
    },

    updateCoverLetter: async (applicationId: number, coverLetter: string, token: string) => {
        const res = await fetch(`${API_BASE_URL}/applications/${applicationId}/cover-letter`, {
            method: 'PATCH',
            headers: getHeaders(token),
            body: JSON.stringify({ cover_letter: coverLetter }),
        });
        if (!res.ok) throw new Error('Cover letter update failed');
        return res.json();
    }
,

    getApplication: async (id: number, token: string): Promise<TrackerApplication> => {
        const res = await fetch(`${API_BASE_URL}/applications/${id}`, { headers: getHeaders(token) });
        if (!res.ok) throw new Error('Application not found');
        return res.json();
    },

    getEmailStatus: async (token: string): Promise<EmailStatus> => {
        const res = await fetch(`${API_BASE_URL}/api/email/status`, { headers: getHeaders(token) });
        if (!res.ok) throw new Error('Failed to load email status');
        return res.json();
    },

    connectEmail: async (token: string): Promise<{ auth_url: string }> => {
        const res = await fetch(`${API_BASE_URL}/api/email/connect`, { headers: getHeaders(token) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || 'Could not start Gmail connection');
        return data;
    },

    syncEmail: async (token: string): Promise<{ checked: number; changes: EmailSyncChange[]; last_synced_at: string }> => {
        const res = await fetch(`${API_BASE_URL}/api/email/sync`, { method: 'POST', headers: getHeaders(token) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || 'Sync failed');
        return data;
    },

    disconnectEmail: async (token: string) => {
        const res = await fetch(`${API_BASE_URL}/api/email/disconnect`, { method: 'POST', headers: getHeaders(token) });
        if (!res.ok) throw new Error('Disconnect failed');
        return res.json();
    },

    getProfile: async (token: string): Promise<ProfileResponse> => {
        const res = await fetch(`${API_BASE_URL}/api/profile`, { headers: getHeaders(token) });
        if (res.status === 401) throw new Error('UNAUTHORIZED');
        if (!res.ok) throw new Error('Failed to load profile');
        return res.json();
    },

    importLinkedIn: async (file: File, token: string): Promise<ProfileResponse> => {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(`${API_BASE_URL}/api/profile/linkedin`, {
            method: 'POST',
            headers: getHeaders(token, true),
            body: formData,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || 'Import failed');
        return data;
    },

    saveProfile: async (profile: MasterProfile, token: string): Promise<ProfileResponse> => {
        const res = await fetch(`${API_BASE_URL}/api/profile`, {
            method: 'PUT',
            headers: getHeaders(token),
            body: JSON.stringify({ profile }),
        });
        if (!res.ok) throw new Error('Save failed');
        return res.json();
    },

    deleteProfile: async (token: string) => {
        const res = await fetch(`${API_BASE_URL}/api/profile`, { method: 'DELETE', headers: getHeaders(token) });
        if (!res.ok) throw new Error('Delete failed');
        return res.json();
    }
};
