import { Router } from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db.js';
import { requireAuth } from '../auth.js';
import {
  computeSkillMatch,
  getFullStudentContext,
  isSchoolLevel,
} from '../helpers.js';

export const profileRouter = Router();
profileRouter.use(requireAuth);

profileRouter.get('/', (req, res) => {
  const ctx = getFullStudentContext(req.user!.id);
  const prefs = db
    .prepare('SELECT * FROM notification_preferences WHERE user_id = ?')
    .get(req.user!.id);
  const badges = db
    .prepare('SELECT badge_key, badge_title, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC')
    .all(req.user!.id);

  res.json({ context: ctx, notificationPreferences: prefs, badges });
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  mobile: z.string().trim().max(20).optional(),
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  onboardingStep: z.number().int().min(1).max(3).optional(),
  profileCompleted: z.boolean().optional(),
  education: z
    .object({
      education_level: z.string().trim().max(60),
      current_class_or_course: z.string().trim().max(120).optional().default(''),
      school_or_college: z.string().trim().max(160).optional().default(''),
      board_or_university: z.string().trim().max(160).optional().default(''),
      branch_or_department: z.string().trim().max(120).optional().default(''),
      current_year: z.string().trim().max(40).optional().default(''),
      previous_marks: z.number().min(0).max(100).nullable().optional(),
      cgpa: z.number().min(0).max(10).nullable().optional(),
      study_status: z.enum(['pursuing', 'final_year', 'completed']).optional().default('pursuing'),
    })
    .optional(),
  interests: z
    .array(
      z.object({
        type: z.enum(['area', 'career', 'domain']),
        value: z.string().trim().min(1).max(80),
      })
    )
    .optional(),
  skills: z.array(z.string().trim().min(1).max(60)).optional(),
});

profileRouter.put('/', (req, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    return;
  }
  const userId = req.user!.id;
  const d = parsed.data;

  // Update basic profile fields
  const curProfile = db
    .prepare('SELECT full_name, mobile, state, district, city, profile_completed, onboarding_step FROM student_profiles WHERE user_id = ?')
    .get(userId) as Record<string, any> | undefined;

  db.prepare(
    `INSERT INTO student_profiles (user_id, full_name, mobile, state, district, city, profile_completed, onboarding_step, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       full_name = excluded.full_name,
       mobile = excluded.mobile,
       state = excluded.state,
       district = excluded.district,
       city = excluded.city,
       profile_completed = excluded.profile_completed,
       onboarding_step = excluded.onboarding_step,
       updated_at = datetime('now')`
  ).run(
    userId,
    d.fullName ?? curProfile?.full_name ?? '',
    d.mobile ?? curProfile?.mobile ?? '',
    d.state ?? curProfile?.state ?? '',
    d.district ?? curProfile?.district ?? '',
    d.city ?? curProfile?.city ?? '',
    d.profileCompleted !== undefined ? (d.profileCompleted ? 1 : 0) : curProfile?.profile_completed ?? 0,
    d.onboardingStep ?? curProfile?.onboarding_step ?? 1
  );

  // Update education details
  if (d.education) {
    const e = d.education;
    db.prepare(
      `INSERT INTO education_details (
        user_id, education_level, current_class_or_course, school_or_college,
        board_or_university, branch_or_department, current_year, previous_marks, cgpa, study_status, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        education_level = excluded.education_level,
        current_class_or_course = excluded.current_class_or_course,
        school_or_college = excluded.school_or_college,
        board_or_university = excluded.board_or_university,
        branch_or_department = excluded.branch_or_department,
        current_year = excluded.current_year,
        previous_marks = excluded.previous_marks,
        cgpa = excluded.cgpa,
        study_status = excluded.study_status,
        updated_at = datetime('now')`
    ).run(
      userId,
      e.education_level,
      e.current_class_or_course,
      e.school_or_college,
      e.board_or_university,
      e.branch_or_department,
      e.current_year,
      e.previous_marks ?? null,
      e.cgpa ?? null,
      e.study_status
    );
  }

  // Replace interests if provided
  if (d.interests) {
    db.prepare('DELETE FROM student_interests WHERE user_id = ?').run(userId);
    const ins = db.prepare('INSERT INTO student_interests (user_id, type, value) VALUES (?, ?, ?)');
    for (const item of d.interests) {
      ins.run(userId, item.type, item.value);
    }
  }

  // Replace skills if provided
  if (d.skills) {
    db.prepare('DELETE FROM student_skills WHERE user_id = ?').run(userId);
    const ins = db.prepare('INSERT OR IGNORE INTO student_skills (user_id, skill_name, proficiency) VALUES (?, ?, \'intermediate\')');
    for (const s of d.skills) {
      if (s.trim()) ins.run(userId, s.trim());
    }
  }

  res.json({ context: getFullStudentContext(userId), message: 'Profile saved successfully.' });
});

profileRouter.post('/skills', (req, res) => {
  const schema = z.object({
    skillName: z.string().trim().min(1).max(60),
    proficiency: z.enum(['beginner', 'intermediate', 'advanced']).optional().default('intermediate'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid skill name.' });
    return;
  }
  db.prepare(
    `INSERT INTO student_skills (user_id, skill_name, proficiency) VALUES (?, ?, ?)
     ON CONFLICT(user_id, skill_name) DO UPDATE SET proficiency = excluded.proficiency`
  ).run(req.user!.id, parsed.data.skillName, parsed.data.proficiency);

  res.json({ context: getFullStudentContext(req.user!.id) });
});

profileRouter.delete('/skills/:skillId', (req, res) => {
  db.prepare('DELETE FROM student_skills WHERE id = ? AND user_id = ?').run(
    Number(req.params.skillId),
    req.user!.id
  );
  res.json({ context: getFullStudentContext(req.user!.id) });
});

profileRouter.get('/dashboard', (req, res) => {
  const userId = req.user!.id;
  const ctx = getFullStudentContext(userId)!;
  const eduLevel = ctx.education.education_level || '';
  const schoolMode = isSchoolLevel(eduLevel);
  const studentSkills = ctx.skills.map((s) => s.skill_name);
  const interestVals = ctx.interests.map((i) => i.value.toLowerCase());
  const branchLower = (ctx.education.branch_or_department || '').toLowerCase();

  // Recommended Career Paths
  const allCareers = db.prepare('SELECT * FROM career_paths').all() as Record<string, any>[];
  const scoredCareers = allCareers
    .map((c) => {
      const levels = safeJsonParse<string[]>(c.target_levels_json, []);
      const branches = safeJsonParse<string[]>(c.branches_json, []);
      let score = 0;
      const reasons: string[] = [];
      if (eduLevel && levels.includes(eduLevel)) {
        score += 2;
        reasons.push(`Fits ${eduLevel}`);
      }
      if (branchLower && branches.some((b) => b.toLowerCase() === 'all' || branchLower.includes(b.toLowerCase()))) {
        score += 2;
        if (!branches.includes('All')) reasons.push(`Matches ${ctx.education.branch_or_department}`);
      }
      if (interestVals.some((iv) => c.domain.toLowerCase().includes(iv) || c.title.toLowerCase().includes(iv) || iv.includes(c.title.toLowerCase().split(' ')[0]))) {
        score += 4;
        reasons.push('Matches your interests');
      }
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        domain: c.domain,
        overview: c.overview,
        reason: reasons.length > 0 ? reasons.join(' · ') : 'Popular pathway to explore',
        score,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  // Relevant Scholarships
  const allSch = db.prepare('SELECT * FROM scholarships ORDER BY deadline ASC').all() as Record<string, any>[];
  const relevantScholarships = allSch
    .filter((s) => {
      const levels = safeJsonParse<string[]>(s.education_levels_json, []);
      if (!eduLevel || levels.includes('All')) return true;
      return levels.some((l) => l.toLowerCase() === eduLevel.toLowerCase());
    })
    .slice(0, 4)
    .map((s) => ({
      id: s.id,
      title: s.title,
      provider: s.provider,
      amount_display: s.amount_display,
      deadline: s.deadline,
      scope: s.scope,
      application_status: s.application_status,
      verification_status: s.verification_status,
      is_demo: Boolean(s.is_demo),
    }));

  // Upcoming Government Exams
  const allGov = db.prepare('SELECT * FROM government_exams').all() as Record<string, any>[];
  const relevantGovExams = allGov
    .filter((g) => {
      const levels = safeJsonParse<string[]>(g.education_levels_json, []);
      return !eduLevel || levels.some((l) => l.toLowerCase() === eduLevel.toLowerCase());
    })
    .slice(0, 4)
    .map((g) => ({
      id: g.id,
      name: g.short_name,
      full_name: g.name,
      category: g.category,
      study_status_allowed: safeJsonParse<string[]>(g.study_status_allowed_json, []),
      exam_date: g.exam_date,
      is_demo: Boolean(g.is_demo),
    }));

  // Internships & Jobs (hidden on dashboard for School level unless later opted in)
  const latestInternships = schoolMode
    ? []
    : (db.prepare('SELECT * FROM internships ORDER BY deadline ASC').all() as Record<string, any>[])
        .map((i) => ({
          id: i.id,
          company_name: i.company_name,
          role: i.role,
          stipend_display: i.stipend_display,
          is_paid: Boolean(i.is_paid),
          work_mode: i.work_mode,
          deadline: i.deadline,
          is_demo: Boolean(i.is_demo),
          skillMatch: computeSkillMatch(studentSkills, safeJsonParse<string[]>(i.required_skills_json, [])),
        }))
        .sort((a, b) => b.skillMatch.matchPercentage - a.skillMatch.matchPercentage)
        .slice(0, 3);

  const latestJobs = schoolMode
    ? []
    : (db.prepare('SELECT * FROM jobs ORDER BY deadline ASC').all() as Record<string, any>[])
        .map((j) => ({
          id: j.id,
          company_name: j.company_name,
          role: j.role,
          salary_display: j.salary_display,
          work_mode: j.work_mode,
          job_type: j.job_type,
          deadline: j.deadline,
          is_demo: Boolean(j.is_demo),
          skillMatch: computeSkillMatch(studentSkills, safeJsonParse<string[]>(j.required_skills_json, [])),
        }))
        .sort((a, b) => b.skillMatch.matchPercentage - a.skillMatch.matchPercentage)
        .slice(0, 3);

  // Higher Studies preview
  const entranceExams = db
    .prepare('SELECT id, name, full_name, scope, purpose FROM entrance_exams LIMIT 4')
    .all();

  // Important Deadlines aggregated
  const deadlines: { type: string; title: string; date: string; url: string }[] = [];
  for (const s of relevantScholarships) {
    if (s.deadline) deadlines.push({ type: 'Scholarship', title: s.title, date: s.deadline, url: `/scholarships/${s.id}` });
  }
  for (const i of latestInternships) {
    if (i.deadline) deadlines.push({ type: 'Internship', title: `${i.role} (${i.company_name})`, date: i.deadline, url: `/internships/${i.id}` });
  }
  for (const j of latestJobs) {
    if (j.deadline) deadlines.push({ type: 'Job', title: `${j.role} (${j.company_name})`, date: j.deadline, url: `/jobs/${j.id}` });
  }
  deadlines.sort((a, b) => a.date.localeCompare(b.date));

  // Personalized Recommendations with explicit reasons
  const recommendations: { title: string; category: string; reason: string; link: string }[] = [];
  if (scoredCareers[0]) {
    recommendations.push({
      title: `Explore ${scoredCareers[0].title}`,
      category: 'Career Path',
      reason: scoredCareers[0].reason,
      link: `/career-paths/${scoredCareers[0].slug}`,
    });
  }
  if (latestInternships[0] && latestInternships[0].skillMatch.matchPercentage > 0) {
    const missing = latestInternships[0].skillMatch.missingSkills.slice(0, 2).join(', ');
    recommendations.push({
      title: `${latestInternships[0].role} (${latestInternships[0].skillMatch.matchPercentage}% skill match)`,
      category: 'Internship',
      reason: missing ? `Matches your skills; add ${missing} to reach 100%.` : 'Matches all listed skills in your profile.',
      link: `/internships/${latestInternships[0].id}`,
    });
  }
  if (relevantScholarships[0]) {
    recommendations.push({
      title: relevantScholarships[0].title,
      category: 'Scholarship',
      reason: `Listed for ${ctx.education.education_level || 'students'} — run the eligibility check before deadline ${relevantScholarships[0].deadline}.`,
      link: `/scholarships/${relevantScholarships[0].id}`,
    });
  }
  if (ctx.profileCompletionPct < 100) {
    recommendations.push({
      title: 'Complete your student profile',
      category: 'Profile',
      reason: `Your profile is ${ctx.profileCompletionPct}% complete. Adding skills and marks improves matching accuracy.`,
      link: '/profile',
    });
  }

  // Active Roadmap summary (ONLY returned if active roadmaps exist!)
  let activeRoadmapSummary = null;
  if (ctx.activeRoadmapsCount > 0) {
    const r = db
      .prepare('SELECT id, title, type, progress_pct, target_period_weeks, daily_minutes FROM roadmaps WHERE user_id = ? AND is_active = 1 ORDER BY id DESC LIMIT 1')
      .get(userId) as Record<string, any>;
    const taskStats = db
      .prepare('SELECT COUNT(*) as total, SUM(CASE WHEN status = \'completed\' THEN 1 ELSE 0 END) as done FROM roadmap_tasks WHERE roadmap_id = ?')
      .get(r.id) as { total: number; done: number | null };
    activeRoadmapSummary = {
      ...r,
      totalTasks: taskStats.total || 0,
      completedTasks: taskStats.done || 0,
    };
  }

  res.json({
    context: ctx,
    isSchoolLevel: schoolMode,
    careerPaths: scoredCareers,
    scholarships: relevantScholarships,
    governmentExams: relevantGovExams,
    internships: latestInternships,
    jobs: latestJobs,
    entranceExams,
    deadlines: deadlines.slice(0, 6),
    recommendations,
    activeRoadmapSummary,
  });
});

profileRouter.get('/saved', (req, res) => {
  const userId = req.user!.id;
  const rows = db
    .prepare('SELECT id, item_type, item_id, created_at FROM saved_opportunities WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as { id: number; item_type: string; item_id: number; created_at: string }[];

  const enriched = rows
    .map((r) => {
      if (r.item_type === 'scholarship') {
        const s = db.prepare('SELECT id, title, provider, deadline FROM scholarships WHERE id = ?').get(r.item_id) as any;
        return s ? { ...r, title: s.title, subtitle: s.provider, link: `/scholarships/${s.id}`, deadline: s.deadline } : null;
      }
      if (r.item_type === 'internship') {
        const i = db.prepare('SELECT id, role, company_name, deadline FROM internships WHERE id = ?').get(r.item_id) as any;
        return i ? { ...r, title: i.role, subtitle: i.company_name, link: `/internships/${i.id}`, deadline: i.deadline } : null;
      }
      if (r.item_type === 'job') {
        const j = db.prepare('SELECT id, role, company_name, deadline FROM jobs WHERE id = ?').get(r.item_id) as any;
        return j ? { ...r, title: j.role, subtitle: j.company_name, link: `/jobs/${j.id}`, deadline: j.deadline } : null;
      }
      if (r.item_type === 'gov_exam') {
        const g = db.prepare('SELECT id, name, category FROM government_exams WHERE id = ?').get(r.item_id) as any;
        return g ? { ...r, title: g.name, subtitle: g.category, link: `/government-exams/${g.id}`, deadline: '' } : null;
      }
      if (r.item_type === 'university') {
        const u = db.prepare('SELECT id, name, country, deadline FROM universities WHERE id = ?').get(r.item_id) as any;
        return u ? { ...r, title: u.name, subtitle: u.country, link: `/higher-studies/universities/${u.id}`, deadline: u.deadline } : null;
      }
      if (r.item_type === 'career_path') {
        const c = db.prepare('SELECT id, slug, title, domain FROM career_paths WHERE id = ?').get(r.item_id) as any;
        return c ? { ...r, title: c.title, subtitle: c.domain, link: `/career-paths/${c.slug}`, deadline: '' } : null;
      }
      return null;
    })
    .filter(Boolean);

  res.json({ saved: enriched });
});

profileRouter.post('/saved/toggle', (req, res) => {
  const schema = z.object({
    itemType: z.enum(['scholarship', 'gov_exam', 'internship', 'job', 'university', 'career_path']),
    itemId: z.number().int().positive(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid save request.' });
    return;
  }
  const { itemType, itemId } = parsed.data;
  const existing = db
    .prepare('SELECT id FROM saved_opportunities WHERE user_id = ? AND item_type = ? AND item_id = ?')
    .get(req.user!.id, itemType, itemId);

  if (existing) {
    db.prepare('DELETE FROM saved_opportunities WHERE user_id = ? AND item_type = ? AND item_id = ?').run(
      req.user!.id,
      itemType,
      itemId
    );
    res.json({ saved: false });
  } else {
    db.prepare('INSERT INTO saved_opportunities (user_id, item_type, item_id) VALUES (?, ?, ?)').run(
      req.user!.id,
      itemType,
      itemId
    );
    res.json({ saved: true });
  }
});

profileRouter.get('/applications', (req, res) => {
  const userId = req.user!.id;
  const scholarships = db
    .prepare(
      `SELECT sa.*, s.title, s.provider, s.deadline
       FROM scholarship_applications sa
       JOIN scholarships s ON s.id = sa.scholarship_id
       WHERE sa.user_id = ? AND sa.status != 'Not Applied'
       ORDER BY sa.updated_at DESC`
    )
    .all(userId);

  const oppApps = db
    .prepare('SELECT * FROM opportunity_applications WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId) as Record<string, any>[];

  const internships = oppApps
    .filter((a) => a.item_type === 'internship')
    .map((a) => {
      const i = db.prepare('SELECT id, role, company_name, deadline FROM internships WHERE id = ?').get(a.item_id) as any;
      return i ? { ...a, title: i.role, org: i.company_name, deadline: i.deadline } : null;
    })
    .filter(Boolean);

  const jobs = oppApps
    .filter((a) => a.item_type === 'job')
    .map((a) => {
      const j = db.prepare('SELECT id, role, company_name, deadline FROM jobs WHERE id = ?').get(a.item_id) as any;
      return j ? { ...a, title: j.role, org: j.company_name, deadline: j.deadline } : null;
    })
    .filter(Boolean);

  const universities = db
    .prepare(
      `SELECT ua.*, u.name as title, u.country as org, u.deadline
       FROM university_applications ua
       JOIN universities u ON u.id = ua.university_id
       WHERE ua.user_id = ?
       ORDER BY ua.updated_at DESC`
    )
    .all(userId);

  res.json({ scholarships, internships, jobs, universities });
});

profileRouter.post('/reports', (req, res) => {
  const schema = z.object({
    itemType: z.string().min(1).max(40),
    itemId: z.number().int().positive(),
    itemTitle: z.string().min(1).max(200),
    reason: z.string().min(3).max(120),
    details: z.string().max(1000).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a reason for reporting.' });
    return;
  }
  const d = parsed.data;
  db.prepare(
    `INSERT INTO reports (user_id, item_type, item_id, item_title, reason, details)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(req.user!.id, d.itemType, d.itemId, d.itemTitle, d.reason, d.details);

  res.status(201).json({ message: 'Thank you. Your report has been queued for administrator review.' });
});
