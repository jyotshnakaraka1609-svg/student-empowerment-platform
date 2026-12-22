import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  Flag,
  Globe2,
  GraduationCap,
  Sparkles,
  Target,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  DemoBadge,
  ErrorBanner,
  LoadingState,
  ReportModal,
  StatusPill,
  SuccessBanner,
  UserUpdatedBadge,
  VerificationBadge,
} from '@/components/ui';

export function HigherStudiesPage() {
  const { context, refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'exams' | 'india' | 'abroad' | 'recommender'>('exams');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');

  // Recommender state
  const [cgpa, setCgpa] = useState(String(context?.education?.cgpa || 8.0));
  const [region, setRegion] = useState<'Both' | 'India' | 'Abroad'>('Both');
  const [recCountry, setRecCountry] = useState('All');
  const [course, setCourse] = useState('All');
  const [maxBudgetUsd, setMaxBudgetUsd] = useState('');
  const [ielts, setIelts] = useState('');
  const [gre, setGre] = useState('');
  const [recResult, setRecResult] = useState<any>(null);
  const [recLoading, setRecLoading] = useState(false);

  // Higher studies roadmap state
  const [goalTitle, setGoalTitle] = useState('MS / M.Tech Preparation Plan');
  const [roadmapWeeks, setRoadmapWeeks] = useState(16);
  const [roadmapMins, setRoadmapMins] = useState(60);
  const [creatingRoadmap, setCreatingRoadmap] = useState(false);

  useEffect(() => {
    apiFetch('/api/higher-studies/overview')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const runRecommender = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecLoading(true);
    try {
      const res = await apiFetch('/api/higher-studies/recommend', {
        method: 'POST',
        body: JSON.stringify({
          cgpa: Number(cgpa),
          region,
          country: recCountry,
          preferredCourse: course,
          maxBudgetUsd: maxBudgetUsd ? Number(maxBudgetUsd) : 0,
          ieltsScore: ielts ? Number(ielts) : null,
          greScore: gre ? Number(gre) : null,
        }),
      });
      setRecResult(res);
    } finally {
      setRecLoading(false);
    }
  };

  const generateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingRoadmap(true);
    try {
      await apiFetch('/api/higher-studies/generate-roadmap', {
        method: 'POST',
        body: JSON.stringify({
          goalTitle,
          dailyMinutes: Number(roadmapMins),
          targetPeriodWeeks: Number(roadmapWeeks),
          skillLevel: 'beginner',
        }),
      });
      await refreshAuth();
      navigate('/progress');
    } finally {
      setCreatingRoadmap(false);
    }
  };

  if (loading) return <LoadingState label="Loading entrance exams & universities..." />;
  if (error || !data) return <ErrorBanner message={error || 'Could not load higher studies data.'} />;

  const indiaUnis = data.universities.filter((u: any) => u.region === 'India');
  const abroadUnis = data.universities.filter(
    (u: any) => u.region === 'Abroad' && (countryFilter === 'All' || u.country === countryFilter)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#203A5F]">Entrance Exams & Higher Studies</h2>
          <p className="text-sm text-[#687385]">
            Plan postgraduate studies in India and abroad with transparent exam guides, university estimates, and roadmap tracking.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E3E8EF] pb-3">
        {[
          { id: 'exams', label: 'Entrance Examinations' },
          { id: 'india', label: 'Higher Studies in India' },
          { id: 'abroad', label: 'Higher Studies Abroad' },
          { id: 'recommender', label: 'University Recommender & Roadmap' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === t.id ? 'bg-[#203A5F] text-white' : 'bg-white border border-[#E3E8EF] text-[#687385] hover:text-[#203A5F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'exams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.entranceExams.map((ex: any) => (
            <div key={ex.id} className="sep-card p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#203A5F]">
                    {ex.scope === 'India' ? <GraduationCap className="h-3 w-3" /> : <Globe2 className="h-3 w-3" />}
                    {ex.scope}
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-[#203A5F]">{ex.name}</h3>
                  <p className="text-xs text-[#687385]">{ex.full_name}</p>
                </div>
                {ex.is_demo && <DemoBadge />}
              </div>
              <p className="text-xs text-[#263238] leading-relaxed">{ex.purpose}</p>
              <p className="text-xs text-[#687385]"><strong className="text-[#263238]">Relevance:</strong> {ex.admission_relevance}</p>
              <div className="flex flex-wrap gap-1.5">
                {ex.typical_programs.map((p: string) => (
                  <span key={p} className="rounded bg-[#F7F9FC] border border-[#E3E8EF] px-2 py-0.5 text-[11px] text-[#687385]">{p}</span>
                ))}
              </div>
              <p className="text-[11px] text-[#687385] italic">{ex.note}</p>
              <a href={ex.official_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[#4F8A87] hover:underline pt-1">
                Official Exam Website <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      )}

      {tab === 'india' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {indiaUnis.map((u: any) => (
            <div key={u.id} className="sep-card p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#203A5F]">{u.institution_type}</span>
                  {u.is_demo && <DemoBadge />}
                </div>
                <h3 className="mt-2 text-base font-semibold text-[#203A5F]">{u.name}</h3>
                <p className="text-xs text-[#687385] mt-0.5">Programs: {u.courses.join(', ')}</p>
                <p className="text-xs text-[#263238] mt-2">Exams: {u.accepted_exams.join(', ')}</p>
                <p className="text-xs text-[#687385] mt-1">{u.tuition_display}</p>
                {u.userApplicationStatus !== 'Not Started' && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <StatusPill status={u.userApplicationStatus} />
                    <UserUpdatedBadge />
                  </div>
                )}
              </div>
              <Link to={`/higher-studies/universities/${u.id}`} className="sep-btn-outline w-full py-2 text-center text-xs font-semibold">
                View Details & Track
              </Link>
            </div>
          ))}
        </div>
      )}

      {tab === 'abroad' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['All', ...data.countries].map((c: string) => (
              <button
                key={c}
                onClick={() => setCountryFilter(c)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  countryFilter === c ? 'border-[#203A5F] bg-[#203A5F] text-white' : 'border-[#E3E8EF] bg-white text-[#687385]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {abroadUnis.map((u: any) => (
              <div key={u.id} className="sep-card p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-[#E7F2F1] px-2.5 py-0.5 text-[11px] font-medium text-[#203A5F]">{u.country}</span>
                    {u.is_demo && <DemoBadge />}
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-[#203A5F]">{u.name}</h3>
                  <p className="text-xs text-[#687385] mt-0.5">Programs: {u.courses.join(', ')}</p>
                  <p className="text-xs text-[#263238] mt-2">{u.tuition_display}</p>
                  <p className="text-xs text-[#687385] mt-1">English: {u.english_tests.join(' / ')} {u.min_ielts ? `(~${u.min_ielts}+ IELTS)` : ''}</p>
                </div>
                <Link to={`/higher-studies/universities/${u.id}`} className="sep-btn-outline w-full py-2 text-center text-xs font-semibold">
                  View Details & Track
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'recommender' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form onSubmit={runRecommender} className="lg:col-span-2 sep-card p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#4F8A87]" />
                University Recommendation Estimator
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="sep-label">CGPA (out of 10)</label>
                  <input type="number" step="0.01" min="0" max="10" required value={cgpa} onChange={(e) => setCgpa(e.target.value)} className="sep-input" />
                </div>
                <div>
                  <label className="sep-label">Region</label>
                  <select value={region} onChange={(e) => setRegion(e.target.value as any)} className="sep-input">
                    <option value="Both">India & Abroad</option>
                    <option value="India">India Only</option>
                    <option value="Abroad">Abroad Only</option>
                  </select>
                </div>
                <div>
                  <label className="sep-label">Country (optional)</label>
                  <select value={recCountry} onChange={(e) => setRecCountry(e.target.value)} className="sep-input">
                    <option value="All">All Countries</option>
                    <option>India</option>
                    {data.countries.map((c: string) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="sep-label">Preferred Program</label>
                  <select value={course} onChange={(e) => setCourse(e.target.value)} className="sep-input">
                    <option value="All">All PG Programs</option>
                    <option>M.Tech</option>
                    <option>MS</option>
                    <option>M.Sc</option>
                    <option>MBA</option>
                    <option>MCA</option>
                    <option>PhD</option>
                  </select>
                </div>
                <div>
                  <label className="sep-label">Max Tuition Budget (USD eq./yr)</label>
                  <input type="number" value={maxBudgetUsd} onChange={(e) => setMaxBudgetUsd(e.target.value)} placeholder="e.g., 35000 (blank=any)" className="sep-input" />
                </div>
                <div>
                  <label className="sep-label">IELTS Score (optional)</label>
                  <input type="number" step="0.5" min="0" max="9" value={ielts} onChange={(e) => setIelts(e.target.value)} placeholder="e.g., 7.0" className="sep-input" />
                </div>
                <div>
                  <label className="sep-label">GRE Score (optional)</label>
                  <input type="number" min="260" max="340" value={gre} onChange={(e) => setGre(e.target.value)} placeholder="e.g., 315" className="sep-input" />
                </div>
              </div>
              <button type="submit" disabled={recLoading} className="sep-btn-primary px-5 py-2 text-xs sm:text-sm">
                {recLoading ? 'Computing estimates...' : 'Generate Reach / Target / Safer List'}
              </button>
            </form>

            <form onSubmit={generateRoadmap} className="sep-card p-5 space-y-3 h-fit">
              <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
                <Target className="h-4 w-4 text-[#4F8A87]" />
                Higher Studies Roadmap
              </h3>
              <p className="text-xs text-[#687385]">
                Generates exam prep, language test, shortlisting, SOP/LOR, application, and scholarship tracking tasks in <strong>My Progress</strong>.
              </p>
              <div>
                <label className="sep-label">Goal Title</label>
                <input required value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} className="sep-input" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="sep-label">Duration (weeks)</label>
                  <select value={roadmapWeeks} onChange={(e) => setRoadmapWeeks(Number(e.target.value))} className="sep-input">
                    <option value={8}>8 Weeks</option>
                    <option value={16}>16 Weeks</option>
                    <option value={24}>24 Weeks</option>
                    <option value={36}>36 Weeks</option>
                  </select>
                </div>
                <div>
                  <label className="sep-label">Min / Day</label>
                  <select value={roadmapMins} onChange={(e) => setRoadmapMins(Number(e.target.value))} className="sep-input">
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                    <option value={120}>120 min</option>
                  </select>
                </div>
              </div>
              <button type="submit" disabled={creatingRoadmap} className="sep-btn-secondary w-full py-2 text-xs">
                {creatingRoadmap ? 'Activating...' : 'Activate Higher Studies Roadmap'}
              </button>
            </form>
          </div>

          {recResult && (
            <div className="space-y-4">
              <p className="text-xs text-[#687385] italic bg-white border border-[#E3E8EF] rounded-lg px-3.5 py-2">
                {recResult.disclaimer}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { title: 'Reach Universities', items: recResult.reach, tone: 'border-t-4 border-t-[#203A5F]' },
                  { title: 'Target Universities', items: recResult.target, tone: 'border-t-4 border-t-[#4F8A87]' },
                  { title: 'Safer Options', items: recResult.safer, tone: 'border-t-4 border-t-emerald-600' },
                ].map((col) => (
                  <div key={col.title} className={`sep-card p-4 space-y-3 ${col.tone}`}>
                    <h4 className="text-sm font-semibold text-[#203A5F]">
                      {col.title} ({col.items.length})
                    </h4>
                    {col.items.length === 0 ? (
                      <p className="text-xs text-[#687385]">No matches under current filters.</p>
                    ) : (
                      col.items.map((u: any) => (
                        <Link
                          key={u.id}
                          to={`/higher-studies/universities/${u.id}`}
                          className="block rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] p-3 hover:border-[#203A5F]"
                        >
                          <div className="text-xs font-semibold text-[#263238]">{u.name}</div>
                          <div className="text-[11px] text-[#687385]">{u.country} · {u.courses.join(', ')}</div>
                          <div className="mt-1 text-[11px] text-[#4F8A87]">{u.fitNote}</div>
                        </Link>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const UNI_STATUSES = ['Not Started', 'Preparing Documents', 'Applied', 'Under Review', 'Accepted', 'Rejected'];

export function UniversityDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [status, setStatus] = useState('Not Started');
  const [program, setProgram] = useState('');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    apiFetch(`/api/higher-studies/universities/${id}`)
      .then((res) => {
        setData(res);
        setStatus(res.application.status);
        setProgram(res.application.program || res.university.courses[0] || '');
        setNotes(res.application.notes || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    setMsg('');
    await apiFetch(`/api/higher-studies/universities/${id}/application`, {
      method: 'PUT',
      body: JSON.stringify({ status, program, notes }),
    });
    setMsg('University application status saved (user-updated).');
  };

  if (loading) return <LoadingState label="Loading university..." />;
  if (error || !data) return <ErrorBanner message={error || 'University not found.'} />;

  const u = data.university;

  return (
    <div className="space-y-5">
      <Link to="/higher-studies" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#687385] hover:text-[#203A5F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Higher Studies
      </Link>

      <div className="sep-card p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-xs font-medium text-[#203A5F]">{u.country} · {u.institution_type}</span>
          <VerificationBadge status={u.verification_status} />
          {u.is_demo && <DemoBadge />}
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold text-[#203A5F]">{u.name}</h2>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <a href={u.official_url} target="_blank" rel="noopener noreferrer" className="sep-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm">
            Official University Website <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button onClick={() => setShowReport(true)} className="sep-btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm text-[#687385]">
            <Flag className="h-3.5 w-3.5" /> Report Incorrect Info
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 sep-card p-5 space-y-4 text-sm">
          <div>
            <span className="text-xs text-[#687385] block">Available Courses</span>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {u.courses.map((c: string) => (
                <span key={c} className="rounded bg-[#DCE8F5] px-2.5 py-1 text-xs font-medium text-[#203A5F]">{c}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div><span className="text-[#687385] block">Tuition Fees</span><span className="font-medium text-[#263238]">{u.tuition_display}</span></div>
            <div><span className="text-[#687385] block">Estimated Living Expenses</span><span className="font-medium text-[#263238]">{u.living_expenses_display}</span></div>
            <div><span className="text-[#687385] block">Entrance Examinations</span><span className="text-[#263238]">{u.accepted_exams.join(', ') || 'See official department page'}</span></div>
            <div><span className="text-[#687385] block">English Tests (if applicable)</span><span className="text-[#263238]">{u.english_tests.join(' / ') || 'Not typically required'}</span></div>
            <div><span className="text-[#687385] block">Typical Deadline</span><span className="font-semibold text-[#203A5F]">{u.deadline || 'Verify officially'}</span></div>
            <div><span className="text-[#687385] block">Benchmark CGPA (estimate)</span><span className="text-[#263238]">~{u.min_cgpa} / 10</span></div>
          </div>
          <div className="text-xs">
            <span className="text-[#687385] block font-medium mb-1">Admission Requirements</span>
            <p className="text-[#263238] leading-relaxed">{u.admission_requirements}</p>
          </div>
          <div className="text-xs">
            <span className="text-[#687385] block font-medium mb-1">Scholarships & Assistantships</span>
            <p className="text-[#263238] leading-relaxed">{u.scholarships_summary || 'Check official financial aid page.'}</p>
          </div>
        </div>

        <div className="sep-card p-5 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#203A5F]">Application Tracker</h3>
            <UserUpdatedBadge />
          </div>
          <SuccessBanner message={msg} />
          <div>
            <label className="sep-label">Target Program</label>
            <input value={program} onChange={(e) => setProgram(e.target.value)} className="sep-input" />
          </div>
          <div>
            <label className="sep-label">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="sep-input">
              {UNI_STATUSES.map((st) => <option key={st}>{st}</option>)}
            </select>
          </div>
          <div>
            <label className="sep-label">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="sep-input" placeholder="LORs requested, SOP draft..." />
          </div>
          <button onClick={handleSave} className="sep-btn-primary w-full py-2 text-xs">
            Save Tracker Update
          </button>
        </div>
      </div>

      {showReport && <ReportModal itemType="university" itemId={u.id} itemTitle={u.name} onClose={() => setShowReport(false)} />}
    </div>
  );
}
