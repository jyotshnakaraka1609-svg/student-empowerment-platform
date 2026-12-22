import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAdmin } from '../auth.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

adminRouter.get('/overview', (_req, res) => {
  const counts = {
    users: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c,
    scholarships: (db.prepare('SELECT COUNT(*) as c FROM scholarships').get() as { c: number }).c,
    governmentExams: (db.prepare('SELECT COUNT(*) as c FROM government_exams').get() as { c: number }).c,
    internships: (db.prepare('SELECT COUNT(*) as c FROM internships').get() as { c: number }).c,
    jobs: (db.prepare('SELECT COUNT(*) as c FROM jobs').get() as { c: number }).c,
    universities: (db.prepare('SELECT COUNT(*) as c FROM universities').get() as { c: number }).c,
    openReports: (db.prepare('SELECT COUNT(*) as c FROM reports WHERE status = \'open\'').get() as { c: number }).c,
  };
  const recentVerifications = db
    .prepare(
      `SELECT v.*, u.email as admin_email
       FROM verification_records v
       JOIN users u ON u.id = v.admin_user_id
       ORDER BY v.verified_at DESC LIMIT 20`
    )
    .all();

  res.json({ counts, recentVerifications });
});

adminRouter.get('/items/:type', (req, res) => {
  const type = req.params.type;
  const tableMap: Record<string, string> = {
    scholarships: 'scholarships',
    government_exams: 'government_exams',
    internships: 'internships',
    jobs: 'jobs',
    universities: 'universities',
  };
  const table = tableMap[type];
  if (!table) {
    res.status(400).json({ error: 'Unknown entity type.' });
    return;
  }
  const items = db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all();
  res.json({ items });
});

adminRouter.post('/scholarships', (req, res) => {
  const schema = z.object({
    title: z.string().min(3),
    provider: z.string().min(2),
    description: z.string().min(5),
    amount_display: z.string().min(1),
    scope: z.enum(['National', 'State']).default('National'),
    state: z.string().optional().default(''),
    scholarship_types: z.array(z.string()).default(['Government']),
    education_levels: z.array(z.string()).default(['All']),
    deadline: z.string().optional().default(''),
    application_status: z.enum(['Open', 'Upcoming', 'Closed']).default('Open'),
    official_url: z.string().url(),
    official_source: z.string().min(2),
    verification_status: z.enum(['Verified', 'Pending Verification', 'Unverified', 'Expired']).default('Pending Verification'),
    is_demo: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid scholarship fields.' });
    return;
  }
  const d = parsed.data;
  const today = new Date().toISOString().slice(0, 10);
  const info = db
    .prepare(
      `INSERT INTO scholarships (
        title, provider, description, amount_display, education_levels_json, scholarship_types_json,
        scope, state, deadline, application_status, official_url, official_source,
        verification_status, last_verified_date, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.title, d.provider, d.description, d.amount_display,
      JSON.stringify(d.education_levels), JSON.stringify(d.scholarship_types),
      d.scope, d.state, d.deadline, d.application_status, d.official_url, d.official_source,
      d.verification_status, d.verification_status === 'Verified' ? today : '', d.is_demo ? 1 : 0
    );
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

adminRouter.post('/internships', (req, res) => {
  const schema = z.object({
    company_name: z.string().min(2),
    role: z.string().min(2),
    subcategory: z.string().default('Private Company Internships'),
    domain: z.string().default('Software Development'),
    description: z.string().min(5),
    required_skills: z.array(z.string()).default([]),
    stipend_display: z.string().min(1),
    is_paid: z.boolean().default(true),
    work_mode: z.enum(['Remote', 'Hybrid', 'On-site']).default('Remote'),
    location: z.string().default('Remote'),
    duration: z.string().default('3 Months'),
    deadline: z.string().min(4),
    official_url: z.string().url(),
    official_source: z.string().min(2),
    verification_status: z.enum(['Verified', 'Pending Verification', 'Unverified', 'Expired']).default('Pending Verification'),
    is_demo: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid internship fields.' });
    return;
  }
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO internships (
        company_name, role, subcategory, domain, description, required_skills_json,
        stipend_display, is_paid, work_mode, location, duration, deadline,
        official_url, official_source, verification_status, last_verified_date, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.company_name, d.role, d.subcategory, d.domain, d.description, JSON.stringify(d.required_skills),
      d.stipend_display, d.is_paid ? 1 : 0, d.work_mode, d.location, d.duration, d.deadline,
      d.official_url, d.official_source, d.verification_status,
      d.verification_status === 'Verified' ? new Date().toISOString().slice(0, 10) : '', d.is_demo ? 1 : 0
    );
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

adminRouter.post('/jobs', (req, res) => {
  const schema = z.object({
    company_name: z.string().min(2),
    role: z.string().min(2),
    subcategory: z.string().default('Private Company Jobs'),
    domain: z.string().default('Software Development'),
    description: z.string().min(5),
    required_skills: z.array(z.string()).default([]),
    salary_display: z.string().min(1),
    job_type: z.enum(['Full-time', 'Part-time']).default('Full-time'),
    work_mode: z.enum(['Remote', 'Hybrid', 'On-site']).default('Hybrid'),
    location: z.string().default('Bengaluru'),
    experience_level: z.string().default('Fresher'),
    qualification: z.string().default('Graduate'),
    deadline: z.string().min(4),
    official_url: z.string().url(),
    official_source: z.string().min(2),
    verification_status: z.enum(['Verified', 'Pending Verification', 'Unverified', 'Expired']).default('Pending Verification'),
    is_demo: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid job fields.' });
    return;
  }
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO jobs (
        company_name, role, subcategory, domain, description, required_skills_json,
        salary_display, job_type, work_mode, location, experience_level, qualification, deadline,
        official_url, official_source, verification_status, last_verified_date, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.company_name, d.role, d.subcategory, d.domain, d.description, JSON.stringify(d.required_skills),
      d.salary_display, d.job_type, d.work_mode, d.location, d.experience_level, d.qualification, d.deadline,
      d.official_url, d.official_source, d.verification_status,
      d.verification_status === 'Verified' ? new Date().toISOString().slice(0, 10) : '', d.is_demo ? 1 : 0
    );
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

// Verify / update verification status of any opportunity (Admin ONLY)
adminRouter.post('/verify', (req, res) => {
  const schema = z.object({
    itemType: z.enum(['scholarships', 'government_exams', 'internships', 'jobs', 'universities']),
    itemId: z.number().int().positive(),
    verificationStatus: z.enum(['Verified', 'Pending Verification', 'Unverified', 'Expired']),
    officialSourceUrl: z.string().optional().default(''),
    note: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid verification update.' });
    return;
  }
  const d = parsed.data;
  const existing = db.prepare(`SELECT verification_status, official_url FROM ${d.itemType} WHERE id = ?`).get(d.itemId) as
    | { verification_status: string; official_url: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Record not found.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  db.prepare(`UPDATE ${d.itemType} SET verification_status = ?, last_verified_date = ? WHERE id = ?`).run(
    d.verificationStatus,
    today,
    d.itemId
  );

  db.prepare(
    `INSERT INTO verification_records (admin_user_id, item_type, item_id, previous_status, new_status, official_source_url, note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    req.user!.id,
    d.itemType,
    d.itemId,
    existing.verification_status,
    d.verificationStatus,
    d.officialSourceUrl || existing.official_url,
    d.note
  );

  res.json({ ok: true, verification_status: d.verificationStatus, last_verified_date: today });
});

adminRouter.delete('/items/:type/:id', (req, res) => {
  const tableMap: Record<string, string> = {
    scholarships: 'scholarships',
    government_exams: 'government_exams',
    internships: 'internships',
    jobs: 'jobs',
    universities: 'universities',
  };
  const table = tableMap[req.params.type];
  if (!table) {
    res.status(400).json({ error: 'Invalid entity type.' });
    return;
  }
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

adminRouter.get('/reports', (_req, res) => {
  const reports = db
    .prepare(
      `SELECT r.*, u.email as reporter_email
       FROM reports r
       JOIN users u ON u.id = r.user_id
       ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END, r.created_at DESC`
    )
    .all();
  res.json({ reports });
});

adminRouter.put('/reports/:id', (req, res) => {
  const schema = z.object({
    status: z.enum(['open', 'reviewed', 'resolved', 'dismissed']),
    adminNotes: z.string().max(1000).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid report status.' });
    return;
  }
  const resolvedAt = parsed.data.status === 'resolved' || parsed.data.status === 'dismissed' ? new Date().toISOString() : null;
  db.prepare('UPDATE reports SET status = ?, admin_notes = ?, resolved_at = ? WHERE id = ?').run(
    parsed.data.status,
    parsed.data.adminNotes,
    resolvedAt,
    Number(req.params.id)
  );
  res.json({ ok: true });
});
