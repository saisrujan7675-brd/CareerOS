import type {
  AgentMessage,
  CareerAnalysis,
  CareerRoadmap,
  ProjectDifficulty,
  ProjectItem,
  SkillGapReport,
  StudentProfile,
  WeeklyActionPlan,
} from '../types/career';

export class AiClientError extends Error {
  code: string;
  status: number;

  constructor(message: string, status = 500, code = 'AI_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface AgentContextPayload {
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

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

const REQUEST_TIMEOUT_MS = 65_000;
const inFlightRequests = new Map<string, Promise<unknown>>();

export function parseApiResponsePayload<T>(params: {
  status: number;
  ok: boolean;
  contentType: string;
  rawText: string;
}): T {
  const { status, ok, contentType, rawText } = params;
  const trimmed = rawText.trim();
  const looksLikeJson =
    contentType.toLowerCase().includes('application/json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (!looksLikeJson) {
    const isHtml =
      contentType.toLowerCase().includes('text/html') ||
      trimmed.startsWith('<!doctype') ||
      trimmed.startsWith('<html') ||
      trimmed.startsWith('<');
    throw new AiClientError(
      isHtml
        ? `Server returned an HTML page instead of JSON (HTTP ${status || 'unknown'}). Check that the CareerOS backend server is running and not intercepted by a proxy.`
        : `Server returned an unexpected non-JSON response (${contentType || 'unknown content-type'}, HTTP ${status}).`,
      status || 500,
      'NON_JSON_RESPONSE'
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new AiClientError(
      `Server returned malformed JSON (HTTP ${status}). Please retry.`,
      status || 500,
      'MALFORMED_JSON'
    );
  }

  if (parsed && typeof parsed === 'object' && 'success' in parsed) {
    const env = parsed as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
    if (env.success === false) {
      throw new AiClientError(
        env.error?.message || 'Gemini AI request failed.',
        status || 424,
        env.error?.code || 'AI_REQUEST_FAILED'
      );
    }
    if (env.success === true && 'data' in env) {
      if (!ok) {
        throw new AiClientError(
          `Request failed with HTTP ${status}.`,
          status,
          'HTTP_ERROR'
        );
      }
      return env.data;
    }
  }

  if (!ok) {
    const legacyErr = parsed as { error?: string | { message?: string }; code?: string };
    const msg =
      typeof legacyErr?.error === 'string'
        ? legacyErr.error
        : legacyErr?.error?.message || `Gemini AI request failed (HTTP ${status}).`;
    throw new AiClientError(msg, status, legacyErr?.code || 'AI_ERROR');
  }

  return parsed as T;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const dedupeKey = `${url}::${JSON.stringify(body)}`;
  const existing = inFlightRequests.get(dedupeKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const requestPromise = (async (): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new AiClientError(
          'Gemini request timed out after 65 seconds. Please retry.',
          408,
          'REQUEST_TIMEOUT'
        );
      }
      throw new AiClientError(
        'Unable to reach the CareerOS server. Check your network connection and retry.',
        0,
        'NETWORK_ERROR'
      );
    } finally {
      clearTimeout(timer);
    }

    const rawText = await response.text();
    const contentType = response.headers.get('content-type') || '';

    return parseApiResponsePayload<T>({
      status: response.status,
      ok: response.ok,
      contentType,
      rawText,
    });
  })();

  inFlightRequests.set(dedupeKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(dedupeKey);
  }
}

export async function checkServerHealth(): Promise<{
  status: string;
  geminiConfigured: boolean;
  model: string;
}> {
  const res = await fetch('/api/health', {
    headers: { Accept: 'application/json' },
  });
  const text = await res.text();
  const ct = res.headers.get('content-type') || '';
  if (!res.ok || !ct.toLowerCase().includes('application/json')) {
    throw new Error(`Health check failed (HTTP ${res.status})`);
  }
  return JSON.parse(text) as {
    status: string;
    geminiConfigured: boolean;
    model: string;
  };
}

export async function requestCareerDiscovery(
  profile: StudentProfile
): Promise<CareerAnalysis> {
  return postJson<CareerAnalysis>('/api/ai/discover', { profile });
}

export async function requestCareerRoadmap(
  profile: StudentProfile,
  targetCareer: string
): Promise<CareerRoadmap> {
  return postJson<CareerRoadmap>('/api/ai/roadmap', { profile, targetCareer });
}

export async function requestSkillGapAnalysis(
  profile: StudentProfile,
  targetCareer: string
): Promise<SkillGapReport> {
  return postJson<SkillGapReport>('/api/ai/skill-gap', { profile, targetCareer });
}

export async function requestProjectSuggestions(
  profile: StudentProfile,
  targetCareer: string,
  difficulty?: ProjectDifficulty
): Promise<ProjectItem[]> {
  const res = await postJson<{ projects: ProjectItem[] }>('/api/ai/projects', {
    profile,
    targetCareer,
    difficulty,
  });
  return res.projects;
}

export async function requestAgentReply(
  context: AgentContextPayload,
  history: AgentMessage[],
  message: string
): Promise<{ reply: string; source: 'gemini' }> {
  return postJson<{ reply: string; source: 'gemini' }>('/api/ai/agent', {
    context,
    history,
    message,
  });
}

export async function requestWeeklyActionPlan(
  context: AgentContextPayload
): Promise<WeeklyActionPlan> {
  return postJson<WeeklyActionPlan>('/api/ai/weekly-plan', { context });
}
