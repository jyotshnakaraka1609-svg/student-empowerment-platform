import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  const modules = [
    { icon: Compass, title: 'Career Paths', desc: 'Explore 6 major domains with structured roles, skills, entrance exams, and personalized learning roadmaps.' },
    { icon: Award, title: 'Scholarships', desc: 'Discover government, private, and corporate scholarships in one listing with conditional eligibility checks.' },
    { icon: Landmark, title: 'Government Exams', desc: 'RRB, APPSC, UPSC, SSC, Banking, and technical PSU pathways matched to your qualification status.' },
    { icon: Briefcase, title: 'Internships', desc: 'Separate internship listings with exact skill-match calculations, paid/unpaid labels, and tracker.' },
    { icon: Building2, title: 'Jobs', desc: 'Dedicated job discovery across government, private, and startup roles with transparent verification tags.' },
    { icon: GraduationCap, title: 'Entrance Exams & Higher Studies', desc: 'Plan postgraduate degrees in India and abroad with Reach, Target, and Safer university estimates.' },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#263238]">
      {/* Header */}
      <header className="border-b border-[#E3E8EF] bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#203A5F] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#203A5F] leading-tight">Student Empowerment Platform</div>
              <div className="text-[11px] text-[#687385] leading-tight">Free Opportunity & Career Guidance</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to="/dashboard" className="sep-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="sep-btn-outline px-4 py-2 text-sm">
                  Log In
                </Link>
                <Link to="/signup" className="sep-btn-primary px-4 py-2 text-sm">
                  Create Free Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-white border-b border-[#E3E8EF]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCE8F5] px-3 py-1 text-xs font-medium text-[#203A5F]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Free · Student-Centric · Transparent Sources
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#203A5F] leading-tight">
              Every verified educational and career opportunity, organized for your background.
            </h1>
            <p className="mt-4 text-base text-[#687385] leading-relaxed">
              Stop missing scholarships, government exams, internships, jobs, and higher studies deadlines scattered across dozens of websites. Build one profile, discover relevant pathways, generate a personalized roadmap, and track every application in one calm, reliable workspace.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to={user ? '/dashboard' : '/signup'} className="sep-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm">
                Get Started Free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="sep-btn-outline px-5 py-2.5 text-sm">
                Try Demo Student Account
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#687385]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#4F8A87] shrink-0" />
                No sensitive personal data required at signup
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#4F8A87] shrink-0" />
                Official source links & Demo Data transparency
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#4F8A87] shrink-0" />
                Not a course-selling LMS — pure guidance & tracking
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modules Grid */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-[#203A5F]">Everything connected in one platform</h2>
          <p className="mt-1 text-sm text-[#687385]">
            Your dashboard dynamically adapts to whether you are in school, pursuing a diploma, B.Tech, undergraduate degree, or postgraduate program.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="sep-card p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCE8F5] text-[#203A5F] mb-3">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-[#263238]">{title}</h3>
              <p className="mt-1.5 text-sm text-[#687385] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Connected Workflow */}
      <section className="border-y border-[#E3E8EF] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-lg font-semibold text-[#203A5F] mb-6 flex items-center gap-2">
            <Target className="h-5 w-5 text-[#4F8A87]" />
            How your journey connects
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: '01', title: 'Build Profile', text: 'Share your education level, branch, marks/CGPA, skills, and career interests.' },
              { step: '02', title: 'Discover Opportunities', text: 'See relevant scholarships, exams, internships, jobs, and universities with clear reasons.' },
              { step: '03', title: 'Check Fit & Generate Roadmap', text: 'Run exact skill-match checks, scholarship eligibility checks, and build a custom roadmap.' },
              { step: '04', title: 'Track Applications & Progress', text: 'Manage daily tasks, reschedule missed goals calmly, and track every user-updated application.' },
            ].map((s) => (
              <div key={s.step} className="rounded-xl border border-[#E3E8EF] bg-[#F7F9FC] p-4">
                <div className="text-xs font-semibold text-[#4F8A87]">STEP {s.step}</div>
                <div className="mt-1 text-sm font-semibold text-[#203A5F]">{s.title}</div>
                <p className="mt-1 text-xs text-[#687385] leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Data Transparency */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="sep-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="max-w-2xl">
            <h3 className="text-base font-semibold text-[#203A5F]">Our commitment to data accuracy & trust</h3>
            <p className="mt-1.5 text-sm text-[#687385] leading-relaxed">
              Every listing carries a verification status (<em>Verified</em>, <em>Pending Verification</em>, <em>Unverified</em>, or <em>Expired</em>), links to an official portal, and clearly tags illustrative sample records as <strong>Demo Data</strong>. Student-updated application statuses are never falsely displayed as officially confirmed.
            </p>
          </div>
          <Link to="/signup" className="sep-btn-secondary px-5 py-2.5 text-sm shrink-0 text-center">
            Join Free Now
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#E3E8EF] bg-white py-6 text-center text-xs text-[#687385]">
        Student Empowerment Platform · Free Student Opportunity & Career Guidance Portal · Always verify official deadlines on provider websites.
      </footer>
    </div>
  );
}
