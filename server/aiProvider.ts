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
import { AiServiceError } from './aiShared.ts';
import type { AgentWorkspaceContext } from './aiShared.ts';
import * as gemini from './gemini.ts';
import * as groq from './groq.ts';

export type AiProviderName = 'groq' | 'gemini';
export { AiServiceError };
export type { AgentWorkspaceContext };

export function resolveAiProvider(): AiProviderName {
  const raw = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (raw === 'groq' || raw === 'gemini') {
    return raw;
  }
  if (raw) {
    throw new AiServiceError(
      `Unsupported AI_PROVIDER "${raw}". Supported values are "groq" and "gemini".`,
      500,
      'INVALID_AI_PROVIDER'
    );
  }
  // Auto-select when AI_PROVIDER is omitted: prefer Groq if configured, else Gemini.
  if (groq.isGroqKeyConfigured()) {
    return 'groq';
  }
  return 'gemini';
}

export function isAiConfigured(): boolean {
  try {
    const provider = resolveAiProvider();
    return provider === 'groq' ? groq.isGroqKeyConfigured() : gemini.isGeminiKeyConfigured();
  } catch {
    return false;
  }
}

export function getActiveProviderInfo(): {
  provider: AiProviderName | 'invalid';
  model: string;
  configured: boolean;
} {
  try {
    const provider = resolveAiProvider();
    if (provider === 'groq') {
      return {
        provider,
        model: groq.getGroqModelName(),
        configured: groq.isGroqKeyConfigured(),
      };
    }
    return {
      provider,
      model: gemini.getGeminiModelName(),
      configured: gemini.isGeminiKeyConfigured(),
    };
  } catch {
    return {
      provider: 'invalid',
      model: 'none',
      configured: false,
    };
  }
}

function getProviderModule() {
  return resolveAiProvider() === 'groq' ? groq : gemini;
}

export async function generateCareerDiscovery(
  profile: StudentProfile
): Promise<CareerAnalysis> {
  return getProviderModule().generateCareerDiscovery(profile);
}

export async function generateCareerRoadmap(
  profile: StudentProfile,
  targetCareer: string
): Promise<CareerRoadmap> {
  return getProviderModule().generateCareerRoadmap(profile, targetCareer);
}

export async function generateSkillGapAnalysis(
  profile: StudentProfile,
  targetCareer: string
): Promise<SkillGapReport> {
  return getProviderModule().generateSkillGapAnalysis(profile, targetCareer);
}

export async function generateProjectSuggestions(
  profile: StudentProfile,
  targetCareer: string,
  preferredDifficulty?: ProjectDifficulty
): Promise<ProjectItem[]> {
  return getProviderModule().generateProjectSuggestions(
    profile,
    targetCareer,
    preferredDifficulty
  );
}

export async function askCareerAgent(
  context: AgentWorkspaceContext,
  history: AgentMessage[],
  userMessage: string
): Promise<string> {
  return getProviderModule().askCareerAgent(context, history, userMessage);
}

export async function generateWeeklyActionPlan(
  context: AgentWorkspaceContext
): Promise<WeeklyActionPlan> {
  return getProviderModule().generateWeeklyActionPlan(context);
}
