import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui';

export function ProgressPage() {
  const { refreshAuth } = useAuth();
  const [data, setData] = useState<any>(null);
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [rescheduleDates, setRescheduleDates] = useState<Record<number, string>>({});

  const load = (rmId?: number) => {
    setLoading(true);
    const url = rmId ? `/api/progress/roadmaps?roadmapId=${rmId}` : '/api/progress/roadmaps';
    apiFetch(url)
      .then((res) => {
        setData(res);
        if (res.activeRoadmap) setSelectedRoadmapId(res.activeRoadmap.id);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(selectedRoadmapId);
  }, []);

  const toggleTask = async (taskId: number) => {
    setMsg('');
    await apiFetch(`/api/progress/tasks/${taskId}/toggle`, { method: 'POST' });
    setMsg('Progress and points updated!');
    load(selectedRoadmapId);
  };

  const rescheduleTask = async (taskId: number) => {
    const newDueDate = rescheduleDates[taskId] || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    await apiFetch(`/api/progress/tasks/${taskId}/reschedule`, {
      method: 'POST',
      body: JSON.stringify({ newDueDate }),
    });
    setMsg(`Task calmly rescheduled to ${newDueDate}.`);
    load(selectedRoadmapId);
  };

  const deleteRoadmap = async (id: number) => {
    await apiFetch(`/api/progress/roadmaps/${id}`, { method: 'DELETE' });
    await refreshAuth();
    setSelectedRoadmapId(undefined);
    load(undefined);
  };

  if (loading) return <LoadingState label="Loading your roadmap progress..." />;
  if (error) return <ErrorBanner message={error} />;

  if (!data?.hasActiveRoadmap) {
    return (
      <EmptyState
        title="My Progress activates after you choose a roadmap"
        description="Select a Career Path or Higher Studies goal and generate your personalized roadmap to unlock daily task tracking, milestones, streaks, and badges."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/career-paths" className="sep-btn-primary px-4 py-2 text-sm">
              Explore Career Paths
            </Link>
            <Link to="/higher-studies" className="sep-btn-outline px-4 py-2 text-sm">
              Higher Studies Roadmap
            </Link>
          </div>
        }
      />
    );
  }

  const { roadmaps, activeRoadmap, tasks, stats, missedTasks, badges, scholarshipDeadlines } = data;
  const stages: ('Beginner' | 'Intermediate' | 'Advanced')[] = ['Beginner', 'Intermediate', 'Advanced'];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#203A5F]">My Progress</h2>
          <p className="text-sm text-[#687385]">Steady, pressure-free roadmap tracking across daily goals, stages, and milestones.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={activeRoadmap.id}
            onChange={(e) => {
              const id = Number(e.target.value);
              setSelectedRoadmapId(id);
              load(id);
            }}
            className="sep-input py-1.5 text-xs max-w-[260px]"
          >
            {roadmaps.map((r: any) => (
              <option key={r.id} value={r.id}>{r.title} ({r.progress_pct}%)</option>
            ))}
          </select>
          <button
            onClick={() => deleteRoadmap(activeRoadmap.id)}
            className="sep-btn-outline p-2 text-[#687385] hover:text-red-700"
            title="Remove this roadmap"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <SuccessBanner message={msg} />

      {/* Summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sep-card p-4">
          <div className="text-xs text-[#687385] flex items-center gap-1.5"><Target className="h-3.5 w-3.5 text-[#4F8A87]" /> Overall Progress</div>
          <div className="mt-1 text-2xl font-bold text-[#203A5F]">{activeRoadmap.progress_pct}%</div>
          <div className="text-[11px] text-[#687385]">{stats.completedTasks}/{stats.totalTasks} tasks completed</div>
        </div>
        <div className="sep-card p-4">
          <div className="text-xs text-[#687385] flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-[#4F8A87]" /> Daily Progress</div>
          <div className="mt-1 text-2xl font-bold text-[#203A5F]">{stats.dailyPct}%</div>
          <div className="text-[11px] text-[#687385]">{stats.dailyCompleted}/{stats.dailyTotal} focus tasks done</div>
        </div>
        <div className="sep-card p-4">
          <div className="text-xs text-[#687385] flex items-center gap-1.5"><Flame className="h-3.5 w-3.5 text-[#4F8A87]" /> Consistency Streak</div>
          <div className="mt-1 text-2xl font-bold text-[#203A5F]">{stats.streakDays} {stats.streakDays === 1 ? 'day' : 'days'}</div>
          <div className="text-[11px] text-[#687385]">{activeRoadmap.daily_minutes} min/day target</div>
        </div>
        <div className="sep-card p-4">
          <div className="text-xs text-[#687385] flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-[#4F8A87]" /> Points Earned</div>
          <div className="mt-1 text-2xl font-bold text-[#203A5F]">{stats.points}</div>
          <div className="text-[11px] text-[#687385]">{badges.length} badge(s) unlocked</div>
        </div>
      </div>

      {/* Gentle Missed Task Reminder & Rescheduling */}
      {missedTasks.length > 0 && (
        <div className="sep-card p-4 border-l-4 border-l-[#203A5F] bg-[#DCE8F5]/30 space-y-2.5">
          <div className="text-sm font-semibold text-[#203A5F]">
            Pending Past-Due Tasks ({missedTasks.length}) — Reschedule Anytime
          </div>
          <p className="text-xs text-[#687385]">
            No penalties or pressure. Pick a new target date whenever you’re ready to tackle them.
          </p>
          <div className="space-y-2">
            {missedTasks.map((t: any) => (
              <div key={t.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-white border border-[#E3E8EF] p-2.5">
                <div className="text-xs">
                  <span className="font-medium text-[#263238]">{t.title}</span>
                  <span className="text-[#687385] ml-2">(was due {t.due_date})</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="date"
                    className="sep-input py-1 text-xs w-auto"
                    value={rescheduleDates[t.id] || ''}
                    onChange={(e) => setRescheduleDates((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  />
                  <button onClick={() => rescheduleTask(t.id)} className="sep-btn-outline px-2.5 py-1 text-xs">
                    Reschedule
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stage-wise Tasks & Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          {stages.map((stage) => {
            const stageTasks = tasks.filter((t: any) => t.stage === stage);
            if (stageTasks.length === 0) return null;
            const stageDone = stageTasks.filter((t: any) => t.status === 'completed').length;
            const pct = Math.round((stageDone / stageTasks.length) * 100);
            return (
              <div key={stage} className="sep-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#203A5F]">{stage} Stage</h3>
                  <span className="text-xs text-[#687385]">{stageDone}/{stageTasks.length} ({pct}%)</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E3E8EF] overflow-hidden">
                  <div className="h-full rounded-full bg-[#4F8A87]" style={{ width: `${pct}%` }} />
                </div>
                <div className="space-y-2 pt-1">
                  {stageTasks.map((t: any) => {
                    const done = t.status === 'completed';
                    return (
                      <div
                        key={t.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-[#E3E8EF] p-3 hover:bg-[#F7F9FC]"
                      >
                        <button
                          onClick={() => toggleTask(t.id)}
                          className="flex items-start gap-2.5 text-left flex-1"
                        >
                          {done ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="h-4.5 w-4.5 text-[#687385] shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className={`text-sm font-medium ${done ? 'line-through text-[#687385]' : 'text-[#263238]'}`}>
                              {t.title}
                            </div>
                            <p className="text-xs text-[#687385] mt-0.5">{t.description}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#687385]">
                              <span className="rounded bg-[#DCE8F5] px-1.5 py-0.5 text-[#203A5F] capitalize">{t.task_type}</span>
                              <span>Week {t.week_number}</span>
                              <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {t.due_date}</span>
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Badges & Deadlines */}
        <div className="space-y-5">
          <div className="sep-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <Award className="h-4 w-4 text-[#4F8A87]" /> Achievement Badges
            </h3>
            {badges.length === 0 ? (
              <p className="text-xs text-[#687385]">Complete your first task to unlock badges!</p>
            ) : (
              <div className="space-y-2">
                {badges.map((b: any) => (
                  <div key={b.badge_key} className="flex items-center gap-2.5 rounded-lg bg-[#F7F9FC] border border-[#E3E8EF] p-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DCE8F5] text-[#203A5F] shrink-0">
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#263238]">{b.badge_title}</div>
                      <div className="text-[10px] text-[#687385]">Earned {String(b.earned_at).slice(0, 10)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sep-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#203A5F] flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#4F8A87]" /> Tracked Deadlines
            </h3>
            {scholarshipDeadlines.length === 0 ? (
              <p className="text-xs text-[#687385]">Track scholarships to see their deadlines alongside your roadmap.</p>
            ) : (
              <div className="space-y-2">
                {scholarshipDeadlines.map((s: any) => (
                  <Link key={s.id} to={`/scholarships/${s.id}`} className="flex justify-between gap-2 text-xs rounded border border-[#E3E8EF] p-2 hover:bg-[#F7F9FC]">
                    <span className="truncate font-medium">{s.title}</span>
                    <span className="text-[#203A5F] font-semibold shrink-0">{s.deadline}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
