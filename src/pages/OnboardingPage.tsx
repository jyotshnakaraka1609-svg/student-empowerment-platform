import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, GraduationCap, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { ErrorBanner } from '@/components/ui';

const EDUCATION_LEVELS = ['School', 'Diploma', 'B.Tech', 'Undergraduate Degree', 'Postgraduate'];
const CAREER_DOMAINS = [
  'Technology & IT',
  'Core Engineering',
  'Government & Public Sector',
  'Business & Management',
  'Research & Higher Education',
  'Entrepreneurship',
];
const COMMON_SKILLS = [
  'Python', 'SQL', 'Java', 'JavaScript', 'TypeScript', 'React', 'HTML', 'CSS',
  'C++', 'Data Visualization', 'Excel', 'Machine Learning', 'AutoCAD', 'Git', 'Communication',
];

export function OnboardingPage() {
  const { context, refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Basic details
  const [fullName, setFullName] = useState(context?.profile?.full_name || '');
  const [mobile, setMobile] = useState(context?.profile?.mobile || '');
  const [state, setState] = useState(context?.profile?.state || 'Andhra Pradesh');
  const [district, setDistrict] = useState(context?.profile?.district || '');
  const [city, setCity] = useState(context?.profile?.city || '');

  // Step 2: Conditional Education details
  const [educationLevel, setEducationLevel] = useState(context?.education?.education_level || 'B.Tech');
  const [currentClassOrCourse, setCurrentClassOrCourse] = useState(context?.education?.current_class_or_course || '');
  const [schoolOrCollege, setSchoolOrCollege] = useState(context?.education?.school_or_college || '');
  const [boardOrUniversity, setBoardOrUniversity] = useState(context?.education?.board_or_university || '');
  const [branchOrDepartment, setBranchOrDepartment] = useState(context?.education?.branch_or_department || '');
  const [currentYear, setCurrentYear] = useState(context?.education?.current_year || '');
  const [previousMarks, setPreviousMarks] = useState(context?.education?.previous_marks?.toString() || '');
  const [cgpa, setCgpa] = useState(context?.education?.cgpa?.toString() || '');
  const [studyStatus, setStudyStatus] = useState<'pursuing' | 'final_year' | 'completed'>(
    context?.education?.study_status || 'pursuing'
  );

  // Step 3: Interests & Skills
  const [areasText, setAreasText] = useState(
    context?.interests?.filter((i) => i.type === 'area').map((i) => i.value).join(', ') || ''
  );
  const [careerInterestsText, setCareerInterestsText] = useState(
    context?.interests?.filter((i) => i.type === 'career').map((i) => i.value).join(', ') || ''
  );
  const [selectedDomains, setSelectedDomains] = useState<string[]>(
    context?.interests?.filter((i) => i.type === 'domain').map((i) => i.value) || ['Technology & IT']
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>(
    context?.skills?.map((s) => s.skill_name) || []
  );
  const [customSkill, setCustomSkill] = useState('');

  const isSchool = educationLevel === 'School';
  const isBTech = educationLevel === 'B.Tech';
  const isCollege = !isSchool;

  const toggleDomain = (d: string) => {
    setSelectedDomains((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const toggleSkill = (s: string) => {
    setSelectedSkills((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const addCustomSkill = () => {
    const clean = customSkill.trim();
    if (clean && !selectedSkills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSelectedSkills((prev) => [...prev, clean]);
    }
    setCustomSkill('');
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const interests = [
        ...areasText.split(',').map((v) => v.trim()).filter(Boolean).map((value) => ({ type: 'area' as const, value })),
        ...careerInterestsText.split(',').map((v) => v.trim()).filter(Boolean).map((value) => ({ type: 'career' as const, value })),
        ...selectedDomains.map((value) => ({ type: 'domain' as const, value })),
      ];

      await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          mobile,
          state,
          district,
          city,
          onboardingStep: 3,
          profileCompleted: true,
          education: {
            education_level: educationLevel,
            current_class_or_course: isBTech ? `B.Tech (${branchOrDepartment || 'General'})` : currentClassOrCourse,
            school_or_college: schoolOrCollege,
            board_or_university: boardOrUniversity,
            branch_or_department: isSchool ? '' : branchOrDepartment,
            current_year: isSchool ? currentClassOrCourse : currentYear,
            previous_marks: previousMarks ? Number(previousMarks) : null,
            cgpa: !isSchool && cgpa ? Number(cgpa) : null,
            study_status: studyStatus,
          },
          interests,
          skills: selectedSkills,
        }),
      });
      await refreshAuth();
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] py-8 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#203A5F] text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#203A5F]">Set Up Your Student Profile</h1>
            <p className="text-xs text-[#687385]">We tailor scholarships, exams, careers, and internships to your answers.</p>
          </div>
        </div>

        {/* Privacy note */}
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#E3E8EF] bg-[#DCE8F5]/50 px-3.5 py-2.5 text-xs text-[#203A5F]">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#4F8A87]" />
          <span>
            Privacy first: We do <strong>not</strong> ask for caste, category, or family income during registration. Those are only requested optionally if you check eligibility for a specific scholarship that requires them.
          </span>
        </div>

        {/* Stepper */}
        <div className="flex items-center gap-2 mb-6">
          {[
            { num: 1, label: 'Basic Details' },
            { num: 2, label: 'Education' },
            { num: 3, label: 'Interests & Skills' },
          ].map((s, idx) => (
            <React.Fragment key={s.num}>
              <button
                type="button"
                onClick={() => s.num < step && setStep(s.num)}
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                  step === s.num
                    ? 'bg-[#203A5F] text-white'
                    : step > s.num
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-white text-[#687385] border border-[#E3E8EF]'
                }`}
              >
                {step > s.num ? <Check className="h-3.5 w-3.5" /> : s.num}
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {idx < 2 && <div className="h-px flex-1 bg-[#E3E8EF]" />}
            </React.Fragment>
          ))}
        </div>

        <form onSubmit={handleComplete} className="sep-card p-6 space-y-4">
          <ErrorBanner message={error} />

          {step === 1 && (
            <>
              <h2 className="text-base font-semibold text-[#263238]">Basic Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="sep-label">Full Name *</label>
                  <input className="sep-input" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div>
                  <label className="sep-label">Email (prefilled)</label>
                  <input className="sep-input bg-[#F7F9FC] text-[#687385]" disabled value={context?.email || ''} />
                </div>
                <div>
                  <label className="sep-label">Mobile Number</label>
                  <input className="sep-input" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="10-digit mobile number" />
                </div>
                <div>
                  <label className="sep-label">State *</label>
                  <input className="sep-input" required value={state} onChange={(e) => setState(e.target.value)} placeholder="e.g., Andhra Pradesh" />
                </div>
                <div>
                  <label className="sep-label">District</label>
                  <input className="sep-input" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District" />
                </div>
                <div>
                  <label className="sep-label">City / Location</label>
                  <input className="sep-input" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City or town" />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => setStep(2)} className="sep-btn-primary px-5 py-2 text-sm">
                  Next: Education Details
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-base font-semibold text-[#263238]">Education Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="sep-label">Education Level *</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {EDUCATION_LEVELS.map((lvl) => (
                      <button
                        type="button"
                        key={lvl}
                        onClick={() => setEducationLevel(lvl)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                          educationLevel === lvl
                            ? 'border-[#203A5F] bg-[#DCE8F5] text-[#203A5F]'
                            : 'border-[#E3E8EF] bg-white text-[#687385] hover:border-[#203A5F]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                {isSchool ? (
                  <>
                    <div>
                      <label className="sep-label">Current Class *</label>
                      <select className="sep-input" value={currentClassOrCourse} onChange={(e) => setCurrentClassOrCourse(e.target.value)}>
                        <option value="">Select class</option>
                        <option>Class 9</option>
                        <option>Class 10</option>
                        <option>Class 11 (MPC/BiPC/Commerce/Arts)</option>
                        <option>Class 12 / Intermediate</option>
                      </select>
                    </div>
                    <div>
                      <label className="sep-label">Board *</label>
                      <input className="sep-input" value={boardOrUniversity} onChange={(e) => setBoardOrUniversity(e.target.value)} placeholder="e.g., CBSE / State Board / ICSE" />
                    </div>
                    <div>
                      <label className="sep-label">School Name</label>
                      <input className="sep-input" value={schoolOrCollege} onChange={(e) => setSchoolOrCollege(e.target.value)} placeholder="School name" />
                    </div>
                    <div>
                      <label className="sep-label">Previous Examination Marks (%)</label>
                      <input type="number" min="0" max="100" step="0.1" className="sep-input" value={previousMarks} onChange={(e) => setPreviousMarks(e.target.value)} placeholder="e.g., 88.5" />
                    </div>
                  </>
                ) : (
                  <>
                    {!isBTech && (
                      <div>
                        <label className="sep-label">Current Course *</label>
                        <input className="sep-input" value={currentClassOrCourse} onChange={(e) => setCurrentClassOrCourse(e.target.value)} placeholder={educationLevel === 'Diploma' ? 'e.g., Diploma in ECE' : 'e.g., B.Sc / B.Com / BCA / M.Tech'} />
                      </div>
                    )}
                    <div>
                      <label className="sep-label">{isBTech ? 'Branch *' : 'Branch / Department'}</label>
                      <input className="sep-input" value={branchOrDepartment} onChange={(e) => setBranchOrDepartment(e.target.value)} placeholder="e.g., Computer Science, Mechanical, ECE" />
                    </div>
                    <div>
                      <label className="sep-label">College Name *</label>
                      <input className="sep-input" value={schoolOrCollege} onChange={(e) => setSchoolOrCollege(e.target.value)} placeholder="Your college or institute" />
                    </div>
                    <div>
                      <label className="sep-label">University / Board</label>
                      <input className="sep-input" value={boardOrUniversity} onChange={(e) => setBoardOrUniversity(e.target.value)} placeholder="e.g., JNTU, Andhra University, SBTET" />
                    </div>
                    <div>
                      <label className="sep-label">Current Academic Year</label>
                      <select className="sep-input" value={currentYear} onChange={(e) => setCurrentYear(e.target.value)}>
                        <option value="">Select year</option>
                        <option>1st Year</option>
                        <option>2nd Year</option>
                        <option>3rd Year</option>
                        <option>4th Year / Final Year</option>
                        <option>Completed</option>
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
                    <div>
                      <label className="sep-label">CGPA (out of 10)</label>
                      <input type="number" min="0" max="10" step="0.01" className="sep-input" value={cgpa} onChange={(e) => setCgpa(e.target.value)} placeholder="e.g., 8.4" />
                    </div>
                    {isCollege && (
                      <div>
                        <label className="sep-label">Previous Marks (%)</label>
                        <input type="number" min="0" max="100" step="0.1" className="sep-input" value={previousMarks} onChange={(e) => setPreviousMarks(e.target.value)} placeholder="Optional" />
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(1)} className="sep-btn-outline px-4 py-2 text-sm">
                  Back
                </button>
                <button type="button" onClick={() => setStep(3)} className="sep-btn-primary px-5 py-2 text-sm">
                  Next: Interests & Skills
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="text-base font-semibold text-[#263238]">Interests & Skills</h2>
              <div className="space-y-4">
                <div>
                  <label className="sep-label">Preferred Career Domains</label>
                  <div className="flex flex-wrap gap-2">
                    {CAREER_DOMAINS.map((d) => (
                      <button
                        type="button"
                        key={d}
                        onClick={() => toggleDomain(d)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selectedDomains.includes(d)
                            ? 'border-[#4F8A87] bg-[#E7F2F1] text-[#203A5F]'
                            : 'border-[#E3E8EF] bg-white text-[#687385]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="sep-label">Areas of Interest (comma-separated)</label>
                    <input className="sep-input" value={areasText} onChange={(e) => setAreasText(e.target.value)} placeholder="e.g., AI, Web Dev, Public Policy" />
                  </div>
                  <div>
                    <label className="sep-label">Specific Career Interests</label>
                    <input className="sep-input" value={careerInterestsText} onChange={(e) => setCareerInterestsText(e.target.value)} placeholder="e.g., Data Science, Civil Services" />
                  </div>
                </div>
                <div>
                  <label className="sep-label">Current Skills (used for exact internship & job skill matching)</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {COMMON_SKILLS.map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => toggleSkill(s)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                          selectedSkills.includes(s)
                            ? 'border-[#203A5F] bg-[#203A5F] text-white'
                            : 'border-[#E3E8EF] bg-[#F7F9FC] text-[#263238]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      className="sep-input"
                      value={customSkill}
                      onChange={(e) => setCustomSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomSkill();
                        }
                      }}
                      placeholder="Add another skill (e.g., MATLAB, Tally, Figma)"
                    />
                    <button type="button" onClick={addCustomSkill} className="sep-btn-outline px-4 text-xs shrink-0">
                      Add
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(2)} className="sep-btn-outline px-4 py-2 text-sm">
                  Back
                </button>
                <button type="submit" disabled={saving} className="sep-btn-primary px-6 py-2 text-sm">
                  {saving ? 'Building Dashboard...' : 'Save & Go to Dashboard'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
