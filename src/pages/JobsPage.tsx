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

export function JobsListPage() {
  const [data, setData] = useState<any>(null);
  const [q, setQ] = useState('');
  const [subcategory, setSubcategory] = useState('All');
  const [jobType, setJobType] = useState('All');
  const [workMode, setWorkMode] = useState('All');
  const [domain, setDomain] = useState('All');
  const [experience, setExperience] = useState('All');
  const [location, setLocation] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '9' });
    if (q.trim()) params.set('q', q.trim());
    if (subcategory !== 'All') params.set('subcategory', subcategory);
    if (jobType !== 'All') params.set('jobType', jobType);
    if (workMode !== 'All') params.set('workMode', workMode);
    if (domain !== 'All') params.set('domain', domain);
    if (experience !== 'All') params.set('experience', experience);
    if (location.trim()) params.set('location', location.trim());
    if (minSalary) params.set('minSalary', minSalary);

    apiFetch(`/api/jobs?${params.toString()}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [q, subcategory, jobType, workMode, domain, experience, location, minSalary, page]);

  const toggleSave = async (id: number) => {
    const res = await apiFetch<{ saved: boolean }>('/api/profile/saved/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType: 'job', itemId: id }),
    });
    setData((prev: any) => ({
      ...prev,
      jobs: prev.jobs.map((j: any) => (j.id === id ? { ...j, isSaved: res.saved } : j)),
    }));
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-[#203A5F]">Jobs</h2>
        <p className="text-sm text-[#687385]">
          Dedicated job listings across Government, Private, and Startup roles ranked by your exact skill match.
        </p>
      </div>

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
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search job role or company..." className="sep-input pl-9" />
          </div>
          <select value={jobType} onChange={(e) => { setJobType(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">Full & Part-time</option>
            <option>Full-time</option>
            <option>Part-time</option>
          </select>
          <select value={workMode} onChange={(e) => { setWorkMode(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">All Modes</option>
            <option>Remote</option>
            <option>Hybrid</option>
            <option>On-site</option>
          </select>
          <select value={experience} onChange={(e) => { setExperience(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">All Experience</option>
            <option>Fresher</option>
            <option>0–2 Years</option>
          </select>
          <select value={domain} onChange={(e) => { setDomain(e.target.value); setPage(1); }} className="sep-input">
            <option value="All">All Domains</option>
            <option>Software Development</option>
            <option>AI & Data Science</option>
            <option>Core Engineering</option>
            <option>Government & Public Sector</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <input value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }} placeholder="Filter by location..." className="sep-input max-w-[180px] py-1 text-xs" />
          <select value={minSalary} onChange={(e) => { setMinSalary(e.target.value); setPage(1); }} className="sep-input max-w-[180px] py-1 text-xs">
            <option value="">Any salary range</option>
            <option value="400000">₹4 LPA+</option>
            <option value="600000">₹6 LPA+</option>
            <option value="800000">₹8 LPA+</option>
          </select>
        </div>
      </div>

      <ErrorBanner message={error} />
      {loading ? (
        <LoadingState label="Matching job opportunities..." />
      ) : !data || data.jobs.length === 0 ? (
        <EmptyState title="No jobs match your filters" description="Try clearing some filters or switching subcategory." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.jobs.map((j: any) => (
              <div key={j.id} className="sep-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-[#DCE8F5] px-2 py-0.5 text-[11px] font-medium text-[#203A5F]">{j.job_type}</span>
                      <span className="rounded-full bg-[#F7F9FC] border border-[#E3E8EF] px-2 py-0.5 text-[11px] text-[#687385]">{j.work_mode}</span>
                      {j.is_demo && <DemoBadge />}
                    </div>
                    <button onClick={() => toggleSave(j.id)} className={`p-1 rounded hover:bg-[#F7F9FC] ${j.isSaved ? 'text-[#203A5F]' : 'text-[#687385]'}`}>
                      <Bookmark className={`h-4 w-4 ${j.isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-[#203A5F]">{j.role}</h3>
                  <p className="text-xs text-[#687385]">{j.company_name} · {j.subcategory}</p>
                  <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#687385]">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {j.location}</span>
                    <span>{j.experience_level}</span>
                    <span className="font-semibold text-[#263238]">{j.salary_display}</span>
                  </div>
                  <div className="mt-3">
                    <SkillMatchBar match={j.skillMatch} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="text-[#687385]">Deadline: <strong className="text-[#203A5F]">{j.deadline}</strong></span>
                    <VerificationBadge status={j.verification_status} />
                  </div>
                  {j.userApplicationStatus && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <StatusPill status={j.userApplicationStatus} />
                      <UserUpdatedBadge />
                    </div>
                  )}
                </div>
                <Link to={`/jobs/${j.id}`} className="sep-btn-primary w-full py-2 text-center text-xs">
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

export function JobDetailPage() {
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
    apiFetch(`/api/jobs/${id}`)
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

  const handleTrack = async () => {
    setSaveMsg('');
    await apiFetch(`/api/opportunities/job/${id}/application`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes }),
    });
    setSaveMsg(`Application marked as "${status}" (user-updated).`);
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

  if (loading) return <LoadingState label="Loading job details..." />;
  if (error || !data) return <ErrorBanner message={error || 'Job not found.'} />;

  const { job: j, skillMatch, application } = data;

  return (
    <div className="space-y-5">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#687385] hover:text-[#203A5F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Jobs
      </Link>

      <div className="sep-card p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-xs font-medium text-[#203A5F]">{j.job_type}</span>
          <VerificationBadge status={j.verification_status} />
          {j.is_demo && <DemoBadge />}
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold text-[#203A5F]">{j.role}</h2>
        <p className="text-sm text-[#687385]">{j.company_name} · {j.subcategory} · {j.domain}</p>
        <p className="mt-3 text-sm text-[#263238] leading-relaxed">{j.description}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <a href={j.official_url} target="_blank" rel="noopener noreferrer" className="sep-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm">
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
            <div><span className="text-[#687385] block">Salary</span><span className="font-semibold text-[#203A5F]">{j.salary_display}</span></div>
            <div><span className="text-[#687385] block">Work Mode</span><span className="font-medium text-[#263238]">{j.work_mode}</span></div>
            <div><span className="text-[#687385] block">Location</span><span className="font-medium text-[#263238]">{j.location}</span></div>
            <div><span className="text-[#687385] block">Experience</span><span className="font-medium text-[#263238]">{j.experience_level}</span></div>
            <div className="col-span-2"><span className="text-[#687385] block">Qualification</span><span className="text-[#263238]">{j.qualification}</span></div>
            <div><span className="text-[#687385] block">Deadline</span><span className="font-semibold text-[#203A5F]">{j.deadline}</span></div>
            <div><span className="text-[#687385] block">Verified On</span><span className="text-[#263238]">{j.last_verified_date || 'N/A'}</span></div>
          </div>

          <div className="sep-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#203A5F]">Exact Skill Match Breakdown</h3>
            <SkillMatchBar match={skillMatch} />
            <div className="flex flex-wrap gap-1.5 pt-1 text-xs">
              {skillMatch.missingSkills.map((sk: string) => (
                <button
                  key={sk}
                  onClick={() => addMissingSkill(sk)}
                  className="inline-flex items-center gap-1 rounded border border-[#E3E8EF] bg-[#F7F9FC] px-2 py-0.5 text-[#263238] hover:border-[#4F8A87]"
                >
                  Missing: {sk} <Plus className="h-3 w-3 text-[#4F8A87]" />
                </button>
              ))}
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
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="sep-input" />
          </div>
          <button onClick={handleTrack} className="sep-btn-primary w-full py-2 text-xs">
            {application ? 'Update Application Status' : 'Mark as Applied & Track'}
          </button>
        </div>
      </div>

      {showReport && <ReportModal itemType="job" itemId={j.id} itemTitle={`${j.role} (${j.company_name})`} onClose={() => setShowReport(false)} />}
    </div>
  );
}
