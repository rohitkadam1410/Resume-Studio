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
