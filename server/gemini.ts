import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { GenerateContentParameters, GenerateContentResponse } from '@google/genai';
import type {
  AgentMessage,
  CareerAnalysis,
  CareerRoadmap,
  ProjectDifficulty,
  ProjectItem,
  SkillGapReport,
  StudentProfile,
  WeeklyActionPlan,
} from '../src/types/career.ts';
import {
  AiServiceError,
  GeminiServiceError,
  buildAgentPrompt,
  buildDiscoveryPrompt,
  buildProjectsPrompt,
  buildRoadmapPrompt,
  buildSkillGapPrompt,
  buildWeeklyPlanPrompt,
  getSafeErrorMetadata,
  normalizeDiscoveryResponse,
  normalizeProjectsResponse,
  normalizeRoadmapResponse,
  normalizeSkillGapResponse,
  normalizeWeeklyPlanResponse,
} from './aiShared.ts';
import type { AgentWorkspaceContext } from './aiShared.ts';

export { GeminiServiceError };
export type { AgentWorkspaceContext };

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

export function getGeminiModelName(): string {
  return PRIMARY_MODEL;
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
        `[CareerOS AI] [gemini] ${operation}: calling ${attempt.model} (attempt ${i + 1}/${attempts.length})`
      );
      const result = await ai.models.generateContent({
        ...params,
        model: attempt.model,
        config,
      });
      console.log(
        `[CareerOS AI] [gemini] ${operation}: succeeded via ${attempt.model} in ${Date.now() - startedAt}ms`
      );
      return result;
    } catch (err) {
      lastError = err;
      const meta = getSafeErrorMetadata(err);
      const transient = isTransientError(err);
      console.warn(
        `[CareerOS AI] [gemini] ${operation}: attempt ${i + 1} (${attempt.model}) failed in ${Date.now() - startedAt}ms ` +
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
  if (err instanceof AiServiceError) {
    throw err;
  }
  const { rawMessage, cleanMessage } = getSafeErrorMetadata(err);
  const lower = rawMessage.toLowerCase();

  // NOTE: Never emit HTTP 403/502/503/504 because reverse proxies may
  // intercept those status codes and replace JSON with HTML error pages.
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
      'Gemini is temporarily experiencing high demand across retries. Please wait a moment and click Retry, or load the Offline Reference Guide.',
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

export async function generateCareerDiscovery(
  profile: StudentProfile
): Promise<CareerAnalysis> {
  const ai = getAiClient();
  const { systemInstruction, userPrompt } = buildDiscoveryPrompt(profile);

  const response = await generateWithResilience(ai, 'discover', {
    contents: userPrompt,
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

  return normalizeDiscoveryResponse(response.text);
}

export async function generateCareerRoadmap(
  profile: StudentProfile,
  targetCareer: string
): Promise<CareerRoadmap> {
  const ai = getAiClient();
  const { systemInstruction, userPrompt } = buildRoadmapPrompt(profile, targetCareer);

  const response = await generateWithResilience(ai, 'roadmap', {
    contents: userPrompt,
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

  return normalizeRoadmapResponse(response.text, targetCareer);
}

export async function generateSkillGapAnalysis(
  profile: StudentProfile,
  targetCareer: string
): Promise<SkillGapReport> {
  const ai = getAiClient();
  const { systemInstruction, userPrompt } = buildSkillGapPrompt(profile, targetCareer);

  const response = await generateWithResilience(ai, 'skill-gap', {
    contents: userPrompt,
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

  return normalizeSkillGapResponse(response.text, targetCareer);
}

export async function generateProjectSuggestions(
  profile: StudentProfile,
  targetCareer: string,
  preferredDifficulty?: ProjectDifficulty
): Promise<ProjectItem[]> {
  const ai = getAiClient();
  const { systemInstruction, userPrompt } = buildProjectsPrompt(
    profile,
    targetCareer,
    preferredDifficulty
  );

  const response = await generateWithResilience(ai, 'projects', {
    contents: userPrompt,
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

  return normalizeProjectsResponse(response.text);
}

export async function askCareerAgent(
  context: AgentWorkspaceContext,
  history: AgentMessage[],
  userMessage: string
): Promise<string> {
  const ai = getAiClient();
  const { systemInstruction, userPrompt } = buildAgentPrompt(context, history, userMessage);

  const response = await generateWithResilience(ai, 'agent', {
    contents: userPrompt,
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
  const { systemInstruction, userPrompt } = buildWeeklyPlanPrompt(context);

  const response = await generateWithResilience(ai, 'weekly-plan', {
    contents: userPrompt,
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

  return normalizeWeeklyPlanResponse(response.text);
}
