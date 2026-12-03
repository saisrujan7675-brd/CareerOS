export type EducationCategory =
  | 'school'
  | 'intermediate'
  | 'undergraduate'
  | 'postgraduate'
  | 'fresh_graduate';

export type SkillProficiency = 'Beginner' | 'Intermediate' | 'Advanced';

export type LearningPreference =
  | 'Video learning'
  | 'Reading'
  | 'Practical projects'
  | 'Interactive exercises'
  | 'Structured courses';

export type CommitmentLevel =
  | 'Exploring options'
  | 'Committed to a career'
  | 'Unsure';

export type TimelineOption = '3 months' | '6 months' | '1 year' | '2+ years';

export interface StudentSkill {
  id: string;
  name: string;
  proficiency: SkillProficiency;
  completed?: boolean;
}

export interface StudentProfile {
  fullName: string;
  email: string;
  location: string;
  ageRange: string;
  educationCategory: EducationCategory;
  currentClassOrYear: string;
  degreeOrStream: string;
  institution: string;
  interests: string[];
  strengths: string[];
  workingStyles: string[];
  skills: StudentSkill[];
  careerInterest: string;
  primaryGoal: string;
  commitmentLevel: CommitmentLevel;
  timeline: TimelineOption;
  learningPreferences: LearningPreference[];
  onboardingCompleted: boolean;
  updatedAt: string;
}

export type DataSourceType = 'gemini' | 'sample' | 'offline-guide';

export interface CareerRecommendation {
  id: string;
  title: string;
  shortDescription: string;
  whyItSuitsYou: string;
  requiredEducation: string;
  technicalSkills: string[];
  softSkills: string[];
  learningDifficulty: 'Foundational' | 'Moderate' | 'Challenging' | 'Intensive';
  suggestedFirstSteps: string[];
  suggestedProjects: string[];
  recommendedNextAction: string;
}

export interface CareerAnalysis {
  source: DataSourceType;
  generatedAt: string;
  exploratoryNote: string;
  recommendations: CareerRecommendation[];
  alternativePaths: string[];
  areasToExploreFurther: string[];
}

export type RoadmapPhaseNumber = 1 | 2 | 3 | 4 | 5;

export interface RoadmapMilestone {
  id: string;
  phase: RoadmapPhaseNumber;
  phaseLabel: string;
  title: string;
  description: string;
  expectedDuration: string;
  priority: 'High' | 'Medium' | 'Low';
  relatedSkills: string[];
  completed: boolean;
  resourceOrActivity: string;
  isPersonal?: boolean;
}

export interface CareerRoadmap {
  source: DataSourceType;
  targetCareer: string;
  generatedAt: string;
  stageContextNote: string;
  milestones: RoadmapMilestone[];
}

export interface RequiredCareerSkill {
  name: string;
  targetLevel: SkillProficiency;
  category: 'Technical' | 'Soft' | 'Tool';
  whyImportant: string;
  suggestedResource: string;
  practicalExercise: string;
}

export interface SkillGapReport {
  source: DataSourceType;
  targetCareer: string;
  generatedAt: string;
  recommendedOrder: string[];
  learningPlanSummary: string;
  requiredSkills: RequiredCareerSkill[];
}

export type ProjectDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type ProjectStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface ProjectItem {
  id: string;
  title: string;
  problemSolved: string;
  description: string;
  technologies: string[];
  difficulty: ProjectDifficulty;
  learningOutcomes: string[];
  milestones: string[];
  suggestedDeliverable: string;
  saved: boolean;
  addedToRoadmap: boolean;
  status: ProjectStatus;
  githubUrl: string;
  source: DataSourceType | 'custom';
}

export type OpportunityCategory =
  | 'Hackathons'
  | 'Buildathons'
  | 'Internships'
  | 'Scholarships'
  | 'Workshops'
  | 'Competitions'
  | 'Jobs'
  | 'Fellowships';

export type ApplicationStatus =
  | 'Not Saved'
  | 'Saved'
  | 'Preparing'
  | 'Applied'
  | 'Shortlisted';

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  description: string;
  eligibility: string;
  eligibleCategories: EducationCategory[];
  requiredSkills: string[];
  deadline: string;
  mode: 'Online' | 'Offline' | 'Hybrid';
  officialUrl: string;
  category: OpportunityCategory;
  isSampleRecord: boolean;
}

export interface OpportunityTracking {
  opportunityId: string;
  saved: boolean;
  status: ApplicationStatus;
  reminderEnabled: boolean;
  reminderDate: string;
  notes: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'error';
}

export interface WeeklyActionItem {
  id: string;
  title: string;
  category: 'Learning' | 'Project Work' | 'Career Preparation';
  description: string;
  estimatedTime: string;
  expectedOutcome: string;
  completed: boolean;
}

export interface WeeklyActionPlan {
  source: DataSourceType;
  generatedAt: string;
  focusTheme: string;
  actions: WeeklyActionItem[];
}

export type WorkspaceMode = 'demo' | 'personal';

export type NavSection =
  | 'overview'
  | 'discover'
  | 'roadmap'
  | 'skills'
  | 'opportunities'
  | 'projects'
  | 'agent'
  | 'profile'
  | 'settings';

export interface WorkspaceState {
  profile: StudentProfile;
  selectedCareerTitle: string;
  careerAnalysis: CareerAnalysis | null;
  roadmap: CareerRoadmap | null;
  skillGapReport: SkillGapReport | null;
  projects: ProjectItem[];
  opportunityTracking: Record<string, OpportunityTracking>;
  agentMessages: AgentMessage[];
  weeklyPlan: WeeklyActionPlan | null;
}
