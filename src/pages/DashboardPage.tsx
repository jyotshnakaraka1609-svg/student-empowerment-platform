import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CalendarClock,
  Compass,
  GraduationCap,
  Landmark,
  Sparkles,
  Target,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { DemoBadge, ErrorBanner, LoadingState, SkillMatchBar, VerificationBadge } from '@/components/ui';

export function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/profile/dashboard')
      .then(setData)
      .catch((err) => setError(err.message || 'Could not load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Preparing your personalized dashboard..." />;
  if (error) return <ErrorBanner message={error} />;
  if (!data) return null;

  const {
    context,
    isSchoolLevel,
    careerPaths,
    scholarships,
    governmentExams,
    internships,
    jobs,
    entranceExams,
    deadlines,
    recommendations,
    activeRoadmapSummary,
  } = data;

  return (
    <div className="space-y-6">
      {/* Compact Welcome Banner */}
      <div className="sep-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#4F8A87] uppercase tracking-wide">
            Personalized Student Dashboard
          </div>
          <h2 className="mt-0.5 text-xl font-semibold text-[#203A5F]">
            {context.profile.full_name || 'Student'}
          </h2>
          <p className="text-sm text-[#687385]">
            {context.education.education_level || 'Set education level'}
            {context.education.branch_or_department ? ` · ${context.education.branch_or_department}` : ''}
            {context.education.current_year ? ` · ${context.education.current_year}` : ''}
            {context.education.cgpa ? ` · CGPA ${context.education.cgpa}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/career-paths" className="sep-btn-primary px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5">
            Explore Career Paths <ArrowRight className="h-4 w-4" />
          </Link>
          {context.profileCompletionPct < 100 && (
            <Link to="/profile" className="sep-btn-outline px-3.5 py-2 text-xs sm:text-sm">
              Complete Profile ({context.profileCompletionPct}%)
            </Link>
          )}
        </div>
      </div>

      {/* Active Roadmap Strip — ONLY shown when student has activated a roadmap! */}
      {activeRoadmapSummary && (
        <div className="sep-card p-4 border-l-4 border-l-[#4F8A87] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E7F2F1] text-[#4F8A87] shrink-0">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-[#4F8A87]">Active Roadmap</div>
              <div className="text-sm font-semibold text-[#203A5F]">{activeRoadmapSummary.title}</div>
              <div className="text-xs text-[#687385]">
                {activeRoadmapSummary.completedTasks}/{activeRoadmapSummary.totalTasks} tasks completed · {activeRoadmapSummary.daily_minutes} min/day · {activeRoadmapSummary.target_period_weeks} weeks
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="w-28">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#687385]">Progress</span>
                <span className="font-semibold text-[#203A5F]">{activeRoadmapSummary.progress_pct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#E3E8EF] overflow-hidden">
                <div className="h-full bg-[#4F8A87] rounded-full" style={{ width: `${activeRoadmapSummary.progress_pct}%` }} />
              </div>
            </div>
            <Link to="/progress" className="sep-btn-secondary px-3.5 py-2 text-xs">
              Open My Progress
            </Link>
          </div>
        </div>
      )}

      {/* Personalized Recommendations + Important Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 sep-card p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#4F8A87]" />
              Personalized Recommendations
            </h3>
            <Link to="/notifications" className="text-xs font-medium text-[#4F8A87] hover:underline">
              Notification Center
            </Link>
          </div>
          <div className="space-y-2.5">
            {recommendations.map((rec: any, idx: number) => (
              <Link
                key={idx}
                to={rec.link}
                className="block rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] p-3 hover:border-[#203A5F] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#263238]">{rec.title}</span>
                  <span className="text-[11px] font-medium text-[#203A5F] bg-[#DCE8F5] rounded-full px-2 py-0.5 shrink-0">
                    {rec.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#687385]">{rec.reason}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="sep-card p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#4F8A87]" />
              Important Deadlines
            </h3>
          </div>
          <div className="space-y-2.5">
            {deadlines.length === 0 ? (
              <p className="text-xs text-[#687385]">No upcoming tracked deadlines yet.</p>
            ) : (
              deadlines.map((d: any, idx: number) => (
                <Link
                  key={idx}
                  to={d.url}
                  className="flex items-start justify-between gap-2 rounded-lg border border-[#E3E8EF] p-2.5 hover:bg-[#F7F9FC]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#263238] truncate">{d.title}</div>
                    <div className="text-[11px] text-[#687385]">{d.type}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#203A5F] bg-[#F7F9FC] border border-[#E3E8EF] rounded px-1.5 py-0.5 shrink-0">
                    {d.date}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Career Paths & Scholarships */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="sep-card p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#4F8A87]" />
              Recommended Career Paths
            </h3>
            <Link to="/career-paths" className="text-xs font-medium text-[#4F8A87] hover:underline">
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {careerPaths.map((c: any) => (
              <Link
                key={c.id}
                to={`/career-paths/${c.slug}`}
                className="rounded-lg border border-[#E3E8EF] p-3 hover:border-[#203A5F] transition-colors"
              >
                <div className="text-[11px] font-medium text-[#4F8A87]">{c.domain}</div>
                <div className="mt-0.5 text-sm font-semibold text-[#263238]">{c.title}</div>
                <p className="mt-1 text-xs text-[#687385] line-clamp-2">{c.reason}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="sep-card p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <Award className="h-4 w-4 text-[#4F8A87]" />
              Relevant Scholarships
            </h3>
            <Link to="/scholarships" className="text-xs font-medium text-[#4F8A87] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {scholarships.map((s: any) => (
              <Link
                key={s.id}
                to={`/scholarships/${s.id}`}
                className="block rounded-lg border border-[#E3E8EF] p-3 hover:border-[#203A5F] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-medium text-[#263238] leading-snug">{s.title}</div>
                  {s.is_demo && <DemoBadge />}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#687385]">
                  <span className="font-medium text-[#203A5F]">{s.amount_display}</span>
                  <span>·</span>
                  <span>Deadline: {s.deadline}</span>
                  <VerificationBadge status={s.verification_status} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Government Exams & Entrance Exams / Higher Studies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="sep-card p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#4F8A87]" />
              Government Exam Pathways
            </h3>
            <Link to="/government-exams" className="text-xs font-medium text-[#4F8A87] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {governmentExams.map((e: any) => (
              <Link
                key={e.id}
                to={`/government-exams/${e.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] p-3 hover:border-[#203A5F] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#263238] truncate">{e.name}</div>
                  <div className="text-xs text-[#687385] truncate">{e.category}</div>
                </div>
                <span className="text-[11px] font-medium text-[#203A5F] bg-[#DCE8F5] rounded-full px-2 py-0.5 shrink-0">
                  {e.exam_date}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="sep-card p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#4F8A87]" />
              Entrance Exams & Higher Studies
            </h3>
            <Link to="/higher-studies" className="text-xs font-medium text-[#4F8A87] hover:underline">
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {entranceExams.map((ex: any) => (
              <Link
                key={ex.id}
                to="/higher-studies"
                className="rounded-lg border border-[#E3E8EF] p-3 hover:border-[#203A5F] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#203A5F]">{ex.name}</span>
                  <span className="text-[10px] font-medium text-[#4F8A87] bg-[#E7F2F1] rounded px-1.5 py-0.5">{ex.scope}</span>
                </div>
                <p className="mt-1 text-xs text-[#687385] line-clamp-2">{ex.purpose}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Internships & Jobs — hidden for school students */}
      {!isSchoolLevel && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="sep-card p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#4F8A87]" />
                Latest Internships
              </h3>
              <Link to="/internships" className="text-xs font-medium text-[#4F8A87] hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {internships.map((i: any) => (
                <Link
                  key={i.id}
                  to={`/internships/${i.id}`}
                  className="block rounded-lg border border-[#E3E8EF] p-3 hover:border-[#203A5F] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-[#263238]">{i.role}</div>
                      <div className="text-xs text-[#687385]">{i.company_name} · {i.work_mode} · {i.stipend_display}</div>
                    </div>
                    {i.is_demo && <DemoBadge />}
                  </div>
                  <div className="mt-2">
                    <SkillMatchBar match={i.skillMatch} />
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="sep-card p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#4F8A87]" />
                Latest Job Opportunities
              </h3>
              <Link to="/jobs" className="text-xs font-medium text-[#4F8A87] hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {jobs.map((j: any) => (
                <Link
                  key={j.id}
                  to={`/jobs/${j.id}`}
                  className="block rounded-lg border border-[#E3E8EF] p-3 hover:border-[#203A5F] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-[#263238]">{j.role}</div>
                      <div className="text-xs text-[#687385]">{j.company_name} · {j.job_type} · {j.salary_display}</div>
                    </div>
                    {j.is_demo && <DemoBadge />}
                  </div>
                  <div className="mt-2">
                    <SkillMatchBar match={j.skillMatch} />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
