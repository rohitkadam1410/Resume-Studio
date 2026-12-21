"use client";
import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/services/api';
import { EmailStatus, EmailSyncChange } from '@/types';

export default function EmailSyncCard({ onSynced }: { onSynced: () => void }) {
    const [status, setStatus] = useState<EmailStatus | null>(null);
    const [syncing, setSyncing] = useState(false);
    const [changes, setChanges] = useState<EmailSyncChange[] | null>(null);
    const [checked, setChecked] = useState(0);
    const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);

    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';

    const load = useCallback(() => {
        if (!token) return;
        api.getEmailStatus(token).then(setStatus).catch(() => setStatus(null));
    }, [token]);

    const runSync = useCallback(async () => {
        setSyncing(true);
        setNote(null);
        try {
            const r = await api.syncEmail(token);
            setChanges(r.changes);
            setChecked(r.checked);
            setStatus(s => (s ? { ...s, last_synced_at: r.last_synced_at } : s));
            if (r.changes.length) onSynced();
        } catch (e) {
            setNote({ text: e instanceof Error ? e.message : 'Sync failed', error: true });
        } finally {
            setSyncing(false);
        }
    }, [token, onSynced]);

    useEffect(() => {
        load();
        // Coming back from Google's sign-in page
        const params = new URLSearchParams(window.location.search);
        const result = params.get('email');
        if (result) {
            window.history.replaceState(null, '', '/tracker');
            if (result === 'connected') {
                setNote({ text: 'Gmail connected. Checking your recent job emails…' });
                runSync();
            } else if (result === 'cancelled') {
                setNote({ text: 'Gmail connection was cancelled.', error: true });
            } else {
                setNote({ text: 'Could not connect Gmail. Please try again.', error: true });
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const connect = async () => {
        try {
            const { auth_url } = await api.connectEmail(token);
            window.location.href = auth_url;
        } catch (e) {
            setNote({ text: e instanceof Error ? e.message : 'Could not start Gmail connection', error: true });
        }
    };

    const disconnect = async () => {
        if (!window.confirm('Disconnect Gmail? Your tracker stays as it is.')) return;
        await api.disconnectEmail(token);
        setChanges(null);
        load();
    };

    if (!status) return null;

    return (
        <div className="mb-8 bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.12)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 ring-1 ring-indigo-100 flex items-center justify-center text-indigo-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    </div>
                    <div>
                        <p className="font-semibold text-slate-900">Email sync</p>
                        <p className="text-sm text-slate-500">
                            {status.connected
                                ? <>Connected to <b className="text-slate-700">{status.email_address}</b>{status.last_synced_at ? ` · last synced ${new Date(status.last_synced_at).toLocaleString()}` : ''}</>
                                : 'Interview invites, rejections and offers in Gmail update your tracker automatically.'}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {status.connected ? (
                        <>
                            <button onClick={runSync} disabled={syncing}
                                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 shadow-sm">
                                {syncing ? 'Syncing…' : 'Sync now'}
                            </button>
                            <button onClick={disconnect} className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-100">Disconnect</button>
                        </>
                    ) : status.configured ? (
                        <button onClick={connect}
                            className="px-4 py-2 rounded-xl text-sm font-semibold bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 shadow-sm">
                            Connect Gmail (read-only)
                        </button>
                    ) : (
                        <span className="text-xs text-slate-500 max-w-[260px] text-right">Not set up on the server yet. See <code className="bg-slate-100 px-1 rounded">docs/EMAIL_SYNC_SETUP.md</code>.</span>
                    )}
                </div>
            </div>

            {note && (
                <p className={`mt-4 text-sm px-3 py-2 rounded-xl ${note.error ? 'bg-red-50 text-red-700' : 'bg-indigo-50 text-indigo-700'}`}>{note.text}</p>
            )}

            {changes && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                    {changes.length === 0 ? (
                        <p className="text-sm text-slate-500">Checked {checked} new email{checked === 1 ? '' : 's'}. No updates for your applications.</p>
                    ) : (
                        <ul className="space-y-2">
                            {changes.map((c, i) => (
                                <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.action === 'added' ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-700'}`}>
                                        {c.action === 'added' ? 'Added' : 'Updated'}
                                    </span>
                                    <span className="font-medium text-slate-900">{c.role} · {c.company}</span>
                                    <span className="text-slate-500">{c.from ? `${c.from} → ` : ''}<b className="text-slate-700">{c.status}</b></span>
                                    <span className="text-slate-400 truncate max-w-[320px]">“{c.subject}”</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
