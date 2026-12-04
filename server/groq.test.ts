import test from 'node:test';
import assert from 'node:assert/strict';
import type { StudentProfile } from '../src/types/career.ts';
import {
  AiServiceError,
  askCareerAgent,
  generateCareerDiscovery,
  generateCareerRoadmap,
  generateProjectSuggestions,
  generateSkillGapAnalysis,
  generateWeeklyActionPlan,
  getActiveProviderInfo,
  isAiConfigured,
  resolveAiProvider,
} from './aiProvider.ts';
import type { AgentWorkspaceContext } from './aiProvider.ts';

const SAMPLE_PROFILE: StudentProfile = {
  fullName: 'Arjun',
  email: 'arjun@example.com',
  location: 'Hyderabad',
  ageRange: '18-22',
  educationCategory: 'undergraduate',
  currentClassOrYear: '2nd Year',
  degreeOrStream: 'B.Tech Computer Science',
  institution: 'Sample Institute',
  interests: ['AI Systems', 'Backend Engineering'],
  strengths: ['Problem Solving', 'Consistency'],
  workingStyles: ['Hands-on building'],
  skills: [{ id: 's1', name: 'TypeScript', proficiency: 'Intermediate' }],
  careerInterest: 'AI Engineer',
  primaryGoal: 'Build portfolio projects and land an internship',
  commitmentLevel: 'Committed to a career',
  timeline: '6 months',
  learningPreferences: ['Practical projects'],
  onboardingCompleted: true,
  updatedAt: '2026-12-03T00:00:00.000Z',
};

const SAMPLE_CONTEXT: AgentWorkspaceContext = {
  profile: SAMPLE_PROFILE,
  selectedCareerTitle: 'AI Engineer',
  roadmapSummary: {
    total: 5,
    completed: 2,
    percentage: 40,
    nextTasks: ['Build RAG CLI'],
  },
  skillSummary: {
    possessed: ['TypeScript'],
    needsImprovement: ['Python'],
    missing: ['Vector Databases'],
  },
  projectsSummary: [{ title: 'CareerOS', status: 'In Progress' }],
};

function withEnv(overrides: Record<string, string | undefined>, fn: () => Promise<void> | void) {
  const prev: Record<string, string | undefined> = {};
  for (const key of Object.keys(overrides)) {
    prev[key] = process.env[key];
    if (overrides[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = overrides[key];
    }
  }
  const restore = () => {
    for (const key of Object.keys(overrides)) {
      if (prev[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = prev[key];
      }
    }
  };
  try {
    const res = fn();
    if (res && typeof (res as Promise<void>).finally === 'function') {
      return (res as Promise<void>).finally(restore);
    }
    restore();
    return res;
  } catch (err) {
    restore();
    throw err;
  }
}

test('aiProvider resolves groq/gemini and validates invalid values', () => {
  withEnv({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'gsk_test_1234567890' }, () => {
    assert.equal(resolveAiProvider(), 'groq');
    assert.equal(isAiConfigured(), true);
    assert.deepEqual(getActiveProviderInfo(), {
      provider: 'groq',
      model: 'openai/gpt-oss-120b',
      configured: true,
    });
  });

  withEnv({ AI_PROVIDER: 'gemini', GEMINI_API_KEY: 'AIzaTestKey123456' }, () => {
    assert.equal(resolveAiProvider(), 'gemini');
    assert.equal(isAiConfigured(), true);
    assert.equal(getActiveProviderInfo().provider, 'gemini');
  });

  withEnv({ AI_PROVIDER: 'unknown_provider' }, () => {
    assert.throws(
      () => resolveAiProvider(),
      (err: unknown) => err instanceof AiServiceError && err.code === 'INVALID_AI_PROVIDER'
    );
    assert.equal(isAiConfigured(), false);
  });
});

test('Groq integration supports all 6 AI operations with expected JSON shapes', async () => {
  const originalFetch = globalThis.fetch;
  const capturedCalls: Array<{ url: string; auth: string | null; body: Record<string, unknown> }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
    capturedCalls.push({ url, auth: headers.get('Authorization'), body });

    const rf = body.response_format as { json_schema?: { name?: string } } | undefined;
    const schemaName = rf?.json_schema?.name;

    let content = 'Hello from Groq Career Agent.';
    if (schemaName === 'career_discovery') {
      content = JSON.stringify({
        exploratoryNote: 'Guided options for your profile.',
        recommendations: [
          {
            title: 'AI Engineer',
            shortDescription: 'Builds applied LLM systems.',
            whyItSuitsYou: 'Matches your TypeScript & AI interests.',
            requiredEducation: 'B.Tech CS',
            technicalSkills: ['Python', 'APIs'],
            softSkills: ['Communication'],
            learningDifficulty: 'Moderate',
            suggestedFirstSteps: ['Build a small API wrapper'],
            suggestedProjects: ['Study Buddy'],
            recommendedNextAction: 'Start roadmap',
          },
        ],
        alternativePaths: ['Backend Engineer'],
        areasToExploreFurther: ['Evaluation'],
      });
    } else if (schemaName === 'career_roadmap') {
      content = JSON.stringify({
        stageContextNote: '2nd-year B.Tech roadmap',
        milestones: [
          {
            phase: 1,
            title: 'Python & HTTP Fundamentals',
            description: 'Learn async API calls.',
            expectedDuration: '2 weeks',
            priority: 'High',
            relatedSkills: ['Python'],
            resourceOrActivity: 'Build a CLI tool',
          },
        ],
      });
    } else if (schemaName === 'skill_gap_report') {
      content = JSON.stringify({
        learningPlanSummary: 'Focus on Python and Vector DBs.',
        recommendedOrder: ['Python', 'Vector Databases'],
        requiredSkills: [
          {
            name: 'Python',
            targetLevel: 'Intermediate',
            category: 'Technical',
            whyImportant: 'Core AI tooling language.',
            suggestedResource: 'Official Python Tutorial',
            practicalExercise: 'Write an async API client',
          },
        ],
      });
    } else if (schemaName === 'project_suggestions') {
      content = JSON.stringify({
        projects: [
          {
            title: 'Resume Reviewer CLI',
            problemSolved: 'Gives structured feedback on resumes.',
            description: 'CLI using Groq structured outputs.',
            technologies: ['TypeScript', 'Node.js'],
            difficulty: 'Intermediate',
            learningOutcomes: ['JSON Schema validation'],
            milestones: ['Parse text', 'Validate JSON'],
            suggestedDeliverable: 'GitHub repo with tests',
          },
        ],
      });
    } else if (schemaName === 'weekly_action_plan') {
      content = JSON.stringify({
        focusTheme: 'Ship one API-backed project',
        actions: [
          {
            title: 'Build Groq endpoint',
            category: 'Project Work',
            description: 'Implement structured JSON output.',
            estimatedTime: '3 hours',
            expectedOutcome: 'Working demo',
          },
        ],
      });
    }

    return new Response(
      JSON.stringify({
        choices: [{ message: { content }, finish_reason: 'stop' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    await withEnv(
      {
        AI_PROVIDER: 'groq',
        GROQ_API_KEY: 'gsk_test_key_for_mock_only_12345',
        GROQ_MODEL: undefined,
      },
      async () => {
        const discovery = await generateCareerDiscovery(SAMPLE_PROFILE);
        assert.equal(discovery.source, 'gemini');
        assert.equal(discovery.recommendations[0]?.title, 'AI Engineer');

        const roadmap = await generateCareerRoadmap(SAMPLE_PROFILE, 'AI Engineer');
        assert.equal(roadmap.milestones[0]?.phaseLabel, 'PHASE 1: Foundation');

        const skillGap = await generateSkillGapAnalysis(SAMPLE_PROFILE, 'AI Engineer');
        assert.equal(skillGap.requiredSkills[0]?.name, 'Python');

        const projects = await generateProjectSuggestions(SAMPLE_PROFILE, 'AI Engineer', 'Intermediate');
        assert.equal(projects[0]?.title, 'Resume Reviewer CLI');

        const reply = await askCareerAgent(SAMPLE_CONTEXT, [], 'How should I start?');
        assert.equal(reply, 'Hello from Groq Career Agent.');

        const weekly = await generateWeeklyActionPlan(SAMPLE_CONTEXT);
        assert.equal(weekly.actions[0]?.category, 'Project Work');

        assert.equal(capturedCalls.length, 6);
        for (const call of capturedCalls) {
          assert.equal(call.url, 'https://api.groq.com/openai/v1/chat/completions');
          assert.equal(call.auth, 'Bearer gsk_test_key_for_mock_only_12345');
          assert.equal(call.body.model, 'openai/gpt-oss-120b');
          assert.equal(call.body.reasoning_effort, 'low');
        }
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Groq error handling maps invalid key, fallback on 503, and redacts secrets', async () => {
  const originalFetch = globalThis.fetch;

  try {
    // 1. Missing API key
    await withEnv({ AI_PROVIDER: 'groq', GROQ_API_KEY: '' }, async () => {
      await assert.rejects(
        () => generateCareerDiscovery(SAMPLE_PROFILE),
        (err: unknown) => err instanceof AiServiceError && err.code === 'API_KEY_MISSING'
      );
    });

    // 2. Invalid API key (401)
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          error: {
            message: 'Invalid API Key provided: gsk_secret_should_never_leak_999',
            code: 'invalid_api_key',
          },
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    await withEnv({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'gsk_secret_should_never_leak_999' }, async () => {
      await assert.rejects(
        () => askCareerAgent(SAMPLE_CONTEXT, [], 'Test?'),
        (err: unknown) =>
          err instanceof AiServiceError &&
          err.status === 401 &&
          err.code === 'API_KEY_INVALID' &&
          !err.message.includes('gsk_secret_should_never_leak_999')
      );
    });

    // 3. Fallback model succeeds after transient 503 on primary
    const seenModels: string[] = [];
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body || '{}')) as { model: string };
      seenModels.push(body.model);
      if (body.model === 'openai/gpt-oss-120b') {
        return new Response(
          JSON.stringify({ error: { message: 'Service temporarily unavailable' } }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: 'Fallback model reply.' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    await withEnv({ AI_PROVIDER: 'groq', GROQ_API_KEY: 'gsk_valid_mock_key_12345' }, async () => {
      const reply = await askCareerAgent(SAMPLE_CONTEXT, [], 'Test fallback');
      assert.equal(reply, 'Fallback model reply.');
      assert.deepEqual(seenModels, ['openai/gpt-oss-120b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
