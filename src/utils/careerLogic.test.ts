import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRoadmapProgress,
  computeReadinessSnapshot,
  computeSkillGapSummary,
  filterOpportunities,
  formatEducationLabel,
  getEducationGuidanceFocus,
  sanitizeExternalUrl,
  validateOnboardingStep,
} from './careerLogic';
import type {
  OpportunityItem,
  RequiredCareerSkill,
  RoadmapMilestone,
  StudentProfile,
  StudentSkill,
} from '../types/career';

const baseProfile: StudentProfile = {
  fullName: 'Arjun Nair',
  email: '',
  location: 'Bengaluru',
  ageRange: '18-20',
  educationCategory: 'undergraduate',
  currentClassOrYear: '2nd Year',
  degreeOrStream: 'B.Tech Computer Science',
  institution: 'State Engineering College',
  interests: ['Artificial Intelligence', 'Software Development'],
  strengths: ['Problem Solving'],
  workingStyles: ['Hands-on building'],
  skills: [
    { id: '1', name: 'Java basics', proficiency: 'Beginner' },
    { id: '2', name: 'HTML', proficiency: 'Intermediate' },
  ],
  careerInterest: 'AI/Software Engineer',
  primaryGoal: 'Build core engineering projects and prepare for internships',
  commitmentLevel: 'Committed to a career',
  timeline: '1 year',
  learningPreferences: ['Practical projects'],
  onboardingCompleted: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

test('calculateRoadmapProgress computes accurate overall and per-phase percentages', () => {
  const milestones: RoadmapMilestone[] = [
    {
      id: 'm1',
      phase: 1,
      phaseLabel: 'PHASE 1: Foundation',
      title: 'Learn Git',
      description: 'Version control basics',
      expectedDuration: '1 week',
      priority: 'High',
      relatedSkills: ['Git'],
      completed: true,
      resourceOrActivity: 'Git docs',
    },
    {
      id: 'm2',
      phase: 1,
      phaseLabel: 'PHASE 1: Foundation',
      title: 'CLI fluency',
      description: 'Bash basics',
      expectedDuration: '1 week',
      priority: 'Low',
      relatedSkills: ['CLI'],
      completed: false,
      resourceOrActivity: 'Terminal exercises',
    },
    {
      id: 'm3',
      phase: 2,
      phaseLabel: 'PHASE 2: Core Skill Development',
      title: 'Data Structures',
      description: 'Arrays, trees, graphs',
      expectedDuration: '4 weeks',
      priority: 'High',
      relatedSkills: ['DSA'],
      completed: false,
      resourceOrActivity: 'Practice problems',
    },
  ];

  const stats = calculateRoadmapProgress(milestones);
  assert.equal(stats.total, 3);
  assert.equal(stats.completed, 1);
  assert.equal(stats.percentage, 33);
  assert.equal(stats.byPhase[0].percentage, 50);
  assert.equal(stats.byPhase[1].percentage, 0);
  assert.equal(stats.upcomingMilestones[0].id, 'm2');
});

test('computeSkillGapSummary separates possessed, needsImprovement, and missing skills accurately', () => {
  const studentSkills: StudentSkill[] = [
    { id: 's1', name: 'Java basics', proficiency: 'Beginner' },
    { id: 's2', name: 'HTML', proficiency: 'Intermediate' },
    { id: 's3', name: 'Git', proficiency: 'Beginner', completed: true },
  ];

  const requiredSkills: RequiredCareerSkill[] = [
    {
      name: 'HTML',
      targetLevel: 'Intermediate',
      category: 'Technical',
      whyImportant: 'Web UI structure',
      suggestedResource: 'MDN',
      practicalExercise: 'Semantic portfolio page',
    },
    {
      name: 'Java',
      targetLevel: 'Intermediate',
      category: 'Technical',
      whyImportant: 'OOP and backend logic',
      suggestedResource: 'Java OOP track',
      practicalExercise: 'Build a CLI task tracker',
    },
    {
      name: 'Git',
      targetLevel: 'Intermediate',
      category: 'Tool',
      whyImportant: 'Collaboration',
      suggestedResource: 'Pro Git',
      practicalExercise: 'Branch and PR workflow',
    },
    {
      name: 'SQL',
      targetLevel: 'Intermediate',
      category: 'Technical',
      whyImportant: 'Relational querying',
      suggestedResource: 'PostgreSQL exercises',
      practicalExercise: 'Design a normalized schema',
    },
  ];

  const summary = computeSkillGapSummary(studentSkills, requiredSkills);
  assert.equal(summary.possessed.length, 2); // HTML (Intermediate) and Git (marked completed)
  assert.equal(summary.needsImprovement.length, 1); // Java basics (Beginner < Intermediate)
  assert.equal(summary.missing.length, 1); // SQL
  assert.equal(summary.coveragePercentage, 63); // (2 + 0.5) / 4 = 62.5 -> 63
});

test('education guidance adapts meaningfully between Class 10 and Fresh Graduate', () => {
  const class10Focus = getEducationGuidanceFocus('school', 'Class 10');
  const gradFocus = getEducationGuidanceFocus('fresh_graduate', 'Job Seeker');
  assert.notEqual(class10Focus.headline, gradFocus.headline);
  assert.match(class10Focus.headline.toLowerCase(), /stream/);
  assert.match(gradFocus.headline.toLowerCase(), /job readiness/);
  assert.equal(
    formatEducationLabel({
      educationCategory: 'school',
      currentClassOrYear: 'Class 10',
      degreeOrStream: 'General Studies',
    }),
    'School · Class 10 · General Studies'
  );
});

test('validateOnboardingStep enforces required fields without bypassing empty inputs', () => {
  const emptyDraft: StudentProfile = {
    ...baseProfile,
    fullName: '   ',
    location: '',
    email: 'invalid-email',
  };
  const step1Errors = validateOnboardingStep(1, emptyDraft);
  assert.ok(step1Errors.fullName);
  assert.ok(step1Errors.location);
  assert.ok(step1Errors.email);

  const validStep1 = validateOnboardingStep(1, baseProfile);
  assert.deepEqual(validStep1, {});
});

test('filterOpportunities filters by category, eligibility, mode, and saved status', () => {
  const items: OpportunityItem[] = [
    {
      id: 'o1',
      title: 'Sample Campus AI Hackathon',
      organization: 'Demo University Guild',
      description: 'Build an applied AI prototype over 36 hours.',
      eligibility: 'Undergraduate students',
      eligibleCategories: ['undergraduate', 'postgraduate'],
      requiredSkills: ['Python', 'APIs'],
      deadline: '2026-04-15',
      mode: 'Online',
      officialUrl: 'https://example.org/hackathon',
      category: 'Hackathons',
      isSampleRecord: true,
    },
    {
      id: 'o2',
      title: 'Sample Junior STEM Scholarship',
      organization: 'Demo Education Trust',
      description: 'Merit exploration grant for Class 10-12 learners.',
      eligibility: 'School and Intermediate students',
      eligibleCategories: ['school', 'intermediate'],
      requiredSkills: ['Mathematics', 'Science'],
      deadline: '2026-05-01',
      mode: 'Offline',
      officialUrl: 'https://example.org/scholarship',
      category: 'Scholarships',
      isSampleRecord: true,
    },
  ];

  const filtered = filterOpportunities(items, {}, {
    category: 'Hackathons',
    educationCategory: 'undergraduate',
    mode: 'Online',
    skillQuery: 'python',
    searchQuery: '',
    savedOnly: false,
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'o1');
});

test('sanitizeExternalUrl allows http/https and rejects javascript/data schemes', () => {
  assert.equal(sanitizeExternalUrl('https://github.com/user/repo'), 'https://github.com/user/repo');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>'), null);
});

test('computeReadinessSnapshot derives next action from real state', () => {
  const snap = computeReadinessSnapshot({
    profile: baseProfile,
    milestones: [],
    skillGap: computeSkillGapSummary(baseProfile.skills, []),
    projects: [],
    tracking: {},
    weeklyPlan: null,
  });
  assert.equal(snap.roadmapCompletionPct, 0);
  assert.match(snap.recommendedNextAction, /Discover Careers/);
});
