import React, { useState } from 'react';
import Link from 'next/link';

interface ApplicationReadyProps {
    companyName: string;
    jobRole: string;
    jobLink: string;
    coverLetter: string;
    applicationId: number | null;
    isMarkedApplied: boolean;
    onMarkApplied: () => void;
    onDownload: () => void;
    isDownloading: boolean;
}

export const ApplicationReady: React.FC<ApplicationReadyProps> = ({
    companyName, jobRole, jobLink, coverLetter, applicationId,
    isMarkedApplied, onMarkApplied, onDownload, isDownloading
}) => {
    const [copied, setCopied] = useState(false);

    const copyLetter = async () => {
        await navigator.clipboard.writeText(coverLetter);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="p-6 rounded-2xl border-2 border-green-200 bg-green-50 space-y-4 animate-fade-in-up">
            <div>
                <h3 className="text-xl font-bold text-green-900">Application ready</h3>
                <p className="text-green-800 text-sm">
                    {jobRole || 'Role'} at {companyName || 'Company'} has been saved to your tracker
                    {isMarkedApplied ? ' and marked as Applied.' : ' as "Ready to Apply".'}
                </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button onClick={onDownload} disabled={isDownloading}
                    className="py-3 px-4 rounded-xl font-bold bg-white border border-green-300 text-green-900 hover:bg-green-100 disabled:opacity-50">
                    {isDownloading ? 'Preparing...' : '1. Download resume'}
                </button>
                <button onClick={copyLetter} disabled={!coverLetter}
                    className="py-3 px-4 rounded-xl font-bold bg-white border border-green-300 text-green-900 hover:bg-green-100 disabled:opacity-50">
                    {copied ? 'Copied!' : coverLetter ? '2. Copy cover letter' : 'No cover letter'}
                </button>
                {jobLink ? (
                    <a href={jobLink} target="_blank" rel="noopener noreferrer"
                        className="py-3 px-4 rounded-xl font-bold text-center bg-white border border-green-300 text-green-900 hover:bg-green-100">
                        3. Open job posting ↗
                    </a>
                ) : (
                    <span className="py-3 px-4 rounded-xl text-center text-sm text-green-700 bg-white/50 border border-green-200">3. Apply on the company site</span>
                )}
                <button onClick={onMarkApplied} disabled={isMarkedApplied || !applicationId}
                    className="py-3 px-4 rounded-xl font-bold bg-green-600 text-white hover:bg-green-700 disabled:opacity-60">
                    {isMarkedApplied ? '✓ Marked as applied' : '4. Mark as applied'}
                </button>
            </div>
            <Link href="/tracker" className="inline-block text-sm font-semibold text-green-800 hover:underline">View in tracker →</Link>
        </div>
    );
};
