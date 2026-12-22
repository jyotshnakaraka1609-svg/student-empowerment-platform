import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, ExternalLink, Flag, Landmark, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import {
  DemoBadge,
  EmptyState,
  ErrorBanner,
  LoadingState,
  ReportModal,
  VerificationBadge,
} from '@/components/ui';

export function GovernmentExamsListPage() {
  const [data, setData] = useState<any>(null);
  const [category, setCategory] = useState('All');
  const [q, setQ] = useState('');
  const [relevantOnly, setRelevantOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'All') params.set('category', category);
    if (q.trim()) params.set('q', q.trim());
    if (relevantOnly) params.set('relevantOnly', '1');

    apiFetch(`/api/government-exams?${params.toString()}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [category, q, relevantOnly]);

  const toggleSave = async (id: number) => {
    const res = await apiFetch<{ saved: boolean }>('/api/profile/saved/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemType: 'gov_exam', itemId: id }),
    });
    setData((prev: any) => ({
      ...prev,
      exams: prev.exams.map((e: any) => (e.id === id ? { ...e, isSaved: res.saved } : e)),
    }));
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-[#203A5F]">Government Exams</h2>
        <p className="text-sm text-[#687385]">
          Explore Railway (RRB), APPSC, UPSC, SSC, Banking, and Technical PSU recruitment exams matched against your current qualification status
          {data?.userStudyStatus ? ` (${data.userStudyStatus.replace('_', ' ')})` : ''}.
        </p>
      </div>

      <div className="sep-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#687385] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search exam name, conducting authority, or keyword..."
              className="sep-input pl-9"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#263238] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={relevantOnly}
              onChange={(e) => setRelevantOnly(e.target.checked)}
              className="rounded accent-[#203A5F]"
            />
            Relevant to my profile & branch
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', ...(data?.categories || [])].map((cat: string) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                category === cat
                  ? 'border-[#203A5F] bg-[#203A5F] text-white'
                  : 'border-[#E3E8EF] bg-[#F7F9FC] text-[#687385] hover:border-[#203A5F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <ErrorBanner message={error} />
      {loading ? (
        <LoadingState label="Loading government exams..." />
      ) : !data || data.exams.length === 0 ? (
        <EmptyState title="No exams match your filter" description="Try viewing all categories or clearing your search." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.exams.map((e: any) => (
            <div key={e.id} className="sep-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#203A5F]">
                    <Landmark className="h-3 w-3" /> {e.short_name}
                  </span>
                  <button
                    onClick={() => toggleSave(e.id)}
                    className={`p-1 rounded hover:bg-[#F7F9FC] ${e.isSaved ? 'text-[#203A5F]' : 'text-[#687385]'}`}
                    aria-label="Save exam"
                  >
                    <Bookmark className={`h-4 w-4 ${e.isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <h3 className="mt-2.5 text-sm font-semibold text-[#203A5F] leading-snug">{e.name}</h3>
                <p className="text-xs text-[#687385] mt-0.5">{e.category}</p>
                <div className="mt-2.5 rounded-lg bg-[#F7F9FC] border border-[#E3E8EF] px-2.5 py-1.5 text-[11px]">
                  <span className={e.isStatusEligibleNow ? 'font-medium text-emerald-700' : 'text-[#263238]'}>
                    {e.eligibilityNote}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#687385] line-clamp-2">{e.qualification_summary}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <VerificationBadge status={e.verification_status} />
                  {e.is_demo && <DemoBadge />}
                </div>
              </div>
              <Link to={`/government-exams/${e.id}`} className="sep-btn-outline w-full py-2 text-center text-xs font-semibold">
                View Pattern, Syllabus & Dates
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GovernmentExamDetailPage() {
  const { id } = useParams();
  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    apiFetch(`/api/government-exams/${id}`)
      .then((res) => setExam(res.exam))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState label="Loading exam details..." />;
  if (error || !exam) return <ErrorBanner message={error || 'Exam not found.'} />;

  return (
    <div className="space-y-5">
      <Link to="/government-exams" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#687385] hover:text-[#203A5F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Government Exams
      </Link>

      <div className="sep-card p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="rounded-full bg-[#DCE8F5] px-2.5 py-0.5 text-xs font-medium text-[#203A5F]">{exam.category}</span>
          <VerificationBadge status={exam.verification_status} />
          {exam.is_demo && <DemoBadge />}
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold text-[#203A5F]">{exam.name}</h2>
        <p className="text-sm text-[#687385]">Conducting Authority: {exam.conducting_authority}</p>
        <p className="mt-3 text-sm text-[#263238] leading-relaxed">{exam.purpose}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <a href={exam.official_url} target="_blank" rel="noopener noreferrer" className="sep-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm">
            Official Exam Portal <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button onClick={() => setShowReport(true)} className="sep-btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm text-[#687385]">
            <Flag className="h-3.5 w-3.5" /> Report Incorrect Info
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="sep-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div><span className="text-[#687385] block">Qualification</span><span className="font-medium text-[#263238]">{exam.qualification_summary}</span></div>
            <div><span className="text-[#687385] block">Age Limit</span><span className="font-medium text-[#263238]">{exam.age_limit}</span></div>
            <div><span className="text-[#687385] block">Allowed Study Status</span><span className="font-medium text-[#203A5F] capitalize">{exam.study_status_allowed.map((s: string) => s.replace('_', ' ')).join(', ')}</span></div>
            <div><span className="text-[#687385] block">Application Fee</span><span className="text-[#263238]">{exam.application_fee || 'Refer official notice'}</span></div>
            <div className="sm:col-span-2"><span className="text-[#687385] block">Category Conditions</span><span className="text-[#263238]">{exam.category_conditions || 'Follow latest official notification'}</span></div>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-2">Exam Pattern</h3>
            <p className="text-sm text-[#687385] leading-relaxed">{exam.exam_pattern}</p>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-3">Core Syllabus Topics</h3>
            <div className="flex flex-wrap gap-2">
              {exam.syllabus.map((t: string) => (
                <span key={t} className="rounded-md border border-[#E3E8EF] bg-[#F7F9FC] px-3 py-1.5 text-xs text-[#263238]">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="sep-card p-5">
            <h3 className="text-sm font-semibold text-[#203A5F] mb-2">Career Opportunities</h3>
            <ul className="space-y-1 text-xs text-[#263238]">
              {exam.career_opportunities.map((r: string) => (
                <li key={r}>• {r}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-5">
          <div className="sep-card p-5 space-y-2.5 text-xs">
            <h3 className="text-sm font-semibold text-[#203A5F]">Schedule & Dates</h3>
            <div className="flex justify-between gap-2"><span className="text-[#687385]">Notification Date</span><span className="font-medium text-right">{exam.notification_date}</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#687385]">Application Start</span><span className="font-medium text-right">{exam.start_date}</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#687385]">Application End</span><span className="font-medium text-right">{exam.end_date}</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#687385]">Exam Date</span><span className="font-semibold text-[#203A5F] text-right">{exam.exam_date}</span></div>
            <p className="pt-2 border-t border-[#E3E8EF] text-[11px] text-[#687385]">
              Official dates change each cycle. Always confirm with the latest official notification PDF.
            </p>
          </div>

          <div className="sep-card p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#203A5F]">Previous Papers & Resources</h3>
            {[...exam.prev_papers, ...exam.prep_resources].map((r: any, idx: number) => (
              <a
                key={idx}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] px-3 py-2 text-xs text-[#203A5F] hover:bg-[#F7F9FC]"
              >
                <span className="truncate">{r.label}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {showReport && (
        <ReportModal itemType="gov_exam" itemId={exam.id} itemTitle={exam.name} onClose={() => setShowReport(false)} />
      )}
    </div>
  );
}
