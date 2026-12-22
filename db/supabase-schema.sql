-- Supabase / PostgreSQL Migration Reference Schema
-- Mirror of the active SQLite schema used in local runtime (server/db.ts).
-- Enable Row Level Security (RLS) on all user-scoped tables when deploying to Supabase.

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE student_profiles (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  mobile TEXT DEFAULT '',
  state TEXT DEFAULT '',
  district TEXT DEFAULT '',
  city TEXT DEFAULT '',
  profile_completed BOOLEAN NOT NULL DEFAULT false,
  onboarding_step INT NOT NULL DEFAULT 1,
  points INT NOT NULL DEFAULT 0,
  streak_days INT NOT NULL DEFAULT 0,
  last_active_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE education_details (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  education_level TEXT DEFAULT '',
  current_class_or_course TEXT DEFAULT '',
  school_or_college TEXT DEFAULT '',
  board_or_university TEXT DEFAULT '',
  branch_or_department TEXT DEFAULT '',
  current_year TEXT DEFAULT '',
  previous_marks NUMERIC(5,2),
  cgpa NUMERIC(4,2),
  study_status TEXT DEFAULT 'pursuing' CHECK (study_status IN ('pursuing', 'final_year', 'completed')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- See server/db.ts for full normalized column definitions across all 26 tables:
-- student_interests, student_skills, career_paths, roadmaps, roadmap_tasks,
-- scholarships, scholarship_applications, scholarship_documents, government_exams,
-- internships, jobs, opportunity_applications, entrance_exams, universities,
-- university_applications, notifications, notification_preferences,
-- saved_opportunities, reports, verification_records, user_badges.
