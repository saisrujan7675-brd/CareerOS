import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { GenerateContentParameters, GenerateContentResponse } from '@google/genai';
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

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

export class GeminiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 424, code = 'AI_REQUEST_FAILED') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function isGeminiKeyConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.warn('[CareerOS AI] Configuration missing: GEMINI_API_KEY is not set.');
    throw new GeminiServiceError(
      'Gemini AI is not configured yet (GEMINI_API_KEY is missing). Configure GEMINI_API_KEY in Settings > Secrets to generate live AI guidance, or load the Offline Reference Guide below.',
      424,
      'API_KEY_MISSING'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_API_KEY]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
}

function extractCleanMessage(raw: string): string {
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

function getSafeErrorMetadata(err: unknown): {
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
    name: err instanceof Error ? err.name : typeof record.name === 'string' ? record.name : 'UnknownError',
    status: typeof record.status === 'number' ? record.status : undefined,
    code: typeof record.code === 'string' ? record.code : undefined,
    rawMessage: redactSecrets(rawMessage),
    cleanMessage: extractCleanMessage(rawMessage),
  };
}

function isLocationUnsupportedError(rawMessage: string): boolean {
  const lower = rawMessage.toLowerCase();
  return (
    lower.includes('user location is not supported') ||
    (lower.includes('failed_precondition') && lower.includes('location'))
  );
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithResilience(
  ai: GoogleGenAI,
  operation: string,
  params: Omit<GenerateContentParameters, 'model'>
): Promise<GenerateContentResponse> {
  const startedAt = Date.now();
  const attempts: Array<{ model: string; delayMs: number; useThinkingLow: boolean }> = [
    { model: PRIMARY_MODEL, delayMs: 0, useThinkingLow: true },
    { model: PRIMARY_MODEL, delayMs: 900, useThinkingLow: true },
    { model: FALLBACK_MODEL, delayMs: 500, useThinkingLow: false },
  ];

  let lastError: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }

    const config = { ...(params.config ?? {}) };
    if (attempt.useThinkingLow) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    } else {
      delete config.thinkingConfig;
    }

    try {
      console.log(
        `[CareerOS AI] ${operation}: calling ${attempt.model} (attempt ${i + 1}/${attempts.length})`
      );
      const result = await ai.models.generateContent({
        ...params,
        model: attempt.model,
        config,
      });
      console.log(
        `[CareerOS AI] ${operation}: succeeded via ${attempt.model} in ${Date.now() - startedAt}ms`
      );
      return result;
    } catch (err) {
      lastError = err;
      const meta = getSafeErrorMetadata(err);
      const transient = isTransientError(err);
      console.warn(
        `[CareerOS AI] ${operation}: attempt ${i + 1} (${attempt.model}) failed in ${Date.now() - startedAt}ms ` +
          `(name=${meta.name}, status=${meta.status ?? 'n/a'}, code=${meta.code ?? 'n/a'}, transient=${transient}): ${meta.cleanMessage}`
      );
      if (isLocationUnsupportedError(meta.rawMessage)) {
        console.error(
          `[CareerOS AI] Diagnostic: Google Gemini rejected the request due to the host server's outbound IP/region ` +
            `(renderHosted=${Boolean(process.env.RENDER)}, renderRegion=${process.env.RENDER_REGION || 'unset'}). ` +
            `Skipping retries/fallback because location restrictions apply to all models from this region.`
        );
      }
      if (!transient) {
        break;
      }
    }
  }

  mapGeminiError(lastError);
}

function mapGeminiError(err: unknown): never {
  if (err instanceof GeminiServiceError) {
    throw err;
  }
  const { rawMessage, cleanMessage } = getSafeErrorMetadata(err);
  const lower = rawMessage.toLowerCase();

  // NOTE: Never emit HTTP 403/502/503/504 because AI Studio's nginx proxy
  // intercepts those status codes and replaces JSON with HTML warmup/forbidden pages.
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    throw new GeminiServiceError(
      'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets and try again.',
      401,
      'API_KEY_INVALID'
    );
  }
  if (isLocationUnsupportedError(rawMessage)) {
    throw new GeminiServiceError(
      `Gemini request failed: ${cleanMessage} (Google Gemini API rejected this server's deployment region/outbound IP.)`,
      424,
      'LOCATION_UNSUPPORTED'
    );
  }
  if (lower.includes('429') || lower.includes('resource_exhausted')) {
    throw new GeminiServiceError(
      'Gemini API rate limit reached. Please wait a few seconds and retry.',
      429,
      'RATE_LIMITED'
    );
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    throw new GeminiServiceError(
      'Gemini is temporarily experiencing high demand across retries. Please wait a moment and click Retry with Gemini, or load the Offline Reference Guide.',
      424,
      'MODEL_BUSY'
    );
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    throw new GeminiServiceError(
      'Configured Gemini model could not be reached. Please retry shortly.',
      424,
      'MODEL_UNAVAILABLE'
    );
  }
  throw new GeminiServiceError(
    `Gemini request failed: ${cleanMessage}`,
    424,
    'UPSTREAM_ERROR'
  );
}

function summarizeProfileForPrompt(profile: StudentProfile): string {
  const skillsText =
    profile.skills.length > 0
      ? profile.skills.map((s) => `${s.name} (${s.proficiency})`).join(', ')
      : 'None listed yet';

  return [
    `Student Stage Name: ${profile.fullName}`,
    `Education Category: ${profile.educationCategory}`,
    `Current Class/Year: ${profile.currentClassOrYear}`,
    `Degree/Stream: ${profile.degreeOrStream}`,
    `Interests: ${profile.interests.join(', ') || 'Not specified'}`,
    `Strengths: ${profile.strengths.join(', ') || 'Not specified'}`,
    `Working Styles: ${profile.workingStyles.join(', ') || 'Not specified'}`,
    `Current Skills: ${skillsText}`,
    `Career Interest: ${profile.careerInterest}`,
    `Commitment Level: ${profile.commitmentLevel}`,
    `Primary Goal: ${profile.primaryGoal}`,
    `Timeline: ${profile.timeline}`,
    `Learning Preferences: ${profile.learningPreferences.join(', ')}`,
  ].join('\n');
}

function parseJsonSafe<T>(rawText: string | undefined, fallbackError: string): T {
  if (!rawText || !rawText.trim()) {
    throw new GeminiServiceError(fallbackError, 424, 'EMPTY_AI_RESPONSE');
  }
  try {
    return JSON.parse(rawText.trim()) as T;
  } catch {
    throw new GeminiServiceError(
      'Gemini returned an unexpected format. Please retry.',
      424,
      'INVALID_JSON'
    );
  }
}

export async function generateCareerDiscovery(
  profile: StudentProfile
): Promise<CareerAnalysis> {
  const ai = getAiClient();
  const unsureMode =
    profile.commitmentLevel === 'Unsure' ||
    profile.commitmentLevel === 'Exploring options' ||
    profile.careerInterest.toLowerCase().includes("don't know");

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
- Return 3 to 5 distinct career paths tailored specifically to this student's skills, interests, and stage.`;

  const response = await generateWithResilience(ai, 'discover', {
    contents: `Analyze this student profile and generate personalized career discovery guidance:\n\n${summarizeProfileForPrompt(profile)}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          exploratoryNote: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                shortDescription: { type: Type.STRING },
                whyItSuitsYou: { type: Type.STRING },
                requiredEducation: { type: Type.STRING },
                technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                softSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                learningDifficulty: { type: Type.STRING },
                suggestedFirstSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedNextAction: { type: Type.STRING },
              },
              required: [
                'title',
                'shortDescription',
                'whyItSuitsYou',
                'requiredEducation',
                'technicalSkills',
                'softSkills',
                'learningDifficulty',
                'suggestedFirstSteps',
                'suggestedProjects',
                'recommendedNextAction',
              ],
            },
          },
          alternativePaths: { type: Type.ARRAY, items: { type: Type.STRING } },
          areasToExploreFurther: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'exploratoryNote',
          'recommendations',
          'alternativePaths',
          'areasToExploreFurther',
        ],
      },
    },
  });

  const parsed = parseJsonSafe<{
    exploratoryNote: string;
    recommendations: Array<Omit<CareerRecommendation, 'id' | 'learningDifficulty'> & { learningDifficulty: string }>;
    alternativePaths: string[];
    areasToExploreFurther: string[];
  }>(response.text, 'Gemini returned an empty career discovery response.');

  if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
    throw new GeminiServiceError('No career recommendations were returned.', 424, 'INVALID_AI_DATA');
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

export async function generateCareerRoadmap(
  profile: StudentProfile,
  targetCareer: string
): Promise<CareerRoadmap> {
  const ai = getAiClient();

  const phaseLabels: Record<RoadmapPhaseNumber, string> = {
    1: 'PHASE 1: Foundation',
    2: 'PHASE 2: Core Skill Development',
    3: 'PHASE 3: Practical Learning',
    4: 'PHASE 4: Projects and Portfolio',
    5: 'PHASE 5: Career Preparation',
  };

  const systemInstruction = `You are CareerOS Roadmap Architect.
Generate a realistic, 5-phase career roadmap adapted to BOTH the target career AND the student's current education stage.
CRITICAL ADAPTATION RULES:
- For Class 10/11/12 school students: Phase 4 should be exploratory mini-projects/clubs, and Phase 5 should be stream selection, subject planning, and college awareness (NEVER job interviews or placement prep).
- For Intermediate students: Phase 5 should be entrance exam readiness & degree selection.
- For 1st/2nd year undergrads: Phase 5 should be hackathons, GitHub showcase & early internship exploration.
- For 3rd/4th year undergrads, postgrads, and fresh graduates: Phase 5 should be resume proof points, mock interviews & targeted applications.
Produce 2 to 3 concrete milestones per phase (10 to 15 total milestones), respecting the student's existing skills and preferred learning styles.`;

  const response = await generateWithResilience(ai, 'roadmap', {
    contents: `Target Career: ${targetCareer}\n\nStudent Profile:\n${summarizeProfileForPrompt(profile)}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          stageContextNote: { type: Type.STRING },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phase: { type: Type.INTEGER },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                expectedDuration: { type: Type.STRING },
                priority: { type: Type.STRING },
                relatedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                resourceOrActivity: { type: Type.STRING },
              },
              required: [
                'phase',
                'title',
                'description',
                'expectedDuration',
                'priority',
                'relatedSkills',
                'resourceOrActivity',
              ],
            },
          },
        },
        required: ['stageContextNote', 'milestones'],
      },
    },
  });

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
  }>(response.text, 'Gemini returned an empty roadmap response.');

  if (!Array.isArray(parsed.milestones) || parsed.milestones.length === 0) {
    throw new GeminiServiceError('No roadmap milestones were returned.', 424, 'INVALID_AI_DATA');
  }

  const milestones: RoadmapMilestone[] = parsed.milestones.map((m, idx) => {
    const clampedPhase = Math.min(5, Math.max(1, Math.round(Number(m.phase) || 1))) as RoadmapPhaseNumber;
    const priority = (['High', 'Medium', 'Low'].includes(m.priority)
      ? m.priority
      : 'Medium') as RoadmapMilestone['priority'];
    return {
      id: `rm-gemini-${Date.now()}-${idx}`,
      phase: clampedPhase,
      phaseLabel: phaseLabels[clampedPhase],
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

export async function generateSkillGapAnalysis(
  profile: StudentProfile,
  targetCareer: string
): Promise<SkillGapReport> {
  const ai = getAiClient();

  const systemInstruction = `You are CareerOS Skill Intelligence Engine.
Analyze the target career and the student's education stage and current skills.
Identify 8 to 10 essential skills (mix of Technical, Tool, and Soft skills) required for this stage and career path, ordered logically from foundational to advanced.
Do not invent fake scores. Provide specific, actionable resources and a concrete practical exercise for each skill.`;

  const response = await generateWithResilience(ai, 'skill-gap', {
    contents: `Target Career: ${targetCareer}\n\nStudent Profile:\n${summarizeProfileForPrompt(profile)}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          learningPlanSummary: { type: Type.STRING },
          recommendedOrder: { type: Type.ARRAY, items: { type: Type.STRING } },
          requiredSkills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                targetLevel: { type: Type.STRING },
                category: { type: Type.STRING },
                whyImportant: { type: Type.STRING },
                suggestedResource: { type: Type.STRING },
                practicalExercise: { type: Type.STRING },
              },
              required: [
                'name',
                'targetLevel',
                'category',
                'whyImportant',
                'suggestedResource',
                'practicalExercise',
              ],
            },
          },
        },
        required: ['learningPlanSummary', 'recommendedOrder', 'requiredSkills'],
      },
    },
  });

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
  }>(response.text, 'Gemini returned an empty skill-gap analysis.');

  if (!Array.isArray(parsed.requiredSkills) || parsed.requiredSkills.length === 0) {
    throw new GeminiServiceError('No required skills were returned.', 424, 'INVALID_AI_DATA');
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

export async function generateProjectSuggestions(
  profile: StudentProfile,
  targetCareer: string,
  preferredDifficulty?: ProjectDifficulty
): Promise<ProjectItem[]> {
  const ai = getAiClient();

  const systemInstruction = `You are CareerOS Project Builder.
Recommend 3 to 4 practical, portfolio-worthy projects tailored to the student's education stage, current skills, missing skills, and career goal.
Include a mix of Beginner, Intermediate, and Advanced projects (or emphasize ${preferredDifficulty || 'balanced'} difficulty if requested).
Never claim a GitHub repository has already been created or published—provide a suggested deliverable structure.`;

  const response = await generateWithResilience(ai, 'projects', {
    contents: `Target Career: ${targetCareer}\nDifficulty Preference: ${preferredDifficulty || 'Balanced mix'}\n\nStudent Profile:\n${summarizeProfileForPrompt(profile)}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          projects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                problemSolved: { type: Type.STRING },
                description: { type: Type.STRING },
                technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                difficulty: { type: Type.STRING },
                learningOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
                milestones: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedDeliverable: { type: Type.STRING },
              },
              required: [
                'title',
                'problemSolved',
                'description',
                'technologies',
                'difficulty',
                'learningOutcomes',
                'milestones',
                'suggestedDeliverable',
              ],
            },
          },
        },
        required: ['projects'],
      },
    },
  });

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
  }>(response.text, 'Gemini returned empty project suggestions.');

  if (!Array.isArray(parsed.projects) || parsed.projects.length === 0) {
    throw new GeminiServiceError('No projects were returned.', 424, 'INVALID_AI_DATA');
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

export async function askCareerAgent(
  context: AgentWorkspaceContext,
  history: AgentMessage[],
  userMessage: string
): Promise<string> {
  const ai = getAiClient();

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

  const response = await generateWithResilience(ai, 'agent', {
    contents: `STUDENT WORKSPACE CONTEXT:\n${contextBlock}\n\nRECENT CONVERSATION:\n${recentHistory || 'New conversation'}\n\nCURRENT QUESTION:\n${userMessage}`,
    config: {
      systemInstruction,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new GeminiServiceError('Career Agent returned an empty response.', 424, 'EMPTY_AI_RESPONSE');
  }
  return text;
}

export async function generateWeeklyActionPlan(
  context: AgentWorkspaceContext
): Promise<WeeklyActionPlan> {
  const ai = getAiClient();

  const contextBlock = [
    `Student Profile:\n${summarizeProfileForPrompt(context.profile)}`,
    `Selected Career: ${context.selectedCareerTitle || 'Exploring'}`,
    `Roadmap Progress: ${context.roadmapSummary.completed}/${context.roadmapSummary.total} (${context.roadmapSummary.percentage}%). Upcoming: ${context.roadmapSummary.nextTasks.join('; ') || 'Generate roadmap'}`,
    `Missing/Improve Skills: ${[...context.skillSummary.needsImprovement, ...context.skillSummary.missing].join(', ') || 'None listed'}`,
    `Active Projects: ${context.projectsSummary.map((p) => `${p.title} (${p.status})`).join('; ') || 'None started'}`,
  ].join('\n\n');

  const systemInstruction = `You are CareerOS Weekly Planner.
Create a realistic, high-leverage Weekly Action Plan with 3 to 5 priority actions spanning Learning, Project Work, and Career Preparation appropriate for the student's education stage.`;

  const response = await generateWithResilience(ai, 'weekly-plan', {
    contents: `Generate a weekly action plan for this student:\n\n${contextBlock}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          focusTheme: { type: Type.STRING },
          actions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: { type: Type.STRING },
                description: { type: Type.STRING },
                estimatedTime: { type: Type.STRING },
                expectedOutcome: { type: Type.STRING },
              },
              required: [
                'title',
                'category',
                'description',
                'estimatedTime',
                'expectedOutcome',
              ],
            },
          },
        },
        required: ['focusTheme', 'actions'],
      },
    },
  });

  const parsed = parseJsonSafe<{
    focusTheme: string;
    actions: Array<{
      title: string;
      category: string;
      description: string;
      estimatedTime: string;
      expectedOutcome: string;
    }>;
  }>(response.text, 'Gemini returned an empty weekly action plan.');

  if (!Array.isArray(parsed.actions) || parsed.actions.length === 0) {
    throw new GeminiServiceError('No weekly actions were returned.', 424, 'INVALID_AI_DATA');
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
