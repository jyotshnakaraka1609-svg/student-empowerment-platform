import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Flag,
  MapPin,
  Plus,
  Search,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  DemoBadge,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
  ReportModal,
  SkillMatchBar,
  StatusPill,
  SuccessBanner,
  UserUpdatedBadge,
  VerificationBadge,
} from '@/components/ui';

export function InternshipsListPage() {
  const [data, setData] = useState<any>(null);
  const [q, setQ] = useState('');
  const [subcategory, setSubcategory] = useState('All');
  const [paid, setPaid] = useState('');
  const [workMode, setWorkMode] = useState('All');
  const [domain, setDomain] = useState('All');
  const [location, setLocation] = useState('');
  const [duration, setDuration] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '9' });
    if (q.trim()) params.set('q', q.trim());
    if (subcategory !== 'All') params.set('subcategory', subcategory);
    if (paid) params.set('paid', paid);
    if (workMode !== 'All') params.set('workMode', workMode);
    if (domain !== 'All') params.set('domain', domain);
    if (location.trim()) params.set('location', location.trim());
    if (duration.trim()) params.set('duration', duration.trim());

    apiFetch(`/api/internships?${params.toString()}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [q, subcategory, paid, workMode, domain, location, duration, page]);

  const toggleSave = async (id: number) => {
    const res = await apiFetch<{ saved: boolean }>('/api/profile/saved/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType: 'internship', itemId: id }),
    });
    setData((prev: any) => ({
      ...prev,
      internships: prev.internships.map((i: any) => (i.id === id ? { ...i, isSaved: res.saved } : i)),
    }));
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-[#203A5F]">Internships</h2>
        <p className="text-sm text-[#687385]">
          Separate internship discovery sorted by your exact skill match across Government, Private, Startup, and NGO/Research opportunities.
        </p>
      </div>

      {/* Filters */}
      <div className="sep-card p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {['All', ...(data?.subcategories || [])].map((sub: string) => (
            <button
              key={sub}
              onClick={() => { setSubcategory(sub); setPage(1); }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                subcategory === sub ? 'border-[#203A5F] bg-[#203A5F] text-white' : 'border-[#E3E8EF] bg-[#F7F9FC] text-[#687385]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="sm:col-span-2 relative">
            <Search className="h-4 w-4 text-[#687385] absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search role or company..." className="sep-input pl-9" />
          </div>
          <select value={paid} onChange={(e) => { setPaid(e.target.value); setPage(1); }} className="sep-input">
            <option value="">Paid & Unpaid</option>
            <option value="paid">Paid only</option>
            <option value="unpaid">Unpaid only</option>
          </select>
          <select value={workMode} onChange={(e) => { setWorkMode(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">All Modes</option>
            <option>Remote</option>
            <option>Hybrid</option>
            <option>On-site</option>
          </select>
          <select value={domain} onChange={(e) => { setDomain(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">All Domains</option>
            <option>AI & Data Science</option>
            <option>Software Development</option>
            <option>Cybersecurity</option>
            <option>Core Engineering</option>
            <option>Research & Higher Education</option>
          </select>
          <input value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }} placeholder="Location..." className="sep-input" />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#687385]">Duration filter:</span>
          <input value={duration} onChange={(e) => { setDuration(e.target.value); setPage(1); }} placeholder="e.g., 3 Months" className="sep-input max-w-[160px] py-1 text-xs" />
        </div>
      </div>

      <ErrorBanner message={error} />
      {loading ? (
        <LoadingState label="Matching internships with your skills..." />
      ) : !data || data.internships.length === 0 ? (
        <EmptyState title="No internships match your filters" description="Try adjusting the work mode, domain, or stipend filter." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.internships.map((i: any) => (
              <div key={i.id} className="sep-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium border ${i.is_paid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-[#F7F9FC] text-[#687385] border-[#E3E8EF]'}`}>
                        {i.is_paid ? 'Paid' : 'Unpaid'}
                      </span>
                      <span className="rounded-full bg-[#DCE8F5] px-2 py-0.5 text-[11px] font-medium text-[#203A5F]">{i.work_mode}</span>
                      {i.is_demo && <DemoBadge />}
                    </div>
                    <button onClick={() => toggleSave(i.id)} className={`p-1 rounded hover:bg-[#F7F9FC] ${i.isSaved ? 'text-[#203A5F]' : 'text-[#687385]'}`}>
                      <Bookmark className={`h-4 w-4 ${i.isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-[#203A5F]">{i.role}</h3>
                  <p className="text-xs text-[#687385]">{i.company_name} · {i.subcategory}</p>
                  <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#687385]">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {i.location}</span>
                    <span>{i.duration}</span>
                    <span className="font-medium text-[#263238]">{i.stipend_display}</span>
                  </div>
                  <div className="mt-3">
                    <SkillMatchBar match={i.skillMatch} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="text-[#687385]">Deadline: <strong className="text-[#203A5F]">{i.deadline}</strong></span>
                    <VerificationBadge status={i.verification_status} />
                  </div>
                  {i.userApplicationStatus && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <StatusPill status={i.userApplicationStatus} />
                      <UserUpdatedBadge />
                    </div>
                  )}
                </div>
                <Link to={`/internships/${i.id}`} className="sep-btn-primary w-full py-2 text-center text-xs">
                  View Details & Apply
                </Link>
              </div>
            ))}
          </div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

const OPP_STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];

export function InternshipDetailPage() {
  const { id } = useParams();
  const { refreshAuth } = useAuth();
  const [data, setData] = useState<any>(null);
  const [status, setStatus] = useState('Applied');
  const [notes, setNotes] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReport, setShowReport] = useState(false);

  const load = () => {
    setLoading(true);
    apiFetch(`/api/internships/${id}`)
      .then((res) => {
        setData(res);
        if (res.application) {
          setStatus(res.application.status);
          setNotes(res.application.notes || '');
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const handleTrack = async (nextStatus?: string) => {
    setSaveMsg('');
    const chosen = nextStatus || status;
    await apiFetch(`/api/opportunities/internship/${id}/application`, {
      method: 'PUT',
      body: JSON.stringify({ status: chosen, notes }),
    });
    setStatus(chosen);
    setSaveMsg(`Application marked as "${chosen}" (user-updated).`);
    load();
  };

  const addMissingSkill = async (skillName: string) => {
    await apiFetch('/api/profile/skills', {
      method: 'POST',
      body: JSON.stringify({ skillName, proficiency: 'beginner' }),
    });
    await refreshAuth();
    load();
  };

  if (loading) return <LoadingState label="Loading internship..." />;
  if (error || !data) return <ErrorBanner message={error || 'Internship not found.'} />;

  const { internship: i, skillMatch, application } = data;

  return (
    <div className="space-y-5">
      <Link to="/internships" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#687385] hover:text-[#203A5F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Internships
      </Link>

      <div className="sep-card p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium border ${i.is_paid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-[#F7F9FC] text-[#687385] border-[#E3E8EF]'}`}>
            {i.is_paid ? 'Paid Internship' : 'Unpaid Internship'}
          </span>
          <VerificationBadge status={i.verification_status} />
          {i.is_demo && <DemoBadge />}
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold text-[#203A5F]">{i.role}</h2>
        <p className="text-sm text-[#687385]">{i.company_name} · {i.subcategory} · {i.domain}</p>
        <p className="mt-3 text-sm text-[#263238] leading-relaxed">{i.description}</p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <a href={i.official_url} target="_blank" rel="noopener noreferrer" className="sep-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm">
            Official Application Link <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button onClick={() => setShowReport(true)} className="sep-btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm text-[#687385]">
            <Flag className="h-3.5 w-3.5" /> Report Incorrect Info
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="sep-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div><span className="text-[#687385] block">Stipend</span><span className="font-semibold text-[#203A5F]">{i.stipend_display}</span></div>
            <div><span className="text-[#687385] block">Work Mode</span><span className="font-medium text-[#263238]">{i.work_mode}</span></div>
            <div><span className="text-[#687385] block">Location</span><span className="font-medium text-[#263238]">{i.location}</span></div>
            <div><span className="text-[#687385] block">Duration</span><span className="font-medium text-[#263238]">{i.duration}</span></div>
            <div><span className="text-[#687385] block">Deadline</span><span className="font-semibold text-[#203A5F]">{i.deadline}</span></div>
            <div className="col-span-2 sm:col-span-3"><span className="text-[#687385] block">Source</span><span className="text-[#263238]">{i.official_source} (Last verified: {i.last_verified_date || 'N/A'})</span></div>
          </div>

          <div className="sep-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#203A5F]">Exact Skill Match Breakdown</h3>
            <SkillMatchBar match={skillMatch} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
              <div>
                <div className="font-medium text-emerald-700 mb-1.5">Matched Skills ({skillMatch.matchedSkills.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {skillMatch.matchedSkills.length === 0 ? (
                    <span className="text-[#687385]">No matched skills yet.</span>
                  ) : (
                    skillMatch.matchedSkills.map((sk: string) => (
                      <span key={sk} className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-emerald-700">{sk}</span>
                    ))
                  )}
                </div>
              </div>
              <div>
                <div className="font-medium text-[#203A5F] mb-1.5">Missing Skills ({skillMatch.missingSkills.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {skillMatch.missingSkills.length === 0 ? (
                    <span className="text-emerald-700">You meet all listed required skills!</span>
                  ) : (
                    skillMatch.missingSkills.map((sk: string) => (
                      <button
                        key={sk}
                        onClick={() => addMissingSkill(sk)}
                        className="inline-flex items-center gap-1 rounded border border-[#E3E8EF] bg-[#F7F9FC] px-2 py-0.5 text-[#263238] hover:border-[#4F8A87]"
                        title="Add to my profile once you learn this skill"
                      >
                        {sk} <Plus className="h-3 w-3 text-[#4F8A87]" />
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="sep-card p-5 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#203A5F]">Application Tracker</h3>
            <UserUpdatedBadge />
          </div>
          <SuccessBanner message={saveMsg} />
          <div>
            <label className="sep-label">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="sep-input">
              {OPP_STATUSES.map((st) => <option key={st}>{st}</option>)}
            </select>
          </div>
          <div>
            <label className="sep-label">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="sep-input" placeholder="Submitted date, interview contact..." />
          </div>
          <button onClick={() => handleTrack()} className="sep-btn-primary w-full py-2 text-xs">
            {application ? 'Update Application Status' : 'Mark as Applied & Track'}
          </button>
          <p className="text-[11px] text-[#687385]">
            User-entered status updates are clearly separated from verified provider confirmations.
          </p>
        </div>
      </div>

      {showReport && <ReportModal itemType="internship" itemId={i.id} itemTitle={`${i.role} (${i.company_name})`} onClose={() => setShowReport(false)} />}
    </div>
  );
}
