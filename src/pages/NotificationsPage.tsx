import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Clock, Info, Settings2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner } from '@/components/ui';

const TABS = [
  { id: 'scholarships', label: 'Scholarships' },
  { id: 'government_exams', label: 'Government Exams' },
  { id: 'internships', label: 'Internships' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'entrance_exams', label: 'Entrance Exams' },
  { id: 'higher_studies', label: 'Higher Studies' },
];

export function NotificationsPage() {
  const { setUnreadCount } = useAuth();
  const [tab, setTab] = useState('scholarships');
  const [data, setData] = useState<any>(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = (selectedTab = tab) => {
    setLoading(true);
    apiFetch(`/api/progress/notifications?tab=${selectedTab}`)
      .then((res) => {
        setData(res);
        setUnreadCount(res.totalUnread || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(tab);
  }, [tab]);

  const markRead = async (id: number) => {
    await apiFetch(`/api/progress/notifications/${id}/read`, { method: 'POST' });
    load(tab);
  };

  const markAllRead = async () => {
    await apiFetch('/api/progress/notifications/read-all', {
      method: 'POST',
      body: JSON.stringify({ tab }),
    });
    load(tab);
  };

  const togglePref = async (key: string) => {
    setPrefsMsg('');
    const current = Boolean(data?.preferences?.[key]);
    const res = await apiFetch('/api/progress/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify({ [key]: !current }),
    });
    setData((prev: any) => ({ ...prev, preferences: res.preferences }));
    setPrefsMsg('Notification preferences updated.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#203A5F]">Notifications</h2>
          <p className="text-sm text-[#687385]">
            Deadline reminders, important updates, and user-updated application alerts grouped by module.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={markAllRead} className="sep-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
            <CheckCheck className="h-3.5 w-3.5" /> Mark Tab Read
          </button>
          <button onClick={() => setShowPrefs(!showPrefs)} className="sep-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs">
            <Settings2 className="h-3.5 w-3.5" /> Preferences
          </button>
        </div>
      </div>

      {showPrefs && data?.preferences && (
        <div className="sep-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#203A5F]">Notification Preferences</h3>
          <SuccessBanner message={prefsMsg} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              ['scholarships', 'Scholarships'],
              ['government_exams', 'Government Exams'],
              ['internships', 'Internships'],
              ['jobs', 'Jobs'],
              ['entrance_exams', 'Entrance Exams'],
              ['higher_studies', 'Higher Studies'],
              ['deadline_reminders', 'Deadline Reminders'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(data.preferences[key])}
                  onChange={() => togglePref(key)}
                  className="accent-[#203A5F]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 6 Separate Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E3E8EF] pb-3">
        {TABS.map((t) => {
          const unread = data?.unreadByTab?.[t.id] || 0;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'bg-[#203A5F] text-white'
                  : 'bg-white border border-[#E3E8EF] text-[#687385] hover:text-[#203A5F]'
              }`}
            >
              {t.label}
              {unread > 0 && (
                <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${tab === t.id ? 'bg-white text-[#203A5F]' : 'bg-[#4F8A87] text-white'}`}>
                  {unread}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ErrorBanner message={error} />
      {loading ? (
        <LoadingState label="Loading notifications..." />
      ) : !data || data.notifications.length === 0 ? (
        <EmptyState
          title="You're all caught up in this tab"
          description="Updates, deadline reminders, and application status changes for this category will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {data.notifications.map((n: any) => (
            <div
              key={n.id}
              className={`sep-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                n.is_read ? 'opacity-75' : 'border-l-4 border-l-[#4F8A87]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                  n.severity === 'deadline' ? 'bg-red-50 text-red-700' : 'bg-[#DCE8F5] text-[#203A5F]'
                }`}>
                  {n.severity === 'deadline' ? <Clock className="h-4 w-4" /> : n.severity === 'status' ? <Bell className="h-4 w-4" /> : <Info className="h-4 w-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#263238]">{n.title}</span>
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#4F8A87]" />}
                  </div>
                  <p className="text-xs text-[#687385] mt-0.5">{n.message}</p>
                  <div className="text-[11px] text-[#687385] mt-1">{n.created_at}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link_url && (
                  <Link to={n.link_url} className="sep-btn-outline px-3 py-1.5 text-xs">
                    View
                  </Link>
                )}
                {!n.is_read && (
                  <button onClick={() => markRead(n.id)} className="sep-btn-primary px-3 py-1.5 text-xs">
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
