import type {
  ApplicationStatus,
  EducationCategory,
  OpportunityItem,
  OpportunityTracking,
  ProjectItem,
  RequiredCareerSkill,
  RoadmapMilestone,
  RoadmapPhaseNumber,
  SkillProficiency,
  StudentProfile,
  StudentSkill,
  WeeklyActionPlan,
} from '../types/career';

export const PHASE_TITLES: Record<RoadmapPhaseNumber, string> = {
  1: 'PHASE 1: Foundation',
  2: 'PHASE 2: Core Skill Development',
  3: 'PHASE 3: Practical Learning',
  4: 'PHASE 4: Projects and Portfolio',
  5: 'PHASE 5: Career Preparation',
};

const PROFICIENCY_RANK: Record<SkillProficiency, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export interface RoadmapProgressStats {
  total: number;
  completed: number;
  percentage: number;
  byPhase: Array<{
    phase: RoadmapPhaseNumber;
    label: string;
    total: number;
    completed: number;
    percentage: number;
  }>;
  upcomingMilestones: RoadmapMilestone[];
}

export function calculateRoadmapProgress(
  milestones: RoadmapMilestone[]
): RoadmapProgressStats {
  const total = milestones.length;
  const completed = milestones.filter((m) => m.completed).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  const phases: RoadmapPhaseNumber[] = [1, 2, 3, 4, 5];
  const byPhase = phases.map((phase) => {
    const items = milestones.filter((m) => m.phase === phase);
    const done = items.filter((m) => m.completed).length;
    return {
      phase,
      label: PHASE_TITLES[phase],
      total: items.length,
      completed: done,
      percentage: items.length === 0 ? 0 : Math.round((done / items.length) * 100),
    };
  });

  const priorityOrder: Record<RoadmapMilestone['priority'], number> = {
    High: 0,
    Medium: 1,
    Low: 2,
  };

  const upcomingMilestones = milestones
    .filter((m) => !m.completed)
    .slice()
    .sort((a, b) => {
      if (a.phase !== b.phase) return a.phase - b.phase;
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

  return { total, completed, percentage, byPhase, upcomingMilestones };
}

export function normalizeSkillName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9+#.\s]/g, '').replace(/\s+/g, ' ');
}

function skillsMatch(studentSkillName: string, requiredSkillName: string): boolean {
  const a = normalizeSkillName(studentSkillName);
  const b = normalizeSkillName(requiredSkillName);
  if (!a || !b) return false;
  if (a === b) return true;
  // Handle clear subset matches like "Java basics" matching "Java" or "Basic programming"
  if (a.length >= 3 && b.length >= 3) {
    const aTokens = a.split(' ');
    const bTokens = b.split(' ');
    if (aTokens.includes(b) || bTokens.includes(a)) return true;
    // Direct multi-word phrase containment for concise terms
    if ((a.includes(b) || b.includes(a)) && Math.min(a.length, b.length) >= 4) {
      return true;
    }
  }
  return false;
}

export interface SkillGapComparisonItem {
  required: RequiredCareerSkill;
  matchedStudentSkill: StudentSkill | null;
  status: 'possessed' | 'needs_improvement' | 'missing';
}

export interface SkillGapSummary {
  possessed: SkillGapComparisonItem[];
  needsImprovement: SkillGapComparisonItem[];
  missing: SkillGapComparisonItem[];
  totalRequired: number;
  coveragePercentage: number;
}

export function computeSkillGapSummary(
  studentSkills: StudentSkill[],
  requiredSkills: RequiredCareerSkill[]
): SkillGapSummary {
  const possessed: SkillGapComparisonItem[] = [];
  const needsImprovement: SkillGapComparisonItem[] = [];
  const missing: SkillGapComparisonItem[] = [];

  for (const req of requiredSkills) {
    const matches = studentSkills.filter((s) => skillsMatch(s.name, req.name));
    if (matches.length === 0) {
      missing.push({ required: req, matchedStudentSkill: null, status: 'missing' });
      continue;
    }

    // Pick highest proficiency among matches
    const best = matches.slice().sort((a, b) => {
      const rankDiff = PROFICIENCY_RANK[b.proficiency] - PROFICIENCY_RANK[a.proficiency];
      if (rankDiff !== 0) return rankDiff;
      return (b.completed ? 1 : 0) - (a.completed ? 1 : 0);
    })[0];

    const meetsTarget =
      best.completed === true ||
      PROFICIENCY_RANK[best.proficiency] >= PROFICIENCY_RANK[req.targetLevel];

    if (meetsTarget) {
      possessed.push({ required: req, matchedStudentSkill: best, status: 'possessed' });
    } else {
      needsImprovement.push({
        required: req,
        matchedStudentSkill: best,
        status: 'needs_improvement',
      });
    }
  }

  const totalRequired = requiredSkills.length;
  const weightedScore = possessed.length + needsImprovement.length * 0.5;
  const coveragePercentage =
    totalRequired === 0 ? 0 : Math.round((weightedScore / totalRequired) * 100);

  return {
    possessed,
    needsImprovement,
    missing,
    totalRequired,
    coveragePercentage,
  };
}

export interface ReadinessSnapshot {
  roadmapCompletionPct: number;
  skillCoveragePct: number;
  completedProjectsCount: number;
  activeProjectsCount: number;
  savedOpportunitiesCount: number;
  stageLabel: string;
  recommendedNextAction: string;
}

export function computeReadinessSnapshot(params: {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  skillGap: SkillGapSummary;
  projects: ProjectItem[];
  tracking: Record<string, OpportunityTracking>;
  weeklyPlan: WeeklyActionPlan | null;
}): ReadinessSnapshot {
  const roadmapStats = calculateRoadmapProgress(params.milestones);
  const completedProjectsCount = params.projects.filter(
    (p) => p.status === 'Completed'
  ).length;
  const activeProjectsCount = params.projects.filter(
    (p) => p.status === 'In Progress'
  ).length;
  const savedOpportunitiesCount = Object.values(params.tracking).filter(
    (t) => t.saved
  ).length;

  const stageLabel = formatEducationLabel(params.profile);

  let recommendedNextAction =
    'Open Discover Careers to generate personalized career pathways.';
  const nextWeekly = params.weeklyPlan?.actions.find((a) => !a.completed);
  const nextMilestone = roadmapStats.upcomingMilestones[0];

  if (!params.profile.onboardingCompleted) {
    recommendedNextAction = 'Complete your student profile to unlock tailored guidance.';
  } else if (nextMilestone) {
    recommendedNextAction = `Complete roadmap step: ${nextMilestone.title}`;
  } else if (params.skillGap.missing.length > 0) {
    recommendedNextAction = `Start learning ${params.skillGap.missing[0].required.name} in Skill Intelligence.`;
  } else if (nextWeekly) {
    recommendedNextAction = `Weekly priority: ${nextWeekly.title}`;
  } else if (activeProjectsCount === 0 && params.projects.length > 0) {
    recommendedNextAction = `Start building "${params.projects[0].title}" in Projects.`;
  }

  return {
    roadmapCompletionPct: roadmapStats.percentage,
    skillCoveragePct: params.skillGap.coveragePercentage,
    completedProjectsCount,
    activeProjectsCount,
    savedOpportunitiesCount,
    stageLabel,
    recommendedNextAction,
  };
}

export function formatEducationLabel(profile: Pick<
  StudentProfile,
  'educationCategory' | 'currentClassOrYear' | 'degreeOrStream'
>): string {
  const categoryLabels: Record<EducationCategory, string> = {
    school: 'School',
    intermediate: 'Intermediate',
    undergraduate: 'Undergraduate',
    postgraduate: 'Postgraduate',
    fresh_graduate: 'Fresh Graduate',
  };
  const parts = [
    categoryLabels[profile.educationCategory] || 'Student',
    profile.currentClassOrYear,
    profile.degreeOrStream,
  ].filter((p) => p && p.trim().length > 0);
  return parts.join(' · ');
}

export function getEducationGuidanceFocus(category: EducationCategory, year: string): {
  headline: string;
  phaseFocus: string;
  opportunityFocus: string;
} {
  switch (category) {
    case 'school':
      return {
        headline: 'Stream selection, foundational curiosity & early career exploration',
        phaseFocus:
          'Focus on broad subject discovery, study habits, foundational communication, and low-pressure exploratory mini-projects rather than job placement.',
        opportunityFocus: 'Workshops, Olympiads, Youth Competitions & Scholarships',
      };
    case 'intermediate':
      return {
        headline: 'Degree selection, entrance preparation & core concept mastery',
        phaseFocus:
          'Focus on comparing degree options, building core analytical depth, and preparing for competitive entrance exams alongside exploratory workshops.',
        opportunityFocus: 'Scholarships, Workshops, Buildathons & Competitions',
      };
    case 'undergraduate': {
      const lower = year.toLowerCase();
      if (lower.includes('1') || lower.includes('first') || lower.includes('2') || lower.includes('second')) {
        return {
          headline: 'Technical foundation, practical projects & hackathon readiness',
          phaseFocus:
            'Focus on core domain fundamentals, practical weekend builds, version control, and participating in hackathons or student communities.',
          opportunityFocus: 'Hackathons, Buildathons, Workshops & Early Fellowships',
        };
      }
      return {
        headline: 'Internship readiness, portfolio depth & placement preparation',
        phaseFocus:
          'Focus on production-grade portfolio projects, system/domain depth, resume proof points, and targeted internship or placement preparation.',
        opportunityFocus: 'Internships, Fellowships, Hackathons & Placement Prep',
      };
    }
    case 'postgraduate':
      return {
        headline: 'Specialization depth, applied research & high-leverage roles',
        phaseFocus:
          'Focus on domain specialization, research or capstone execution, industry networking, and specialized graduate roles.',
        opportunityFocus: 'Fellowships, Specialized Internships, Research Workshops & Jobs',
      };
    case 'fresh_graduate':
      return {
        headline: 'Job readiness, portfolio validation & structured applications',
        phaseFocus:
          'Focus on closing critical job-market skill gaps, polishing demonstrable projects, interview practice, and consistent opportunity applications.',
        opportunityFocus: 'Entry-Level Jobs, Apprenticeships, Internships & Buildathons',
      };
  }
}

export interface OpportunityFilterCriteria {
  category: string;
  educationCategory: string;
  mode: string;
  skillQuery: string;
  searchQuery: string;
  savedOnly: boolean;
}

export function filterOpportunities(
  items: OpportunityItem[],
  tracking: Record<string, OpportunityTracking>,
  criteria: OpportunityFilterCriteria
): OpportunityItem[] {
  const search = criteria.searchQuery.trim().toLowerCase();
  const skill = criteria.skillQuery.trim().toLowerCase();

  return items.filter((item) => {
    if (criteria.category !== 'All' && item.category !== criteria.category) {
      return false;
    }
    if (
      criteria.educationCategory !== 'All' &&
      !item.eligibleCategories.includes(criteria.educationCategory as EducationCategory)
    ) {
      return false;
    }
    if (criteria.mode !== 'All' && item.mode !== criteria.mode) {
      return false;
    }
    if (criteria.savedOnly) {
      const tr = tracking[item.id];
      if (!tr || !tr.saved) return false;
    }
    if (skill) {
      const hasSkill = item.requiredSkills.some((s) => s.toLowerCase().includes(skill));
      if (!hasSkill) return false;
    }
    if (search) {
      const haystack = [
        item.title,
        item.organization,
        item.description,
        item.eligibility,
        ...item.requiredSkills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export function validateOnboardingStep(
  step: number,
  draft: StudentProfile
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (step === 1) {
    if (!draft.fullName.trim()) {
      errors.fullName = 'Please enter your full name.';
    }
    if (!draft.location.trim()) {
      errors.location = 'Please enter your city or region.';
    }
    if (draft.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      errors.email = 'Enter a valid email address or leave it blank.';
    }
  } else if (step === 2) {
    if (!draft.currentClassOrYear.trim()) {
      errors.currentClassOrYear = 'Select or enter your current class or year.';
    }
    if (!draft.degreeOrStream.trim()) {
      errors.degreeOrStream = 'Select or enter your stream, branch, or focus.';
    }
  } else if (step === 3) {
    if (draft.interests.length === 0) {
      errors.interests = 'Select or add at least one interest.';
    }
    if (draft.strengths.length === 0) {
      errors.strengths = 'Select or add at least one strength.';
    }
  } else if (step === 5) {
    if (!draft.careerInterest.trim()) {
      errors.careerInterest = 'Enter a career interest or choose "I don\'t know yet".';
    }
    if (!draft.primaryGoal.trim()) {
      errors.primaryGoal = 'Describe your primary goal for the upcoming period.';
    }
  } else if (step === 6) {
    if (draft.learningPreferences.length === 0) {
      errors.learningPreferences = 'Select at least one preferred way of learning.';
    }
  }
  return errors;
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const APPLICATION_STATUS_OPTIONS: ApplicationStatus[] = [
  'Saved',
  'Preparing',
  'Applied',
  'Shortlisted',
];
