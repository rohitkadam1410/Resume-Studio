import React, { useState } from 'react';
import { 
    SectionAnalysis, 
    JobUnderstanding, 
    CandidateFit, 
    RecruiterPitch, 
    InterviewPrep, 
    FinalVerdict 
} from '../../types';
import { CoverLetterEditor } from './CoverLetterEditor';

interface AnalysisReviewProps {
    jobUnderstanding?: JobUnderstanding;
    candidateFit?: CandidateFit;
    proposedSummary?: string;
    sections: SectionAnalysis[];
    skillsImprovements?: string[];
    atsKeywords?: string[];
    structureSuggestions?: string[];
    coverLetter?: string;
    setCoverLetter: (text: string) => void;
    isGeneratingCover: boolean;
    onGenerateCoverLetter: (tone: string, extraInstructions: string) => void;
    coverUsedProfile?: boolean;
    recruiterPitch?: RecruiterPitch;
    interviewPrep?: InterviewPrep;
    finalVerdict?: FinalVerdict;
    isAuthenticated: boolean;
    isSaving: boolean;
    onSaveClick: () => void;
    onUpdateSuggestion: (sectionIndex: number, editIndex: number, newValue: string) => void;
    onSuggestionStatus: (sectionIndex: number, editIndex: number, newStatus: 'accepted' | 'rejected' | 'pending') => void;
}

export const AnalysisReview: React.FC<AnalysisReviewProps> = ({
    jobUnderstanding, candidateFit, proposedSummary, sections,
    skillsImprovements, atsKeywords, structureSuggestions,
    coverLetter, setCoverLetter, isGeneratingCover, onGenerateCoverLetter, coverUsedProfile,
    recruiterPitch, interviewPrep, finalVerdict,
    isAuthenticated, isSaving, onSaveClick,
    onUpdateSuggestion, onSuggestionStatus
}) => {
    const [step, setStep] = useState<'analysis' | 'improvements'>('analysis');

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (step === 'analysis') {
        return (
            <div className="pt-4 space-y-8 animate-fade-in-up">
                <div className="flex items-center">
                    <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold mr-3">3</span>
                    <label className="text-lg font-semibold text-slate-800">Review Analysis</label>
                </div>
                <p className="text-slate-600">Review the AI&apos;s comprehensive analysis of your fit for this role.</p>

                {/* Section 1: Job Understanding */}
                {jobUnderstanding && (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-6">
                        <h3 className="text-xl font-bold text-slate-800 mb-4 border-b border-slate-200/70 pb-2">1. Job Understanding</h3>
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Company Needs</p>
                                <p className="text-slate-700">{jobUnderstanding.company_needs}</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Core Responsibilities</p>
                                    <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                                        {jobUnderstanding.core_responsibilities.map((r, i) => <li key={i}>{r}</li>)}
                                    </ul>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Key Technical Skills</p>
                                    <div className="flex flex-wrap gap-2">
                                        {jobUnderstanding.key_technical_skills.map((s, i) => (
                                            <span key={i} className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-md border border-indigo-100">{s}</span>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Leadership Expectations</p>
                                    <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                                        {jobUnderstanding.leadership_expectations.map((l, i) => <li key={i}>{l}</li>)}
                                    </ul>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Hidden Signals</p>
                                    <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                                        {jobUnderstanding.hidden_signals.map((h, i) => <li key={i}>{h}</li>)}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Section 2: Candidate Fit Assessment */}
                {candidateFit && (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-6">
                        <div className="flex justify-between items-center mb-4 border-b border-slate-200/70 pb-2">
                            <h3 className="text-xl font-bold text-slate-800">2. Candidate Fit Assessment</h3>
                            <div className="flex items-center space-x-3">
                                <span className={`px-3 py-1 rounded-full text-sm font-bold ${candidateFit.is_competitive ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                    {candidateFit.is_competitive ? 'Competitive' : 'Needs Work'}
                                </span>
                                <span className="text-xl font-extrabold text-indigo-600">{candidateFit.fit_percentage}</span>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                                <h4 className="text-green-700 font-bold mb-3">Strong Alignment</h4>
                                <ul className="space-y-1">
                                    {candidateFit.strong_alignment.map((item, i) => (
                                        <li key={i} className="flex items-start text-sm text-slate-700"><span className="mr-2 text-green-500">•</span>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                                <h4 className="text-blue-700 font-bold mb-3">Moderate Alignment</h4>
                                <ul className="space-y-1">
                                    {candidateFit.moderate_alignment.map((item, i) => (
                                        <li key={i} className="flex items-start text-sm text-slate-700"><span className="mr-2 text-blue-500">•</span>{item}</li>
                                    ))}
                                </ul>
                            </div>
                            <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                                <h4 className="text-orange-700 font-bold mb-3">Potential Gaps</h4>
                                <ul className="space-y-1">
                                    {candidateFit.potential_gaps.map((item, i) => (
                                        <li key={i} className="flex items-start text-sm text-slate-700"><span className="mr-2 text-orange-500">•</span>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}

                {/* Section 6 & 7: Recruiter Pitch & Interview Prep (Moved to Analysis view for logical flow) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {recruiterPitch && (
                        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-2xl border border-indigo-100 shadow-sm">
                            <h3 className="text-xl font-bold text-indigo-900 mb-4 border-b border-indigo-200 pb-2">Recruiter Pitch</h3>
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wide mb-1">LinkedIn Pitch (1-2 sentences)</p>
                                    <p className="text-slate-700 text-sm italic border-l-2 border-indigo-300 pl-3 py-1">{recruiterPitch.linkedin_pitch}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-indigo-600 uppercase tracking-wide mb-1">Elevator Pitch (30s)</p>
                                    <p className="text-slate-700 text-sm italic border-l-2 border-indigo-300 pl-3 py-1">{recruiterPitch.elevator_pitch}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {finalVerdict && (
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                            <h3 className="text-xl font-bold text-slate-800 mb-4 border-b border-slate-200/70 pb-2">Final Verdict</h3>
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Overall Competitiveness</p>
                                    <p className="text-slate-700">{finalVerdict.overall_competitiveness}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Major Strengths</p>
                                    <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                                        {finalVerdict.major_strengths.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                                <div className="bg-red-50 p-3 rounded-lg border border-red-100 mt-2">
                                    <p className="text-xs font-bold text-red-600 uppercase tracking-wide mb-1">Biggest Improvement Needed</p>
                                    <p className="text-slate-800 text-sm">{finalVerdict.biggest_improvement_needed}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex justify-end pt-4">
                    <button
                        onClick={() => { setStep('improvements'); scrollToTop(); }}
                        className="py-3 px-8 rounded-xl font-bold text-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg transition-all transform hover:-translate-y-0.5"
                    >
                        Next: Resume Optimization →
                    </button>
                </div>
            </div>
        );
    }

    // Step === 'improvements'
    return (
        <div className="pt-4 space-y-8 animate-fade-in-up">
            <div className="flex items-center justify-between">
                <div className="flex items-center">
                    <span className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold mr-3">4</span>
                    <label className="text-lg font-semibold text-slate-800">Resume Optimization & Structural Changes</label>
                </div>
                <button
                    onClick={() => { setStep('analysis'); scrollToTop(); }}
                    className="text-indigo-600 hover:text-indigo-800 text-sm font-semibold flex items-center"
                >
                    ← Back to Analysis
                </button>
            </div>
            <p className="text-slate-600">Review the suggested improvements and edit the content before saving your new resume.</p>

            {/* Proposed Summary */}
            {proposedSummary && (
                <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 rounded-2xl shadow-lg mb-8 text-white">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Optimized Professional Summary</h3>
                    <p className="text-slate-200 leading-relaxed italic border-l-4 border-indigo-500 pl-4 text-lg">{proposedSummary}</p>
                </div>
            )}

            {/* Structure & Skills Suggestions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {structureSuggestions && structureSuggestions.length > 0 && (
                    <div className="bg-orange-50 p-5 rounded-2xl border border-orange-100">
                        <h3 className="text-md font-bold text-orange-800 mb-3 flex items-center">
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                            Structure Suggestions
                        </h3>
                        <ul className="list-disc list-inside text-sm text-slate-700 space-y-2">
                            {structureSuggestions.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                    </div>
                )}
                
                <div className="space-y-4">
                    {skillsImprovements && skillsImprovements.length > 0 && (
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                            <h3 className="text-sm font-bold text-blue-800 mb-2">Skills to Add / Improve</h3>
                            <div className="flex flex-wrap gap-2">
                                {skillsImprovements.map((s, i) => <span key={i} className="px-2 py-1 bg-white text-blue-700 text-xs rounded-md shadow-sm border border-blue-200">{s}</span>)}
                            </div>
                        </div>
                    )}
                    {atsKeywords && atsKeywords.length > 0 && (
                        <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                            <h3 className="text-sm font-bold text-purple-800 mb-2">Missing ATS Keywords</h3>
                            <div className="flex flex-wrap gap-2">
                                {atsKeywords.map((s, i) => <span key={i} className="px-2 py-1 bg-white text-purple-700 text-xs rounded-md shadow-sm border border-purple-200">{s}</span>)}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Experience Modifications / Interactive DOCX Auto Edit Blocks */}
            <h3 className="text-xl font-bold text-slate-800 mt-10 mb-6 border-b border-slate-200 pb-2">Experience & Project Bullet Improvements</h3>
            <div className="space-y-8">
                {sections.map((section, sectionIdx) => (
                    <div key={sectionIdx} className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="text-xl font-bold text-slate-800 mb-4 pb-2">{section.section_name}</h3>

                        {/* Gaps ONLY */}
                        {section.gaps && section.gaps.length > 0 && (
                            <div className="mb-4 bg-orange-50 p-4 rounded-xl border border-orange-100 opacity-80">
                                <h4 className="text-xs font-bold uppercase text-orange-600 tracking-wide mb-2">Identified Gaps (Reference)</h4>
                                <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                                    {section.gaps.map((gap, i) => <li key={i}>{gap}</li>)}
                                </ul>
                            </div>
                        )}

                        {/* Suggestions */}
                        {section.suggestions && section.suggestions.length > 0 && (
                            <div className="mb-6 bg-blue-50 p-4 rounded-xl border border-blue-100">
                                <h4 className="text-xs font-bold uppercase text-blue-600 tracking-wide mb-2">Strategic Advice</h4>
                                <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                                    {section.suggestions.map((suggestion, i) => <li key={i}>{suggestion}</li>)}
                                </ul>
                            </div>
                        )}

                        {/* Edits */}
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-sm leading-relaxed text-slate-700 whitespace-pre-wrap font-sans">
                            {(() => {
                                if (!section.original_text) {
                                    return section.edits.length === 0 ?
                                        <p className="italic text-slate-400">No edits suggested.</p> :
                                        section.edits.map((edit, editIdx) => (
                                            <div key={editIdx} className={`mb-4 border-b pb-4 last:border-0 rounded-lg p-3 transition-colors ${edit.status === 'accepted' ? 'bg-green-50 border-green-100' : edit.status === 'rejected' ? 'bg-slate-100 opacity-60' : 'bg-white'}`}>
                                                <div className="flex justify-between items-start mb-2">
                                                    <span className={`text-xs font-bold uppercase tracking-wider ${edit.status === 'accepted' ? 'text-green-600' : edit.status === 'rejected' ? 'text-slate-500' : 'text-indigo-500'}`}>
                                                        {edit.status === 'accepted' ? '✓ Accepted' : edit.status === 'rejected' ? '✕ Rejected' : 'Suggestion'}
                                                    </span>
                                                    <div className="flex space-x-1">
                                                        {edit.status !== 'accepted' && (
                                                            <button
                                                                onClick={() => onSuggestionStatus(sectionIdx, editIdx, 'accepted')}
                                                                className="p-1 hover:bg-green-100 text-green-600 rounded"
                                                                title="Accept"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                                                            </button>
                                                        )}
                                                        {edit.status !== 'rejected' && (
                                                            <button
                                                                onClick={() => onSuggestionStatus(sectionIdx, editIdx, 'rejected')}
                                                                className="p-1 hover:bg-red-100 text-red-500 rounded"
                                                                title="Reject"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                                            </button>
                                                        )}
                                                        {edit.status !== 'pending' && (
                                                            <button
                                                                onClick={() => onSuggestionStatus(sectionIdx, editIdx, 'pending')}
                                                                className="p-1 hover:bg-slate-200 text-slate-400 rounded"
                                                                title="Reset"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="line-through decoration-red-400 decoration-2 opacity-60 text-slate-500 mb-1 text-xs">{edit.target_text}</div>
                                                <textarea
                                                    className={`w-full p-2 border rounded text-sm focus:ring-2 outline-none ${edit.status === 'rejected' ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-green-50 border-green-200 text-green-800 focus:ring-green-500/20'}`}
                                                    value={edit.new_content}
                                                    onChange={(e) => onUpdateSuggestion(sectionIdx, editIdx, e.target.value)}
                                                    disabled={edit.status === 'rejected'}
                                                />
                                            </div>
                                        ));
                                }

                                const text = section.original_text;
                                const elements = [];
                                let lastIndex = 0;

                                // Find edits positions
                                const sortedEdits = [...section.edits].map((e, i) => {
                                    const pos = text.indexOf(e.target_text);
                                    return { ...e, origIdx: i, pos };
                                }).filter(e => e.pos !== -1).sort((a, b) => a.pos - b.pos);

                                // Filter overlapping edits
                                const validEdits = [];
                                let currentCoverageLimit = -1;
                                for (const edit of sortedEdits) {
                                    if (edit.pos >= currentCoverageLimit) {
                                        validEdits.push(edit);
                                        currentCoverageLimit = edit.pos + edit.target_text.length;
                                    }
                                }

                                validEdits.forEach((edit) => {
                                    if (edit.pos > lastIndex) {
                                        elements.push(<span key={`pre-${edit.origIdx}`}>{text.substring(lastIndex, edit.pos)}</span>);
                                    }

                                    elements.push(
                                        <span key={`edit-${edit.origIdx}`} className="mx-1 inline-block align-top group relative">
                                            <span className="line-through decoration-red-400 decoration-2 opacity-60 text-slate-500 mr-1 bg-red-50/50 px-1 rounded cursor-help" title={edit.rationale}>
                                                {edit.target_text}
                                            </span>
                                            <textarea
                                                className="inline-block min-w-[300px] w-full max-w-full p-2 bg-green-50 border border-green-200 text-green-900 rounded text-sm mt-1 focus:ring-2 focus:ring-green-500/20 outline-none resize-y shadow-inner"
                                                rows={Math.max(2, Math.ceil(edit.new_content.length / 60))}
                                                value={edit.new_content}
                                                onChange={(e) => onUpdateSuggestion(sectionIdx, edit.origIdx, e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                            <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-xs p-2 rounded -top-8 left-0 shadow-lg pointer-events-none w-max max-w-xs z-10">
                                                {edit.rationale}
                                            </div>
                                        </span>
                                    );
                                    lastIndex = edit.pos + edit.target_text.length;
                                });

                                if (lastIndex < text.length) {
                                    elements.push(<span key="end">{text.substring(lastIndex)}</span>);
                                }

                                return elements;
                            })()}
                        </div>
                    </div>
                ))}
            </div>

            {/* Extras: Cover Letter & Interview Prep */}
            <div className="grid grid-cols-1 gap-8 mt-10">
                <CoverLetterEditor
                    coverLetter={coverLetter || ''}
                    setCoverLetter={setCoverLetter}
                    isGenerating={isGeneratingCover}
                    onRegenerate={onGenerateCoverLetter}
                    usedProfile={coverUsedProfile}
                />
                
                {interviewPrep && (
                    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-6 rounded-2xl border border-indigo-100 shadow-sm">
                        <h3 className="text-xl font-bold text-indigo-900 mb-6">Interview Preparation</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-white p-4 rounded-xl shadow-sm border border-indigo-50">
                                <h4 className="text-sm font-bold uppercase text-indigo-600 mb-3 border-b pb-2">Technical</h4>
                                <ul className="list-decimal list-inside text-sm text-slate-700 space-y-2">
                                    {interviewPrep.technical_questions.map((q, i) => <li key={i}>{q}</li>)}
                                </ul>
                            </div>
                            <div className="bg-white p-4 rounded-xl shadow-sm border border-indigo-50">
                                <h4 className="text-sm font-bold uppercase text-indigo-600 mb-3 border-b pb-2">System Design</h4>
                                <ul className="list-decimal list-inside text-sm text-slate-700 space-y-2">
                                    {interviewPrep.system_design_questions.map((q, i) => <li key={i}>{q}</li>)}
                                </ul>
                            </div>
                            <div className="bg-white p-4 rounded-xl shadow-sm border border-indigo-50">
                                <h4 className="text-sm font-bold uppercase text-indigo-600 mb-3 border-b pb-2">Behavioral</h4>
                                <ul className="list-decimal list-inside text-sm text-slate-700 space-y-2">
                                    {interviewPrep.behavioral_questions.map((q, i) => <li key={i}>{q}</li>)}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="flex gap-4 pt-6">
                <button
                    onClick={() => { setStep('analysis'); scrollToTop(); }}
                    className="flex-1 py-4 px-6 rounded-xl font-bold text-lg border-2 border-slate-200 text-slate-600 hover:bg-slate-50 transition-all font-sans"
                >
                    ← Back to Analysis
                </button>
                <button
                    onClick={onSaveClick}
                    disabled={isSaving}
                    className={`flex-[2] py-4 px-6 rounded-xl font-bold text-lg shadow-lg transition-all transform duration-200 font-sans
                ${isSaving
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                            : 'bg-green-600 hover:bg-green-700 text-white hover:shadow-green-500/30 hover:-translate-y-0.5 active:translate-y-0'
                        }`}
                >
                    {isSaving ? 'Saving...' : (isAuthenticated ? 'Save Resume + Cover Letter to Tracker' : 'Login to Save')}
                </button>
            </div>
        </div>
    );
};
