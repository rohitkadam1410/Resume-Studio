import React, { useState } from 'react';

interface CoverLetterEditorProps {
    coverLetter: string;
    setCoverLetter: (text: string) => void;
    isGenerating: boolean;
    onRegenerate: (tone: string, extraInstructions: string) => void;
    usedProfile?: boolean;
}

const TONES = [
    { value: 'professional', label: 'Professional' },
    { value: 'enthusiastic', label: 'Enthusiastic' },
    { value: 'concise', label: 'Concise' },
];

export const CoverLetterEditor: React.FC<CoverLetterEditorProps> = ({
    coverLetter, setCoverLetter, isGenerating, onRegenerate, usedProfile
}) => {
    const [tone, setTone] = useState('professional');
    const [extra, setExtra] = useState('');
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(coverLetter);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const wordCount = coverLetter.trim() ? coverLetter.trim().split(/\s+/).length : 0;

    return (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-violet-500"></div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 ml-2">
                <h3 className="text-xl font-bold text-slate-800">Cover Letter</h3>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{wordCount} words</span>
                    <button
                        onClick={handleCopy}
                        disabled={!coverLetter}
                        className="px-3 py-1.5 text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-white disabled:opacity-50"
                    >
                        {copied ? 'Copied!' : 'Copy'}
                    </button>
                </div>
            </div>

            <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder={isGenerating ? 'Writing your cover letter...' : 'Your cover letter will appear here. Click Generate to write one.'}
                className="w-full min-h-[320px] p-4 ml-2 rounded-xl border border-slate-200 bg-slate-50/50 font-serif leading-relaxed text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none resize-y"
                style={{ width: 'calc(100% - 0.5rem)' }}
            />

            <div className="flex flex-wrap items-center gap-3 mt-4 ml-2">
                <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="p-2 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white"
                >
                    {TONES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <input
                    type="text"
                    value={extra}
                    onChange={(e) => setExtra(e.target.value)}
                    placeholder="Optional: e.g. mention my hackathon win, keep it shorter"
                    className="flex-1 min-w-[200px] p-2 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white"
                />
                <button
                    onClick={() => onRegenerate(tone, extra)}
                    disabled={isGenerating}
                    className="px-4 py-2 text-sm font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-50"
                >
                    {isGenerating ? 'Writing...' : coverLetter ? 'Regenerate' : 'Generate'}
                </button>
            </div>
            <p className="text-xs text-slate-500 mt-2 ml-2">
                {usedProfile
                    ? <>Written from your resume <span className="font-semibold text-indigo-600">and your LinkedIn profile</span>. Edit freely; your edits are saved with the application.</>
                    : <>Written only from what&apos;s in your resume. <a href="/profile" className="text-indigo-600 font-semibold hover:underline">Import your LinkedIn profile</a> so regenerated letters can draw on all your experience.</>}
            </p>
        </div>
    );
};
