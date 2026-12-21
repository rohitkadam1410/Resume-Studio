export interface EditSuggestion {
    target_text: string;
    new_content: string;
    action: string;
    rationale?: string;
    status?: 'pending' | 'accepted' | 'rejected';
}

export interface ToastState {
    message: string;
    type: 'success' | 'error' | 'info';
}

export interface SectionAnalysis {
    section_name: string;
    original_text?: string;
    gaps: string[];
    suggestions?: string[];
    edits: EditSuggestion[];
}

export interface ResumeSaveData {
    filename: string;
    original_text: string;
    tailored_text: string;
    tailored_sections: SectionAnalysis[];
    company_name: string;
    job_role: string;
    job_description: string;
    initial_score: number;
    projected_score: number;
    job_link?: string;
    cover_letter?: string;
    application_id?: number;
}

export interface TrackerApplication {
    id: number;
    company_name: string;
    job_role: string;
    job_link?: string;
    status: string;
    job_description?: string;
    cover_letter?: string;
    saved_resume_id?: number;
    date_applied?: string;
}

export interface EmailStatus {
    configured: boolean;
    connected: boolean;
    email_address?: string | null;
    last_synced_at?: string | null;
}

export interface EmailSyncChange {
    application_id: number;
    company: string;
    role: string;
    action: 'added' | 'updated';
    from?: string;
    status: string;
    subject: string;
}

export interface ProfilePosition { company: string; title: string; location?: string; start?: string; end?: string; description?: string; }
export interface ProfileEducation { school: string; degree?: string; start?: string; end?: string; notes?: string; activities?: string; }
export interface ProfileProject { title: string; description?: string; url?: string; start?: string; end?: string; }
export interface ProfileCertification { name: string; authority?: string; date?: string; url?: string; }

export interface MasterProfile {
    name: string;
    headline: string;
    summary: string;
    location?: string;
    positions: ProfilePosition[];
    education: ProfileEducation[];
    skills: string[];
    projects: ProfileProject[];
    certifications: ProfileCertification[];
    languages?: { name: string; proficiency?: string }[];
    honors?: { title: string; description?: string; date?: string }[];
    courses?: string[];
    source_files?: string[];
}

export interface ProfileResponse {
    profile: MasterProfile | null;
    updated_at?: string;
    source?: string;
}

export interface UsageResponse {
    usage_count: number;
    is_unlimited: boolean;
    remaining: number;
}

export interface JdResponse {
    job_description?: string;
    company?: string;
    role?: string;
}

export interface JobUnderstanding {
    company_needs: string;
    core_responsibilities: string[];
    key_technical_skills: string[];
    leadership_expectations: string[];
    hidden_signals: string[];
}

export interface CandidateFit {
    strong_alignment: string[];
    moderate_alignment: string[];
    potential_gaps: string[];
    is_competitive: boolean;
    fit_percentage: string;
}

export interface RecruiterPitch {
    linkedin_pitch: string;
    elevator_pitch: string;
}

export interface InterviewPrep {
    technical_questions: string[];
    system_design_questions: string[];
    behavioral_questions: string[];
}

export interface FinalVerdict {
    overall_competitiveness: string;
    major_strengths: string[];
    biggest_improvement_needed: string;
}

export interface AnalyzeResponse {
    job_understanding?: JobUnderstanding;
    candidate_fit?: CandidateFit;
    proposed_summary?: string;
    sections?: SectionAnalysis[];
    skills_improvements?: string[];
    ats_keywords?: string[];
    structure_suggestions?: string[];
    cover_letter?: string;
    recruiter_pitch?: RecruiterPitch;
    interview_prep?: InterviewPrep;
    final_verdict?: FinalVerdict;
    
    filename: string;
    initial_score?: number;
    projected_score?: number;
    company_name?: string;
    job_title?: string;
    resume_text?: string;
}

export interface GenerateResponse {
    download_url?: string;
    pdf_path?: string;
}
