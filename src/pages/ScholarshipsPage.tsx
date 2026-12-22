import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  CheckSquare,
  ExternalLink,
  FileText,
  Flag,
  Scale,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import {
  DemoBadge,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
  ReportModal,
  StatusPill,
  SuccessBanner,
  UserUpdatedBadge,
  VerificationBadge,
} from '@/components/ui';

export function ScholarshipsListPage() {
  const [data, setData] = useState<any>(null);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [scopeFilter, setScopeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [matchProfile, setMatchProfile] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '9' });
    if (q.trim()) params.set('q', q.trim());
    if (typeFilter !== 'All') params.set('type', typeFilter);
    if (scopeFilter !== 'All') params.set('scope', scopeFilter);
    if (statusFilter !== 'All') params.set('status', statusFilter);
    if (matchProfile) params.set('matchProfile', '1');

    apiFetch(`/api/scholarships?${params.toString()}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [q, typeFilter, scopeFilter, statusFilter, matchProfile, page]);

  const toggleCompare = (id: number) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const toggleSave = async (id: number) => {
    const res = await apiFetch<{ saved: boolean }>('/api/profile/saved/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType: 'scholarship', itemId: id }),
    });
    setData((prev: any) => ({
      ...prev,
      scholarships: prev.scholarships.map((s: any) => (s.id === id ? { ...s, isSaved: res.saved } : s)),
    }));
  };

  const compareItems = (data?.scholarships || []).filter((s: any) => compareIds.includes(s.id));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#203A5F]">Scholarships</h2>
          <p className="text-sm text-[#687385]">
            All relevant scholarships together in one listing. Check eligibility privately and verify deadlines on official portals.
          </p>
        </div>
        {compareIds.length >= 2 && (
          <button onClick={() => setShowCompare(true)} className="sep-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-xs self-start">
            <Scale className="h-4 w-4" /> Compare Selected ({compareIds.length})
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="sep-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="h-4 w-4 text-[#687385] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Search scholarship name or provider..."
              className="sep-input pl-9"
            />
          </div>
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">All Types</option>
            <option>Government</option>
            <option>Private</option>
            <option>Corporate</option>
            <option>Merit-based</option>
            <option>Need-based</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">All Statuses</option>
            <option value="Open">Application Open</option>
            <option value="Upcoming Deadline">Upcoming Deadline (30d)</option>
            <option value="Upcoming">Upcoming Cycle</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'National', 'State'].map((sc) => (
            <button
              key={sc}
              onClick={() => { setScopeFilter(sc); setPage(1); }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                scopeFilter === sc ? 'border-[#203A5F] bg-[#203A5F] text-white' : 'border-[#E3E8EF] bg-[#F7F9FC] text-[#687385]'
              }`}
            >
              {sc === 'All' ? 'National & State' : sc}
            </button>
          ))}
          <label className="ml-auto inline-flex items-center gap-2 text-xs text-[#263238] cursor-pointer">
            <input
              type="checkbox"
              checked={matchProfile}
              onChange={(e) => { setMatchProfile(e.target.checked); setPage(1); }}
              className="rounded border-[#E3E8EF] accent-[#203A5F]"
            />
            Match my education level only
          </label>
        </div>
      </div>

      <ErrorBanner message={error} />
      {loading ? (
        <LoadingState label="Loading scholarships..." />
      ) : !data || data.scholarships.length === 0 ? (
        <EmptyState title="No scholarships found" description="Try broadening your filters or search query." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.scholarships.map((s: any) => {
              const selectedForCompare = compareIds.includes(s.id);
              return (
                <div key={s.id} className="sep-card p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusPill status={s.application_status} />
                        <VerificationBadge status={s.verification_status} />
                        {s.is_demo && <DemoBadge />}
                      </div>
                      <button
                        onClick={() => toggleSave(s.id)}
                        className={`p-1 rounded hover:bg-[#F7F9FC] shrink-0 ${s.isSaved ? 'text-[#203A5F]' : 'text-[#687385]'}`}
                        aria-label="Save scholarship"
                      >
                        <Bookmark className={`h-4 w-4 ${s.isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                    <h3 className="mt-2.5 text-sm font-semibold text-[#203A5F] leading-snug">{s.title}</h3>
                    <p className="mt-0.5 text-xs text-[#687385]">{s.provider}</p>
                    <div className="mt-3 space-y-1 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#687385]">Amount</span>
                        <span className="font-semibold text-[#263238] text-right">{s.amount_display}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#687385]">Level</span>
                        <span className="text-[#263238] text-right">{s.education_levels.slice(0, 3).join(', ')}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#687385]">Deadline</span>
                        <span className="font-medium text-[#203A5F]">{s.deadline || 'Verify Official'}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {s.scholarship_types.map((t: string) => (
                        <span key={t} className="rounded bg-[#F7F9FC] border border-[#E3E8EF] px-2 py-0.5 text-[11px] text-[#687385]">
                          {t}
                        </span>
                      ))}
                      <span className="rounded bg-[#DCE8F5] px-2 py-0.5 text-[11px] text-[#203A5F]">{s.scope}</span>
                    </div>
                    {s.userApplicationStatus !== 'Not Applied' && (
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px]">
                        <StatusPill status={s.userApplicationStatus} />
                        <UserUpdatedBadge />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#E3E8EF]">
                    <Link to={`/scholarships/${s.id}`} className="sep-btn-primary flex-1 py-2 text-center text-xs">
                      View Details
                    </Link>
                    <button
                      onClick={() => toggleCompare(s.id)}
                      className={`sep-btn-outline px-2.5 py-2 text-xs ${selectedForCompare ? 'border-[#4F8A87] bg-[#E7F2F1] text-[#203A5F]' : ''}`}
                      title="Compare up to 3 scholarships"
                    >
                      <Scale className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
        </>
      )}

      {/* Side-by-side comparison modal */}
      {showCompare && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-4xl rounded-xl bg-white p-6 shadow-xl border border-[#E3E8EF] max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#203A5F]">Scholarship Comparison</h3>
              <button onClick={() => setShowCompare(false)} className="text-[#687385] hover:text-[#263238]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E3E8EF] text-left">
                  <th className="py-2 pr-3 text-[#687385] font-medium w-36">Attribute</th>
                  {compareItems.map((s: any) => (
                    <th key={s.id} className="py-2 px-3 font-semibold text-[#203A5F]">{s.title}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF]">
                {[
                  ['Provider', (s: any) => s.provider],
                  ['Amount', (s: any) => s.amount_display],
                  ['Scope', (s: any) => `${s.scope}${s.state ? ` (${s.state})` : ''}`],
                  ['Types', (s: any) => s.scholarship_types.join(', ')],
                  ['Deadline', (s: any) => s.deadline || 'Verify officially'],
                  ['Min Marks / CGPA', (s: any) => [s.min_marks ? `${s.min_marks}%` : '', s.min_cgpa ? `${s.min_cgpa} CGPA` : ''].filter(Boolean).join(' / ') || 'None specified'],
                  ['Income Limit', (s: any) => s.income_limit ? `₹${Number(s.income_limit).toLocaleString('en-IN')}` : 'Not specified'],
                  ['Entrance Exam', (s: any) => s.entrance_exam_required ? 'Required' : 'Not required'],
                  ['Verification', (s: any) => s.verification_status],
                ].map(([label, getter]: any) => (
                  <tr key={label}>
                    <td className="py-2.5 pr-3 font-medium text-[#687385]">{label}</td>
                    {compareItems.map((s: any) => (
                      <td key={s.id} className="py-2.5 px-3 text-[#263238]">{getter(s)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const APP_STATUSES = ['Not Applied', 'Applied', 'Under Review', 'Approved', 'Rejected', 'Payment Pending', 'Amount Received'];

export function ScholarshipDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReport, setShowReport] = useState(false);

  // Eligibility checker
  const [eligResult, setEligResult] = useState<any>(null);
  const [extraIncome, setExtraIncome] = useState('');
  const [extraCategory, setExtraCategory] = useState('');
  const [extraMarks, setExtraMarks] = useState('');
  const [extraCgpa, setExtraCgpa] = useState('');
  const [checkingElig, setCheckingElig] = useState(false);

  // Tracker & docs
  const [appStatus, setAppStatus] = useState('Not Applied');
  const [notes, setNotes] = useState('');
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [docName, setDocName] = useState('');
  const [docFile, setDocFile] = useState('');

  const loadDetail = () => {
    setLoading(true);
    apiFetch(`/api/scholarships/${id}`)
      .then((res) => {
        setData(res);
        setAppStatus(res.application.status);
        setNotes(res.application.notes || '');
        setChecklist(res.application.document_checklist || {});
        setReminderEnabled(Boolean(res.application.reminder_enabled));
        const ex = res.application.extra_eligibility || {};
        if (ex.annualIncome) setExtraIncome(String(ex.annualIncome));
        if (ex.category) setExtraCategory(ex.category);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(loadDetail, [id]);

  const runEligibilityCheck = async () => {
    setCheckingElig(true);
    try {
      const res = await apiFetch(`/api/scholarships/${id}/check-eligibility`, {
        method: 'POST',
        body: JSON.stringify({
          annualIncome: extraIncome === '' ? undefined : Number(extraIncome),
          category: extraCategory || undefined,
          marks: extraMarks === '' ? undefined : Number(extraMarks),
          cgpa: extraCgpa === '' ? undefined : Number(extraCgpa),
        }),
      });
      setEligResult(res);
    } finally {
      setCheckingElig(false);
    }
  };

  const saveApplication = async (updates: Record<string, any>) => {
    setSaveMsg('');
    await apiFetch(`/api/scholarships/${id}/application`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    setSaveMsg('Application tracker updated (user-updated).');
  };

  const addDocumentRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || !docFile.trim()) return;
    await apiFetch(`/api/scholarships/${id}/documents`, {
      method: 'POST',
      body: JSON.stringify({ docName: docName.trim(), fileName: docFile.trim() }),
    });
    setDocName('');
    setDocFile('');
    loadDetail();
  };

  if (loading) return <LoadingState label="Loading scholarship details..." />;
  if (error || !data) return <ErrorBanner message={error || 'Scholarship not found.'} />;

  const { scholarship: s, documents } = data;

  return (
    <div className="space-y-5">
      <Link to="/scholarships" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#687385] hover:text-[#203A5F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Scholarships
      </Link>

      {/* Top card */}
      <div className="sep-card p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <StatusPill status={s.application_status} />
          <VerificationBadge status={s.verification_status} />
          {s.is_demo && <DemoBadge />}
          <span className="text-xs text-[#687385]">Last verified: {s.last_verified_date || 'Not yet verified'}</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold text-[#203A5F]">{s.title}</h2>
        <p className="text-sm text-[#687385] mt-0.5">{s.provider}</p>
        <p className="mt-3 text-sm text-[#263238] leading-relaxed">{s.description}</p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <a
            href={s.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="sep-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
          >
            Official Application Portal <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            onClick={() => {
              const next = !reminderEnabled;
              setReminderEnabled(next);
              saveApplication({ reminderEnabled: next });
            }}
            className={`sep-btn-outline inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm ${
              reminderEnabled ? 'border-[#4F8A87] bg-[#E7F2F1] text-[#203A5F]' : ''
            }`}
          >
            <Bell className="h-3.5 w-3.5" /> {reminderEnabled ? 'Deadline Alert On' : 'Set Deadline Alert'}
          </button>
          <button
            onClick={() => setShowReport(true)}
            className="sep-btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm text-[#687385]"
          >
            <Flag className="h-3.5 w-3.5" /> Report Incorrect Info
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Key Facts */}
          <div className="sep-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><span className="text-xs text-[#687385] block">Scholarship Amount</span><span className="font-semibold text-[#203A5F]">{s.amount_display}</span></div>
            <div><span className="text-xs text-[#687385] block">Payment Schedule</span><span className="text-[#263238]">{s.payment_schedule || 'Verify official schedule'}</span></div>
            <div><span className="text-xs text-[#687385] block">Opening Date</span><span className="text-[#263238]">{s.open_date || 'Verify officially'}</span></div>
            <div><span className="text-xs text-[#687385] block">Application Deadline</span><span className="font-semibold text-[#203A5F]">{s.deadline || 'Verify officially'}</span></div>
            <div><span className="text-xs text-[#687385] block">Required Marks / CGPA</span><span className="text-[#263238]">{[s.min_marks ? `${s.min_marks}%` : '', s.min_cgpa ? `${s.min_cgpa} CGPA` : ''].filter(Boolean).join(' · ') || 'See official criteria'}</span></div>
            <div><span className="text-xs text-[#687385] block">Income Limit (if applicable)</span><span className="text-[#263238]">{s.income_limit ? `₹${Number(s.income_limit).toLocaleString('en-IN')} / year` : 'Not specified'}</span></div>
            <div className="sm:col-span-2"><span className="text-xs text-[#687385] block">Official Source</span><span className="text-[#263238]">{s.official_source}</span></div>
          </div>

          {/* Interactive Conditional Eligibility Checker */}
          <div className="sep-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#4F8A87]" />
                Check Eligibility (Prefilled from Your Profile)
              </h3>
            </div>
            <p className="text-xs text-[#687385]">
              We prefill your education level, state, and marks/CGPA. Any scholarship-specific detail (such as income or category) is only requested here when required.
            </p>
            <button onClick={runEligibilityCheck} disabled={checkingElig} className="sep-btn-secondary px-4 py-2 text-xs sm:text-sm">
              {checkingElig ? 'Evaluating...' : eligResult ? 'Re-check Eligibility' : 'Check My Eligibility'}
            </button>

            {eligResult && (
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#687385]">Result:</span>
                  <StatusPill status={eligResult.verdict} />
                </div>
                <ul className="space-y-1.5 text-xs">
                  {eligResult.criteria.map((c: any, idx: number) => (
                    <li key={idx} className="flex items-start justify-between gap-2 border-b border-[#E3E8EF] last:border-0 pb-1.5">
                      <div>
                        <span className="font-medium text-[#263238]">{c.label}:</span>{' '}
                        <span className="text-[#687385]">{c.detail}</span>
                      </div>
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          c.status === 'met' ? 'text-emerald-700' : c.status === 'not_met' ? 'text-red-700' : 'text-[#203A5F]'
                        }`}
                      >
                        {c.status === 'met' ? 'Met' : c.status === 'not_met' ? 'Not Met' : 'Needed'}
                      </span>
                    </li>
                  ))}
                </ul>

                {eligResult.missingFields?.length > 0 && (
                  <div className="rounded-lg border border-[#DCE8F5] bg-white p-3 space-y-2.5">
                    <div className="text-xs font-medium text-[#203A5F]">Additional information needed for this specific check:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {eligResult.missingFields.map((f: any) => (
                        <div key={f.key}>
                          <label className="sep-label">{f.label}</label>
                          {f.type === 'select' ? (
                            <select value={extraCategory} onChange={(e) => setExtraCategory(e.target.value)} className="sep-input">
                              <option value="">Select</option>
                              {f.options.map((o: string) => (
                                <option key={o}>{o}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="number"
                              className="sep-input"
                              value={f.key === 'annualIncome' ? extraIncome : f.key === 'marks' ? extraMarks : extraCgpa}
                              onChange={(e) => {
                                if (f.key === 'annualIncome') setExtraIncome(e.target.value);
                                else if (f.key === 'marks') setExtraMarks(e.target.value);
                                else setExtraCgpa(e.target.value);
                              }}
                              placeholder={f.key === 'annualIncome' ? 'e.g., 200000' : 'Enter value'}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                    <button onClick={runEligibilityCheck} className="sep-btn-primary px-4 py-1.5 text-xs">
                      Submit Missing Details & Recalculate
                    </button>
                  </div>
                )}

                <p className="text-[11px] text-[#687385] italic">{eligResult.disclaimer}</p>
              </div>
            )}
          </div>

          {/* Entrance Exam & Prep Resources */}
          {s.entrance_exam_required && (
            <div className="sep-card p-5 space-y-2">
              <h3 className="text-sm font-semibold text-[#203A5F]">Entrance Examination & Preparation Resources</h3>
              <p className="text-xs text-[#687385]">{s.entrance_exam_details}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {s.prep_resources.map((r: any, idx: number) => (
                  <a
                    key={idx}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sep-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    {r.label} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Application Tracker & Documents */}
        <div className="space-y-5">
          <div className="sep-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#203A5F]">Application Tracker</h3>
              <UserUpdatedBadge />
            </div>
            <SuccessBanner message={saveMsg} />
            <div>
              <label className="sep-label">Current Status (manual update)</label>
              <select
                value={appStatus}
                onChange={(e) => {
                  setAppStatus(e.target.value);
                  saveApplication({ status: e.target.value, notes });
                }}
                className="sep-input"
              >
                {APP_STATUSES.map((st) => (
                  <option key={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="sep-label">Personal Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Application ID, portal reminders..."
                className="sep-input"
              />
            </div>
            <button onClick={() => saveApplication({ status: appStatus, notes })} className="sep-btn-primary w-full py-2 text-xs">
              Save Tracker Update
            </button>
            <p className="text-[11px] text-[#687385]">
              Statuses are never automatically marked Approved or Paid without official integration.
            </p>
          </div>

          <div className="sep-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#4F8A87]" /> Document Checklist
            </h3>
            <div className="space-y-2">
              {s.required_documents.map((doc: string) => {
                const checked = Boolean(checklist[doc]);
                return (
                  <button
                    key={doc}
                    type="button"
                    onClick={() => {
                      const next = { ...checklist, [doc]: !checked };
                      setChecklist(next);
                      saveApplication({ documentChecklist: next });
                    }}
                    className="flex w-full items-center gap-2 rounded-lg border border-[#E3E8EF] px-2.5 py-2 text-left text-xs hover:bg-[#F7F9FC]"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-[#687385] shrink-0" />
                    )}
                    <span className={checked ? 'line-through text-[#687385]' : 'text-[#263238]'}>{doc}</span>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-[#E3E8EF] pt-3 space-y-2">
              <div className="text-xs font-medium text-[#203A5F] flex items-center gap-1.5">
                <Upload className="h-3.5 w-3.5" /> Personal Document Log (Local Metadata)
              </div>
              <form onSubmit={addDocumentRecord} className="space-y-2">
                <input
                  className="sep-input text-xs"
                  placeholder="Document label (e.g., Bonafide PDF)"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                />
                <input
                  className="sep-input text-xs"
                  placeholder="File reference (e.g., bonafide_2026.pdf)"
                  value={docFile}
                  onChange={(e) => setDocFile(e.target.value)}
                />
                <button type="submit" className="sep-btn-outline w-full py-1.5 text-xs">
                  Add to Checklist Log
                </button>
              </form>
              {documents.length > 0 && (
                <ul className="space-y-1 pt-1">
                  {documents.map((d: any) => (
                    <li key={d.id} className="flex items-center justify-between text-[11px] bg-[#F7F9FC] rounded px-2 py-1">
                      <span className="truncate">{d.doc_name}: {d.file_name}</span>
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/scholarships/${id}/documents/${d.id}`, { method: 'DELETE' });
                          loadDetail();
                        }}
                        className="text-red-600 hover:text-red-800 ml-2"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {showReport && (
        <ReportModal itemType="scholarship" itemId={s.id} itemTitle={s.title} onClose={() => setShowReport(false)} />
      )}
    </div>
  );
}
