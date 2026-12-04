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
  buildAgentPrompt,
  buildDiscoveryPrompt,
  buildProjectsPrompt,
  buildRoadmapPrompt,
  buildSkillGapPrompt,
  buildWeeklyPlanPrompt,
  extractCleanMessage,
  getSafeErrorMetadata,
  normalizeDiscoveryResponse,
  normalizeProjectsResponse,
  normalizeRoadmapResponse,
  normalizeSkillGapResponse,
  normalizeWeeklyPlanResponse,
  redactSecrets,
} from './aiShared.ts';
import type { AgentWorkspaceContext } from './aiShared.ts';

const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
const DEFAULT_GROQ_FALLBACK_MODEL = 'openai/gpt-oss-20b';
const REQUEST_TIMEOUT_MS = 45_000;

interface JsonSchemaFormat {
  name: string;
  schema: Record<string, unknown>;
}

export function getGroqModelName(): string {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
}

function getGroqFallbackModelName(): string {
  return process.env.GROQ_FALLBACK_MODEL?.trim() || DEFAULT_GROQ_FALLBACK_MODEL;
}

export function isGroqKeyConfigured(): boolean {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GROQ_API_KEY');
}

function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GROQ_API_KEY') {
    console.warn('[CareerOS AI] Configuration missing: GROQ_API_KEY is not set.');
    throw new AiServiceError(
      'Groq AI is not configured yet (GROQ_API_KEY is missing). Set GROQ_API_KEY in your environment variables or load the Offline Reference Guide below.',
      424,
      'API_KEY_MISSING'
    );
  }
  return apiKey;
}

function supportsStrictJsonSchema(model: string): boolean {
  return model.startsWith('openai/gpt-oss-');
}

function isTransientGroqError(err: unknown): boolean {
  if (err instanceof AiServiceError) {
    return err.status === 429 || err.status === 408 || err.status === 502 || err.status === 503 || err.status === 504;
  }
  const meta = getSafeErrorMetadata(err);
  const lower = meta.rawMessage.toLowerCase();
  return (
    meta.status === 429 ||
    meta.status === 500 ||
    meta.status === 502 ||
    meta.status === 503 ||
    meta.status === 504 ||
    lower.includes('rate_limit') ||
    lower.includes('429') ||
    lower.includes('503') ||
    lower.includes('overloaded') ||
    lower.includes('unavailable') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed') ||
    meta.name === 'AbortError'
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mapGroqError(err: unknown): never {
  if (err instanceof AiServiceError) {
    if (err.status === 429) {
      throw new AiServiceError(
        'Groq API rate limit reached. Please wait a few seconds and retry.',
        429,
        'RATE_LIMITED'
      );
    }
    if (err.status === 502 || err.status === 503 || err.status === 504) {
      throw new AiServiceError(
        'Groq is temporarily experiencing high demand across retries. Please wait a moment and retry, or load the Offline Reference Guide.',
        424,
        'MODEL_BUSY'
      );
    }
    throw err;
  }

  const meta = getSafeErrorMetadata(err);
  const lower = meta.rawMessage.toLowerCase();

  if (meta.name === 'AbortError' || lower.includes('timed out')) {
    throw new AiServiceError(
      'Groq API request timed out. Please wait a moment and retry.',
      408,
      'REQUEST_TIMEOUT'
    );
  }
  if (
    meta.status === 401 ||
    meta.status === 403 ||
    lower.includes('invalid_api_key') ||
    lower.includes('invalid api key') ||
    lower.includes('unauthorized')
  ) {
    throw new AiServiceError(
      'Groq API key was rejected. Please verify GROQ_API_KEY in your environment variables and try again.',
      401,
      'API_KEY_INVALID'
    );
  }
  if (meta.status === 429 || lower.includes('rate_limit')) {
    throw new AiServiceError(
      'Groq API rate limit reached. Please wait a few seconds and retry.',
      429,
      'RATE_LIMITED'
    );
  }
  if (
    meta.status === 502 ||
    meta.status === 503 ||
    meta.status === 504 ||
    lower.includes('overloaded') ||
    lower.includes('unavailable')
  ) {
    throw new AiServiceError(
      'Groq is temporarily experiencing high demand across retries. Please wait a moment and retry, or load the Offline Reference Guide.',
      424,
      'MODEL_BUSY'
    );
  }
  if (meta.status === 404 || lower.includes('model_not_found')) {
    throw new AiServiceError(
      'Configured Groq model could not be reached. Please verify GROQ_MODEL and retry.',
      424,
      'MODEL_UNAVAILABLE'
    );
  }

  throw new AiServiceError(`Groq request failed: ${meta.cleanMessage}`, 424, 'UPSTREAM_ERROR');
}

interface GroqChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
    finish_reason?: string | null;
  }>;
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
}

async function callGroqChatCompletion(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
  jsonSchema?: JsonSchemaFormat;
}): Promise<string> {
  const { apiKey, model, systemInstruction, userPrompt, jsonSchema } = params;

  const useStrictSchema = Boolean(jsonSchema && supportsStrictJsonSchema(model));
  const systemContent =
    jsonSchema && !useStrictSchema
      ? `${systemInstruction}\n\nRespond ONLY with a single valid JSON object matching this schema:\n${JSON.stringify(jsonSchema.schema)}`
      : systemInstruction;

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: systemContent },
      { role: 'user', content: userPrompt },
    ],
    temperature: jsonSchema ? 0.3 : 0.6,
  };

  if (model.startsWith('openai/gpt-oss-')) {
    body.reasoning_effort = 'low';
  }

  if (jsonSchema) {
    body.response_format = useStrictSchema
      ? {
          type: 'json_schema',
          json_schema: {
            name: jsonSchema.name,
            strict: true,
            schema: jsonSchema.schema,
          },
        }
      : { type: 'json_object' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  const rawText = await response.text();
  let parsed: GroqChatCompletionResponse | null = null;
  try {
    parsed = JSON.parse(rawText) as GroqChatCompletionResponse;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const errMsg = parsed?.error?.message
      ? redactSecrets(parsed.error.message)
      : extractCleanMessage(rawText) || `HTTP ${response.status}`;
    const errCode = parsed?.error?.code || parsed?.error?.type || 'GROQ_HTTP_ERROR';
    const err = new AiServiceError(errMsg, response.status, errCode);
    if (response.status === 401 || response.status === 403) {
      throw new AiServiceError(
        'Groq API key was rejected. Please verify GROQ_API_KEY in your environment variables and try again.',
        401,
        'API_KEY_INVALID'
      );
    }
    if (response.status === 404 || errCode === 'model_not_found') {
      throw new AiServiceError(
        `Configured Groq model (${model}) could not be reached. Please verify GROQ_MODEL.`,
        424,
        'MODEL_UNAVAILABLE'
      );
    }
    throw err;
  }

  const content = parsed?.choices?.[0]?.message?.content;
  if (!content || !content.trim()) {
    throw new AiServiceError('Groq returned an empty response.', 424, 'EMPTY_AI_RESPONSE');
  }

  return content;
}

async function generateGroqWithResilience(
  operation: string,
  params: {
    systemInstruction: string;
    userPrompt: string;
    jsonSchema?: JsonSchemaFormat;
  }
): Promise<string> {
  const apiKey = getGroqApiKey();
  const startedAt = Date.now();
  const primaryModel = getGroqModelName();
  const fallbackModel = getGroqFallbackModelName();

  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: primaryModel, delayMs: 0 },
    { model: primaryModel, delayMs: 900 },
  ];
  if (fallbackModel && fallbackModel !== primaryModel) {
    attempts.push({ model: fallbackModel, delayMs: 500 });
  }

  let lastError: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }

    try {
      console.log(
        `[CareerOS AI] [groq] ${operation}: calling ${attempt.model} (attempt ${i + 1}/${attempts.length})`
      );
      const text = await callGroqChatCompletion({
        apiKey,
        model: attempt.model,
        systemInstruction: params.systemInstruction,
        userPrompt: params.userPrompt,
        jsonSchema: params.jsonSchema,
      });
      console.log(
        `[CareerOS AI] [groq] ${operation}: succeeded via ${attempt.model} in ${Date.now() - startedAt}ms`
      );
      return text;
    } catch (err) {
      lastError = err;
      const meta = getSafeErrorMetadata(err);
      const transient = isTransientGroqError(err);
      console.warn(
        `[CareerOS AI] [groq] ${operation}: attempt ${i + 1} (${attempt.model}) failed in ${Date.now() - startedAt}ms ` +
          `(name=${meta.name}, status=${meta.status ?? 'n/a'}, code=${meta.code ?? 'n/a'}, transient=${transient}): ${meta.cleanMessage}`
      );
      if (!transient) {
        break;
      }
    }
  }

  mapGroqError(lastError);
}

export async function generateCareerDiscovery(
  profile: StudentProfile
): Promise<CareerAnalysis> {
  getGroqApiKey();
  const { systemInstruction, userPrompt } = buildDiscoveryPrompt(profile);
  const rawText = await generateGroqWithResilience('discover', {
    systemInstruction,
    userPrompt,
    jsonSchema: {
      name: 'career_discovery',
      schema: {
        type: 'object',
        properties: {
          exploratoryNote: { type: 'string' },
          recommendations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                shortDescription: { type: 'string' },
                whyItSuitsYou: { type: 'string' },
                requiredEducation: { type: 'string' },
                technicalSkills: { type: 'array', items: { type: 'string' } },
                softSkills: { type: 'array', items: { type: 'string' } },
                learningDifficulty: { type: 'string' },
                suggestedFirstSteps: { type: 'array', items: { type: 'string' } },
                suggestedProjects: { type: 'array', items: { type: 'string' } },
                recommendedNextAction: { type: 'string' },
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
              additionalProperties: false,
            },
          },
          alternativePaths: { type: 'array', items: { type: 'string' } },
          areasToExploreFurther: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'exploratoryNote',
          'recommendations',
          'alternativePaths',
          'areasToExploreFurther',
        ],
        additionalProperties: false,
      },
    },
  });

  return normalizeDiscoveryResponse(rawText);
}

export async function generateCareerRoadmap(
  profile: StudentProfile,
  targetCareer: string
): Promise<CareerRoadmap> {
  getGroqApiKey();
  const { systemInstruction, userPrompt } = buildRoadmapPrompt(profile, targetCareer);
  const rawText = await generateGroqWithResilience('roadmap', {
    systemInstruction,
    userPrompt,
    jsonSchema: {
      name: 'career_roadmap',
      schema: {
        type: 'object',
        properties: {
          stageContextNote: { type: 'string' },
          milestones: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                phase: { type: 'integer' },
                title: { type: 'string' },
                description: { type: 'string' },
                expectedDuration: { type: 'string' },
                priority: { type: 'string' },
                relatedSkills: { type: 'array', items: { type: 'string' } },
                resourceOrActivity: { type: 'string' },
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
              additionalProperties: false,
            },
          },
        },
        required: ['stageContextNote', 'milestones'],
        additionalProperties: false,
      },
    },
  });

  return normalizeRoadmapResponse(rawText, targetCareer);
}

export async function generateSkillGapAnalysis(
  profile: StudentProfile,
  targetCareer: string
): Promise<SkillGapReport> {
  getGroqApiKey();
  const { systemInstruction, userPrompt } = buildSkillGapPrompt(profile, targetCareer);
  const rawText = await generateGroqWithResilience('skill-gap', {
    systemInstruction,
    userPrompt,
    jsonSchema: {
      name: 'skill_gap_report',
      schema: {
        type: 'object',
        properties: {
          learningPlanSummary: { type: 'string' },
          recommendedOrder: { type: 'array', items: { type: 'string' } },
          requiredSkills: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                targetLevel: { type: 'string' },
                category: { type: 'string' },
                whyImportant: { type: 'string' },
                suggestedResource: { type: 'string' },
                practicalExercise: { type: 'string' },
              },
              required: [
                'name',
                'targetLevel',
                'category',
                'whyImportant',
                'suggestedResource',
                'practicalExercise',
              ],
              additionalProperties: false,
            },
          },
        },
        required: ['learningPlanSummary', 'recommendedOrder', 'requiredSkills'],
        additionalProperties: false,
      },
    },
  });

  return normalizeSkillGapResponse(rawText, targetCareer);
}

export async function generateProjectSuggestions(
  profile: StudentProfile,
  targetCareer: string,
  preferredDifficulty?: ProjectDifficulty
): Promise<ProjectItem[]> {
  getGroqApiKey();
  const { systemInstruction, userPrompt } = buildProjectsPrompt(
    profile,
    targetCareer,
    preferredDifficulty
  );
  const rawText = await generateGroqWithResilience('projects', {
    systemInstruction,
    userPrompt,
    jsonSchema: {
      name: 'project_suggestions',
      schema: {
        type: 'object',
        properties: {
          projects: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                problemSolved: { type: 'string' },
                description: { type: 'string' },
                technologies: { type: 'array', items: { type: 'string' } },
                difficulty: { type: 'string' },
                learningOutcomes: { type: 'array', items: { type: 'string' } },
                milestones: { type: 'array', items: { type: 'string' } },
                suggestedDeliverable: { type: 'string' },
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
              additionalProperties: false,
            },
          },
        },
        required: ['projects'],
        additionalProperties: false,
      },
    },
  });

  return normalizeProjectsResponse(rawText);
}

export async function askCareerAgent(
  context: AgentWorkspaceContext,
  history: AgentMessage[],
  userMessage: string
): Promise<string> {
  getGroqApiKey();
  const { systemInstruction, userPrompt } = buildAgentPrompt(context, history, userMessage);
  const text = await generateGroqWithResilience('agent', {
    systemInstruction,
    userPrompt,
  });
  return text.trim();
}

export async function generateWeeklyActionPlan(
  context: AgentWorkspaceContext
): Promise<WeeklyActionPlan> {
  getGroqApiKey();
  const { systemInstruction, userPrompt } = buildWeeklyPlanPrompt(context);
  const rawText = await generateGroqWithResilience('weekly-plan', {
    systemInstruction,
    userPrompt,
    jsonSchema: {
      name: 'weekly_action_plan',
      schema: {
        type: 'object',
        properties: {
          focusTheme: { type: 'string' },
          actions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                category: { type: 'string' },
                description: { type: 'string' },
                estimatedTime: { type: 'string' },
                expectedOutcome: { type: 'string' },
              },
              required: [
                'title',
                'category',
                'description',
                'estimatedTime',
                'expectedOutcome',
              ],
              additionalProperties: false,
            },
          },
        },
        required: ['focusTheme', 'actions'],
        additionalProperties: false,
      },
    },
  });

  return normalizeWeeklyPlanResponse(rawText);
}
