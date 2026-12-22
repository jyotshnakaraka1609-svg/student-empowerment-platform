import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';
import {
  awardBadge,
  recomputeRoadmapProgress,
  recordActivityAndPoints,
} from '../helpers.js';

export const progressRouter = Router();
progressRouter.use(requireAuth);

// Notifications
progressRouter.get('/notifications', (req, res) => {
  const userId = req.user!.id;
  const tab = String(req.query.tab || '').trim();
  let rows: any[];
  if (tab && tab !== 'all') {
    rows = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? AND tab = ? ORDER BY created_at DESC, id DESC LIMIT 100')
      .all(userId, tab);
  } else {
    rows = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100')
      .all(userId);
  }
  const unreadCounts = db
    .prepare('SELECT tab, COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0 GROUP BY tab')
    .all(userId) as { tab: string; cnt: number }[];
  const countMap: Record<string, number> = {};
  let totalUnread = 0;
  for (const r of unreadCounts) {
    countMap[r.tab] = r.cnt;
    totalUnread += r.cnt;
  }
  const prefs = db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(userId);

  res.json({ notifications: rows, unreadByTab: countMap, totalUnread, preferences: prefs });
});

progressRouter.post('/notifications/:id/read', (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.user!.id
  );
  res.json({ ok: true });
});

progressRouter.post('/notifications/read-all', (req, res) => {
  const tab = req.body?.tab;
  if (tab && tab !== 'all') {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND tab = ?').run(req.user!.id, String(tab));
  } else {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
  }
  res.json({ ok: true });
});

progressRouter.put('/notifications/preferences', (req, res) => {
  const schema = z.object({
    scholarships: z.boolean().optional(),
    government_exams: z.boolean().optional(),
    internships: z.boolean().optional(),
    jobs: z.boolean().optional(),
    entrance_exams: z.boolean().optional(),
    higher_studies: z.boolean().optional(),
    deadline_reminders: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid preferences.' });
    return;
  }
  const cur = (db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(req.user!.id) || {}) as Record<string, number>;
  const d = parsed.data;
  const b = (val: boolean | undefined, fallback: number | undefined) => (val === undefined ? fallback ?? 1 : val ? 1 : 0);
  db.prepare(
    `INSERT INTO notification_preferences (
      user_id, scholarships, government_exams, internships, jobs, entrance_exams, higher_studies, deadline_reminders
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      scholarships = excluded.scholarships,
      government_exams = excluded.government_exams,
      internships = excluded.internships,
      jobs = excluded.jobs,
      entrance_exams = excluded.entrance_exams,
      higher_studies = excluded.higher_studies,
      deadline_reminders = excluded.deadline_reminders`
  ).run(
    req.user!.id,
    b(d.scholarships, cur.scholarships),
    b(d.government_exams, cur.government_exams),
    b(d.internships, cur.internships),
    b(d.jobs, cur.jobs),
    b(d.entrance_exams, cur.entrance_exams),
    b(d.higher_studies, cur.higher_studies),
    b(d.deadline_reminders, cur.deadline_reminders)
  );
  res.json({ preferences: db.prepare('SELECT * FROM notification_preferences WHERE user_id = ?').get(req.user!.id) });
});

// My Progress / Roadmaps
progressRouter.get('/roadmaps', (req, res) => {
  const userId = req.user!.id;
  const roadmaps = db
    .prepare('SELECT * FROM roadmaps WHERE user_id = ? AND is_active = 1 ORDER BY id DESC')
    .all(userId) as Record<string, any>[];

  const profile = db
    .prepare('SELECT points, streak_days, last_active_date FROM student_profiles WHERE user_id = ?')
    .get(userId) as { points: number; streak_days: number; last_active_date: string | null };

  const badges = db
    .prepare('SELECT badge_key, badge_title, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC')
    .all(userId);

  const selectedId = Number(req.query.roadmapId) || (roadmaps[0]?.id ?? 0);
  let activeRoadmap: Record<string, any> | null = null;
  let tasks: Record<string, any>[] = [];

  if (selectedId) {
    activeRoadmap = roadmaps.find((r) => r.id === selectedId) || roadmaps[0] || null;
    if (activeRoadmap) {
      tasks = db
        .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? AND user_id = ? ORDER BY due_date ASC, id ASC')
        .all(activeRoadmap.id, userId) as Record<string, any>[];
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const dailyTasks = tasks.filter((t) => t.due_date === today || t.task_type === 'daily');
  const dailyCompleted = dailyTasks.filter((t) => t.status === 'completed').length;
  const missedTasks = tasks.filter((t) => t.status === 'pending' && t.due_date < today);

  // Upcoming scholarship/exam deadlines alongside roadmap targets
  const scholarshipDeadlines = db
    .prepare(
      `SELECT s.id, s.title, s.deadline FROM scholarship_applications sa
       JOIN scholarships s ON s.id = sa.scholarship_id
       WHERE sa.user_id = ? AND s.deadline != '' ORDER BY s.deadline ASC LIMIT 5`
    )
    .all(userId);

  res.json({
    hasActiveRoadmap: roadmaps.length > 0,
    roadmaps,
    activeRoadmap,
    tasks,
    stats: {
      points: profile?.points || 0,
      streakDays: profile?.streak_days || 0,
      dailyTotal: dailyTasks.length,
      dailyCompleted,
      dailyPct: dailyTasks.length === 0 ? 0 : Math.round((dailyCompleted / dailyTasks.length) * 100),
      totalTasks: tasks.length,
      completedTasks: tasks.filter((t) => t.status === 'completed').length,
      missedCount: missedTasks.length,
    },
    missedTasks,
    badges,
    scholarshipDeadlines,
  });
});

progressRouter.post('/tasks/:taskId/toggle', (req, res) => {
  const userId = req.user!.id;
  const taskId = Number(req.params.taskId);
  const task = db
    .prepare('SELECT * FROM roadmap_tasks WHERE id = ? AND user_id = ?')
    .get(taskId, userId) as Record<string, any> | undefined;

  if (!task) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  const isCompleting = task.status !== 'completed';
  db.prepare(
    `UPDATE roadmap_tasks SET status = ?, completed_at = ? WHERE id = ? AND user_id = ?`
  ).run(isCompleting ? 'completed' : 'pending', isCompleting ? new Date().toISOString() : null, taskId, userId);

  const pts = task.task_type === 'milestone' ? 25 : 10;
  recordActivityAndPoints(userId, isCompleting ? pts : -pts);

  const progress = recomputeRoadmapProgress(task.roadmap_id);
  if (progress.pct === 100 && progress.total > 0) {
    awardBadge(userId, 'roadmap_complete', 'Roadmap Finisher');
  } else if (progress.pct >= 50) {
    awardBadge(userId, 'halfway_hero', 'Halfway Milestone');
  }

  res.json({ ok: true, status: isCompleting ? 'completed' : 'pending', progress });
});

progressRouter.post('/tasks/:taskId/reschedule', (req, res) => {
  const schema = z.object({
    newDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please select a valid date (YYYY-MM-DD).'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid date.' });
    return;
  }
  const userId = req.user!.id;
  const taskId = Number(req.params.taskId);
  const task = db
    .prepare('SELECT * FROM roadmap_tasks WHERE id = ? AND user_id = ?')
    .get(taskId, userId) as Record<string, any> | undefined;

  if (!task) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  db.prepare(
    `UPDATE roadmap_tasks SET due_date = ?, rescheduled_count = rescheduled_count + 1 WHERE id = ? AND user_id = ?`
  ).run(parsed.data.newDueDate, taskId, userId);

  // Gentle notification confirming reschedule
  db.prepare(
    `INSERT INTO notifications (user_id, tab, title, message, severity, link_url)
     VALUES (?, 'internships', ?, ?, 'info', '/progress')`
  ).run(
    userId,
    'Task rescheduled',
    `"${task.title}" has been moved to ${parsed.data.newDueDate}. Take it one step at a time!`
  );

  res.json({ ok: true, due_date: parsed.data.newDueDate });
});

progressRouter.delete('/roadmaps/:roadmapId', (req, res) => {
  db.prepare('DELETE FROM roadmaps WHERE id = ? AND user_id = ?').run(
    Number(req.params.roadmapId),
    req.user!.id
  );
  res.json({ ok: true });
});
