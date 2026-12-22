import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const DB_PATH = path.join(DATA_DIR, 'platform.db');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

// Enable WAL mode & foreign keys for reliability and concurrency
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL DEFAULT '',
      mobile TEXT DEFAULT '',
      state TEXT DEFAULT '',
      district TEXT DEFAULT '',
      city TEXT DEFAULT '',
      profile_completed INTEGER NOT NULL DEFAULT 0,
      onboarding_step INTEGER NOT NULL DEFAULT 1,
      points INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS education_details (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      education_level TEXT DEFAULT '',
      current_class_or_course TEXT DEFAULT '',
      school_or_college TEXT DEFAULT '',
      board_or_university TEXT DEFAULT '',
      branch_or_department TEXT DEFAULT '',
      current_year TEXT DEFAULT '',
      previous_marks REAL,
      cgpa REAL,
      study_status TEXT DEFAULT 'pursuing' CHECK(study_status IN ('pursuing', 'final_year', 'completed')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_interests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('area', 'career', 'domain')),
      value TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_student_interests_user ON student_interests(user_id);

    CREATE TABLE IF NOT EXISTS student_skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_name TEXT NOT NULL,
      proficiency TEXT NOT NULL DEFAULT 'intermediate' CHECK(proficiency IN ('beginner', 'intermediate', 'advanced')),
      UNIQUE(user_id, skill_name COLLATE NOCASE)
    );
    CREATE INDEX IF NOT EXISTS idx_student_skills_user ON student_skills(user_id);

    CREATE TABLE IF NOT EXISTS career_paths (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      domain TEXT NOT NULL,
      target_levels_json TEXT NOT NULL DEFAULT '[]',
      branches_json TEXT NOT NULL DEFAULT '[]',
      overview TEXT NOT NULL,
      involves TEXT NOT NULL,
      job_roles_json TEXT NOT NULL DEFAULT '[]',
      tech_skills_json TEXT NOT NULL DEFAULT '[]',
      soft_skills_json TEXT NOT NULL DEFAULT '[]',
      technologies_json TEXT NOT NULL DEFAULT '[]',
      roadmap_template_json TEXT NOT NULL DEFAULT '[]',
      entrance_exams_json TEXT NOT NULL DEFAULT '[]',
      higher_studies_json TEXT NOT NULL DEFAULT '[]',
      future_growth TEXT NOT NULL,
      related_domains_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('career', 'higher_studies')),
      ref_id INTEGER,
      title TEXT NOT NULL,
      skill_level TEXT DEFAULT 'beginner',
      known_skills_json TEXT NOT NULL DEFAULT '[]',
      daily_minutes INTEGER NOT NULL DEFAULT 60,
      target_role TEXT DEFAULT '',
      target_period_weeks INTEGER NOT NULL DEFAULT 12,
      progress_pct INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_roadmaps_user ON roadmaps(user_id);

    CREATE TABLE IF NOT EXISTS roadmap_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      roadmap_id INTEGER NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      stage TEXT NOT NULL CHECK(stage IN ('Beginner', 'Intermediate', 'Advanced')),
      week_number INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      task_type TEXT NOT NULL DEFAULT 'daily' CHECK(task_type IN ('daily', 'weekly', 'milestone')),
      due_date TEXT NOT NULL,
      original_due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed')),
      completed_at TEXT,
      rescheduled_count INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap ON roadmap_tasks(roadmap_id);
    CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_user ON roadmap_tasks(user_id);

    CREATE TABLE IF NOT EXISTS scholarships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      provider TEXT NOT NULL,
      description TEXT NOT NULL,
      amount_display TEXT NOT NULL,
      amount_numeric INTEGER DEFAULT 0,
      payment_schedule TEXT DEFAULT '',
      education_levels_json TEXT NOT NULL DEFAULT '[]',
      branch_requirements_json TEXT NOT NULL DEFAULT '[]',
      scholarship_types_json TEXT NOT NULL DEFAULT '[]',
      scope TEXT NOT NULL DEFAULT 'National' CHECK(scope IN ('National', 'State')),
      state TEXT DEFAULT '',
      min_marks REAL,
      min_cgpa REAL,
      income_limit INTEGER,
      requires_category INTEGER NOT NULL DEFAULT 0,
      eligible_categories_json TEXT NOT NULL DEFAULT '[]',
      required_documents_json TEXT NOT NULL DEFAULT '[]',
      entrance_exam_required INTEGER NOT NULL DEFAULT 0,
      entrance_exam_details TEXT DEFAULT '',
      prep_resources_json TEXT NOT NULL DEFAULT '[]',
      open_date TEXT DEFAULT '',
      deadline TEXT DEFAULT '',
      application_status TEXT NOT NULL DEFAULT 'Open' CHECK(application_status IN ('Open', 'Upcoming', 'Closed')),
      official_url TEXT NOT NULL,
      official_source TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending Verification' CHECK(verification_status IN ('Verified', 'Pending Verification', 'Unverified', 'Expired')),
      last_verified_date TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS scholarship_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scholarship_id INTEGER NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Not Applied' CHECK(status IN ('Not Applied', 'Applied', 'Under Review', 'Approved', 'Rejected', 'Payment Pending', 'Amount Received')),
      status_source TEXT NOT NULL DEFAULT 'user_updated' CHECK(status_source IN ('user_updated', 'official_confirmed')),
      notes TEXT DEFAULT '',
      checked_eligibility TEXT DEFAULT '',
      extra_eligibility_json TEXT NOT NULL DEFAULT '{}',
      document_checklist_json TEXT NOT NULL DEFAULT '{}',
      reminder_enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, scholarship_id)
    );

    CREATE TABLE IF NOT EXISTS scholarship_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scholarship_id INTEGER NOT NULL REFERENCES scholarships(id) ON DELETE CASCADE,
      doc_name TEXT NOT NULL,
      file_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      mime_type TEXT NOT NULL,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS government_exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      category TEXT NOT NULL,
      conducting_authority TEXT NOT NULL,
      purpose TEXT NOT NULL,
      career_opportunities_json TEXT NOT NULL DEFAULT '[]',
      qualification_summary TEXT NOT NULL,
      education_levels_json TEXT NOT NULL DEFAULT '[]',
      branch_requirements_json TEXT NOT NULL DEFAULT '[]',
      study_status_allowed_json TEXT NOT NULL DEFAULT '["completed"]',
      age_limit TEXT NOT NULL,
      category_conditions TEXT DEFAULT '',
      exam_pattern TEXT NOT NULL,
      syllabus_json TEXT NOT NULL DEFAULT '[]',
      application_fee TEXT DEFAULT '',
      notification_date TEXT DEFAULT '',
      start_date TEXT DEFAULT '',
      end_date TEXT DEFAULT '',
      exam_date TEXT DEFAULT '',
      official_url TEXT NOT NULL,
      prev_papers_json TEXT NOT NULL DEFAULT '[]',
      prep_resources_json TEXT NOT NULL DEFAULT '[]',
      official_source TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending Verification' CHECK(verification_status IN ('Verified', 'Pending Verification', 'Unverified', 'Expired')),
      last_verified_date TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS internships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_name TEXT NOT NULL,
      role TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      domain TEXT NOT NULL,
      description TEXT NOT NULL,
      required_skills_json TEXT NOT NULL DEFAULT '[]',
      stipend_display TEXT NOT NULL,
      is_paid INTEGER NOT NULL DEFAULT 1,
      work_mode TEXT NOT NULL CHECK(work_mode IN ('Remote', 'Hybrid', 'On-site')),
      location TEXT NOT NULL,
      duration TEXT NOT NULL,
      deadline TEXT NOT NULL,
      education_levels_json TEXT NOT NULL DEFAULT '[]',
      official_url TEXT NOT NULL,
      official_source TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending Verification' CHECK(verification_status IN ('Verified', 'Pending Verification', 'Unverified', 'Expired')),
      last_verified_date TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_name TEXT NOT NULL,
      role TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      domain TEXT NOT NULL,
      description TEXT NOT NULL,
      required_skills_json TEXT NOT NULL DEFAULT '[]',
      salary_display TEXT NOT NULL,
      salary_min INTEGER DEFAULT 0,
      salary_max INTEGER DEFAULT 0,
      job_type TEXT NOT NULL DEFAULT 'Full-time' CHECK(job_type IN ('Full-time', 'Part-time')),
      work_mode TEXT NOT NULL CHECK(work_mode IN ('Remote', 'Hybrid', 'On-site')),
      location TEXT NOT NULL,
      experience_level TEXT NOT NULL DEFAULT 'Fresher',
      qualification TEXT NOT NULL,
      deadline TEXT NOT NULL,
      education_levels_json TEXT NOT NULL DEFAULT '[]',
      official_url TEXT NOT NULL,
      official_source TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending Verification' CHECK(verification_status IN ('Verified', 'Pending Verification', 'Unverified', 'Expired')),
      last_verified_date TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS opportunity_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_type TEXT NOT NULL CHECK(item_type IN ('internship', 'job')),
      item_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Applied' CHECK(status IN ('Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected')),
      status_source TEXT NOT NULL DEFAULT 'user_updated' CHECK(status_source IN ('user_updated', 'official_confirmed')),
      notes TEXT DEFAULT '',
      reminder_enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, item_type, item_id)
    );

    CREATE TABLE IF NOT EXISTS entrance_exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      scope TEXT NOT NULL CHECK(scope IN ('India', 'Abroad')),
      purpose TEXT NOT NULL,
      admission_relevance TEXT NOT NULL,
      typical_programs_json TEXT NOT NULL DEFAULT '[]',
      exam_pattern TEXT NOT NULL,
      note TEXT DEFAULT '',
      official_url TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending Verification' CHECK(verification_status IN ('Verified', 'Pending Verification', 'Unverified', 'Expired')),
      last_verified_date TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS universities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      region TEXT NOT NULL CHECK(region IN ('India', 'Abroad')),
      institution_type TEXT NOT NULL,
      courses_json TEXT NOT NULL DEFAULT '[]',
      min_cgpa REAL NOT NULL DEFAULT 7.0,
      accepted_exams_json TEXT NOT NULL DEFAULT '[]',
      english_tests_json TEXT NOT NULL DEFAULT '[]',
      min_ielts REAL,
      min_gre INTEGER,
      tuition_display TEXT NOT NULL,
      tuition_usd_approx INTEGER DEFAULT 0,
      living_expenses_display TEXT NOT NULL,
      scholarships_summary TEXT DEFAULT '',
      admission_requirements TEXT NOT NULL,
      deadline TEXT DEFAULT '',
      official_url TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending Verification' CHECK(verification_status IN ('Verified', 'Pending Verification', 'Unverified', 'Expired')),
      last_verified_date TEXT DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS university_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      university_id INTEGER NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
      program TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Not Started' CHECK(status IN ('Not Started', 'Preparing Documents', 'Applied', 'Under Review', 'Accepted', 'Rejected')),
      status_source TEXT NOT NULL DEFAULT 'user_updated' CHECK(status_source IN ('user_updated', 'official_confirmed')),
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, university_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tab TEXT NOT NULL CHECK(tab IN ('scholarships', 'government_exams', 'internships', 'jobs', 'entrance_exams', 'higher_studies')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info' CHECK(severity IN ('info', 'deadline', 'update', 'status')),
      link_url TEXT DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, tab);

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      scholarships INTEGER NOT NULL DEFAULT 1,
      government_exams INTEGER NOT NULL DEFAULT 1,
      internships INTEGER NOT NULL DEFAULT 1,
      jobs INTEGER NOT NULL DEFAULT 1,
      entrance_exams INTEGER NOT NULL DEFAULT 1,
      higher_studies INTEGER NOT NULL DEFAULT 1,
      deadline_reminders INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS saved_opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_type TEXT NOT NULL CHECK(item_type IN ('scholarship', 'gov_exam', 'internship', 'job', 'university', 'career_path')),
      item_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, item_type, item_id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      item_title TEXT NOT NULL,
      reason TEXT NOT NULL,
      details TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'reviewed', 'resolved', 'dismissed')),
      admin_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS verification_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      official_source_url TEXT DEFAULT '',
      note TEXT DEFAULT '',
      verified_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      badge_key TEXT NOT NULL,
      badge_title TEXT NOT NULL,
      earned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, badge_key)
    );
  `);
}

export function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}
