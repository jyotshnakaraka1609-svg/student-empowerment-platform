import { db, safeJsonParse } from './db.js';

export interface FullStudentContext {
  userId: number;
  email: string;
  role: 'student' | 'admin';
  profile: {
    full_name: string;
    mobile: string;
    state: string;
    district: string;
    city: string;
    profile_completed: number;
    onboarding_step: number;
    points: number;
    streak_days: number;
    last_active_date: string | null;
  };
  education: {
    education_level: string;
    current_class_or_course: string;
    school_or_college: string;
    board_or_university: string;
    branch_or_department: string;
    current_year: string;
    previous_marks: number | null;
    cgpa: number | null;
    study_status: 'pursuing' | 'final_year' | 'completed';
  };
  interests: { type: string; value: string }[];
  skills: { id: number; skill_name: string; proficiency: string }[];
  activeRoadmapsCount: number;
  profileCompletionPct: number;
}

export function getFullStudentContext(userId: number): FullStudentContext | null {
  const user = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(userId) as
    | { id: number; email: string; role: 'student' | 'admin' }
    | undefined;
  if (!user) return null;

  let profile = db
    .prepare(
      `SELECT full_name, mobile, state, district, city, profile_completed, onboarding_step, points, streak_days, last_active_date
       FROM student_profiles WHERE user_id = ?`
    )
    .get(userId) as FullStudentContext['profile'] | undefined;
  if (!profile) {
    db.prepare('INSERT OR IGNORE INTO student_profiles (user_id, full_name) VALUES (?, ?)').run(userId, '');
    profile = {
      full_name: '',
      mobile: '',
      state: '',
      district: '',
      city: '',
      profile_completed: 0,
      onboarding_step: 1,
      points: 0,
      streak_days: 0,
      last_active_date: null,
    };
  }

  let education = db
    .prepare(
      `SELECT education_level, current_class_or_course, school_or_college, board_or_university,
              branch_or_department, current_year, previous_marks, cgpa, study_status
       FROM education_details WHERE user_id = ?`
    )
    .get(userId) as FullStudentContext['education'] | undefined;
  if (!education) {
    db.prepare('INSERT OR IGNORE INTO education_details (user_id) VALUES (?)').run(userId);
    education = {
      education_level: '',
      current_class_or_course: '',
      school_or_college: '',
      board_or_university: '',
      branch_or_department: '',
      current_year: '',
      previous_marks: null,
      cgpa: null,
      study_status: 'pursuing',
    };
  }

  const interests = db
    .prepare('SELECT type, value FROM student_interests WHERE user_id = ? ORDER BY id')
    .all(userId) as { type: string; value: string }[];

  const skills = db
    .prepare('SELECT id, skill_name, proficiency FROM student_skills WHERE user_id = ? ORDER BY skill_name')
    .all(userId) as { id: number; skill_name: string; proficiency: string }[];

  const roadmapCountRow = db
    .prepare('SELECT COUNT(*) as cnt FROM roadmaps WHERE user_id = ? AND is_active = 1')
    .get(userId) as { cnt: number };

  // Transparent completion calculation
  const checks = [
    Boolean(profile.full_name?.trim()),
    Boolean(profile.mobile?.trim()),
    Boolean(profile.state?.trim()),
    Boolean(profile.city?.trim()),
    Boolean(education.education_level?.trim()),
    Boolean(education.school_or_college?.trim()),
    Boolean(education.board_or_university?.trim()),
    Boolean(education.current_class_or_course?.trim() || education.branch_or_department?.trim()),
    education.previous_marks !== null || education.cgpa !== null,
    interests.length > 0,
    skills.length > 0,
  ];
  const completedCount = checks.filter(Boolean).length;
  const profileCompletionPct = Math.round((completedCount / checks.length) * 100);

  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    profile,
    education,
    interests,
    skills,
    activeRoadmapsCount: roadmapCountRow.cnt,
    profileCompletionPct,
  };
}

/**
 * Exact skill match calculation based on normalized comparison.
 * Never returns arbitrary percentages.
 */
export function computeSkillMatch(studentSkills: string[], requiredSkills: string[]) {
  const norm = (s: string) => s.trim().toLowerCase();
  const studentSet = new Set(studentSkills.map(norm));
  const uniqueRequired = Array.from(new Map(requiredSkills.map((s) => [norm(s), s.trim()])).values());

  if (uniqueRequired.length === 0) {
    return {
      matchPercentage: 100,
      matchedSkills: [] as string[],
      missingSkills: [] as string[],
      totalRequired: 0,
      totalMatched: 0,
    };
  }

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const reqSkill of uniqueRequired) {
    if (studentSet.has(norm(reqSkill))) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const matchPercentage = Math.round((matchedSkills.length / uniqueRequired.length) * 100);
  return {
    matchPercentage,
    matchedSkills,
    missingSkills,
    totalRequired: uniqueRequired.length,
    totalMatched: matchedSkills.length,
  };
}

/**
 * Evaluate scholarship eligibility transparently using profile data + optional extra answers.
 * Does NOT force sensitive info (income/category) unless required by that specific scholarship.
 */
export function evaluateScholarshipEligibility(
  scholarship: Record<string, any>,
  ctx: FullStudentContext,
  extra: { annualIncome?: number | null; category?: string | null; marks?: number | null; cgpa?: number | null }
) {
  const eduLevels = safeJsonParse<string[]>(scholarship.education_levels_json, []);
  const eligibleCategories = safeJsonParse<string[]>(scholarship.eligible_categories_json, []);

  const criteria: { label: string; status: 'met' | 'not_met' | 'missing'; detail: string }[] = [];
  const missingFields: { key: 'annualIncome' | 'category' | 'marks' | 'cgpa'; label: string; type: string; options?: string[] }[] = [];

  // 1. Education level
  if (eduLevels.length > 0 && !eduLevels.includes('All')) {
    const userLevel = ctx.education.education_level;
    if (!userLevel) {
      criteria.push({ label: 'Education Level', status: 'missing', detail: `Requires: ${eduLevels.join(', ')}` });
    } else if (eduLevels.some((l) => l.toLowerCase() === userLevel.toLowerCase())) {
      criteria.push({ label: 'Education Level', status: 'met', detail: `Your level (${userLevel}) matches.` });
    } else {
      criteria.push({
        label: 'Education Level',
        status: 'not_met',
        detail: `Requires ${eduLevels.join(' / ')}, your profile lists ${userLevel}.`,
      });
    }
  }

  // 2. State residency
  if (scholarship.scope === 'State' && scholarship.state) {
    if (!ctx.profile.state) {
      criteria.push({ label: 'State Residency', status: 'missing', detail: `For residents of ${scholarship.state}.` });
    } else if (ctx.profile.state.toLowerCase() === String(scholarship.state).toLowerCase()) {
      criteria.push({ label: 'State Residency', status: 'met', detail: `Matches your state (${ctx.profile.state}).` });
    } else {
      criteria.push({
        label: 'State Residency',
        status: 'not_met',
        detail: `Restricted to ${scholarship.state}; your profile lists ${ctx.profile.state}.`,
      });
    }
  }

  // 3. Academic marks (%)
  if (scholarship.min_marks !== null && scholarship.min_marks !== undefined && Number(scholarship.min_marks) > 0) {
    const marks = extra.marks ?? ctx.education.previous_marks;
    if (marks === null || marks === undefined) {
      criteria.push({ label: 'Minimum Marks (%)', status: 'missing', detail: `Requires at least ${scholarship.min_marks}%` });
      missingFields.push({ key: 'marks', label: 'Previous Academic Marks (%)', type: 'number' });
    } else if (Number(marks) >= Number(scholarship.min_marks)) {
      criteria.push({ label: 'Minimum Marks (%)', status: 'met', detail: `${marks}% meets required ${scholarship.min_marks}%.` });
    } else {
      criteria.push({ label: 'Minimum Marks (%)', status: 'not_met', detail: `${marks}% is below required ${scholarship.min_marks}%.` });
    }
  }

  // 4. CGPA
  if (scholarship.min_cgpa !== null && scholarship.min_cgpa !== undefined && Number(scholarship.min_cgpa) > 0) {
    const cgpa = extra.cgpa ?? ctx.education.cgpa;
    if (cgpa === null || cgpa === undefined) {
      criteria.push({ label: 'Minimum CGPA', status: 'missing', detail: `Requires at least ${scholarship.min_cgpa} CGPA` });
      missingFields.push({ key: 'cgpa', label: 'Current CGPA (out of 10)', type: 'number' });
    } else if (Number(cgpa) >= Number(scholarship.min_cgpa)) {
      criteria.push({ label: 'Minimum CGPA', status: 'met', detail: `${cgpa} meets required ${scholarship.min_cgpa}.` });
    } else {
      criteria.push({ label: 'Minimum CGPA', status: 'not_met', detail: `${cgpa} is below required ${scholarship.min_cgpa}.` });
    }
  }

  // 5. Family Income (ONLY asked here when scholarship requires it)
  if (scholarship.income_limit !== null && scholarship.income_limit !== undefined && Number(scholarship.income_limit) > 0) {
    if (extra.annualIncome === null || extra.annualIncome === undefined || Number.isNaN(Number(extra.annualIncome))) {
      criteria.push({
        label: 'Annual Family Income',
        status: 'missing',
        detail: `Required to check limit of ₹${Number(scholarship.income_limit).toLocaleString('en-IN')}/year.`,
      });
      missingFields.push({
        key: 'annualIncome',
        label: 'Annual Family Income (in INR ₹)',
        type: 'number',
      });
    } else if (Number(extra.annualIncome) <= Number(scholarship.income_limit)) {
      criteria.push({
        label: 'Annual Family Income',
        status: 'met',
        detail: `₹${Number(extra.annualIncome).toLocaleString('en-IN')} is within ₹${Number(scholarship.income_limit).toLocaleString('en-IN')}.`,
      });
    } else {
      criteria.push({
        label: 'Annual Family Income',
        status: 'not_met',
        detail: `₹${Number(extra.annualIncome).toLocaleString('en-IN')} exceeds ₹${Number(scholarship.income_limit).toLocaleString('en-IN')}.`,
      });
    }
  }

  // 6. Category (ONLY asked here when scholarship requires it)
  if (scholarship.requires_category && eligibleCategories.length > 0) {
    if (!extra.category) {
      criteria.push({
        label: 'Category Requirement',
        status: 'missing',
        detail: `This specific scholarship specifies category conditions (${eligibleCategories.join(', ')}).`,
      });
      missingFields.push({
        key: 'category',
        label: 'Reservation Category (optional, used only for this check)',
        type: 'select',
        options: ['General', 'OBC', 'EWS', 'SC', 'ST', 'Minority', 'PwD', 'Other'],
      });
    } else if (eligibleCategories.some((c) => c.toLowerCase() === extra.category!.toLowerCase())) {
      criteria.push({
        label: 'Category Requirement',
        status: 'met',
        detail: `${extra.category} matches listed eligible categories.`,
      });
    } else {
      criteria.push({
        label: 'Category Requirement',
        status: 'not_met',
        detail: `${extra.category} is not listed under ${eligibleCategories.join(', ')}.`,
      });
    }
  }

  let verdict: 'Eligible' | 'Not Eligible' | 'Additional Information Required' = 'Eligible';
  if (criteria.some((c) => c.status === 'not_met')) {
    verdict = 'Not Eligible';
  } else if (criteria.some((c) => c.status === 'missing')) {
    verdict = 'Additional Information Required';
  }

  return {
    verdict,
    criteria,
    missingFields,
    disclaimer:
      'This is an informational estimate based on listed criteria and your provided inputs. Final eligibility and approval are determined solely by the official scholarship provider.',
  };
}

/**
 * Generates and persists a personalized roadmap (career path or higher studies)
 * with Beginner, Intermediate, and Advanced stages, weekly goals, daily tasks, and milestones.
 */
export function generatePersonalizedRoadmap(params: {
  userId: number;
  type: 'career' | 'higher_studies';
  refId: number | null;
  title: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  knownSkills: string[];
  dailyMinutes: number;
  targetRole: string;
  targetPeriodWeeks: number;
  templateSteps?: { stage: 'Beginner' | 'Intermediate' | 'Advanced'; topic: string; detail: string }[];
}) {
  const { userId, type, refId, title, skillLevel, knownSkills, dailyMinutes, targetRole, targetPeriodWeeks } = params;

  const knownSet = new Set(knownSkills.map((s) => s.trim().toLowerCase()));
  const weeks = Math.max(4, Math.min(52, Number(targetPeriodWeeks) || 12));

  const res = db
    .prepare(
      `INSERT INTO roadmaps (user_id, type, ref_id, title, skill_level, known_skills_json, daily_minutes, target_role, target_period_weeks, progress_pct, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)`
    )
    .run(
      userId,
      type,
      refId,
      title,
      skillLevel,
      JSON.stringify(knownSkills),
      dailyMinutes,
      targetRole,
      weeks
    );

  const roadmapId = Number(res.lastInsertRowid);

  // Build steps
  const defaultSteps: { stage: 'Beginner' | 'Intermediate' | 'Advanced'; topic: string; detail: string }[] =
    type === 'higher_studies'
      ? [
          { stage: 'Beginner', topic: 'Define target programs & countries', detail: 'Compare curriculum, tuition, ROI, and official admission criteria.' },
          { stage: 'Beginner', topic: 'Diagnostic test & exam plan', detail: 'Take a baseline practice test for GATE/GRE/CAT/GMAT as applicable.' },
          { stage: 'Beginner', topic: 'Language test preparation', detail: 'Schedule IELTS/TOEFL preparation if targeting universities abroad.' },
          { stage: 'Intermediate', topic: 'Core exam preparation blocks', detail: 'Follow structured topic-wise practice and review weak areas weekly.' },
          { stage: 'Intermediate', topic: 'Shortlist Reach / Target / Safer universities', detail: 'Build a balanced shortlist of 6–10 official program pages.' },
          { stage: 'Intermediate', topic: 'Prepare SOP, Resume & LOR list', detail: 'Draft Statement of Purpose, academic CV, and confirm recommenders.' },
          { stage: 'Advanced', topic: 'Mock tests & score optimization', detail: 'Complete timed mocks and finalize exam test dates.' },
          { stage: 'Advanced', topic: 'Submit applications & transcripts', detail: 'Upload verified transcripts and pay official application fees before deadlines.' },
          { stage: 'Advanced', topic: 'Apply for relevant scholarships & follow up', detail: 'Track portals for interview invites, offers, and funding decisions.' },
        ]
      : params.templateSteps && params.templateSteps.length > 0
      ? params.templateSteps
      : [
          { stage: 'Beginner', topic: 'Core foundations', detail: 'Master the fundamental concepts and terminology for the role.' },
          { stage: 'Beginner', topic: 'Primary tools & workflow setup', detail: 'Set up your development/working environment and version control.' },
          { stage: 'Intermediate', topic: 'Applied skill practice', detail: 'Build guided mini-projects solving realistic problem statements.' },
          { stage: 'Intermediate', topic: 'Portfolio project milestone', detail: 'Complete an end-to-end project demonstrating core required skills.' },
          { stage: 'Advanced', topic: 'Interview & role readiness', detail: 'Practice problem-solving, case studies, and domain-specific interviews.' },
          { stage: 'Advanced', topic: 'Apply & iterate on feedback', detail: 'Shortlist matching internships/jobs and refine your resume per role.' },
        ];

  // Filter out topics the student already knows (unless advanced, keep capstone)
  const filteredSteps = defaultSteps.filter((step, idx) => {
    const isCapstone = idx === defaultSteps.length - 1;
    if (isCapstone) return true;
    const topicLower = step.topic.toLowerCase();
    for (const k of knownSet) {
      if (k.length >= 3 && topicLower === k) return false;
    }
    if (skillLevel === 'advanced' && step.stage === 'Beginner') return false;
    return true;
  });

  const insertTask = db.prepare(
    `INSERT INTO roadmap_tasks (roadmap_id, user_id, stage, week_number, title, description, task_type, due_date, original_due_date, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
  );

  const today = new Date();
  const addDays = (d: Date, days: number) => {
    const next = new Date(d.getTime() + days * 86400000);
    return next.toISOString().slice(0, 10);
  };

  // Create daily focus tasks (today + next few days), weekly targets, and milestones
  const stepsToUse = filteredSteps.length > 0 ? filteredSteps : defaultSteps;
  const daysPerStep = Math.max(2, Math.floor((weeks * 7) / stepsToUse.length));

  // Immediate daily task for today so Daily Progress Tracker works immediately
  insertTask.run(
    roadmapId,
    userId,
    stepsToUse[0].stage,
    1,
    `Kickoff (${dailyMinutes} min): ${stepsToUse[0].topic}`,
    `Start your personalized plan for ${targetRole || title}. ${stepsToUse[0].detail}`,
    'daily',
    addDays(today, 0),
    addDays(today, 0)
  );

  stepsToUse.forEach((step, idx) => {
    const offsetDays = Math.min(weeks * 7, idx * daysPerStep + 1);
    const weekNum = Math.max(1, Math.min(weeks, Math.ceil((offsetDays + 1) / 7)));
    const dueDate = addDays(today, idx === 0 ? 0 : offsetDays);

    insertTask.run(
      roadmapId,
      userId,
      step.stage,
      weekNum,
      idx === 0 ? `Review basics: ${step.topic}` : step.topic,
      `${step.detail} (Planned pace: ~${dailyMinutes} min/day)`,
      idx % 3 === 2 ? 'milestone' : idx % 2 === 0 ? 'daily' : 'weekly',
      dueDate,
      dueDate
    );
  });

  // Add a final milestone task
  const finalDue = addDays(today, weeks * 7);
  insertTask.run(
    roadmapId,
    userId,
    'Advanced',
    weeks,
    `Final Milestone: ${targetRole || title} Readiness Review`,
    'Review completed tasks, update your profile skills, and start applying to matched opportunities.',
    'milestone',
    finalDue,
    finalDue
  );

  // Award badge & notification
  awardBadge(userId, 'roadmap_starter', 'Roadmap Starter');
  db.prepare(
    `INSERT INTO notifications (user_id, tab, title, message, severity, link_url)
     VALUES (?, ?, ?, ?, 'update', '/progress')`
  ).run(
    userId,
    type === 'higher_studies' ? 'higher_studies' : 'internships',
    `Roadmap activated: ${title}`,
    `Your ${weeks}-week roadmap (${dailyMinutes} min/day) is now active in My Progress.`,
  );

  recomputeRoadmapProgress(roadmapId);
  return roadmapId;
}

export function recomputeRoadmapProgress(roadmapId: number) {
  const stats = db
    .prepare(
      `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as done
       FROM roadmap_tasks WHERE roadmap_id = ?`
    )
    .get(roadmapId) as { total: number; done: number | null };

  const total = stats.total || 0;
  const done = stats.done || 0;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  db.prepare('UPDATE roadmaps SET progress_pct = ? WHERE id = ?').run(pct, roadmapId);
  return { total, done, pct };
}

export function awardBadge(userId: number, badgeKey: string, badgeTitle: string) {
  db.prepare('INSERT OR IGNORE INTO user_badges (user_id, badge_key, badge_title) VALUES (?, ?, ?)').run(
    userId,
    badgeKey,
    badgeTitle
  );
}

export function recordActivityAndPoints(userId: number, pointsDelta: number) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const row = db
    .prepare('SELECT points, streak_days, last_active_date FROM student_profiles WHERE user_id = ?')
    .get(userId) as { points: number; streak_days: number; last_active_date: string | null } | undefined;

  if (!row) return;
  let newStreak = row.streak_days || 0;
  if (row.last_active_date === today) {
    // unchanged
  } else if (row.last_active_date === yesterday) {
    newStreak += 1;
  } else {
    newStreak = Math.max(1, newStreak === 0 ? 1 : 1);
  }
  const newPoints = Math.max(0, (row.points || 0) + pointsDelta);

  db.prepare(
    'UPDATE student_profiles SET points = ?, streak_days = ?, last_active_date = ? WHERE user_id = ?'
  ).run(newPoints, newStreak, today, userId);

  if (newPoints >= 50) awardBadge(userId, 'points_50', 'Momentum Builder (50 pts)');
  if (newPoints >= 150) awardBadge(userId, 'points_150', 'Dedicated Learner (150 pts)');
  if (newStreak >= 3) awardBadge(userId, 'streak_3', '3-Day Streak');
  if (newStreak >= 7) awardBadge(userId, 'streak_7', '7-Day Consistency');
}

export function sanitizePageParams(query: Record<string, any>) {
  const page = Math.max(1, parseInt(String(query.page || '1'), 10) || 1);
  const limit = Math.max(1, Math.min(50, parseInt(String(query.limit || '12'), 10) || 12));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function isSchoolLevel(level: string | undefined | null): boolean {
  if (!level) return false;
  const l = level.toLowerCase();
  return l.includes('school') || l.includes('10th') || l.includes('12th') || l.includes('class');
}
