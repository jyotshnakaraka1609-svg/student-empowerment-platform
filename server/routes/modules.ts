import { Router } from 'express';
import { z } from 'zod';
import { db, safeJsonParse } from '../db.js';
import { requireAuth } from '../auth.js';
import {
  computeSkillMatch,
  evaluateScholarshipEligibility,
  generatePersonalizedRoadmap,
  getFullStudentContext,
  sanitizePageParams,
} from '../helpers.js';

export const modulesRouter = Router();
modulesRouter.use(requireAuth);

// ============================================================
// 1. CAREER PATHS
// ============================================================
modulesRouter.get('/career-paths', (req, res) => {
  const ctx = getFullStudentContext(req.user!.id)!;
  const domain = String(req.query.domain || '').trim();
  const mode = String(req.query.mode || 'all'); // 'recommended' | 'all'
  const q = String(req.query.q || '').trim().toLowerCase();

  let rows = db.prepare('SELECT * FROM career_paths ORDER BY id ASC').all() as Record<string, any>[];
  const eduLevel = ctx.education.education_level || '';
  const branchLower = (ctx.education.branch_or_department || '').toLowerCase();
  const interests = ctx.interests.map((i) => i.value.toLowerCase());

  const savedSet = new Set(
    (db.prepare('SELECT item_id FROM saved_opportunities WHERE user_id = ? AND item_type = \'career_path\'').all(req.user!.id) as { item_id: number }[])
      .map((r) => r.item_id)
  );

  let mapped = rows.map((c) => {
    const targetLevels = safeJsonParse<string[]>(c.target_levels_json, []);
    const branches = safeJsonParse<string[]>(c.branches_json, []);
    let relevanceScore = 0;
    const reasons: string[] = [];

    if (eduLevel && targetLevels.includes(eduLevel)) {
      relevanceScore += 2;
      reasons.push(`Relevant for ${eduLevel}`);
    }
    if (branchLower && branches.some((b) => b.toLowerCase() === 'all' || branchLower.includes(b.toLowerCase()))) {
      relevanceScore += 2;
    }
    if (interests.some((iv) => c.domain.toLowerCase().includes(iv) || c.title.toLowerCase().includes(iv))) {
      relevanceScore += 3;
      reasons.push('Aligns with your interests');
    }

    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      domain: c.domain,
      overview: c.overview,
      targetLevels,
      branches,
      jobRoles: safeJsonParse<string[]>(c.job_roles_json, []),
      techSkills: safeJsonParse<string[]>(c.tech_skills_json, []),
      relevanceScore,
      reason: reasons[0] || '',
      isRecommended: relevanceScore >= 4,
      isSaved: savedSet.has(c.id),
    };
  });

  if (domain && domain !== 'All') {
    mapped = mapped.filter((c) => c.domain === domain);
  }
  if (q) {
    mapped = mapped.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        c.overview.toLowerCase().includes(q) ||
        c.jobRoles.some((r) => r.toLowerCase().includes(q))
    );
  }
  if (mode === 'recommended') {
    mapped = mapped.filter((c) => c.relevanceScore >= 2);
  }
  mapped.sort((a, b) => b.relevanceScore - a.relevanceScore);

  const domains = [
    'Technology & IT',
    'Core Engineering',
    'Government & Public Sector',
    'Business & Management',
    'Research & Higher Education',
    'Entrepreneurship',
  ];

  res.json({ careerPaths: mapped, domains });
});

modulesRouter.get('/career-paths/:slug', (req, res) => {
  const c = db.prepare('SELECT * FROM career_paths WHERE slug = ?').get(req.params.slug) as Record<string, any> | undefined;
  if (!c) {
    res.status(404).json({ error: 'Career path not found.' });
    return;
  }

  const ctx = getFullStudentContext(req.user!.id)!;
  const studentSkills = ctx.skills.map((s) => s.skill_name);
  const relatedKeywords = safeJsonParse<string[]>(c.related_domains_json, []).map((k) => k.toLowerCase());

  // Live linked internships & jobs
  const allInterns = db.prepare('SELECT * FROM internships').all() as Record<string, any>[];
  const relatedInternships = allInterns
    .filter((i) =>
      relatedKeywords.some(
        (k) => i.domain.toLowerCase().includes(k) || i.role.toLowerCase().includes(k) || c.domain.toLowerCase().includes(i.domain.toLowerCase())
      )
    )
    .slice(0, 4)
    .map((i) => ({
      id: i.id,
      company_name: i.company_name,
      role: i.role,
      work_mode: i.work_mode,
      stipend_display: i.stipend_display,
      deadline: i.deadline,
      is_demo: Boolean(i.is_demo),
      skillMatch: computeSkillMatch(studentSkills, safeJsonParse<string[]>(i.required_skills_json, [])),
    }));

  const allJobs = db.prepare('SELECT * FROM jobs').all() as Record<string, any>[];
  const relatedJobs = allJobs
    .filter((j) =>
      relatedKeywords.some(
        (k) => j.domain.toLowerCase().includes(k) || j.role.toLowerCase().includes(k) || c.domain.toLowerCase().includes(j.domain.toLowerCase())
      )
    )
    .slice(0, 4)
    .map((j) => ({
      id: j.id,
      company_name: j.company_name,
      role: j.role,
      work_mode: j.work_mode,
      salary_display: j.salary_display,
      deadline: j.deadline,
      is_demo: Boolean(j.is_demo),
      skillMatch: computeSkillMatch(studentSkills, safeJsonParse<string[]>(j.required_skills_json, [])),
    }));

  const isSaved = Boolean(
    db.prepare('SELECT 1 FROM saved_opportunities WHERE user_id = ? AND item_type = \'career_path\' AND item_id = ?').get(req.user!.id, c.id)
  );

  res.json({
    career: {
      id: c.id,
      slug: c.slug,
      title: c.title,
      domain: c.domain,
      overview: c.overview,
      involves: c.involves,
      jobRoles: safeJsonParse<string[]>(c.job_roles_json, []),
      techSkills: safeJsonParse<string[]>(c.tech_skills_json, []),
      softSkills: safeJsonParse<string[]>(c.soft_skills_json, []),
      technologies: safeJsonParse<string[]>(c.technologies_json, []),
      roadmapTemplate: safeJsonParse<{ stage: string; topic: string; detail: string }[]>(c.roadmap_template_json, []),
      entranceExams: safeJsonParse<{ name: string; why: string; leadsTo: string }[]>(c.entrance_exams_json, []),
      higherStudies: safeJsonParse<string[]>(c.higher_studies_json, []),
      futureGrowth: c.future_growth,
      isSaved,
    },
    relatedInternships,
    relatedJobs,
    studentSkills,
  });
});

modulesRouter.post('/career-paths/:slug/generate-roadmap', (req, res) => {
  const c = db.prepare('SELECT * FROM career_paths WHERE slug = ?').get(req.params.slug) as Record<string, any> | undefined;
  if (!c) {
    res.status(404).json({ error: 'Career path not found.' });
    return;
  }

  const schema = z.object({
    skillLevel: z.enum(['beginner', 'intermediate', 'advanced']),
    knownSkills: z.array(z.string()).default([]),
    dailyMinutes: z.number().int().min(15).max(480),
    targetRole: z.string().trim().min(1).max(120),
    targetPeriodWeeks: z.number().int().min(4).max(52),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid roadmap options.' });
    return;
  }

  const roadmapId = generatePersonalizedRoadmap({
    userId: req.user!.id,
    type: 'career',
    refId: c.id,
    title: c.title,
    skillLevel: parsed.data.skillLevel,
    knownSkills: parsed.data.knownSkills ?? [],
    dailyMinutes: parsed.data.dailyMinutes,
    targetRole: parsed.data.targetRole,
    targetPeriodWeeks: parsed.data.targetPeriodWeeks,
    templateSteps: safeJsonParse(c.roadmap_template_json, []),
  });

  res.status(201).json({ roadmapId, message: 'Personalized roadmap created and activated in My Progress!' });
});

// ============================================================
// 2. SCHOLARSHIPS
// ============================================================
modulesRouter.get('/scholarships', (req, res) => {
  const userId = req.user!.id;
  const ctx = getFullStudentContext(userId)!;
  const { page, limit, offset } = sanitizePageParams(req.query);
  const q = String(req.query.q || '').trim().toLowerCase();
  const typeFilter = String(req.query.type || '').trim(); // Government, Private, Corporate, Merit-based, Need-based
  const scopeFilter = String(req.query.scope || '').trim(); // National, State
  const statusFilter = String(req.query.status || '').trim(); // Open, Upcoming, DeadlineSoon
  const matchProfile = String(req.query.matchProfile || '') === '1';

  const apps = db
    .prepare('SELECT scholarship_id, status, status_source, reminder_enabled, checked_eligibility FROM scholarship_applications WHERE user_id = ?')
    .all(userId) as Record<string, any>[];
  const appMap = new Map(apps.map((a) => [a.scholarship_id, a]));
  const savedSet = new Set(
    (db.prepare('SELECT item_id FROM saved_opportunities WHERE user_id = ? AND item_type = \'scholarship\'').all(userId) as { item_id: number }[])
      .map((r) => r.item_id)
  );

  let rows = db.prepare('SELECT * FROM scholarships ORDER BY deadline ASC').all() as Record<string, any>[];
  const today = new Date().toISOString().slice(0, 10);
  const in30Days = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  let mapped = rows.map((s) => {
    const types = safeJsonParse<string[]>(s.scholarship_types_json, []);
    const levels = safeJsonParse<string[]>(s.education_levels_json, []);
    const app = appMap.get(s.id);
    const eduMatches = !ctx.education.education_level || levels.includes('All') || levels.includes(ctx.education.education_level);
    return {
      id: s.id,
      title: s.title,
      provider: s.provider,
      description: s.description,
      amount_display: s.amount_display,
      amount_numeric: s.amount_numeric,
      education_levels: levels,
      scholarship_types: types,
      scope: s.scope,
      state: s.state,
      deadline: s.deadline,
      application_status: s.application_status,
      official_url: s.official_url,
      official_source: s.official_source,
      verification_status: s.verification_status,
      last_verified_date: s.last_verified_date,
      is_demo: Boolean(s.is_demo),
      entrance_exam_required: Boolean(s.entrance_exam_required),
      min_marks: s.min_marks,
      min_cgpa: s.min_cgpa,
      income_limit: s.income_limit,
      userApplicationStatus: app?.status || 'Not Applied',
      userStatusSource: app?.status_source || 'user_updated',
      checkedEligibility: app?.checked_eligibility || '',
      reminderEnabled: Boolean(app?.reminder_enabled),
      isSaved: savedSet.has(s.id),
      matchesProfileLevel: eduMatches,
    };
  });

  if (q) {
    mapped = mapped.filter(
      (s) => s.title.toLowerCase().includes(q) || s.provider.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
    );
  }
  if (typeFilter && typeFilter !== 'All') {
    mapped = mapped.filter((s) => s.scholarship_types.includes(typeFilter));
  }
  if (scopeFilter && scopeFilter !== 'All') {
    mapped = mapped.filter((s) => s.scope === scopeFilter);
  }
  if (statusFilter === 'Open') {
    mapped = mapped.filter((s) => s.application_status === 'Open');
  } else if (statusFilter === 'Upcoming Deadline') {
    mapped = mapped.filter((s) => s.deadline && s.deadline >= today && s.deadline <= in30Days);
  } else if (statusFilter === 'Upcoming') {
    mapped = mapped.filter((s) => s.application_status === 'Upcoming');
  }
  if (matchProfile) {
    mapped = mapped.filter((s) => s.matchesProfileLevel);
  }

  // Sort profile-matched first
  mapped.sort((a, b) => Number(b.matchesProfileLevel) - Number(a.matchesProfileLevel));

  const total = mapped.length;
  const paginated = mapped.slice(offset, offset + limit);

  res.json({ scholarships: paginated, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
});

modulesRouter.get('/scholarships/:id', (req, res) => {
  const id = Number(req.params.id);
  const s = db.prepare('SELECT * FROM scholarships WHERE id = ?').get(id) as Record<string, any> | undefined;
  if (!s) {
    res.status(404).json({ error: 'Scholarship not found.' });
    return;
  }
  const userId = req.user!.id;
  const app = db
    .prepare('SELECT * FROM scholarship_applications WHERE user_id = ? AND scholarship_id = ?')
    .get(userId, id) as Record<string, any> | undefined;
  const docs = db
    .prepare('SELECT id, doc_name, file_name, file_size, mime_type, uploaded_at FROM scholarship_documents WHERE user_id = ? AND scholarship_id = ? ORDER BY uploaded_at DESC')
    .all(userId, id);
  const isSaved = Boolean(
    db.prepare('SELECT 1 FROM saved_opportunities WHERE user_id = ? AND item_type = \'scholarship\' AND item_id = ?').get(userId, id)
  );

  res.json({
    scholarship: {
      ...s,
      education_levels: safeJsonParse<string[]>(s.education_levels_json, []),
      branch_requirements: safeJsonParse<string[]>(s.branch_requirements_json, []),
      scholarship_types: safeJsonParse<string[]>(s.scholarship_types_json, []),
      eligible_categories: safeJsonParse<string[]>(s.eligible_categories_json, []),
      required_documents: safeJsonParse<string[]>(s.required_documents_json, []),
      prep_resources: safeJsonParse<{ label: string; url: string }[]>(s.prep_resources_json, []),
      requires_category: Boolean(s.requires_category),
      entrance_exam_required: Boolean(s.entrance_exam_required),
      is_demo: Boolean(s.is_demo),
    },
    application: app
      ? {
          status: app.status,
          status_source: app.status_source,
          notes: app.notes,
          checked_eligibility: app.checked_eligibility,
          extra_eligibility: safeJsonParse<Record<string, any>>(app.extra_eligibility_json, {}),
          document_checklist: safeJsonParse<Record<string, boolean>>(app.document_checklist_json, {}),
          reminder_enabled: Boolean(app.reminder_enabled),
          updated_at: app.updated_at,
        }
      : {
          status: 'Not Applied',
          status_source: 'user_updated',
          notes: '',
          checked_eligibility: '',
          extra_eligibility: {},
          document_checklist: {},
          reminder_enabled: false,
          updated_at: null,
        },
    documents: docs,
    isSaved,
  });
});

modulesRouter.post('/scholarships/:id/check-eligibility', (req, res) => {
  const id = Number(req.params.id);
  const s = db.prepare('SELECT * FROM scholarships WHERE id = ?').get(id) as Record<string, any> | undefined;
  if (!s) {
    res.status(404).json({ error: 'Scholarship not found.' });
    return;
  }
  const ctx = getFullStudentContext(req.user!.id)!;
  const extra = {
    annualIncome: req.body?.annualIncome !== undefined && req.body?.annualIncome !== '' ? Number(req.body.annualIncome) : null,
    category: req.body?.category ? String(req.body.category) : null,
    marks: req.body?.marks !== undefined && req.body?.marks !== '' ? Number(req.body.marks) : null,
    cgpa: req.body?.cgpa !== undefined && req.body?.cgpa !== '' ? Number(req.body.cgpa) : null,
  };

  const result = evaluateScholarshipEligibility(s, ctx, extra);

  db.prepare(
    `INSERT INTO scholarship_applications (user_id, scholarship_id, checked_eligibility, extra_eligibility_json, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, scholarship_id) DO UPDATE SET
       checked_eligibility = excluded.checked_eligibility,
       extra_eligibility_json = excluded.extra_eligibility_json,
       updated_at = datetime('now')`
  ).run(req.user!.id, id, result.verdict, JSON.stringify(extra));

  res.json(result);
});

modulesRouter.put('/scholarships/:id/application', (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['Not Applied', 'Applied', 'Under Review', 'Approved', 'Rejected', 'Payment Pending', 'Amount Received']).optional(),
    notes: z.string().max(1000).optional(),
    documentChecklist: z.record(z.boolean()).optional(),
    reminderEnabled: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid application update.' });
    return;
  }
  const s = db.prepare('SELECT title, deadline FROM scholarships WHERE id = ?').get(id) as { title: string; deadline: string } | undefined;
  if (!s) {
    res.status(404).json({ error: 'Scholarship not found.' });
    return;
  }
  const userId = req.user!.id;
  const cur = db
    .prepare('SELECT * FROM scholarship_applications WHERE user_id = ? AND scholarship_id = ?')
    .get(userId, id) as Record<string, any> | undefined;

  const newStatus = parsed.data.status ?? cur?.status ?? 'Not Applied';
  const newNotes = parsed.data.notes ?? cur?.notes ?? '';
  const newChecklist = parsed.data.documentChecklist ? JSON.stringify(parsed.data.documentChecklist) : cur?.document_checklist_json ?? '{}';
  const newReminder = parsed.data.reminderEnabled !== undefined ? (parsed.data.reminderEnabled ? 1 : 0) : cur?.reminder_enabled ?? 0;

  db.prepare(
    `INSERT INTO scholarship_applications (user_id, scholarship_id, status, status_source, notes, document_checklist_json, reminder_enabled, updated_at)
     VALUES (?, ?, ?, 'user_updated', ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, scholarship_id) DO UPDATE SET
       status = excluded.status,
       status_source = 'user_updated',
       notes = excluded.notes,
       document_checklist_json = excluded.document_checklist_json,
       reminder_enabled = excluded.reminder_enabled,
       updated_at = datetime('now')`
  ).run(userId, id, newStatus, newNotes, newChecklist, newReminder);

  if (parsed.data.status && parsed.data.status !== cur?.status) {
    db.prepare(
      `INSERT INTO notifications (user_id, tab, title, message, severity, link_url)
       VALUES (?, 'scholarships', ?, ?, 'status', ?)`
    ).run(userId, `Status updated: ${s.title}`, `You marked this scholarship application as "${newStatus}" (user-updated).`, `/scholarships/${id}`);
  }
  if (parsed.data.reminderEnabled && !cur?.reminder_enabled) {
    db.prepare(
      `INSERT INTO notifications (user_id, tab, title, message, severity, link_url)
       VALUES (?, 'scholarships', ?, ?, 'deadline', ?)`
    ).run(userId, `Deadline alert enabled: ${s.title}`, `Target deadline: ${s.deadline || 'Verify on official portal'}.`, `/scholarships/${id}`);
  }

  res.json({ ok: true, status: newStatus, statusSource: 'user_updated' });
});

modulesRouter.post('/scholarships/:id/documents', (req, res) => {
  const schema = z.object({
    docName: z.string().trim().min(1).max(120),
    fileName: z.string().trim().min(1).max(200),
    fileSize: z.number().int().min(0).max(20 * 1024 * 1024).default(0),
    mimeType: z.string().trim().max(100).default('application/pdf'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid document record.' });
    return;
  }
  const d = parsed.data;
  const storedName = `meta_${Date.now()}_${d.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const info = db
    .prepare(
      `INSERT INTO scholarship_documents (user_id, scholarship_id, doc_name, file_name, stored_name, file_size, mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(req.user!.id, Number(req.params.id), d.docName, d.fileName, storedName, d.fileSize, d.mimeType);

  res.status(201).json({ id: Number(info.lastInsertRowid), doc_name: d.docName, file_name: d.fileName, file_size: d.fileSize });
});

modulesRouter.delete('/scholarships/:id/documents/:docId', (req, res) => {
  db.prepare('DELETE FROM scholarship_documents WHERE id = ? AND user_id = ?').run(Number(req.params.docId), req.user!.id);
  res.json({ ok: true });
});

// ============================================================
// 3. GOVERNMENT EXAMS
// ============================================================
modulesRouter.get('/government-exams', (req, res) => {
  const ctx = getFullStudentContext(req.user!.id)!;
  const category = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const onlyEligibleStatus = String(req.query.relevantOnly || '') === '1';

  const savedSet = new Set(
    (db.prepare('SELECT item_id FROM saved_opportunities WHERE user_id = ? AND item_type = \'gov_exam\'').all(req.user!.id) as { item_id: number }[])
      .map((r) => r.item_id)
  );

  let rows = db.prepare('SELECT * FROM government_exams ORDER BY id ASC').all() as Record<string, any>[];
  const eduLevel = ctx.education.education_level || '';
  const studyStatus = ctx.education.study_status || 'pursuing';
  const branchLower = (ctx.education.branch_or_department || '').toLowerCase();

  let mapped = rows.map((e) => {
    const levels = safeJsonParse<string[]>(e.education_levels_json, []);
    const branches = safeJsonParse<string[]>(e.branch_requirements_json, []);
    const statusesAllowed = safeJsonParse<string[]>(e.study_status_allowed_json, ['completed']);

    const levelMatch = !eduLevel || levels.includes(eduLevel);
    const branchMatch = !branchLower || branches.includes('All') || branches.some((b) => branchLower.includes(b.toLowerCase()));
    const statusMatch = statusesAllowed.includes(studyStatus);

    let eligibilityNote = 'Prepare now for upcoming cycle';
    if (levelMatch && branchMatch && statusMatch) {
      eligibilityNote = `Matches your ${studyStatus.replace('_', ' ')} status`;
    } else if (levelMatch && branchMatch && !statusMatch) {
      eligibilityNote = `Requires ${statusesAllowed.map((s) => s.replace('_', ' ')).join(' / ')} qualification (you are ${studyStatus.replace('_', ' ')})`;
    } else if (!levelMatch) {
      eligibilityNote = `Targets: ${levels.join(', ')}`;
    } else if (!branchMatch) {
      eligibilityNote = `Branch-specific: ${branches.join(', ')}`;
    }

    return {
      id: e.id,
      name: e.name,
      short_name: e.short_name,
      category: e.category,
      conducting_authority: e.conducting_authority,
      qualification_summary: e.qualification_summary,
      education_levels: levels,
      branch_requirements: branches,
      study_status_allowed: statusesAllowed,
      age_limit: e.age_limit,
      exam_date: e.exam_date,
      official_url: e.official_url,
      verification_status: e.verification_status,
      last_verified_date: e.last_verified_date,
      is_demo: Boolean(e.is_demo),
      isRelevant: levelMatch && branchMatch,
      isStatusEligibleNow: levelMatch && branchMatch && statusMatch,
      eligibilityNote,
      isSaved: savedSet.has(e.id),
    };
  });

  if (category && category !== 'All') {
    mapped = mapped.filter((e) => e.category === category);
  }
  if (q) {
    mapped = mapped.filter(
      (e) => e.name.toLowerCase().includes(q) || e.short_name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.conducting_authority.toLowerCase().includes(q)
    );
  }
  if (onlyEligibleStatus) {
    mapped = mapped.filter((e) => e.isRelevant);
  }

  const categories = [
    'Railway Exams – RRB',
    'State Government Exams – APPSC',
    'UPSC Exams',
    'SSC Exams',
    'Banking Exams',
    'Technical Government Recruitment',
    'Other Government Recruitment',
  ];

  res.json({ exams: mapped, categories, userStudyStatus: studyStatus });
});

modulesRouter.get('/government-exams/:id', (req, res) => {
  const e = db.prepare('SELECT * FROM government_exams WHERE id = ?').get(Number(req.params.id)) as Record<string, any> | undefined;
  if (!e) {
    res.status(404).json({ error: 'Exam not found.' });
    return;
  }
  const isSaved = Boolean(
    db.prepare('SELECT 1 FROM saved_opportunities WHERE user_id = ? AND item_type = \'gov_exam\' AND item_id = ?').get(req.user!.id, e.id)
  );
  res.json({
    exam: {
      ...e,
      career_opportunities: safeJsonParse<string[]>(e.career_opportunities_json, []),
      education_levels: safeJsonParse<string[]>(e.education_levels_json, []),
      branch_requirements: safeJsonParse<string[]>(e.branch_requirements_json, []),
      study_status_allowed: safeJsonParse<string[]>(e.study_status_allowed_json, []),
      syllabus: safeJsonParse<string[]>(e.syllabus_json, []),
      prev_papers: safeJsonParse<{ label: string; url: string }[]>(e.prev_papers_json, []),
      prep_resources: safeJsonParse<{ label: string; url: string }[]>(e.prep_resources_json, []),
      is_demo: Boolean(e.is_demo),
      isSaved,
    },
  });
});

// ============================================================
// 4. INTERNSHIPS (Separate listing)
// ============================================================
modulesRouter.get('/internships', (req, res) => {
  const userId = req.user!.id;
  const ctx = getFullStudentContext(userId)!;
  const studentSkills = ctx.skills.map((s) => s.skill_name);
  const { page, limit, offset } = sanitizePageParams(req.query);
  const q = String(req.query.q || '').trim().toLowerCase();
  const subcategory = String(req.query.subcategory || '').trim();
  const paid = String(req.query.paid || '').trim(); // 'paid' | 'unpaid'
  const workMode = String(req.query.workMode || '').trim();
  const domain = String(req.query.domain || '').trim();
  const location = String(req.query.location || '').trim().toLowerCase();
  const duration = String(req.query.duration || '').trim().toLowerCase();

  const apps = db
    .prepare('SELECT item_id, status, status_source FROM opportunity_applications WHERE user_id = ? AND item_type = \'internship\'')
    .all(userId) as Record<string, any>[];
  const appMap = new Map(apps.map((a) => [a.item_id, a]));
  const savedSet = new Set(
    (db.prepare('SELECT item_id FROM saved_opportunities WHERE user_id = ? AND item_type = \'internship\'').all(userId) as { item_id: number }[])
      .map((r) => r.item_id)
  );

  let rows = db.prepare('SELECT * FROM internships ORDER BY deadline ASC').all() as Record<string, any>[];
  let mapped = rows.map((i) => {
    const reqSkills = safeJsonParse<string[]>(i.required_skills_json, []);
    const app = appMap.get(i.id);
    return {
      id: i.id,
      company_name: i.company_name,
      role: i.role,
      subcategory: i.subcategory,
      domain: i.domain,
      description: i.description,
      required_skills: reqSkills,
      stipend_display: i.stipend_display,
      is_paid: Boolean(i.is_paid),
      work_mode: i.work_mode,
      location: i.location,
      duration: i.duration,
      deadline: i.deadline,
      official_url: i.official_url,
      official_source: i.official_source,
      verification_status: i.verification_status,
      last_verified_date: i.last_verified_date,
      is_demo: Boolean(i.is_demo),
      skillMatch: computeSkillMatch(studentSkills, reqSkills),
      userApplicationStatus: app?.status || null,
      userStatusSource: app?.status_source || 'user_updated',
      isSaved: savedSet.has(i.id),
    };
  });

  if (q) mapped = mapped.filter((i) => i.role.toLowerCase().includes(q) || i.company_name.toLowerCase().includes(q) || i.domain.toLowerCase().includes(q));
  if (subcategory && subcategory !== 'All') mapped = mapped.filter((i) => i.subcategory === subcategory);
  if (paid === 'paid') mapped = mapped.filter((i) => i.is_paid);
  if (paid === 'unpaid') mapped = mapped.filter((i) => !i.is_paid);
  if (workMode && workMode !== 'All') mapped = mapped.filter((i) => i.work_mode === workMode);
  if (domain && domain !== 'All') mapped = mapped.filter((i) => i.domain === domain);
  if (location) mapped = mapped.filter((i) => i.location.toLowerCase().includes(location));
  if (duration) mapped = mapped.filter((i) => i.duration.toLowerCase().includes(duration));

  mapped.sort((a, b) => b.skillMatch.matchPercentage - a.skillMatch.matchPercentage);

  const total = mapped.length;
  res.json({
    internships: mapped.slice(offset, offset + limit),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    subcategories: ['Government Internships', 'Private Company Internships', 'Startup Internships', 'NGO / Research Internships'],
  });
});

modulesRouter.get('/internships/:id', (req, res) => {
  const id = Number(req.params.id);
  const i = db.prepare('SELECT * FROM internships WHERE id = ?').get(id) as Record<string, any> | undefined;
  if (!i) {
    res.status(404).json({ error: 'Internship not found.' });
    return;
  }
  const ctx = getFullStudentContext(req.user!.id)!;
  const reqSkills = safeJsonParse<string[]>(i.required_skills_json, []);
  const app = db
    .prepare('SELECT * FROM opportunity_applications WHERE user_id = ? AND item_type = \'internship\' AND item_id = ?')
    .get(req.user!.id, id);
  const isSaved = Boolean(
    db.prepare('SELECT 1 FROM saved_opportunities WHERE user_id = ? AND item_type = \'internship\' AND item_id = ?').get(req.user!.id, id)
  );

  res.json({
    internship: {
      ...i,
      required_skills: reqSkills,
      education_levels: safeJsonParse<string[]>(i.education_levels_json, []),
      is_paid: Boolean(i.is_paid),
      is_demo: Boolean(i.is_demo),
    },
    skillMatch: computeSkillMatch(ctx.skills.map((s) => s.skill_name), reqSkills),
    application: app || null,
    isSaved,
  });
});

// ============================================================
// 5. JOBS (Separate listing)
// ============================================================
modulesRouter.get('/jobs', (req, res) => {
  const userId = req.user!.id;
  const ctx = getFullStudentContext(userId)!;
  const studentSkills = ctx.skills.map((s) => s.skill_name);
  const { page, limit, offset } = sanitizePageParams(req.query);
  const q = String(req.query.q || '').trim().toLowerCase();
  const subcategory = String(req.query.subcategory || '').trim();
  const jobType = String(req.query.jobType || '').trim();
  const workMode = String(req.query.workMode || '').trim();
  const domain = String(req.query.domain || '').trim();
  const experience = String(req.query.experience || '').trim();
  const location = String(req.query.location || '').trim().toLowerCase();
  const minSalary = Number(req.query.minSalary) || 0;

  const apps = db
    .prepare('SELECT item_id, status, status_source FROM opportunity_applications WHERE user_id = ? AND item_type = \'job\'')
    .all(userId) as Record<string, any>[];
  const appMap = new Map(apps.map((a) => [a.item_id, a]));
  const savedSet = new Set(
    (db.prepare('SELECT item_id FROM saved_opportunities WHERE user_id = ? AND item_type = \'job\'').all(userId) as { item_id: number }[])
      .map((r) => r.item_id)
  );

  let rows = db.prepare('SELECT * FROM jobs ORDER BY deadline ASC').all() as Record<string, any>[];
  let mapped = rows.map((j) => {
    const reqSkills = safeJsonParse<string[]>(j.required_skills_json, []);
    const app = appMap.get(j.id);
    return {
      id: j.id,
      company_name: j.company_name,
      role: j.role,
      subcategory: j.subcategory,
      domain: j.domain,
      description: j.description,
      required_skills: reqSkills,
      salary_display: j.salary_display,
      salary_min: j.salary_min,
      salary_max: j.salary_max,
      job_type: j.job_type,
      work_mode: j.work_mode,
      location: j.location,
      experience_level: j.experience_level,
      qualification: j.qualification,
      deadline: j.deadline,
      official_url: j.official_url,
      official_source: j.official_source,
      verification_status: j.verification_status,
      last_verified_date: j.last_verified_date,
      is_demo: Boolean(j.is_demo),
      skillMatch: computeSkillMatch(studentSkills, reqSkills),
      userApplicationStatus: app?.status || null,
      userStatusSource: app?.status_source || 'user_updated',
      isSaved: savedSet.has(j.id),
    };
  });

  if (q) mapped = mapped.filter((j) => j.role.toLowerCase().includes(q) || j.company_name.toLowerCase().includes(q) || j.domain.toLowerCase().includes(q));
  if (subcategory && subcategory !== 'All') mapped = mapped.filter((j) => j.subcategory === subcategory);
  if (jobType && jobType !== 'All') mapped = mapped.filter((j) => j.job_type === jobType);
  if (workMode && workMode !== 'All') mapped = mapped.filter((j) => j.work_mode === workMode);
  if (domain && domain !== 'All') mapped = mapped.filter((j) => j.domain === domain);
  if (experience && experience !== 'All') mapped = mapped.filter((j) => j.experience_level === experience);
  if (location) mapped = mapped.filter((j) => j.location.toLowerCase().includes(location));
  if (minSalary > 0) mapped = mapped.filter((j) => j.salary_max >= minSalary);

  mapped.sort((a, b) => b.skillMatch.matchPercentage - a.skillMatch.matchPercentage);

  const total = mapped.length;
  res.json({
    jobs: mapped.slice(offset, offset + limit),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    subcategories: ['Government Jobs', 'Private Company Jobs', 'Startup Jobs'],
  });
});

modulesRouter.get('/jobs/:id', (req, res) => {
  const id = Number(req.params.id);
  const j = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as Record<string, any> | undefined;
  if (!j) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  const ctx = getFullStudentContext(req.user!.id)!;
  const reqSkills = safeJsonParse<string[]>(j.required_skills_json, []);
  const app = db
    .prepare('SELECT * FROM opportunity_applications WHERE user_id = ? AND item_type = \'job\' AND item_id = ?')
    .get(req.user!.id, id);
  const isSaved = Boolean(
    db.prepare('SELECT 1 FROM saved_opportunities WHERE user_id = ? AND item_type = \'job\' AND item_id = ?').get(req.user!.id, id)
  );

  res.json({
    job: {
      ...j,
      required_skills: reqSkills,
      education_levels: safeJsonParse<string[]>(j.education_levels_json, []),
      is_demo: Boolean(j.is_demo),
    },
    skillMatch: computeSkillMatch(ctx.skills.map((s) => s.skill_name), reqSkills),
    application: app || null,
    isSaved,
  });
});

// Shared Internship / Job Application Tracker
modulesRouter.put('/opportunities/:itemType/:itemId/application', (req, res) => {
  const itemType = req.params.itemType;
  if (itemType !== 'internship' && itemType !== 'job') {
    res.status(400).json({ error: 'Invalid opportunity type.' });
    return;
  }
  const itemId = Number(req.params.itemId);
  const schema = z.object({
    status: z.enum(['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected']),
    notes: z.string().max(1000).optional().default(''),
    reminderEnabled: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid application status.' });
    return;
  }
  const table = itemType === 'internship' ? 'internships' : 'jobs';
  const item = db.prepare(`SELECT role, company_name, deadline FROM ${table} WHERE id = ?`).get(itemId) as
    | { role: string; company_name: string; deadline: string }
    | undefined;
  if (!item) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }

  db.prepare(
    `INSERT INTO opportunity_applications (user_id, item_type, item_id, status, status_source, notes, reminder_enabled, updated_at)
     VALUES (?, ?, ?, ?, 'user_updated', ?, ?, datetime('now'))
     ON CONFLICT(user_id, item_type, item_id) DO UPDATE SET
       status = excluded.status,
       status_source = 'user_updated',
       notes = excluded.notes,
       reminder_enabled = excluded.reminder_enabled,
       updated_at = datetime('now')`
  ).run(req.user!.id, itemType, itemId, parsed.data.status, parsed.data.notes, parsed.data.reminderEnabled ? 1 : 0);

  db.prepare(
    `INSERT INTO notifications (user_id, tab, title, message, severity, link_url)
     VALUES (?, ?, ?, ?, 'status', ?)`
  ).run(
    req.user!.id,
    itemType === 'internship' ? 'internships' : 'jobs',
    `${itemType === 'internship' ? 'Internship' : 'Job'} status updated: ${item.role}`,
    `You marked ${item.company_name} as "${parsed.data.status}" (user-updated).`,
    `/${itemType}s/${itemId}`
  );

  res.json({ ok: true, status: parsed.data.status, statusSource: 'user_updated' });
});

// ============================================================
// 6. ENTRANCE EXAMS & HIGHER STUDIES
// ============================================================
modulesRouter.get('/higher-studies/overview', (req, res) => {
  const entranceExams = (db.prepare('SELECT * FROM entrance_exams ORDER BY scope DESC, id ASC').all() as Record<string, any>[]).map((e) => ({
    ...e,
    typical_programs: safeJsonParse<string[]>(e.typical_programs_json, []),
    is_demo: Boolean(e.is_demo),
  }));

  const userApps = db
    .prepare('SELECT university_id, status, program FROM university_applications WHERE user_id = ?')
    .all(req.user!.id) as Record<string, any>[];
  const appMap = new Map(userApps.map((a) => [a.university_id, a]));

  const savedSet = new Set(
    (db.prepare('SELECT item_id FROM saved_opportunities WHERE user_id = ? AND item_type = \'university\'').all(req.user!.id) as { item_id: number }[])
      .map((r) => r.item_id)
  );

  const universities: Record<string, any>[] = (db.prepare('SELECT * FROM universities ORDER BY region DESC, country ASC, name ASC').all() as Record<string, any>[]).map((u) => {
    const app = appMap.get(u.id);
    return {
      ...u,
      courses: safeJsonParse<string[]>(u.courses_json, []),
      accepted_exams: safeJsonParse<string[]>(u.accepted_exams_json, []),
      english_tests: safeJsonParse<string[]>(u.english_tests_json, []),
      is_demo: Boolean(u.is_demo),
      userApplicationStatus: app?.status || 'Not Started',
      isSaved: savedSet.has(u.id),
    };
  });

  const countries = Array.from(new Set(universities.filter((u) => u.region === 'Abroad').map((u) => String(u.country))));

  res.json({ entranceExams, universities, countries });
});

modulesRouter.post('/higher-studies/recommend', (req, res) => {
  const schema = z.object({
    cgpa: z.number().min(0).max(10),
    region: z.enum(['India', 'Abroad', 'Both']).default('Both'),
    country: z.string().optional().default('All'),
    preferredCourse: z.string().optional().default('All'),
    maxBudgetUsd: z.number().min(0).optional().default(0),
    ieltsScore: z.number().min(0).max(9).nullable().optional(),
    greScore: z.number().min(260).max(340).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please check your recommendation filter inputs.' });
    return;
  }
  const p = parsed.data;
  let unis = db.prepare('SELECT * FROM universities').all() as Record<string, any>[];

  if (p.region !== 'Both') unis = unis.filter((u) => u.region === p.region);
  if (p.country && p.country !== 'All') unis = unis.filter((u) => u.country === p.country);
  if (p.preferredCourse && p.preferredCourse !== 'All') {
    unis = unis.filter((u) => safeJsonParse<string[]>(u.courses_json, []).some((c) => c.toLowerCase().includes(p.preferredCourse.toLowerCase())));
  }
  if (p.maxBudgetUsd > 0) {
    unis = unis.filter((u) => Number(u.tuition_usd_approx || 0) <= p.maxBudgetUsd);
  }

  const categorize = (u: Record<string, any>) => {
    const gap = p.cgpa - Number(u.min_cgpa || 7.0);
    let scoreAdj = gap;
    const notes: string[] = [];

    if (p.ieltsScore && u.min_ielts) {
      if (p.ieltsScore >= u.min_ielts) {
        scoreAdj += 0.25;
        notes.push(`IELTS ${p.ieltsScore} meets ~${u.min_ielts}`);
      } else {
        scoreAdj -= 0.4;
        notes.push(`IELTS ${p.ieltsScore} below ~${u.min_ielts}`);
      }
    }
    if (p.greScore && u.min_gre) {
      if (p.greScore >= u.min_gre) {
        scoreAdj += 0.25;
        notes.push(`GRE ${p.greScore} meets ~${u.min_gre}`);
      } else {
        scoreAdj -= 0.35;
        notes.push(`GRE ${p.greScore} below ~${u.min_gre}`);
      }
    }

    let bucket: 'Reach' | 'Target' | 'Safer';
    if (scoreAdj < -0.25) bucket = 'Reach';
    else if (scoreAdj < 0.65) bucket = 'Target';
    else bucket = 'Safer';

    return {
      ...u,
      courses: safeJsonParse<string[]>(u.courses_json, []),
      accepted_exams: safeJsonParse<string[]>(u.accepted_exams_json, []),
      english_tests: safeJsonParse<string[]>(u.english_tests_json, []),
      is_demo: Boolean(u.is_demo),
      bucket,
      fitNote: notes.length > 0 ? notes.join(' · ') : `Your CGPA ${p.cgpa} vs typical benchmark ~${u.min_cgpa}`,
    };
  };

  const results = unis.map(categorize);
  res.json({
    reach: results.filter((r) => r.bucket === 'Reach'),
    target: results.filter((r) => r.bucket === 'Target'),
    safer: results.filter((r) => r.bucket === 'Safer'),
    disclaimer:
      'Recommendations are heuristic estimates based on your entered profile details and illustrative benchmarks. They are not admission guarantees; always verify official department requirements.',
  });
});

modulesRouter.get('/higher-studies/universities/:id', (req, res) => {
  const id = Number(req.params.id);
  const u = db.prepare('SELECT * FROM universities WHERE id = ?').get(id) as Record<string, any> | undefined;
  if (!u) {
    res.status(404).json({ error: 'University not found.' });
    return;
  }
  const app = db
    .prepare('SELECT * FROM university_applications WHERE user_id = ? AND university_id = ?')
    .get(req.user!.id, id);
  const isSaved = Boolean(
    db.prepare('SELECT 1 FROM saved_opportunities WHERE user_id = ? AND item_type = \'university\' AND item_id = ?').get(req.user!.id, id)
  );

  res.json({
    university: {
      ...u,
      courses: safeJsonParse<string[]>(u.courses_json, []),
      accepted_exams: safeJsonParse<string[]>(u.accepted_exams_json, []),
      english_tests: safeJsonParse<string[]>(u.english_tests_json, []),
      is_demo: Boolean(u.is_demo),
    },
    application: app || { status: 'Not Started', program: '', notes: '', status_source: 'user_updated' },
    isSaved,
  });
});

modulesRouter.put('/higher-studies/universities/:id/application', (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['Not Started', 'Preparing Documents', 'Applied', 'Under Review', 'Accepted', 'Rejected']),
    program: z.string().max(100).optional().default(''),
    notes: z.string().max(1000).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid application status.' });
    return;
  }
  const uni = db.prepare('SELECT name FROM universities WHERE id = ?').get(id) as { name: string } | undefined;
  if (!uni) {
    res.status(404).json({ error: 'University not found.' });
    return;
  }

  db.prepare(
    `INSERT INTO university_applications (user_id, university_id, program, status, status_source, notes, updated_at)
     VALUES (?, ?, ?, ?, 'user_updated', ?, datetime('now'))
     ON CONFLICT(user_id, university_id) DO UPDATE SET
       program = excluded.program,
       status = excluded.status,
       status_source = 'user_updated',
       notes = excluded.notes,
       updated_at = datetime('now')`
  ).run(req.user!.id, id, parsed.data.program, parsed.data.status, parsed.data.notes);

  db.prepare(
    `INSERT INTO notifications (user_id, tab, title, message, severity, link_url)
     VALUES (?, 'higher_studies', ?, ?, 'status', ?)`
  ).run(req.user!.id, `Application updated: ${uni.name}`, `Status set to "${parsed.data.status}" (user-updated).`, `/higher-studies/universities/${id}`);

  res.json({ ok: true, status: parsed.data.status, statusSource: 'user_updated' });
});

modulesRouter.post('/higher-studies/generate-roadmap', (req, res) => {
  const schema = z.object({
    goalTitle: z.string().trim().min(2).max(120),
    dailyMinutes: z.number().int().min(15).max(480).default(60),
    targetPeriodWeeks: z.number().int().min(4).max(52).default(16),
    skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid higher studies roadmap parameters.' });
    return;
  }
  const roadmapId = generatePersonalizedRoadmap({
    userId: req.user!.id,
    type: 'higher_studies',
    refId: null,
    title: parsed.data.goalTitle,
    skillLevel: parsed.data.skillLevel,
    knownSkills: [],
    dailyMinutes: parsed.data.dailyMinutes,
    targetRole: parsed.data.goalTitle,
    targetPeriodWeeks: parsed.data.targetPeriodWeeks,
  });

  res.status(201).json({ roadmapId, message: 'Higher studies roadmap activated in My Progress!' });
});
