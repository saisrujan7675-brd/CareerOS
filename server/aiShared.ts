import type {
  AgentMessage,
  CareerAnalysis,
  CareerRecommendation,
  CareerRoadmap,
  ProjectDifficulty,
  ProjectItem,
  RoadmapMilestone,
  RoadmapPhaseNumber,
  SkillGapReport,
  StudentProfile,
  WeeklyActionPlan,
} from '../src/types/career.ts';

export class AiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 424, code = 'AI_REQUEST_FAILED') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const GeminiServiceError = AiServiceError;

export interface AgentWorkspaceContext {
  profile: StudentProfile;
  selectedCareerTitle: string;
  roadmapSummary: {
    total: number;
    completed: number;
    percentage: number;
    nextTasks: string[];
  };
  skillSummary: {
    possessed: string[];
    needsImprovement: string[];
    missing: string[];
  };
  projectsSummary: Array<{ title: string; status: string }>;
}

export function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_API_KEY]')
    .replace(/gsk_[0-9A-Za-z_-]{10,}/g, '[REDACTED_API_KEY]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
}

export function extractCleanMessage(raw: string): string {
  const trimmed = redactSecrets(raw.trim());
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      if (parsed.error?.message) return redactSecrets(parsed.error.message);
      if (parsed.message) return redactSecrets(parsed.message);
    } catch {
      // fall through
    }
  }
  return trimmed;
}

export function getSafeErrorMetadata(err: unknown): {
  name: string;
  status?: number;
  code?: string;
  rawMessage: string;
  cleanMessage: string;
} {
  const record = (err && typeof err === 'object' ? err : {}) as {
    name?: unknown;
    status?: unknown;
    code?: unknown;
    message?: unknown;
  };
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof record.message === 'string'
        ? record.message
        : String(err);

  return {
    name:
      err instanceof Error
        ? err.name
        : typeof record.name === 'string'
          ? record.name
          : 'UnknownError',
    status: typeof record.status === 'number' ? record.status : undefined,
    code: typeof record.code === 'string' ? record.code : undefined,
    rawMessage: redactSecrets(rawMessage),
    cleanMessage: extractCleanMessage(rawMessage),
  };
}

export function parseJsonSafe<T>(rawText: string | undefined, fallbackError: string): T {
  if (!rawText || !rawText.trim()) {
    throw new AiServiceError(fallbackError, 424, 'EMPTY_AI_RESPONSE');
  }
  let cleaned = rawText.trim();
  // Strip markdown code fences if a non-strict model wraps JSON in ```json ... ```
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new AiServiceError(
      'AI returned an unexpected format. Please retry.',
      424,
      'INVALID_JSON'
    );
  }
}

export function summarizeProfileForPrompt(profile: StudentProfile): string {
  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  const interests = Array.isArray(profile.interests) ? profile.interests : [];
  const strengths = Array.isArray(profile.strengths) ? profile.strengths : [];
  const workingStyles = Array.isArray(profile.workingStyles) ? profile.workingStyles : [];
  const learningPreferences = Array.isArray(profile.learningPreferences)
    ? profile.learningPreferences
    : [];

  const skillsText =
    skills.length > 0
      ? skills.map((s) => `${s.name} (${s.proficiency})`).join(', ')
      : 'None listed yet';

  return [
    `Student Stage Name: ${profile.fullName}`,
    `Education Category: ${profile.educationCategory}`,
    `Current Class/Year: ${profile.currentClassOrYear || 'Not specified'}`,
    `Degree/Stream: ${profile.degreeOrStream || 'Not specified'}`,
    `Interests: ${interests.join(', ') || 'Not specified'}`,
    `Strengths: ${strengths.join(', ') || 'Not specified'}`,
    `Working Styles: ${workingStyles.join(', ') || 'Not specified'}`,
    `Current Skills: ${skillsText}`,
    `Career Interest: ${profile.careerInterest || 'Not specified'}`,
    `Commitment Level: ${profile.commitmentLevel || 'Not specified'}`,
    `Primary Goal: ${profile.primaryGoal || 'Not specified'}`,
    `Timeline: ${profile.timeline || 'Not specified'}`,
    `Learning Preferences: ${learningPreferences.join(', ') || 'Not specified'}`,
  ].join('\n');
}

export function buildDiscoveryPrompt(profile: StudentProfile): {
  systemInstruction: string;
  userPrompt: string;
} {
  const unsureMode =
    profile.commitmentLevel === 'Unsure' ||
    profile.commitmentLevel === 'Exploring options' ||
    (profile.careerInterest || '').toLowerCase().includes("don't know");

  const systemInstruction = `You are CareerOS Career Discovery Engine, an honest educational and career guidance advisor.
Adapt strictly to the student's education stage:
- School (Class 10/11/12): focus on stream selection, subject combinations, curiosity projects, and career exploration—never job placement.
- Intermediate (MPC/BiPC/MEC/CEC): focus on degree selection, entrance preparation, and foundational exploration.
- Undergraduate (1st/2nd year): focus on technical/domain skills, foundational projects, hackathons.
- Undergraduate (3rd/4th year): focus on internships, portfolio depth, and placement readiness.
- Postgraduate / Fresh Graduate: focus on specialization, job readiness, and targeted applications.
${unsureMode ? 'The student is still exploring or unsure: prioritize broad, clear exploration across complementary paths rather than forcing a rigid single track.' : ''}
CRITICAL RULES:
- Never guarantee employment, salary, or career success.
- Present recommendations as thoughtful guidance, not definitive aptitude diagnoses.
- Return 3 to 5 distinct career paths tailored specifically to this student's skills, interests, and stage.
- For each recommendation, learningDifficulty MUST be one of: "Foundational", "Moderate", "Challenging", "Intensive".`;

  const userPrompt = `Analyze this student profile and generate personalized career discovery guidance:\n\n${summarizeProfileForPrompt(profile)}`;
  return { systemInstruction, userPrompt };
}

export function normalizeDiscoveryResponse(rawText: string | undefined): CareerAnalysis {
  const parsed = parseJsonSafe<{
    exploratoryNote: string;
    recommendations: Array<
      Omit<CareerRecommendation, 'id' | 'learningDifficulty'> & { learningDifficulty: string }
    >;
    alternativePaths: string[];
    areasToExploreFurther: string[];
  }>(rawText, 'AI returned an empty career discovery response.');

  if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
    throw new AiServiceError('No career recommendations were returned.', 424, 'INVALID_AI_DATA');
  }

  const validDiffs = new Set(['Foundational', 'Moderate', 'Challenging', 'Intensive']);

  return {
    source: 'gemini',
    generatedAt: new Date().toISOString(),
    exploratoryNote:
      parsed.exploratoryNote ||
      'These pathways are tailored guidance based on your current background and interests—not guarantees or rigid aptitude verdicts.',
    recommendations: parsed.recommendations.slice(0, 5).map((rec, idx) => ({
      id: `career-gemini-${Date.now()}-${idx}`,
      title: rec.title,
      shortDescription: rec.shortDescription,
      whyItSuitsYou: rec.whyItSuitsYou,
      requiredEducation: rec.requiredEducation,
      technicalSkills: Array.isArray(rec.technicalSkills) ? rec.technicalSkills : [],
      softSkills: Array.isArray(rec.softSkills) ? rec.softSkills : [],
      learningDifficulty: (validDiffs.has(rec.learningDifficulty)
        ? rec.learningDifficulty
        : 'Moderate') as CareerRecommendation['learningDifficulty'],
      suggestedFirstSteps: Array.isArray(rec.suggestedFirstSteps) ? rec.suggestedFirstSteps : [],
      suggestedProjects: Array.isArray(rec.suggestedProjects) ? rec.suggestedProjects : [],
      recommendedNextAction: rec.recommendedNextAction,
    })),
    alternativePaths: Array.isArray(parsed.alternativePaths) ? parsed.alternativePaths : [],
    areasToExploreFurther: Array.isArray(parsed.areasToExploreFurther)
      ? parsed.areasToExploreFurther
      : [],
  };
}

const ROADMAP_PHASE_LABELS: Record<RoadmapPhaseNumber, string> = {
  1: 'PHASE 1: Foundation',
  2: 'PHASE 2: Core Skill Development',
  3: 'PHASE 3: Practical Learning',
  4: 'PHASE 4: Projects and Portfolio',
  5: 'PHASE 5: Career Preparation',
};

export function buildRoadmapPrompt(
  profile: StudentProfile,
  targetCareer: string
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = `You are CareerOS Roadmap Architect.
Generate a realistic, 5-phase career roadmap adapted to BOTH the target career AND the student's current education stage.
CRITICAL ADAPTATION RULES:
- For Class 10/11/12 school students: Phase 4 should be exploratory mini-projects/clubs, and Phase 5 should be stream selection, subject planning, and college awareness (NEVER job interviews or placement prep).
- For Intermediate students: Phase 5 should be entrance exam readiness & degree selection.
- For 1st/2nd year undergrads: Phase 5 should be hackathons, GitHub showcase & early internship exploration.
- For 3rd/4th year undergrads, postgrads, and fresh graduates: Phase 5 should be resume proof points, mock interviews & targeted applications.
Produce 2 to 3 concrete milestones per phase (10 to 15 total milestones, with phase integers 1 through 5 and priority "High", "Medium", or "Low"), respecting the student's existing skills and preferred learning styles.`;

  const userPrompt = `Target Career: ${targetCareer}\n\nStudent Profile:\n${summarizeProfileForPrompt(profile)}`;
  return { systemInstruction, userPrompt };
}

export function normalizeRoadmapResponse(
  rawText: string | undefined,
  targetCareer: string
): CareerRoadmap {
  const parsed = parseJsonSafe<{
    stageContextNote: string;
    milestones: Array<{
      phase: number;
      title: string;
      description: string;
      expectedDuration: string;
      priority: string;
      relatedSkills: string[];
      resourceOrActivity: string;
    }>;
  }>(rawText, 'AI returned an empty roadmap response.');

  if (!Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
    throw new AiServiceError('No roadmap milestones were returned.', 424, 'INVALID_AI_DATA');
  }

  const milestones: RoadmapMilestone[] = parsed.milestones.map((m, idx) => {
    const clampedPhase = Math.min(
      5,
      Math.max(1, Math.round(Number(m.phase) || 1))
    ) as RoadmapPhaseNumber;
    const priority = (['High', 'Medium', 'Low'].includes(m.priority)
      ? m.priority
      : 'Medium') as RoadmapMilestone['priority'];
    return {
      id: `rm-gemini-${Date.now()}-${idx}`,
      phase: clampedPhase,
      phaseLabel: ROADMAP_PHASE_LABELS[clampedPhase],
      title: m.title,
      description: m.description,
      expectedDuration: m.expectedDuration,
      priority,
      relatedSkills: Array.isArray(m.relatedSkills) ? m.relatedSkills : [],
      completed: false,
      resourceOrActivity: m.resourceOrActivity,
      isPersonal: false,
    };
  });

  return {
    source: 'gemini',
    targetCareer,
    generatedAt: new Date().toISOString(),
    stageContextNote: parsed.stageContextNote,
    milestones,
  };
}

export function buildSkillGapPrompt(
  profile: StudentProfile,
  targetCareer: string
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = `You are CareerOS Skill Intelligence Engine.
Analyze the target career and the student's education stage and current skills.
Identify 8 to 10 essential skills (mix of Technical, Tool, and Soft skills) required for this stage and career path, ordered logically from foundational to advanced.
For each skill, targetLevel MUST be "Beginner", "Intermediate", or "Advanced", and category MUST be "Technical", "Soft", or "Tool".
Do not invent fake scores. Provide specific, actionable resources and a concrete practical exercise for each skill.`;

  const userPrompt = `Target Career: ${targetCareer}\n\nStudent Profile:\n${summarizeProfileForPrompt(profile)}`;
  return { systemInstruction, userPrompt };
}

export function normalizeSkillGapResponse(
  rawText: string | undefined,
  targetCareer: string
): SkillGapReport {
  const parsed = parseJsonSafe<{
    learningPlanSummary: string;
    recommendedOrder: string[];
    requiredSkills: Array<{
      name: string;
      targetLevel: string;
      category: string;
      whyImportant: string;
      suggestedResource: string;
      practicalExercise: string;
    }>;
  }>(rawText, 'AI returned an empty skill-gap analysis.');

  if (!Array.isArray(parsed.requiredSkills) || parsed.requiredSkills.length === 0) {
    throw new AiServiceError('No required skills were returned.', 424, 'INVALID_AI_DATA');
  }

  return {
    source: 'gemini',
    targetCareer,
    generatedAt: new Date().toISOString(),
    learningPlanSummary: parsed.learningPlanSummary,
    recommendedOrder: Array.isArray(parsed.recommendedOrder)
      ? parsed.recommendedOrder
      : parsed.requiredSkills.map((s) => s.name),
    requiredSkills: parsed.requiredSkills.map((s) => ({
      name: s.name,
      targetLevel: (['Beginner', 'Intermediate', 'Advanced'].includes(s.targetLevel)
        ? s.targetLevel
        : 'Intermediate') as SkillGapReport['requiredSkills'][number]['targetLevel'],
      category: (['Technical', 'Soft', 'Tool'].includes(s.category)
        ? s.category
        : 'Technical') as SkillGapReport['requiredSkills'][number]['category'],
      whyImportant: s.whyImportant,
      suggestedResource: s.suggestedResource,
      practicalExercise: s.practicalExercise,
    })),
  };
}

export function buildProjectsPrompt(
  profile: StudentProfile,
  targetCareer: string,
  preferredDifficulty?: ProjectDifficulty
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = `You are CareerOS Project Builder.
Recommend 3 to 4 practical, portfolio-worthy projects tailored to the student's education stage, current skills, missing skills, and career goal.
Include a mix of Beginner, Intermediate, and Advanced projects (or emphasize ${preferredDifficulty || 'balanced'} difficulty if requested).
For each project, difficulty MUST be "Beginner", "Intermediate", or "Advanced".
Never claim a GitHub repository has already been created or published—provide a suggested deliverable structure.`;

  const userPrompt = `Target Career: ${targetCareer}\nDifficulty Preference: ${preferredDifficulty || 'Balanced mix'}\n\nStudent Profile:\n${summarizeProfileForPrompt(profile)}`;
  return { systemInstruction, userPrompt };
}

export function normalizeProjectsResponse(rawText: string | undefined): ProjectItem[] {
  const parsed = parseJsonSafe<{
    projects: Array<{
      title: string;
      problemSolved: string;
      description: string;
      technologies: string[];
      difficulty: string;
      learningOutcomes: string[];
      milestones: string[];
      suggestedDeliverable: string;
    }>;
  }>(rawText, 'AI returned empty project suggestions.');

  if (!Array.isArray(parsed.projects) || parsed.projects.length === 0) {
    throw new AiServiceError('No projects were returned.', 424, 'INVALID_AI_DATA');
  }

  return parsed.projects.map((p, idx) => ({
    id: `proj-gemini-${Date.now()}-${idx}`,
    title: p.title,
    problemSolved: p.problemSolved,
    description: p.description,
    technologies: Array.isArray(p.technologies) ? p.technologies : [],
    difficulty: (['Beginner', 'Intermediate', 'Advanced'].includes(p.difficulty)
      ? p.difficulty
      : 'Intermediate') as ProjectDifficulty,
    learningOutcomes: Array.isArray(p.learningOutcomes) ? p.learningOutcomes : [],
    milestones: Array.isArray(p.milestones) ? p.milestones : [],
    suggestedDeliverable: p.suggestedDeliverable,
    saved: false,
    addedToRoadmap: false,
    status: 'Not Started',
    githubUrl: '',
    source: 'gemini',
  }));
}

export function buildAgentPrompt(
  context: AgentWorkspaceContext,
  history: AgentMessage[],
  userMessage: string
): { systemInstruction: string; userPrompt: string } {
  const contextBlock = [
    `Student Profile:\n${summarizeProfileForPrompt(context.profile)}`,
    `Selected Career Target: ${context.selectedCareerTitle || 'Exploring'}`,
    `Roadmap Progress: ${context.roadmapSummary.completed}/${context.roadmapSummary.total} tasks completed (${context.roadmapSummary.percentage}%). Next pending tasks: ${context.roadmapSummary.nextTasks.join('; ') || 'None yet'}`,
    `Skills Possessed: ${context.skillSummary.possessed.join(', ') || 'None matched yet'}`,
    `Skills Needing Improvement: ${context.skillSummary.needsImprovement.join(', ') || 'None'}`,
    `Missing Skills: ${context.skillSummary.missing.join(', ') || 'None identified yet'}`,
    `Tracked Projects: ${context.projectsSummary.map((p) => `${p.title} (${p.status})`).join('; ') || 'None yet'}`,
  ].join('\n\n');

  const recentHistory = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Student' : 'CareerOS Agent'}: ${m.content}`)
    .join('\n');

  const systemInstruction = `You are the CareerOS Career Agent.
Be specific, grounded, and practical.
RULES:
1. Reference the student's actual education stage, saved skills, skill gaps, roadmap tasks, and projects from the context below.
2. Give concrete, realistic next steps—avoid generic motivational fluff.
3. Explain uncertainty honestly when assessing readiness (e.g., internships or job applications). Never guarantee employment or salary.
4. Never claim to have modified the user's roadmap, created a GitHub repo, or submitted an application on their behalf.
5. Keep responses crisp, structured with clear short paragraphs or bullet points, and directly answer the question.`;

  const userPrompt = `STUDENT WORKSPACE CONTEXT:\n${contextBlock}\n\nRECENT CONVERSATION:\n${recentHistory || 'New conversation'}\n\nCURRENT QUESTION:\n${userMessage}`;
  return { systemInstruction, userPrompt };
}

export function buildWeeklyPlanPrompt(context: AgentWorkspaceContext): {
  systemInstruction: string;
  userPrompt: string;
} {
  const contextBlock = [
    `Student Profile:\n${summarizeProfileForPrompt(context.profile)}`,
    `Selected Career: ${context.selectedCareerTitle || 'Exploring'}`,
    `Roadmap Progress: ${context.roadmapSummary.completed}/${context.roadmapSummary.total} (${context.roadmapSummary.percentage}%). Upcoming: ${context.roadmapSummary.nextTasks.join('; ') || 'Generate roadmap'}`,
    `Missing/Improve Skills: ${[...context.skillSummary.needsImprovement, ...context.skillSummary.missing].join(', ') || 'None listed'}`,
    `Active Projects: ${context.projectsSummary.map((p) => `${p.title} (${p.status})`).join('; ') || 'None started'}`,
  ].join('\n\n');

  const systemInstruction = `You are CareerOS Weekly Planner.
Create a realistic, high-leverage Weekly Action Plan with 3 to 5 priority actions spanning "Learning", "Project Work", and "Career Preparation" appropriate for the student's education stage.`;

  const userPrompt = `Generate a weekly action plan for this student:\n\n${contextBlock}`;
  return { systemInstruction, userPrompt };
}

export function normalizeWeeklyPlanResponse(rawText: string | undefined): WeeklyActionPlan {
  const parsed = parseJsonSafe<{
    focusTheme: string;
    actions: Array<{
      title: string;
      category: string;
      description: string;
      estimatedTime: string;
      expectedOutcome: string;
    }>;
  }>(rawText, 'AI returned an empty weekly action plan.');

  if (!Array.isArray(parsed.actions) || parsed.actions.length === 0) {
    throw new AiServiceError('No weekly actions were returned.', 424, 'INVALID_AI_DATA');
  }

  const validCats = new Set(['Learning', 'Project Work', 'Career Preparation']);

  return {
    source: 'gemini',
    generatedAt: new Date().toISOString(),
    focusTheme: parsed.focusTheme || 'Focused skill and project progress',
    actions: parsed.actions.slice(0, 5).map((a, idx) => ({
      id: `week-gemini-${Date.now()}-${idx}`,
      title: a.title,
      category: (validCats.has(a.category)
        ? a.category
        : 'Learning') as WeeklyActionPlan['actions'][number]['category'],
      description: a.description,
      estimatedTime: a.estimatedTime,
      expectedOutcome: a.expectedOutcome,
      completed: false,
    })),
  };
}
