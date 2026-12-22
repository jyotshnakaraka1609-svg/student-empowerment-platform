import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Compass,
  GraduationCap,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  DemoBadge,
  EmptyState,
  ErrorBanner,
  LoadingState,
  SkillMatchBar,
} from '@/components/ui';

export function CareerPathsListPage() {
  const [data, setData] = useState<{ careerPaths: any[]; domains: string[] } | null>(null);
  const [domain, setDomain] = useState('All');
  const [mode, setMode] = useState<'all' | 'recommended'>('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (domain !== 'All') params.set('domain', domain);
    if (mode === 'recommended') params.set('mode', 'recommended');
    if (q.trim()) params.set('q', q.trim());

    apiFetch(`/api/career-paths?${params.toString()}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [domain, mode, q]);

  const toggleSave = async (id: number) => {
    const res = await apiFetch<{ saved: boolean }>('/api/profile/saved/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType: 'career_path', itemId: id }),
    });
    setData((prev) =>
      prev
        ? {
            ...prev,
            careerPaths: prev.careerPaths.map((c) => (c.id === id ? { ...c, isSaved: res.saved } : c)),
          }
        : prev
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#203A5F]">Career Paths</h2>
          <p className="text-sm text-[#687385]">
            Explore pathways tailored to your education level, branch, and interests, then generate a personalized roadmap.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-[#E3E8EF] bg-white p-0.5 text-xs font-medium self-start">
          <button
            onClick={() => setMode('all')}
            className={`rounded-md px-3 py-1.5 ${mode === 'all' ? 'bg-[#203A5F] text-white' : 'text-[#687385]'}`}
          >
            Explore All
          </button>
          <button
            onClick={() => setMode('recommended')}
            className={`rounded-md px-3 py-1.5 ${mode === 'recommended' ? 'bg-[#203A5F] text-white' : 'text-[#687385]'}`}
          >
            Relevant to Me
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="sep-card p-4 space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#687385] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search career paths, job roles, or domains..."
            className="sep-input pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', ...(data?.domains || [])].map((d) => (
            <button
              key={d}
              onClick={() => setDomain(d)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                domain === d
                  ? 'border-[#203A5F] bg-[#203A5F] text-white'
                  : 'border-[#E3E8EF] bg-[#F7F9FC] text-[#687385] hover:border-[#203A5F]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <ErrorBanner message={error} />
      {loading ? (
        <LoadingState label="Loading career paths..." />
      ) : !data || data.careerPaths.length === 0 ? (
        <EmptyState
          title="No career paths match your filters"
          description="Try clearing your search or switching back to Explore All."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.careerPaths.map((c) => (
            <div key={c.id} className="sep-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#4F8A87] bg-[#E7F2F1] rounded-full px-2.5 py-0.5">
                    {c.domain}
                  </span>
                  <button
                    onClick={() => toggleSave(c.id)}
                    className={`p-1 rounded hover:bg-[#F7F9FC] ${c.isSaved ? 'text-[#203A5F]' : 'text-[#687385]'}`}
                    aria-label="Save career path"
                  >
                    <Bookmark className={`h-4 w-4 ${c.isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-[#203A5F]">{c.title}</h3>
                {c.reason && (
                  <p className="mt-0.5 text-[11px] font-medium text-[#4F8A87]">{c.reason}</p>
                )}
                <p className="mt-2 text-xs text-[#687385] line-clamp-3 leading-relaxed">{c.overview}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.techSkills.slice(0, 3).map((sk: string) => (
                    <span key={sk} className="rounded bg-[#F7F9FC] border border-[#E3E8EF] px-2 py-0.5 text-[11px] text-[#263238]">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                to={`/career-paths/${c.slug}`}
                className="sep-btn-outline w-full py-2 text-center text-xs font-semibold"
              >
                Explore Career & Roadmap
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CareerPathDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { refreshAuth } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showWizard, setShowWizard] = useState(false);

  // Roadmap wizard state
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [knownSkills, setKnownSkills] = useState<string[]>([]);
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [targetRole, setTargetRole] = useState('');
  const [targetWeeks, setTargetWeeks] = useState(12);
  const [generating, setGenerating] = useState(false);
  const [wizardError, setWizardError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/career-paths/${slug}`)
      .then((res) => {
        setData(res);
        setTargetRole(res.career.jobRoles?.[0] || res.career.title);
        setKnownSkills(res.studentSkills || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setWizardError('');
    try {
      await apiFetch(`/api/career-paths/${slug}/generate-roadmap`, {
        method: 'POST',
        body: JSON.stringify({
          skillLevel,
          knownSkills,
          dailyMinutes: Number(dailyMinutes),
          targetRole,
          targetPeriodWeeks: Number(targetWeeks),
        }),
      });
      await refreshAuth();
      setShowWizard(false);
      navigate('/progress');
    } catch (err: any) {
      setWizardError(err.message || 'Could not generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <LoadingState label="Loading career details..." />;
  if (error || !data) return <ErrorBanner message={error || 'Career path not found.'} />;

  const { career, relatedInternships, relatedJobs } = data;

  return (
    <div className="space-y-5">
      <Link to="/career-paths" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#687385] hover:text-[#203A5F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Career Paths
      </Link>

      {/* Header card */}
      <div className="sep-card p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-xs font-medium text-[#203A5F]">
            <Compass className="h-3.5 w-3.5" /> {career.domain}
          </span>
          <h2 className="mt-2 text-2xl font-semibold text-[#203A5F]">{career.title}</h2>
          <p className="mt-2 text-sm text-[#687385] leading-relaxed">{career.overview}</p>
        </div>
        <button
          onClick={() => setShowWizard(true)}
          className="sep-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0"
        >
          <Sparkles className="h-4 w-4" />
          Generate Personalized Roadmap
        </button>
      </div>

      {/* 12 structured sections (no separate Eligibility block inside Career Paths) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-2">What This Career Involves</h3>
            <p className="text-sm text-[#687385] leading-relaxed">{career.involves}</p>
          </div>

          <div className="sep-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <h3 className="text-sm font-semibold text-[#203A5F] mb-2">Required Technical Skills</h3>
              <ul className="space-y-1.5 text-xs text-[#263238]">
                {career.techSkills.map((s: string) => (
                  <li key={s} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4F8A87]" /> {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#203A5F] mb-2">Required Soft Skills</h3>
              <ul className="space-y-1.5 text-xs text-[#263238]">
                {career.softSkills.map((s: string) => (
                  <li key={s} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#203A5F]" /> {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-3">Learning Roadmap Overview</h3>
            <div className="space-y-2.5">
              {career.roadmapTemplate.map((step: any, idx: number) => (
                <div key={idx} className="flex items-start gap-3 rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] p-3">
                  <span className="rounded bg-[#DCE8F5] px-2 py-0.5 text-[11px] font-semibold text-[#203A5F] shrink-0">
                    {step.stage}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-[#263238]">{step.topic}</div>
                    <p className="text-xs text-[#687385] mt-0.5">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-3 flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#4F8A87]" />
              Relevant Entrance Examinations
            </h3>
            <div className="space-y-3">
              {career.entranceExams.map((ex: any, idx: number) => (
                <div key={idx} className="rounded-lg border border-[#E3E8EF] p-3">
                  <div className="text-sm font-semibold text-[#203A5F]">{ex.name}</div>
                  <p className="text-xs text-[#687385] mt-1">
                    <strong>Why useful:</strong> {ex.why}
                  </p>
                  <p className="text-xs text-[#687385] mt-0.5">
                    <strong>Leads to:</strong> {ex.leadsTo}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-2 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#4F8A87]" />
              Future Career Growth
            </h3>
            <p className="text-sm text-[#687385] leading-relaxed">{career.futureGrowth}</p>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-2.5">Available Job Roles</h3>
            <div className="flex flex-wrap gap-1.5">
              {career.jobRoles.map((r: string) => (
                <span key={r} className="rounded-md bg-[#DCE8F5] px-2.5 py-1 text-xs font-medium text-[#203A5F]">
                  {r}
                </span>
              ))}
            </div>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-2.5">Relevant Technologies & Tools</h3>
            <div className="flex flex-wrap gap-1.5">
              {career.technologies.map((t: string) => (
                <span key={t} className="rounded-md border border-[#E3E8EF] bg-[#F7F9FC] px-2.5 py-1 text-xs text-[#263238]">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-2">Higher Education Opportunities</h3>
            <ul className="space-y-1.5 text-xs text-[#687385]">
              {career.higherStudies.map((h: string) => (
                <li key={h} className="text-[#263238]">• {h}</li>
              ))}
            </ul>
            <Link to="/higher-studies" className="mt-3 inline-block text-xs font-medium text-[#4F8A87] hover:underline">
              Explore Higher Studies & Universities →
            </Link>
          </div>

          {relatedInternships.length > 0 && (
            <div className="sep-card p-5">
              <h3 className="text-sm font-semibold text-[#203A5F] mb-3 flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-[#4F8A87]" /> Related Internships
              </h3>
              <div className="space-y-2.5">
                {relatedInternships.map((i: any) => (
                  <Link key={i.id} to={`/internships/${i.id}`} className="block rounded-lg border border-[#E3E8EF] p-2.5 hover:border-[#203A5F]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#263238]">{i.role}</span>
                      {i.is_demo && <DemoBadge />}
                    </div>
                    <div className="text-[11px] text-[#687385] mb-1.5">{i.company_name}</div>
                    <SkillMatchBar match={i.skillMatch} />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {relatedJobs.length > 0 && (
            <div className="sep-card p-5">
              <h3 className="text-sm font-semibold text-[#203A5F] mb-3 flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-[#4F8A87]" /> Related Jobs
              </h3>
              <div className="space-y-2.5">
                {relatedJobs.map((j: any) => (
                  <Link key={j.id} to={`/jobs/${j.id}`} className="block rounded-lg border border-[#E3E8EF] p-2.5 hover:border-[#203A5F]">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#263238]">{j.role}</span>
                      {j.is_demo && <DemoBadge />}
                    </div>
                    <div className="text-[11px] text-[#687385] mb-1.5">{j.company_name}</div>
                    <SkillMatchBar match={j.skillMatch} />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Personalized Roadmap Generator Modal */}
      {showWizard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl border border-[#E3E8EF] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-[#203A5F] flex items-center gap-2">
                <Target className="h-4 w-4 text-[#4F8A87]" />
                Personalize Your {career.title} Roadmap
              </h3>
              <button onClick={() => setShowWizard(false)} className="text-[#687385] hover:text-[#263238]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-[#687385] mb-4">
              Answer 5 quick questions so we can tailor learning stages, weekly targets, and daily tasks. This activates <strong>My Progress</strong>.
            </p>
            <form onSubmit={handleGenerate} className="space-y-4">
              <ErrorBanner message={wizardError} />
              <div>
                <label className="sep-label">1. What is your current skill level?</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      onClick={() => setSkillLevel(lvl)}
                      className={`rounded-lg border py-2 text-xs font-medium capitalize ${
                        skillLevel === lvl
                          ? 'border-[#203A5F] bg-[#DCE8F5] text-[#203A5F]'
                          : 'border-[#E3E8EF] text-[#687385]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="sep-label">2. Which skills do you already know?</label>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...career.techSkills, ...(data.studentSkills || [])])).map((sk: string) => {
                    const active = knownSkills.some((k) => k.toLowerCase() === sk.toLowerCase());
                    return (
                      <button
                        type="button"
                        key={sk}
                        onClick={() =>
                          setKnownSkills((prev) =>
                            active ? prev.filter((k) => k.toLowerCase() !== sk.toLowerCase()) : [...prev, sk]
                          )
                        }
                        className={`rounded-md border px-2.5 py-1 text-xs ${
                          active
                            ? 'border-[#4F8A87] bg-[#E7F2F1] text-[#203A5F] font-medium'
                            : 'border-[#E3E8EF] text-[#687385]'
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="sep-label">3. Daily time commitment (minutes)</label>
                  <select
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="sep-input"
                  >
                    <option value={30}>30 min / day</option>
                    <option value={60}>60 min / day</option>
                    <option value={90}>90 min / day</option>
                    <option value={120}>2 hours / day</option>
                    <option value={180}>3 hours / day</option>
                  </select>
                </div>
                <div>
                  <label className="sep-label">5. Target completion period</label>
                  <select
                    value={targetWeeks}
                    onChange={(e) => setTargetWeeks(Number(e.target.value))}
                    className="sep-input"
                  >
                    <option value={4}>4 Weeks (Focused Sprint)</option>
                    <option value={8}>8 Weeks (2 Months)</option>
                    <option value={12}>12 Weeks (3 Months)</option>
                    <option value={24}>24 Weeks (6 Months)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="sep-label">4. What job role are you interested in?</label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="sep-input"
                >
                  {career.jobRoles.map((r: string) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowWizard(false)} className="sep-btn-outline px-4 py-2 text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={generating} className="sep-btn-primary px-5 py-2 text-sm">
                  {generating ? 'Generating Roadmap...' : 'Activate Roadmap'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
