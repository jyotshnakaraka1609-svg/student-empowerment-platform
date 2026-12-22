export interface AuthUser {
  id: number;
  email: string;
  role: 'student' | 'admin';
}

export interface StudentContextData {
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

export interface SkillMatchResult {
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
  totalRequired: number;
  totalMatched: number;
}

export type VerificationStatus = 'Verified' | 'Pending Verification' | 'Unverified' | 'Expired';
