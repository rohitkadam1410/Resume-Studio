"use client";
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/services/api';
import { MasterProfile } from '@/types';
import { Toast } from '@/components/Toast';

const card = "bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.12)]";

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
    return (
        <div className={`${card} p-6`}>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
                {count !== undefined && <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{count}</span>}
            </div>
            {children}
        </div>
    );
}

export default function ProfilePage() {
    const router = useRouter();
    const [token, setToken] = useState('');
    const [profile, setProfile] = useState<MasterProfile | null>(null);
    const [updatedAt, setUpdatedAt] = useState<string | undefined>();
    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [newSkill, setNewSkill] = useState('');
    const [dirty, setDirty] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const t = localStorage.getItem('auth_token');
        if (!t) { router.push('/login'); return; }
        setToken(t);
        api.getProfile(t)
            .then(d => { setProfile(d.profile); setUpdatedAt(d.updated_at); })
            .catch(e => {
                if (e.message === 'UNAUTHORIZED') { localStorage.removeItem('auth_token'); router.push('/login'); }
                else setToast({ message: 'Could not load your profile.', type: 'error' });
            })
            .finally(() => setLoading(false));
    }, [router]);

    const handleImport = async (file: File) => {
        setImporting(true);
        try {
            const d = await api.importLinkedIn(file, token);
            setProfile(d.profile);
            setUpdatedAt(d.updated_at);
            setDirty(false);
            setToast({ message: 'LinkedIn profile imported!', type: 'success' });
        } catch (e) {
            setToast({ message: e instanceof Error ? e.message : 'Import failed', type: 'error' });
        } finally {
            setImporting(false);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const update = (patch: Partial<MasterProfile>) => {
        if (!profile) return;
        setProfile({ ...profile, ...patch });
        setDirty(true);
    };

    const handleSave = async () => {
        if (!profile) return;
        setSaving(true);
        try {
            const d = await api.saveProfile(profile, token);
            setUpdatedAt(d.updated_at);
            setDirty(false);
            setToast({ message: 'Profile saved.', type: 'success' });
        } catch {
            setToast({ message: 'Could not save your profile.', type: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!window.confirm('Remove your imported profile? Cover letters will go back to using only your resume.')) return;
        await api.deleteProfile(token);
        setProfile(null);
        setDirty(false);
    };

    const addSkill = () => {
        const s = newSkill.trim();
        if (!s || !profile || profile.skills.includes(s)) return;
        update({ skills: [...profile.skills, s] });
        setNewSkill('');
    };

    if (loading) {
        return <div className="p-8 max-w-5xl mx-auto text-slate-500">Loading your profile...</div>;
    }

    return (
        <div className="p-8 max-w-5xl mx-auto space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <span className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold ring-1 ring-indigo-100">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                        Master profile
                    </span>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Your profile</h1>
                    <p className="text-slate-600 mt-1">Everything you&apos;ve done, in one place. Cover letters draw on this, not just one resume.</p>
                </div>
                {profile && (
                    <div className="flex gap-2">
                        <button onClick={() => fileRef.current?.click()} disabled={importing}
                            className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                            {importing ? 'Importing...' : 'Re-import from LinkedIn'}
                        </button>
                        <button onClick={handleSave} disabled={!dirty || saving}
                            className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 shadow-sm">
                            {saving ? 'Saving...' : dirty ? 'Save changes' : 'Saved'}
                        </button>
                    </div>
                )}
            </div>

            <input ref={fileRef} type="file" accept=".zip,application/zip" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImport(f); }} />

            {!profile ? (
                <div className={`${card} p-8`}>
                    <div className="grid md:grid-cols-2 gap-8 items-center">
                        <div>
                            <h2 className="text-xl font-semibold text-slate-900 mb-2">Import from LinkedIn</h2>
                            <p className="text-slate-600 text-sm mb-5">LinkedIn doesn&apos;t let apps read your profile directly, but you can download your own data and upload it here. It takes a couple of minutes.</p>
                            <ol className="space-y-3 text-sm text-slate-700">
                                {[
                                    <>On LinkedIn, open <b>Settings &amp; Privacy → Data privacy → Get a copy of your data</b>.</>,
                                    <>Choose <b>&quot;Want something in particular?&quot;</b> and tick <b>Profile, Positions, Education, Skills, Projects, Certifications</b> (or download everything).</>,
                                    <>Click <b>Request archive</b>. LinkedIn emails you a link, usually within about 10 minutes.</>,
                                    <>Download the ZIP and upload it here as is. No need to unzip.</>,
                                ].map((step, i) => (
                                    <li key={i} className="flex gap-3">
                                        <span className="w-6 h-6 shrink-0 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center ring-1 ring-indigo-100">{i + 1}</span>
                                        <span>{step}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                        <button onClick={() => fileRef.current?.click()} disabled={importing}
                            className="h-full min-h-[220px] rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50 transition-colors flex flex-col items-center justify-center text-center p-6 disabled:opacity-60">
                            <svg className="w-10 h-10 text-indigo-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                            <span className="font-semibold text-slate-900">{importing ? 'Importing...' : 'Upload LinkedIn ZIP'}</span>
                            <span className="text-xs text-slate-500 mt-1">Only profile files are read. Messages and connections are ignored.</span>
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <div className={`${card} p-6`}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-900">{profile.name || 'Your name'}</h2>
                                {profile.location && <p className="text-sm text-slate-500">{profile.location}</p>}
                            </div>
                            {updatedAt && <span className="text-xs text-slate-400">Updated {new Date(updatedAt).toLocaleDateString()}</span>}
                        </div>
                        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mt-5 mb-1">Headline</label>
                        <input value={profile.headline} onChange={(e) => update({ headline: e.target.value })}
                            className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 focus:border-indigo-400 outline-none" />
                        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mt-4 mb-1">Summary</label>
                        <textarea value={profile.summary} onChange={(e) => update({ summary: e.target.value })} rows={4}
                            className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-slate-800 focus:border-indigo-400 outline-none resize-y" />
                    </div>

                    <Section title="Skills" count={profile.skills.length}>
                        <div className="flex flex-wrap gap-2 mb-4">
                            {profile.skills.map(s => (
                                <span key={s} className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-slate-100 text-slate-700 text-sm">
                                    {s}
                                    <button onClick={() => update({ skills: profile.skills.filter(x => x !== s) })}
                                        className="w-5 h-5 rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700" title={`Remove ${s}`}>×</button>
                                </span>
                            ))}
                            {profile.skills.length === 0 && <span className="text-sm text-slate-400">No skills yet.</span>}
                        </div>
                        <div className="flex gap-2">
                            <input value={newSkill} onChange={(e) => setNewSkill(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') addSkill(); }}
                                placeholder="Add a skill, e.g. LangChain"
                                className="flex-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:border-indigo-400 outline-none" />
                            <button onClick={addSkill} className="px-4 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800">Add</button>
                        </div>
                    </Section>

                    <Section title="Experience" count={profile.positions.length}>
                        <div className="space-y-5">
                            {profile.positions.map((p, i) => (
                                <div key={i} className="relative pl-5 border-l-2 border-indigo-100">
                                    <span className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-indigo-500"></span>
                                    <p className="font-semibold text-slate-900">{p.title} <span className="font-normal text-slate-500">· {p.company}</span></p>
                                    <p className="text-xs text-slate-500">{[p.start, p.end].filter(Boolean).join(' – ')}{p.location ? ` · ${p.location}` : ''}</p>
                                    {p.description && <p className="text-sm text-slate-700 mt-1.5 whitespace-pre-wrap">{p.description}</p>}
                                </div>
                            ))}
                            {profile.positions.length === 0 && <p className="text-sm text-slate-400">No positions in the export.</p>}
                        </div>
                    </Section>

                    <div className="grid md:grid-cols-2 gap-6">
                        <Section title="Projects" count={profile.projects.length}>
                            <div className="space-y-3">
                                {profile.projects.map((p, i) => (
                                    <div key={i}>
                                        <p className="font-semibold text-slate-900 text-sm">{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{p.title} ↗</a> : p.title}</p>
                                        {p.description && <p className="text-sm text-slate-600">{p.description}</p>}
                                    </div>
                                ))}
                                {profile.projects.length === 0 && <p className="text-sm text-slate-400">No projects in the export.</p>}
                            </div>
                        </Section>
                        <Section title="Education" count={profile.education.length}>
                            <div className="space-y-3">
                                {profile.education.map((e, i) => (
                                    <div key={i}>
                                        <p className="font-semibold text-slate-900 text-sm">{e.school}</p>
                                        <p className="text-sm text-slate-600">{[e.degree, [e.start, e.end].filter(Boolean).join(' – ')].filter(Boolean).join(' · ')}</p>
                                        {e.activities && <p className="text-xs text-slate-500">{e.activities}</p>}
                                    </div>
                                ))}
                                {profile.education.length === 0 && <p className="text-sm text-slate-400">No education in the export.</p>}
                            </div>
                        </Section>
                    </div>

                    {profile.certifications.length > 0 && (
                        <Section title="Certifications" count={profile.certifications.length}>
                            <ul className="space-y-1.5 text-sm text-slate-700">
                                {profile.certifications.map((c, i) => (
                                    <li key={i}><span className="font-medium">{c.name}</span>{c.authority && <span className="text-slate-500"> · {c.authority}</span>}{c.date && <span className="text-slate-400"> · {c.date}</span>}</li>
                                ))}
                            </ul>
                        </Section>
                    )}

                    <div className="flex justify-end">
                        <button onClick={handleDelete} className="text-sm text-red-600 hover:underline">Remove imported profile</button>
                    </div>
                </>
            )}

            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
}
