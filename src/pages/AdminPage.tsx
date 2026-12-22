import React, { useEffect, useState } from 'react';
import { Flag, Plus, Shield, ShieldCheck, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { DemoBadge, ErrorBanner, LoadingState, SuccessBanner, VerificationBadge } from '@/components/ui';

type EntityType = 'scholarships' | 'internships' | 'jobs' | 'government_exams' | 'universities';

export function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'overview' | 'manage' | 'reports'>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [entityType, setEntityType] = useState<EntityType>('scholarships');
  const [items, setItems] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  // Quick-add form state
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState('');
  const [amountOrPay, setAmountOrPay] = useState('');
  const [deadline, setDeadline] = useState('2027-03-31');
  const [officialUrl, setOfficialUrl] = useState('https://scholarships.gov.in/');
  const [officialSource, setOfficialSource] = useState('Official Portal');
  const [skillsText, setSkillsText] = useState('Python, SQL');
  const [description, setDescription] = useState('');

  const loadOverview = () => {
    setLoading(true);
    apiFetch('/api/admin/overview')
      .then(setOverview)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  const loadItems = (type: EntityType) => {
    apiFetch(`/api/admin/items/${type}`).then((r) => setItems(r.items || [])).catch((err) => setError(err.message));
  };

  const loadReports = () => {
    apiFetch('/api/admin/reports').then((r) => setReports(r.reports || [])).catch((err) => setError(err.message));
  };

  useEffect(() => {
    if (user?.role !== 'admin') return;
    loadOverview();
    loadItems(entityType);
    loadReports();
  }, [user]);

  useEffect(() => {
    if (user?.role === 'admin' && tab === 'manage') loadItems(entityType);
  }, [entityType, tab]);

  if (user?.role !== 'admin') {
    return <ErrorBanner message="Administrator access required to view this console." />;
  }

  const handleVerify = async (type: EntityType, id: number, verificationStatus: string) => {
    setMsg('');
    await apiFetch('/api/admin/verify', {
      method: 'POST',
      body: JSON.stringify({ itemType: type, itemId: id, verificationStatus, note: 'Updated via Admin Console' }),
    });
    setMsg(`Verification status updated to "${verificationStatus}".`);
    loadItems(type);
    loadOverview();
  };

  const handleDelete = async (type: EntityType, id: number) => {
    await apiFetch(`/api/admin/items/${type}/${id}`, { method: 'DELETE' });
    setMsg('Record removed.');
    loadItems(type);
    loadOverview();
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      if (entityType === 'scholarships') {
        await apiFetch('/api/admin/scholarships', {
          method: 'POST',
          body: JSON.stringify({
            title,
            provider: org,
            description,
            amount_display: amountOrPay,
            deadline,
            official_url: officialUrl,
            official_source: officialSource,
            verification_status: 'Pending Verification',
            is_demo: false,
          }),
        });
      } else if (entityType === 'internships') {
        await apiFetch('/api/admin/internships', {
          method: 'POST',
          body: JSON.stringify({
            company_name: org,
            role: title,
            description,
            stipend_display: amountOrPay,
            required_skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
            deadline,
            official_url: officialUrl,
            official_source: officialSource,
            verification_status: 'Pending Verification',
            is_demo: false,
          }),
        });
      } else if (entityType === 'jobs') {
        await apiFetch('/api/admin/jobs', {
          method: 'POST',
          body: JSON.stringify({
            company_name: org,
            role: title,
            description,
            salary_display: amountOrPay,
            required_skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
            deadline,
            official_url: officialUrl,
            official_source: officialSource,
            verification_status: 'Pending Verification',
            is_demo: false,
          }),
        });
      }
      setTitle(''); setOrg(''); setAmountOrPay(''); setDescription('');
      setMsg('New opportunity added and queued for verification.');
      loadItems(entityType);
      loadOverview();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const resolveReport = async (id: number, status: 'resolved' | 'dismissed') => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status, adminNotes: `Marked ${status} by admin.` }),
    });
    loadReports();
    loadOverview();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-[#203A5F] flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#4F8A87]" /> Admin & Verification Console
        </h2>
        <p className="text-sm text-[#687385]">
          Only authorized administrators can add listings, review reported inaccuracies, and mark sources as Verified.
        </p>
      </div>

      <div className="flex gap-2 border-b border-[#E3E8EF] pb-3">
        {[
          { id: 'overview', label: 'Overview & Audit Log' },
          { id: 'manage', label: 'Manage & Verify Listings' },
          { id: 'reports', label: `Reported Issues (${overview?.counts?.openReports || 0})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
              tab === t.id ? 'bg-[#203A5F] text-white' : 'bg-white border border-[#E3E8EF] text-[#687385]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} />
      <SuccessBanner message={msg} />

      {loading && !overview ? (
        <LoadingState />
      ) : tab === 'overview' && overview ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              ['Users', overview.counts.users],
              ['Scholarships', overview.counts.scholarships],
              ['Gov Exams', overview.counts.governmentExams],
              ['Internships', overview.counts.internships],
              ['Jobs', overview.counts.jobs],
              ['Universities', overview.counts.universities],
              ['Open Reports', overview.counts.openReports],
            ].map(([label, val]: any) => (
              <div key={label} className="sep-card p-3.5 text-center">
                <div className="text-[11px] text-[#687385]">{label}</div>
                <div className="text-xl font-bold text-[#203A5F] mt-0.5">{val}</div>
              </div>
            ))}
          </div>

          <div className="sep-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#4F8A87]" /> Recent Verification Audit Log
            </h3>
            {overview.recentVerifications.length === 0 ? (
              <p className="text-xs text-[#687385]">No verification actions recorded yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {overview.recentVerifications.map((v: any) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#E3E8EF] p-2.5">
                    <span>
                      <strong>{v.item_type}#{v.item_id}</strong>: {v.previous_status} → <strong>{v.new_status}</strong> by {v.admin_email}
                    </span>
                    <span className="text-[#687385]">{v.verified_at}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'manage' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(['scholarships', 'internships', 'jobs', 'government_exams', 'universities'] as EntityType[]).map((t) => (
              <button
                key={t}
                onClick={() => setEntityType(t)}
                className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                  entityType === t ? 'border-[#203A5F] bg-[#DCE8F5] text-[#203A5F]' : 'border-[#E3E8EF] bg-white text-[#687385]'
                }`}
              >
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>

          {['scholarships', 'internships', 'jobs'].includes(entityType) && (
            <form onSubmit={handleQuickAdd} className="sep-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-[#4F8A87]" /> Add New {entityType.slice(0, -1)}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required className="sep-input text-xs" placeholder={entityType === 'scholarships' ? 'Scholarship Name' : 'Role Title'} value={title} onChange={(e) => setTitle(e.target.value)} />
                <input required className="sep-input text-xs" placeholder={entityType === 'scholarships' ? 'Provider' : 'Company / Org'} value={org} onChange={(e) => setOrg(e.target.value)} />
                <input required className="sep-input text-xs" placeholder={entityType === 'scholarships' ? 'Amount (e.g., ₹20,000)' : 'Stipend / Salary'} value={amountOrPay} onChange={(e) => setAmountOrPay(e.target.value)} />
                <input required type="date" className="sep-input text-xs" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                <input required type="url" className="sep-input text-xs" placeholder="Official Source URL" value={officialUrl} onChange={(e) => setOfficialUrl(e.target.value)} />
                <input required className="sep-input text-xs" placeholder="Source Name" value={officialSource} onChange={(e) => setOfficialSource(e.target.value)} />
              </div>
              {entityType !== 'scholarships' && (
                <input className="sep-input text-xs" placeholder="Required Skills (comma-separated)" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
              )}
              <textarea required rows={2} className="sep-input text-xs" placeholder="Description..." value={description} onChange={(e) => setDescription(e.target.value)} />
              <button type="submit" className="sep-btn-primary px-4 py-2 text-xs">Add Opportunity</button>
            </form>
          )}

          <div className="sep-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E3E8EF] bg-[#F7F9FC] text-left text-[#687385]">
                  <th className="p-3 font-medium">Title / Name</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium">Last Verified</th>
                  <th className="p-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF]">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3">
                      <div className="font-medium text-[#263238] flex items-center gap-2">
                        {item.title || item.role || item.name}
                        {Boolean(item.is_demo) && <DemoBadge />}
                      </div>
                      <div className="text-[11px] text-[#687385]">{item.provider || item.company_name || item.country || item.conducting_authority}</div>
                    </td>
                    <td className="p-3"><VerificationBadge status={item.verification_status} /></td>
                    <td className="p-3 text-[#687385]">{item.last_verified_date || '—'}</td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <select
                          className="sep-input py-1 text-[11px] w-auto"
                          value={item.verification_status}
                          onChange={(e) => handleVerify(entityType, item.id, e.target.value)}
                        >
                          <option>Verified</option>
                          <option>Pending Verification</option>
                          <option>Unverified</option>
                          <option>Expired</option>
                        </select>
                        <button onClick={() => handleDelete(entityType, item.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="sep-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
            <Flag className="h-4 w-4 text-[#4F8A87]" /> Reported Incorrect Information Queue
          </h3>
          {reports.length === 0 ? (
            <p className="text-xs text-[#687385]">No student reports submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {reports.map((r) => (
                <div key={r.id} className="rounded-lg border border-[#E3E8EF] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#263238]">{r.item_title} <span className="text-[#687385] font-normal">({r.item_type}#{r.item_id})</span></div>
                    <div className="text-[#203A5F] mt-0.5">{r.reason}</div>
                    {r.details && <p className="text-[#687385] mt-0.5">{r.details}</p>}
                    <div className="text-[11px] text-[#687385] mt-1">Reported by {r.reporter_email} · Status: <strong>{r.status}</strong></div>
                  </div>
                  {r.status === 'open' && (
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => resolveReport(r.id, 'resolved')} className="sep-btn-secondary px-3 py-1.5 text-xs">Resolve</button>
                      <button onClick={() => resolveReport(r.id, 'dismissed')} className="sep-btn-outline px-3 py-1.5 text-xs">Dismiss</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
