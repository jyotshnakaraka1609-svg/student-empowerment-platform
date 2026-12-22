# Student Empowerment Platform

A free, centralized, responsive full-stack web application for student opportunity discovery, career guidance, eligibility checking, personalized roadmaps, and application tracking.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, `lucide-react`
- **Backend**: Express 5, TypeScript, Zod validation
- **Database**: SQLite via Node.js 24 built-in `node:sqlite` (`data/platform.db`, 26 normalized relational tables, WAL mode, foreign keys enabled). A PostgreSQL/Supabase migration reference is included at `db/supabase-schema.sql`.
- **Authentication**: `crypto.scryptSync` salted password hashing + DB-backed session tokens in `HttpOnly; SameSite=Lax` cookies + RBAC (`student` / `admin`).

## Quick Start

```bash
npm install
npm run dev
```
- Web UI (dev): `http://localhost:5173`
- API Server (dev): `http://localhost:3000`

### Production Build & Run
```bash
npm run build
npm start
```
Serves both the compiled REST API and React SPA from `http://localhost:3000` (or `process.env.PORT` on Render, bound to `0.0.0.0`).

## Demo Evaluation Accounts
- **Demo Student**: `student@demo.edu` / `Student@123` (B.Tech CSE 3rd Year, CGPA 8.4, skills: Python, SQL, HTML, CSS, JavaScript)
- **Demo Admin**: `admin@platform.edu` / `Admin@123` (Full Admin & Verification Console access)

## Data Accuracy & Integration Notes
- All seeded sample records are explicitly labeled **Demo Data** (`is_demo = 1`) and link to official portals where applicable.
- Application tracking statuses are strictly labeled **User-updated** and are never automatically marked Approved or Paid without an official API integration.
- **External integrations needed for production deployment**:
  1. SMTP / transactional email provider for password reset emails & deadline email reminders (currently local reset token flow is demonstrated).
  2. Official scholarship/exam/job feeds (if licensed) to replace admin-managed entries with live verified sync.
  3. Object storage (e.g., Supabase Storage / S3) for encrypted binary document uploads (currently stores secure checklist metadata records locally).
