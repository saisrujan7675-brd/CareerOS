import type {
  CareerAnalysis,
  CareerRoadmap,
  ProjectItem,
  SkillGapReport,
  StudentProfile,
  WeeklyActionPlan,
} from '../types/career';
import { getEducationGuidanceFocus } from '../utils/careerLogic';

/**
 * Offline Reference Guides are strictly non-AI, rule-based templates used ONLY
 * when Gemini is unreachable and the user explicitly chooses to load an offline reference.
 * They are always tagged `source: 'offline-guide'` and clearly labeled in the UI.
 */
export function buildOfflineCareerGuide(profile: StudentProfile): CareerAnalysis {
  const now = new Date().toISOString();
  const focus = getEducationGuidanceFocus(
    profile.educationCategory,
    profile.currentClassOrYear
  );
  const interestsLower = profile.interests.join(' ').toLowerCase();

  if (profile.educationCategory === 'school') {
    return {
      source: 'offline-guide',
      generatedAt: now,
      exploratoryNote: `Offline Reference Guide (Non-AI): Adapted for ${profile.currentClassOrYear}. ${focus.phaseFocus} These are broad starting directions—not aptitude tests or guarantees.`,
      recommendations: [
        {
          id: 'off-school-1',
          title: 'STEM & Computing Stream Exploration (MPC / Computer Science)',
          shortDescription:
            'Explore mathematics, physics, and structured problem solving to keep engineering, data, and AI degrees open.',
          whyItSuitsYou: `Aligns with your ${profile.currentClassOrYear} stage and interest in ${profile.interests.slice(0, 2).join(' & ') || 'analytical subjects'}.`,
          requiredEducation: 'Class 11–12 with Mathematics & Physics/CS, followed by B.Tech/B.Sc.',
          technicalSkills: ['Mathematics Foundations', 'Logical Reasoning', 'Introductory Coding'],
          softSkills: ['Curiosity', 'Consistent study habits', 'Note organization'],
          learningDifficulty: 'Foundational',
          suggestedFirstSteps: [
            'Shadow or interview one senior student in MPC and one in Commerce/Design.',
            'Complete a 2-week beginner logic or coding project without exam pressure.',
          ],
          suggestedProjects: ['Personal Study Timetable Webpage', 'Math Concept Flashcard Deck'],
          recommendedNextAction: 'Compare Class 11 subject combinations against 3 degree options.',
        },
        {
          id: 'off-school-2',
          title: 'Applied Design & Digital Product Track',
          shortDescription:
            'Combine visual thinking, user empathy, and basic web literacy to explore UI/UX and interactive media.',
          whyItSuitsYou: 'Great fit if you enjoy structured creativity and visual problem solving.',
          requiredEducation: 'Any Class 11–12 stream plus design portfolio / B.Des or CS track.',
          technicalSkills: ['Visual Layout Basics', 'HTML & CSS', 'Wireframing'],
          softSkills: ['Observation', 'Storytelling', 'Feedback iteration'],
          learningDifficulty: 'Foundational',
          suggestedFirstSteps: [
            'Redesign a school club poster or noticeboard into a clean digital layout.',
          ],
          suggestedProjects: ['School Club Event Guide Page'],
          recommendedNextAction: 'Build one simple creative artifact and share it for feedback.',
        },
        {
          id: 'off-school-3',
          title: 'Commerce, Economics & Analytical Finance',
          shortDescription:
            'Explore how organizations manage budgets, markets, and quantitative decisions.',
          whyItSuitsYou: 'Keeps business, finance, and management degrees open after Class 12.',
          requiredEducation: 'Class 11–12 (MEC/CEC/Commerce) followed by B.Com/BBA/Economics.',
          technicalSkills: ['Spreadsheet Modeling', 'Quantitative Math', 'Basic Economics'],
          softSkills: ['Structured writing', 'Presentation clarity'],
          learningDifficulty: 'Foundational',
          suggestedFirstSteps: [
            'Track a mock monthly household or club budget in a spreadsheet.',
          ],
          suggestedProjects: ['Student Club Budget Tracker Sheet'],
          recommendedNextAction: 'Explore differences between Economics, Finance, and Management.',
        },
      ],
      alternativePaths: [
        'Life Sciences & Healthcare Exploration (BiPC)',
        'Science Research & Teaching Foundations',
      ],
      areasToExploreFurther: [
        'Attend two school workshops or online career talks across different streams.',
        'Compare daily work of an engineer, analyst, and designer.',
      ],
    };
  }

  const primaryTitle =
    profile.careerInterest &&
    !profile.careerInterest.toLowerCase().includes("don't know")
      ? profile.careerInterest
      : interestsLower.includes('finance') || interestsLower.includes('business')
      ? 'Product & Business Analyst'
      : 'Software & Applied AI Developer';

  return {
    source: 'offline-guide',
    generatedAt: now,
    exploratoryNote: `Offline Reference Guide (Non-AI): Adapted for ${profile.educationCategory} (${profile.currentClassOrYear}). ${focus.phaseFocus} Connect Gemini when available for deeply personalized analysis.`,
    recommendations: [
      {
        id: 'off-gen-1',
        title: primaryTitle,
        shortDescription:
          'Build structured domain systems, solve real user problems, and validate skills through demonstrable projects.',
        whyItSuitsYou: `Selected based on your stated goal ("${profile.primaryGoal || 'Career clarity'}") and current interests (${profile.interests.slice(0, 3).join(', ') || 'General exploration'}).`,
        requiredEducation: `${profile.degreeOrStream || 'Relevant degree'} plus verified practical portfolio.`,
        technicalSkills: ['Core Domain Fundamentals', 'Problem Solving', 'Git & Documentation', 'Data Literacy'],
        softSkills: ['Clear communication', 'Iterative execution', 'Time scoping'],
        learningDifficulty: 'Moderate',
        suggestedFirstSteps: [
          'Audit your existing skills against 6 core requirements in Skill Intelligence.',
          'Scope a 2-week beginner project that outputs a shareable deliverable.',
        ],
        suggestedProjects: ['Domain Problem Tracker App', 'Structured Case Study Repository'],
        recommendedNextAction: 'Click "Create My Career Roadmap" to map out your 5 phases.',
      },
      {
        id: 'off-gen-2',
        title: 'Data & Decision Systems Analyst',
        shortDescription:
          'Turn raw datasets into clear metrics, structured queries, and actionable operational recommendations.',
        whyItSuitsYou: 'Strong bridge path between analytical strengths, technology, and business problems.',
        requiredEducation: 'Undergraduate/Postgraduate degree with SQL, spreadsheets, and statistics.',
        technicalSkills: ['SQL', 'Spreadsheets', 'Python or R', 'Data Visualization'],
        softSkills: ['Structured storytelling', 'Critical questioning'],
        learningDifficulty: 'Moderate',
        suggestedFirstSteps: ['Practice SQL joins and clean one public CSV dataset.'],
        suggestedProjects: ['Student Outcome & Study Habit Analyzer'],
        recommendedNextAction: 'Add SQL or Spreadsheet Analysis to your skill list.',
      },
      {
        id: 'off-gen-3',
        title: 'Technical Product & Operations Coordinator',
        shortDescription:
          'Coordinate technical workflows, user research, roadmaps, and quality checks across teams.',
        whyItSuitsYou: 'Valuable path if you enjoy both communication and structured systems.',
        requiredEducation: 'Any degree paired with shipped team projects or internships.',
        technicalSkills: ['Product Spec Writing', 'Basic Web/API Literacy', 'Metrics Thinking'],
        softSkills: ['Stakeholder alignment', 'Prioritization', 'Documentation'],
        learningDifficulty: 'Foundational',
        suggestedFirstSteps: ['Write a 1-page product teardown of a tool you use weekly.'],
        suggestedProjects: ['Campus Workflow Improvement Case Study'],
        recommendedNextAction: 'Document one problem-solution spec in your portfolio.',
      },
    ],
    alternativePaths: ['Research Assistantship', 'Domain Specialist Consultant'],
    areasToExploreFurther: [
      focus.opportunityFocus,
      'Building one end-to-end deliverable with clear documentation',
    ],
  };
}

export function buildOfflineRoadmap(
  profile: StudentProfile,
  targetCareer: string
): CareerRoadmap {
  const now = new Date().toISOString();
  const focus = getEducationGuidanceFocus(
    profile.educationCategory,
    profile.currentClassOrYear
  );
  const isSchool = profile.educationCategory === 'school';
  const isInter = profile.educationCategory === 'intermediate';

  return {
    source: 'offline-guide',
    targetCareer,
    generatedAt: now,
    stageContextNote: `Offline Reference Roadmap (Non-AI) for ${profile.currentClassOrYear}: ${focus.phaseFocus}`,
    milestones: [
      {
        id: `rm-off-${Date.now()}-1`,
        phase: 1,
        phaseLabel: 'PHASE 1: Foundation',
        title: `Map core concepts of ${targetCareer}`,
        description:
          'Review day-to-day responsibilities, required foundations, and key terminology without rushing into advanced tools.',
        expectedDuration: '1 week',
        priority: 'High',
        relatedSkills: ['Domain Literacy'],
        completed: false,
        resourceOrActivity: 'Read 3 practitioner guides and summarize core concepts in notes',
      },
      {
        id: `rm-off-${Date.now()}-2`,
        phase: 1,
        phaseLabel: 'PHASE 1: Foundation',
        title: 'Establish weekly study & versioned workspace',
        description:
          'Block 4–6 focused hours per week and keep notes/code organized in one place.',
        expectedDuration: '1 week',
        priority: 'Medium',
        relatedSkills: ['Git & GitHub', 'Self-Management'],
        completed: false,
        resourceOrActivity: 'Set up a structured folder or GitHub learning repository',
      },
      {
        id: `rm-off-${Date.now()}-3`,
        phase: 2,
        phaseLabel: 'PHASE 2: Core Skill Development',
        title: `Build foundational competence for ${targetCareer}`,
        description:
          'Focus on your top 2 missing core skills using structured exercises rather than passive watching.',
        expectedDuration: '4 weeks',
        priority: 'High',
        relatedSkills: ['Core Fundamentals', 'Problem Solving'],
        completed: false,
        resourceOrActivity: 'Complete weekly problem sets aligned with your learning style',
      },
      {
        id: `rm-off-${Date.now()}-4`,
        phase: 3,
        phaseLabel: 'PHASE 3: Practical Learning',
        title: 'Complete guided mini-builds & exercises',
        description:
          'Apply concepts in small, self-contained tasks where you debug and verify your own output.',
        expectedDuration: '3 weeks',
        priority: 'High',
        relatedSkills: ['Practical Execution'],
        completed: false,
        resourceOrActivity: 'Finish 3 practical exercises from Skill Intelligence',
      },
      {
        id: `rm-off-${Date.now()}-5`,
        phase: 4,
        phaseLabel: 'PHASE 4: Projects and Portfolio',
        title: isSchool
          ? 'Create an exploratory curiosity project'
          : `Ship one end-to-end ${targetCareer} portfolio project`,
        description: isSchool
          ? 'Build a small, fun artifact to test whether you enjoy this direction.'
          : 'Solve a realistic problem, test edge cases, and publish a clear README.',
        expectedDuration: '3 weeks',
        priority: 'High',
        relatedSkills: ['Project Delivery', 'Documentation'],
        completed: false,
        resourceOrActivity: 'Pick a project from the Projects module and track milestones',
      },
      {
        id: `rm-off-${Date.now()}-6`,
        phase: 5,
        phaseLabel: 'PHASE 5: Career Preparation',
        title: isSchool
          ? 'Compare Class 11–12 streams & entrance pathways'
          : isInter
          ? 'Align degree choices & entrance exam schedule'
          : 'Prepare proof-backed resume & target opportunities',
        description: isSchool
          ? 'Review which subjects keep your preferred paths open and discuss with teachers/mentors.'
          : isInter
          ? 'Map target colleges, entrance dates, and foundational project portfolio.'
          : 'Summarize your projects into concrete impact bullets and apply to matched opportunities.',
        expectedDuration: '2 weeks',
        priority: 'Medium',
        relatedSkills: ['Career Planning', 'Communication'],
        completed: false,
        resourceOrActivity: 'Explore relevant items in Opportunity Radar',
      },
    ],
  };
}

export function buildOfflineSkillGap(
  targetCareer: string
): SkillGapReport {
  return {
    source: 'offline-guide',
    targetCareer,
    generatedAt: new Date().toISOString(),
    learningPlanSummary: `Offline Reference Skill Plan (Non-AI) for ${targetCareer}: Start with core fundamentals and tooling, then progress to applied building and clear communication.`,
    recommendedOrder: [
      'Problem Solving',
      'Git & GitHub',
      'Core Domain Fundamentals',
      'SQL & Data Modeling',
      'APIs & Systems',
      'Technical Communication',
    ],
    requiredSkills: [
      {
        name: 'Problem Solving',
        targetLevel: 'Intermediate',
        category: 'Technical',
        whyImportant: 'Helps break unfamiliar problems into testable steps.',
        suggestedResource: 'Daily structured logic & debugging exercises',
        practicalExercise: 'Write out step-by-step edge cases before coding a solution.',
      },
      {
        name: 'Git & GitHub',
        targetLevel: 'Intermediate',
        category: 'Tool',
        whyImportant: 'Standard workflow for tracking changes and sharing project work.',
        suggestedResource: 'Pro Git basics & branching tutorial',
        practicalExercise: 'Publish one project with clear commit messages and README.',
      },
      {
        name: 'SQL',
        targetLevel: 'Beginner',
        category: 'Technical',
        whyImportant: 'Essential for storing and querying structured information.',
        suggestedResource: 'Interactive SQL query lessons',
        practicalExercise: 'Design 3 related tables and write 5 summary queries.',
      },
      {
        name: 'REST APIs',
        targetLevel: 'Beginner',
        category: 'Technical',
        whyImportant: 'Connects applications to data services and AI endpoints.',
        suggestedResource: 'HTTP & JSON API fundamentals',
        practicalExercise: 'Build and test a small JSON API endpoint.',
      },
      {
        name: 'Technical Communication',
        targetLevel: 'Intermediate',
        category: 'Soft',
        whyImportant: 'Lets mentors, teammates, and reviewers understand your work quickly.',
        suggestedResource: 'Clear technical README & design note templates',
        practicalExercise: 'Write a 250-word problem & architecture note for one project.',
      },
    ],
  };
}

export function buildOfflineProjects(targetCareer: string): ProjectItem[] {
  const ts = Date.now();
  return [
    {
      id: `proj-off-${ts}-1`,
      title: `${targetCareer} Learning Log & Concept Tracker`,
      problemSolved: 'Tracks concepts learned, resources used, and open questions cleanly.',
      description:
        'A structured web or CLI tracker where you log weekly concepts, confidence scores, and revision reminders.',
      technologies: ['HTML', 'CSS', 'JavaScript / TypeScript'],
      difficulty: 'Beginner',
      learningOutcomes: ['State management', 'Clean UI organization', 'Local persistence'],
      milestones: ['Define data model', 'Build entry form', 'Add filter by topic'],
      suggestedDeliverable: 'GitHub repository with screenshots and setup instructions.',
      saved: false,
      addedToRoadmap: false,
      status: 'Not Started',
      githubUrl: '',
      source: 'offline-guide',
    },
    {
      id: `proj-off-${ts}-2`,
      title: 'Structured Opportunity & Deadline Organizer',
      problemSolved: 'Prevents missing student workshops, scholarships, or hackathon deadlines.',
      description:
        'An application that sorts upcoming deadlines, tags required skills, and tracks checklist readiness.',
      technologies: ['TypeScript', 'REST APIs', 'SQL or Local Storage'],
      difficulty: 'Intermediate',
      learningOutcomes: ['Filtering logic', 'Validation', 'Automated unit tests'],
      milestones: ['Design filter criteria', 'Implement sorting & reminders', 'Write unit tests'],
      suggestedDeliverable: 'GitHub repo with unit tests and documented architecture.',
      saved: false,
      addedToRoadmap: false,
      status: 'Not Started',
      githubUrl: '',
      source: 'offline-guide',
    },
  ];
}

export function buildOfflineWeeklyPlan(
  profile: StudentProfile,
  targetCareer: string
): WeeklyActionPlan {
  return {
    source: 'offline-guide',
    generatedAt: new Date().toISOString(),
    focusTheme: `Offline Reference Plan (Non-AI): Steady progress toward ${targetCareer || 'career clarity'}`,
    actions: [
      {
        id: `wk-off-${Date.now()}-1`,
        title: 'Complete one pending milestone from Phase 1 or Phase 2',
        category: 'Learning',
        description: `Dedicate focused time matching your preferred style (${profile.learningPreferences[0] || 'Practical projects'}).`,
        estimatedTime: '3 hours',
        expectedOutcome: 'Measurable forward movement on your Career Roadmap.',
        completed: false,
      },
      {
        id: `wk-off-${Date.now()}-2`,
        title: 'Work on a concrete deliverable for one saved project',
        category: 'Project Work',
        description: 'Implement one small feature, test it, and document what you learned.',
        estimatedTime: '3 hours',
        expectedOutcome: 'Tangible portfolio artifact rather than passive reading.',
        completed: false,
      },
      {
        id: `wk-off-${Date.now()}-3`,
        title: 'Review one matching opportunity & update readiness notes',
        category: 'Career Preparation',
        description: 'Check eligibility and required skills in Opportunity Radar.',
        estimatedTime: '1 hour',
        expectedOutcome: 'Clear awareness of real-world timelines and skill gaps.',
        completed: false,
      },
    ],
  };
}
