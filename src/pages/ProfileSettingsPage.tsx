import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Plus, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { ErrorBanner, LoadingState, StatusPill, SuccessBanner, UserUpdatedBadge } from '@/components/ui';

export function ProfilePage() {
  const { context, refreshAuth } = useAuth();
  const [saved, setSaved] = useState<any[]>([]);
  const [apps, setApps] = useState<any>(null);
  const [tab, setTab] = useState<'details' | 'saved' | 'history'>('details');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [course, setCourse] = useState('');
  const [schoolOrCollege, setSchoolOrCollege] = useState('');
  const [boardOrUniversity, setBoardOrUniversity] = useState('');
  const [branch, setBranch] = useState('');
  const [currentYear, setCurrentYear] = useState('');
  const [previousMarks, setPreviousMarks] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [studyStatus, setStudyStatus] = useState<'pursuing' | 'final_year' | 'completed'>('pursuing');
  const [newSkill, setNewSkill] = useState('');

  useEffect(() => {
    if (context) {
      setFullName(context.profile.full_name || '');
      setMobile(context.profile.mobile || '');
      setState(context.profile.state || '');
      setDistrict(context.profile.district || '');
      setCity(context.profile.city || '');
      setEducationLevel(context.education.education_level || '');
      setCourse(context.education.current_class_or_course || '');
      setSchoolOrCollege(context.education.school_or_college || '');
      setBoardOrUniversity(context.education.board_or_university || '');
      setBranch(context.education.branch_or_department || '');
      setCurrentYear(context.education.current_year || '');
      setPreviousMarks(context.education.previous_marks?.toString() || '');
      setCgpa(context.education.cgpa?.toString() || '');
      setStudyStatus(context.education.study_status || 'pursuing');
    }
  }, [context]);

  useEffect(() => {
    apiFetch('/api/profile/saved').then((r) => setSaved(r.saved || [])).catch(() => {});
    apiFetch('/api/profile/applications').then(setApps).catch(() => {});
  }, [tab]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          mobile,
          state,
          district,
          city,
          profileCompleted: true,
          education: {
            education_level: educationLevel,
            current_class_or_course: course,
            school_or_college: schoolOrCollege,
            board_or_university: boardOrUniversity,
            branch_or_department: branch,
            current_year: currentYear,
            previous_marks: previousMarks ? Number(previousMarks) : null,
            cgpa: cgpa ? Number(cgpa) : null,
            study_status: studyStatus,
          },
        }),
      });
      await refreshAuth();
      setMsg('Profile updated successfully.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    await apiFetch('/api/profile/skills', {
      method: 'POST',
      body: JSON.stringify({ skillName: newSkill.trim(), proficiency: 'intermediate' }),
    });
    setNewSkill('');
    await refreshAuth();
  };

  const handleDeleteSkill = async (id: number) => {
    await apiFetch(`/api/profile/skills/${id}`, { method: 'DELETE' });
    await refreshAuth();
  };

  if (!context) return <LoadingState />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#203A5F]">My Profile</h2>
          <p className="text-sm text-[#687385]">
            Keep your education and skills updated for accurate eligibility and skill-match calculations. Your profile is private.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg bg-[#DCE8F5] px-3 py-1.5 text-xs font-medium text-[#203A5F]">
          Profile Completion: <strong>{context.profileCompletionPct}%</strong>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[#E3E8EF] pb-3">
        {[
          { id: 'details', label: 'Personal & Academic Details' },
          { id: 'saved', label: `Saved Opportunities (${saved.length})` },
          { id: 'history', label: 'Application History' },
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

      {tab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={saveProfile} className="lg:col-span-2 sep-card p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#203A5F]">Edit Profile</h3>
            <ErrorBanner message={error} />
            <SuccessBanner message={msg} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div><label className="sep-label">Full Name</label><input className="sep-input" value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
              <div><label className="sep-label">Email</label><input className="sep-input bg-[#F7F9FC]" disabled value={context.email} /></div>
              <div><label className="sep-label">Mobile Number</label><input className="sep-input" value={mobile} onChange={(e) => setMobile(e.target.value)} /></div>
              <div><label className="sep-label">State</label><input className="sep-input" value={state} onChange={(e) => setState(e.target.value)} /></div>
              <div><label className="sep-label">District</label><input className="sep-input" value={district} onChange={(e) => setDistrict(e.target.value)} /></div>
              <div><label className="sep-label">City / Location</label><input className="sep-input" value={city} onChange={(e) => setCity(e.target.value)} /></div>
            </div>
            <div className="border-t border-[#E3E8EF] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="sep-label">Education Level</label>
                <select className="sep-input" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)}>
                  <option>School</option>
                  <option>Diploma</option>
                  <option>B.Tech</option>
                  <option>Undergraduate Degree</option>
                  <option>Postgraduate</option>
                </select>
              </div>
              <div>
                <label className="sep-label">Qualification Status</label>
                <select className="sep-input" value={studyStatus} onChange={(e) => setStudyStatus(e.target.value as any)}>
                  <option value="pursuing">Currently Pursuing</option>
                  <option value="final_year">Final Year</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div><label className="sep-label">Class / Course</label><input className="sep-input" value={course} onChange={(e) => setCourse(e.target.value)} /></div>
              <div><label className="sep-label">Branch / Department</label><input className="sep-input" value={branch} onChange={(e) => setBranch(e.target.value)} /></div>
              <div><label className="sep-label">School / College Name</label><input className="sep-input" value={schoolOrCollege} onChange={(e) => setSchoolOrCollege(e.target.value)} /></div>
              <div><label className="sep-label">Board / University</label><input className="sep-input" value={boardOrUniversity} onChange={(e) => setBoardOrUniversity(e.target.value)} /></div>
              <div><label className="sep-label">Current Academic Year</label><input className="sep-input" value={currentYear} onChange={(e) => setCurrentYear(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-2.5">
                <div><label className="sep-label">Marks (%)</label><input type="number" step="0.1" className="sep-input" value={previousMarks} onChange={(e) => setPreviousMarks(e.target.value)} /></div>
                <div><label className="sep-label">CGPA</label><input type="number" step="0.01" className="sep-input" value={cgpa} onChange={(e) => setCgpa(e.target.value)} /></div>
              </div>
            </div>
            <button type="submit" disabled={saving} className="sep-btn-primary px-5 py-2 text-sm">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <div className="space-y-5">
            <div className="sep-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#203A5F]">My Skills (Skill Matching)</h3>
              <form onSubmit={handleAddSkill} className="flex gap-2">
                <input className="sep-input text-xs" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Add skill (e.g., Machine Learning)" />
                <button type="submit" className="sep-btn-primary px-3 text-xs shrink-0"><Plus className="h-4 w-4" /></button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {context.skills.map((s) => (
                  <span key={s.id} className="inline-flex items-center gap-1 rounded-md bg-[#DCE8F5] px-2.5 py-1 text-xs font-medium text-[#203A5F]">
                    {s.skill_name}
                    <button onClick={() => handleDeleteSkill(s.id)} className="hover:text-red-700"><X className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
            </div>

            <div className="sep-card p-5 space-y-2 text-xs text-[#687385]">
              <div className="flex items-center gap-2 text-[#203A5F] font-semibold">
                <ShieldCheck className="h-4 w-4 text-[#4F8A87]" /> Privacy Guarantee
              </div>
              <p>
                Your contact information, marks, and optional scholarship eligibility inputs are never displayed publicly to other students or third parties.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'saved' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {saved.length === 0 ? (
            <div className="sep-card p-6 text-sm text-[#687385] md:col-span-3">No saved opportunities yet. Bookmark scholarships, exams, careers, internships, or jobs to revisit them quickly.</div>
          ) : (
            saved.map((item) => (
              <Link key={`${item.item_type}-${item.item_id}`} to={item.link} className="sep-card p-4 hover:border-[#203A5F] transition-colors">
                <div className="flex items-center justify-between text-[11px] text-[#4F8A87] font-medium capitalize mb-1">
                  <span>{item.item_type.replace('_', ' ')}</span>
                  <Bookmark className="h-3.5 w-3.5 fill-current" />
                </div>
                <div className="text-sm font-semibold text-[#203A5F]">{item.title}</div>
                <div className="text-xs text-[#687385] mt-0.5">{item.subtitle}</div>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === 'history' && apps && (
        <div className="space-y-4">
          {[
            { label: 'Scholarships', items: apps.scholarships, base: '/scholarships/' },
            { label: 'Internships', items: apps.internships, base: '/internships/' },
            { label: 'Jobs', items: apps.jobs, base: '/jobs/' },
            { label: 'Universities', items: apps.universities, base: '/higher-studies/universities/' },
          ].map((group) => (
            <div key={group.label} className="sep-card p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#203A5F]">{group.label} ({group.items.length})</h3>
              {group.items.length === 0 ? (
                <p className="text-xs text-[#687385]">No tracked {group.label.toLowerCase()} yet.</p>
              ) : (
                <div className="space-y-2">
                  {group.items.map((a: any, idx: number) => (
                    <Link key={idx} to={`${group.base}${a.scholarship_id || a.item_id || a.university_id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] p-3 hover:bg-[#F7F9FC]">
                      <div>
                        <div className="text-xs font-semibold text-[#263238]">{a.title}</div>
                        <div className="text-[11px] text-[#687385]">{a.provider || a.org}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusPill status={a.status} />
                        <UserUpdatedBadge />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-xl font-semibold text-[#203A5F]">Settings</h2>
        <p className="text-sm text-[#687385]">Manage your password, account security, and notification preferences.</p>
      </div>

      <form onSubmit={handlePassword} className="sep-card p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#203A5F]">Change Password</h3>
        <ErrorBanner message={error} />
        <SuccessBanner message={msg} />
        <div>
          <label className="sep-label">Current Password</label>
          <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="sep-input" />
        </div>
        <div>
          <label className="sep-label">New Password (min. 8 characters)</label>
          <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="sep-input" />
        </div>
        <button type="submit" disabled={saving} className="sep-btn-primary px-5 py-2 text-sm">
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      <div className="sep-card p-6 space-y-2">
        <h3 className="text-sm font-semibold text-[#203A5F]">Notification Preferences</h3>
        <p className="text-xs text-[#687385]">Control module alerts and deadline reminders directly from the Notification Center.</p>
        <Link to="/notifications" className="inline-block sep-btn-outline px-4 py-2 text-xs mt-1">
          Open Notification Settings
        </Link>
      </div>
    </div>
  );
}
