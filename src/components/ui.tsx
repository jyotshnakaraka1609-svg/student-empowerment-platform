import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Flag,
  Info,
  ShieldCheck,
  ShieldAlert,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { SkillMatchResult, VerificationStatus } from '@/types';

export function VerificationBadge({ status }: { status?: string }) {
  const s = (status || 'Pending Verification') as VerificationStatus;
  if (s === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
        <ShieldCheck className="h-3.5 w-3.5" />
        Verified
      </span>
    );
  }
  if (s === 'Expired') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 border border-red-200">
        <ShieldAlert className="h-3.5 w-3.5" />
        Expired
      </span>
    );
  }
  if (s === 'Unverified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-[#687385] border border-[#E3E8EF]">
        <Info className="h-3.5 w-3.5" />
        Unverified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE8F5] px-2 py-0.5 text-xs font-medium text-[#203A5F]">
      <Clock className="h-3.5 w-3.5" />
      Pending Verification
    </span>
  );
}

export function DemoBadge() {
  return (
    <span
      title="Illustrative sample record for demonstration. Always verify current details on the official source portal."
      className="inline-flex items-center rounded-full border border-[#E3E8EF] bg-[#F7F9FC] px-2 py-0.5 text-[11px] font-medium text-[#687385]"
    >
      Demo Data
    </span>
  );
}

export function UserUpdatedBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-[#F7F9FC] px-2 py-0.5 text-[11px] font-medium text-[#687385] border border-[#E3E8EF]">
      User-updated
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  const success = ['Approved', 'Amount Received', 'Selected', 'Accepted', 'Eligible', 'Open'].includes(status);
  const danger = ['Rejected', 'Not Eligible', 'Closed', 'Expired'].includes(status);
  if (success) {
    return <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">{status}</span>;
  }
  if (danger) {
    return <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 border border-red-200">{status}</span>;
  }
  return <span className="inline-flex items-center rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-xs font-medium text-[#203A5F]">{status}</span>;
}

export function SkillMatchBar({ match }: { match: SkillMatchResult }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#263238]">
          Skill Match: <span className="text-[#203A5F] font-semibold">{match.matchPercentage}%</span>
          <span className="text-[#687385] font-normal ml-1">
            ({match.totalMatched}/{match.totalRequired} listed skills)
          </span>
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#E3E8EF] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            match.matchPercentage >= 75 ? 'bg-emerald-600' : 'bg-[#4F8A87]'
          }`}
          style={{ width: `${match.matchPercentage}%` }}
        />
      </div>
      {match.missingSkills.length > 0 && (
        <p className="text-[11px] text-[#687385]">
          Missing: <span className="text-[#263238] font-medium">{match.missingSkills.join(', ')}</span>
        </p>
      )}
    </div>
  );
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-16 text-sm text-[#687385]">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#DCE8F5] border-t-[#203A5F] mr-2.5" />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="sep-card p-10 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#DCE8F5] text-[#203A5F]">
        <Info className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-[#263238]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#687385]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
      <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
      <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 pt-4">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="sep-btn-outline px-3 py-1.5 text-xs disabled:opacity-40"
      >
        Previous
      </button>
      <span className="text-xs text-[#687385]">
        Page <span className="font-semibold text-[#263238]">{page}</span> of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="sep-btn-outline px-3 py-1.5 text-xs disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

export function ReportModal({
  itemType,
  itemId,
  itemTitle,
  onClose,
}: {
  itemType: string;
  itemId: number;
  itemTitle: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('Outdated deadline or dates');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch<{ message: string }>('/api/profile/reports', {
        method: 'POST',
        body: JSON.stringify({ itemType, itemId, itemTitle, reason, details }),
      });
      setDone(res.message);
    } catch (err: any) {
      setError(err.message || 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl border border-[#E3E8EF]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-[#203A5F] font-semibold">
            <Flag className="h-4 w-4" />
            Report Incorrect Information
          </div>
          <button onClick={onClose} className="text-[#687385] hover:text-[#263238]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="text-xs text-[#687385] mb-3">
          Flagging: <span className="font-medium text-[#263238]">{itemTitle}</span>
        </p>
        {done ? (
          <div className="space-y-4">
            <SuccessBanner message={done} />
            <button onClick={onClose} className="sep-btn-primary w-full py-2 text-sm">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <ErrorBanner message={error} />
            <div>
              <label className="sep-label">Issue Type</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="sep-input"
              >
                <option>Outdated deadline or dates</option>
                <option>Broken or unofficial link</option>
                <option>Incorrect amount / stipend / salary</option>
                <option>Incorrect eligibility criteria</option>
                <option>Duplicate or suspicious listing</option>
                <option>Other accuracy issue</option>
              </select>
            </div>
            <div>
              <label className="sep-label">Additional Details (optional)</label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share the official correction link or discrepancy..."
                className="sep-input"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="sep-btn-outline px-4 py-2 text-sm">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="sep-btn-primary px-4 py-2 text-sm">
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
