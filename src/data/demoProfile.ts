import type { WorkspaceState } from '../types/career';

export function createDemoArjunWorkspace(): WorkspaceState {
  const now = '2026-12-01T10:00:00.000Z';

  return {
    profile: {
      fullName: 'Arjun',
      email: 'arjun.demo@careeros.local',
      location: 'Hyderabad, India',
      ageRange: '18-20',
      educationCategory: 'undergraduate',
      currentClassOrYear: '2nd Year',
      degreeOrStream: 'B.Tech Computer Science',
      institution: 'Sample Institute of Technology',
      interests: [
        'Artificial Intelligence',
        'Software Development',
        'Problem Solving',
      ],
      strengths: [
        'Analytical thinking',
        'Consistent self-learner',
        'Structured debugging',
      ],
      workingStyles: ['Hands-on building', 'Collaborative teams'],
      skills: [
        { id: 'sk-arjun-1', name: 'Java basics', proficiency: 'Beginner' },
        { id: 'sk-arjun-2', name: 'HTML', proficiency: 'Intermediate' },
        { id: 'sk-arjun-3', name: 'CSS', proficiency: 'Intermediate' },
        { id: 'sk-arjun-4', name: 'Basic programming', proficiency: 'Beginner' },
      ],
      careerInterest: 'AI/Software Engineer',
      primaryGoal:
        'Build practical software and AI engineering projects, strengthen DSA, and become internship-ready by 3rd year.',
      commitmentLevel: 'Committed to a career',
      timeline: '1 year',
      learningPreferences: ['Practical projects', 'Interactive exercises'],
      onboardingCompleted: true,
      updatedAt: now,
    },
    selectedCareerTitle: 'AI / Software Engineer',
    careerAnalysis: {
      source: 'sample',
      generatedAt: now,
      exploratoryNote:
        'Sample Demo Analysis for Arjun: These recommendations combine your 2nd-year Computer Science background, interest in AI and problem solving, and foundational programming skills. They are guidance—not a fixed prediction.',
      recommendations: [
        {
          id: 'rec-arjun-1',
          title: 'AI / Software Engineer',
          shortDescription:
            'Design reliable software applications that integrate LLM APIs, structured workflows, and clean backend systems.',
          whyItSuitsYou:
            'Matches your dual interest in Software Development and Artificial Intelligence while building directly on your Java, HTML/CSS, and problem-solving base.',
          requiredEducation:
            'B.Tech / B.E. / B.Sc in Computer Science or equivalent demonstrable software portfolio.',
          technicalSkills: [
            'Object-Oriented Programming',
            'Data Structures & Algorithms',
            'Python or Java Backend',
            'SQL & Databases',
            'REST APIs',
            'LLM API Integration',
            'Git & GitHub',
          ],
          softSkills: [
            'Structured problem decomposition',
            'Technical documentation',
            'Iterative debugging',
          ],
          learningDifficulty: 'Moderate',
          suggestedFirstSteps: [
            'Upgrade Java basics into full OOP and core data structures.',
            'Learn Git branching and push weekly practice code to GitHub.',
            'Build one REST API project before integrating an AI model endpoint.',
          ],
          suggestedProjects: [
            'Personal Study Note Q&A Assistant',
            'RESTful Student Task & Deadline Tracker',
          ],
          recommendedNextAction:
            'Focus on OOP + Data Structures and complete your first Git-versioned project.',
        },
        {
          id: 'rec-arjun-2',
          title: 'Backend Software Engineer',
          shortDescription:
            'Architect APIs, relational databases, authentication, and scalable application logic.',
          whyItSuitsYou:
            'Your Java foundation gives you a direct head start toward enterprise backend ecosystems and structured system problem solving.',
          requiredEducation:
            'Undergraduate Computer Science or demonstrated backend project portfolio.',
          technicalSkills: [
            'Java & OOP',
            'SQL',
            'REST APIs',
            'Spring Boot or Node.js',
            'Git & GitHub',
            'Unit Testing',
          ],
          softSkills: [
            'System thinking',
            'API contract clarity',
            'Code review discipline',
          ],
          learningDifficulty: 'Moderate',
          suggestedFirstSteps: [
            'Master relational database design and SQL joins.',
            'Build a CRUD service with validation and clean error handling.',
          ],
          suggestedProjects: ['Campus Event Registration API'],
          recommendedNextAction:
            'Practice SQL schema design alongside core Java collections.',
        },
        {
          id: 'rec-arjun-3',
          title: 'Full-Stack Product Engineer',
          shortDescription:
            'Own end-to-end user interfaces and backend integrations for modern web applications.',
          whyItSuitsYou:
            'You already hold Intermediate HTML & CSS skills, making the jump to TypeScript, React, and backend APIs natural.',
          requiredEducation:
            'Undergraduate degree or strong shipped web application portfolio.',
          technicalSkills: [
            'JavaScript / TypeScript',
            'React',
            'REST APIs',
            'SQL',
            'Git & GitHub',
          ],
          softSkills: [
            'User empathy',
            'Visual clarity',
            'End-to-end ownership',
          ],
          learningDifficulty: 'Moderate',
          suggestedFirstSteps: [
            'Learn modern JavaScript & TypeScript fundamentals.',
            'Connect a responsive UI to a real Express or Java API.',
          ],
          suggestedProjects: ['Interactive CS Concept Visualizer'],
          recommendedNextAction:
            'Pair your HTML/CSS strength with TypeScript state management.',
        },
      ],
      alternativePaths: [
        'Data & Analytics Engineer',
        'Developer Tooling / Platform Engineer',
        'Technical Product Specialist',
      ],
      areasToExploreFurther: [
        'Prompt & structured-output engineering with real evaluation tests',
        'Database indexing and relational modeling',
        'Campus hackathons to practice 36-hour shipping',
      ],
    },
    roadmap: {
      source: 'sample',
      targetCareer: 'AI / Software Engineer',
      generatedAt: now,
      stageContextNote:
        'Tailored for 2nd-Year B.Tech Computer Science: builds strong core CS and Git habits first, then moves into practical APIs, AI integration, and hackathon-ready portfolio projects.',
      milestones: [
        {
          id: 'rm-arjun-1',
          phase: 1,
          phaseLabel: 'PHASE 1: Foundation',
          title: 'Set up Git & GitHub daily workflow',
          description:
            'Learn commits, branches, pull requests, and clean README documentation for all coursework and side builds.',
          expectedDuration: '1 week',
          priority: 'High',
          relatedSkills: ['Git & GitHub'],
          completed: true,
          resourceOrActivity: 'Git Handbook & practice repo with 5 structured commits',
        },
        {
          id: 'rm-arjun-2',
          phase: 1,
          phaseLabel: 'PHASE 1: Foundation',
          title: 'Solidify programming logic & debugging',
          description:
            'Move from basic syntax to writing modular functions, clean loops, and tracing edge cases without guesswork.',
          expectedDuration: '2 weeks',
          priority: 'High',
          relatedSkills: ['Basic programming', 'Problem Solving'],
          completed: true,
          resourceOrActivity: '20 structured logic and array manipulation exercises',
        },
        {
          id: 'rm-arjun-3',
          phase: 2,
          phaseLabel: 'PHASE 2: Core Skill Development',
          title: 'Master Object-Oriented Programming in Java',
          description:
            'Practice classes, interfaces, polymorphism, exceptions, and collections in small modular programs.',
          expectedDuration: '3 weeks',
          priority: 'High',
          relatedSkills: ['Java', 'Object-Oriented Programming'],
          completed: true,
          resourceOrActivity: 'Build a CLI library inventory manager using Java collections',
        },
        {
          id: 'rm-arjun-4',
          phase: 2,
          phaseLabel: 'PHASE 2: Core Skill Development',
          title: 'Learn Data Structures & Core Algorithms',
          description:
            'Cover arrays, hash maps, stacks, queues, trees, recursion, and time/space complexity analysis.',
          expectedDuration: '6 weeks',
          priority: 'High',
          relatedSkills: ['Data Structures & Algorithms'],
          completed: false,
          resourceOrActivity: 'Solve 2–3 curated problems per topic with written complexity notes',
        },
        {
          id: 'rm-arjun-5',
          phase: 2,
          phaseLabel: 'PHASE 2: Core Skill Development',
          title: 'Learn Python essentials for AI workflows',
          description:
            'Pick up Python syntax, virtual environments, JSON handling, and HTTP requests for AI SDK integration.',
          expectedDuration: '2 weeks',
          priority: 'Medium',
          relatedSkills: ['Python'],
          completed: false,
          resourceOrActivity: 'Write a Python script that parses and summarizes local JSON/CSV files',
        },
        {
          id: 'rm-arjun-6',
          phase: 3,
          phaseLabel: 'PHASE 3: Practical Learning',
          title: 'Design relational schemas & write SQL queries',
          description:
            'Practice primary/foreign keys, joins, aggregations, and parameterized queries in PostgreSQL or SQLite.',
          expectedDuration: '3 weeks',
          priority: 'High',
          relatedSkills: ['SQL'],
          completed: false,
          resourceOrActivity: 'Model a student course & assignment database with 10 queries',
        },
        {
          id: 'rm-arjun-7',
          phase: 3,
          phaseLabel: 'PHASE 3: Practical Learning',
          title: 'Build and test a REST API service',
          description:
            'Create endpoints with input validation, clear HTTP status codes, and automated API tests.',
          expectedDuration: '3 weeks',
          priority: 'High',
          relatedSkills: ['REST APIs'],
          completed: false,
          resourceOrActivity: 'Build a bookmark manager REST API with validation & unit tests',
        },
        {
          id: 'rm-arjun-8',
          phase: 4,
          phaseLabel: 'PHASE 4: Projects and Portfolio',
          title: 'Ship an AI-assisted study workflow app',
          description:
            'Combine a clean HTML/CSS/TypeScript frontend with a backend endpoint calling structured LLM JSON schemas.',
          expectedDuration: '4 weeks',
          priority: 'High',
          relatedSkills: ['HTML', 'CSS', 'LLM APIs', 'REST APIs'],
          completed: false,
          resourceOrActivity: 'Publish source code on GitHub with architecture diagram & test suite',
        },
        {
          id: 'rm-arjun-9',
          phase: 4,
          phaseLabel: 'PHASE 4: Projects and Portfolio',
          title: 'Participate in one 36-hour student hackathon',
          description:
            'Collaborate in a 2–4 person team to scope, build, and present a working prototype under time constraints.',
          expectedDuration: '1 weekend',
          priority: 'Medium',
          relatedSkills: ['Git & GitHub', 'Problem Solving'],
          completed: false,
          resourceOrActivity: 'Check Opportunity Radar for student hackathon tracks',
        },
        {
          id: 'rm-arjun-10',
          phase: 5,
          phaseLabel: 'PHASE 5: Career Preparation',
          title: 'Prepare concise 1-page engineering resume & project write-ups',
          description:
            'Document measurable technical decisions and problem-solving outcomes for 3rd-year internship applications.',
          expectedDuration: '2 weeks',
          priority: 'Medium',
          relatedSkills: ['Technical Communication'],
          completed: false,
          resourceOrActivity: 'Review each project README and extract 2 concrete impact bullets',
        },
      ],
    },
    skillGapReport: {
      source: 'sample',
      targetCareer: 'AI / Software Engineer',
      generatedAt: now,
      learningPlanSummary:
        'Arjun already brings Intermediate HTML & CSS and foundational Java/programming. The highest-leverage next steps are upgrading Java to OOP + Data Structures, adopting Git daily, adding SQL + REST APIs, and then integrating Python & LLM APIs.',
      recommendedOrder: [
        'Java & Object-Oriented Programming',
        'Git & GitHub',
        'Data Structures & Algorithms',
        'SQL & Relational Databases',
        'REST APIs',
        'Python',
        'LLM API Integration',
        'Technical Communication',
      ],
      requiredSkills: [
        {
          name: 'HTML',
          targetLevel: 'Intermediate',
          category: 'Technical',
          whyImportant: 'Structures accessible, semantic web interfaces for software projects.',
          suggestedResource: 'MDN Web Docs Accessibility & Semantics Guide',
          practicalExercise: 'Audit an existing page for proper landmarks and form labels.',
        },
        {
          name: 'CSS',
          targetLevel: 'Intermediate',
          category: 'Technical',
          whyImportant: 'Enables responsive layouts across mobile and desktop viewports.',
          suggestedResource: 'Modern CSS Grid & Flexbox layout patterns',
          practicalExercise: 'Build a responsive 2-column dashboard without fixed pixel widths.',
        },
        {
          name: 'Java',
          targetLevel: 'Intermediate',
          category: 'Technical',
          whyImportant: 'Deepens object-oriented design and core CS interview fluency.',
          suggestedResource: 'Java Collections & OOP Design Patterns exercises',
          practicalExercise: 'Implement an in-memory course scheduler with unit tests.',
        },
        {
          name: 'Git & GitHub',
          targetLevel: 'Intermediate',
          category: 'Tool',
          whyImportant: 'Essential for version control, code collaboration, and portfolio proof.',
          suggestedResource: 'Pro Git Chapters 1–3 & branching labs',
          practicalExercise: 'Create a feature branch, open a PR, and resolve a merge conflict.',
        },
        {
          name: 'Data Structures & Algorithms',
          targetLevel: 'Intermediate',
          category: 'Technical',
          whyImportant: 'Core foundation for efficient software and technical internship screens.',
          suggestedResource: 'Structured DSA topic ladder (Arrays -> Trees -> Graphs)',
          practicalExercise: 'Solve 15 medium problems while explaining time/space trade-offs.',
        },
        {
          name: 'SQL',
          targetLevel: 'Intermediate',
          category: 'Technical',
          whyImportant: 'Backbone of persistent application data modeling and querying.',
          suggestedResource: 'PostgreSQL interactive SQL tutorial',
          practicalExercise: 'Write joins and aggregate queries across 4 normalized tables.',
        },
        {
          name: 'REST APIs',
          targetLevel: 'Intermediate',
          category: 'Technical',
          whyImportant: 'Connects web clients, databases, and external AI model endpoints cleanly.',
          suggestedResource: 'HTTP semantics & Express/Spring REST guide',
          practicalExercise: 'Build a validated JSON API with error handling and status codes.',
        },
        {
          name: 'Python & LLM APIs',
          targetLevel: 'Beginner',
          category: 'Technical',
          whyImportant: 'Unlocks structured AI workflows, prompt evaluation, and data scripts.',
          suggestedResource: 'Official @google/genai & Python JSON schema tutorials',
          practicalExercise: 'Build a server route that validates structured JSON model output.',
        },
      ],
    },
    projects: [
      {
        id: 'proj-arjun-1',
        title: 'CLI Study & Revision Scheduler',
        problemSolved:
          'Students forget spaced repetition schedules across multiple semester subjects.',
        description:
          'A clean command-line scheduler written in Java or Python that prioritizes topics based on exam dates and confidence ratings.',
        technologies: ['Java', 'OOP', 'File I/O', 'Unit Testing'],
        difficulty: 'Beginner',
        learningOutcomes: [
          'Practice object-oriented class design',
          'Write deterministic sorting & priority logic',
          'Add automated unit tests for edge cases',
        ],
        milestones: [
          'Design Topic and Schedule classes',
          'Implement priority queue ordering',
          'Persist schedule to local JSON/CSV file',
          'Write 5 unit tests and a clear README',
        ],
        suggestedDeliverable:
          'Public GitHub repository with CLI demo output and unit test instructions.',
        saved: true,
        addedToRoadmap: true,
        status: 'In Progress',
        githubUrl: '',
        source: 'sample',
      },
      {
        id: 'proj-arjun-2',
        title: 'Campus Event & Workshop API',
        problemSolved:
          'College club events are scattered across messaging groups with no central schedule or RSVP cap.',
        description:
          'A RESTful backend with SQL persistence supporting event creation, capacity checks, and category filtering.',
        technologies: ['REST APIs', 'SQL', 'Express or Spring Boot', 'Git'],
        difficulty: 'Intermediate',
        learningOutcomes: [
          'Design normalized relational database tables',
          'Validate request payloads and return proper HTTP codes',
          'Document API endpoints cleanly',
        ],
        milestones: [
          'Model events and registrations tables in SQL',
          'Build GET/POST/DELETE endpoints with validation',
          'Add category and date filters',
          'Write API integration tests',
        ],
        suggestedDeliverable:
          'GitHub repo containing SQL schema, API server, and sample curl/test collection.',
        saved: true,
        addedToRoadmap: false,
        status: 'Not Started',
        githubUrl: '',
        source: 'sample',
      },
      {
        id: 'proj-arjun-3',
        title: 'Structured Syllabus Note Summarizer',
        problemSolved:
          'Dense lecture notes are hard to turn into practice quizzes before exams.',
        description:
          'A full-stack web app that sends pasted notes to a server-side Gemini endpoint returning structured flashcards and key concepts.',
        technologies: ['HTML', 'CSS', 'TypeScript', 'REST APIs', 'Gemini API'],
        difficulty: 'Intermediate',
        learningOutcomes: [
          'Connect a responsive UI to a backend AI proxy',
          'Enforce structured JSON schemas on model output',
          'Handle loading and error states gracefully',
        ],
        milestones: [
          'Build responsive note input and card review UI',
          'Create server endpoint with JSON schema validation',
          'Add local study session persistence',
        ],
        suggestedDeliverable:
          'GitHub repository with architecture notes and environment setup docs.',
        saved: false,
        addedToRoadmap: false,
        status: 'Not Started',
        githubUrl: '',
        source: 'sample',
      },
      {
        id: 'proj-arjun-4',
        title: 'Code Complexity & Pattern Analyzer',
        problemSolved:
          'Beginners struggle to spot nested loops and inefficient data structure choices in practice solutions.',
        description:
          'An educational analyzer that inspects submitted code snippets, identifies common algorithmic patterns, and suggests test cases.',
        technologies: ['Python', 'Data Structures', 'APIs', 'Testing'],
        difficulty: 'Advanced',
        learningOutcomes: [
          'Combine AST/static analysis with structured LLM feedback',
          'Design reproducible test benchmarks',
          'Present technical trade-offs clearly',
        ],
        milestones: [
          'Build static loop/recursion detector',
          'Integrate structured edge-case generator',
          'Benchmark accuracy on 20 sample solutions',
        ],
        suggestedDeliverable:
          'Documented GitHub repository with evaluation suite and sample reports.',
        saved: false,
        addedToRoadmap: false,
        status: 'Not Started',
        githubUrl: '',
        source: 'sample',
      },
    ],
    opportunityTracking: {
      'opp-sample-1': {
        opportunityId: 'opp-sample-1',
        saved: true,
        status: 'Preparing',
        reminderEnabled: true,
        reminderDate: '2026-12-12',
        notes: 'Form a 3-person team with hostel CS peers.',
      },
      'opp-sample-5': {
        opportunityId: 'opp-sample-5',
        saved: true,
        status: 'Saved',
        reminderEnabled: false,
        reminderDate: '',
        notes: 'Good weekend Python refresher.',
      },
    },
    agentMessages: [
      {
        id: 'msg-demo-1',
        role: 'assistant',
        content:
          'Welcome back, Arjun. Looking at your 2nd-year B.Tech CS profile, you have completed 3 Foundation/OOP milestones and already have Intermediate HTML & CSS. Your biggest leverage right now is pairing Data Structures practice with SQL and REST APIs before attempting an AI integration project. Ask me anything about your weekly focus, skills, or internship readiness.',
        timestamp: now,
      },
    ],
    weeklyPlan: {
      source: 'sample',
      generatedAt: now,
      focusTheme: 'Bridge Java basics to Data Structures & finish CLI Scheduler',
      actions: [
        {
          id: 'wk-arjun-1',
          title: 'Solve 5 array & hash-map DSA problems with written complexity notes',
          category: 'Learning',
          description:
            'Focus on HashMap lookups and two-pointer patterns in Java rather than rushing volume.',
          estimatedTime: '4 hours',
          expectedOutcome:
            'Clear understanding of O(n) vs O(n^2) trade-offs for Phase 2 DSA milestone.',
          completed: false,
        },
        {
          id: 'wk-arjun-2',
          title: 'Complete persistence layer for CLI Study & Revision Scheduler',
          category: 'Project Work',
          description:
            'Add file saving/loading and 3 unit tests, then commit cleanly to your GitHub branch.',
          estimatedTime: '3.5 hours',
          expectedOutcome:
            'Move your first Beginner project from In Progress toward Completed.',
          completed: false,
        },
        {
          id: 'wk-arjun-3',
          title: 'Complete introductory SQL SELECT & JOIN exercises',
          category: 'Learning',
          description:
            'Work through 10 relational query exercises covering INNER JOIN and GROUP BY.',
          estimatedTime: '2.5 hours',
          expectedOutcome:
            'Close the first step of your missing SQL skill gap.',
          completed: false,
        },
        {
          id: 'wk-arjun-4',
          title: 'Draft team pitch for Sample Campus Applied AI Hackathon',
          category: 'Career Preparation',
          description:
            'Outline a realistic 36-hour problem statement and confirm 2 teammates.',
          estimatedTime: '1 hour',
          expectedOutcome:
            'Practical readiness for your next student hackathon opportunity.',
          completed: false,
        },
      ],
    },
  };
}

export function createBlankPersonalWorkspace(): WorkspaceState {
  return {
    profile: {
      fullName: '',
      email: '',
      location: '',
      ageRange: '',
      educationCategory: 'undergraduate',
      currentClassOrYear: '1st Year',
      degreeOrStream: '',
      institution: '',
      interests: [],
      strengths: [],
      workingStyles: [],
      skills: [],
      careerInterest: '',
      primaryGoal: '',
      commitmentLevel: 'Exploring options',
      timeline: '1 year',
      learningPreferences: ['Practical projects'],
      onboardingCompleted: false,
      updatedAt: new Date().toISOString(),
    },
    selectedCareerTitle: '',
    careerAnalysis: null,
    roadmap: null,
    skillGapReport: null,
    projects: [],
    opportunityTracking: {},
    agentMessages: [],
    weeklyPlan: null,
  };
}
