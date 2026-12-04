import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
} from './server/aiProvider.ts';
import type { AgentWorkspaceContext } from './server/aiProvider.ts';
import type { AgentMessage, ProjectDifficulty, StudentProfile } from './src/types/career.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function sendSuccess<T>(res: express.Response, data: T, status = 200) {
  res.status(status).json({
    success: true,
    data,
  });
}

function sendFailure(
  res: express.Response,
  status: number,
  code: string,
  message: string
) {
  // Never emit 403/502/503/504 from API routes so reverse proxies never
  // intercept JSON payloads and replace them with HTML error pages.
  const safeStatus = [403, 502, 503, 504].includes(status) ? 424 : status;
  res.status(safeStatus).json({
    success: false,
    error: {
      code,
      message,
    },
  });
}

function isValidProfile(profile: unknown): profile is StudentProfile {
  if (!profile || typeof profile !== 'object') return false;
  const p = profile as Partial<StudentProfile>;
  return (
    typeof p.fullName === 'string' &&
    p.fullName.trim().length > 0 &&
    typeof p.educationCategory === 'string' &&
    p.educationCategory.trim().length > 0
  );
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Diagnostic request logger for API routes (no PII, no secrets)
  app.use('/api', (req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      console.log(
        `[CareerOS API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`
      );
    });
    next();
  });

  app.get('/api/health', (_req, res) => {
    const info = getActiveProviderInfo();
    res.json({
      success: true,
      status: 'ok',
      provider: info.provider,
      aiConfigured: info.configured,
      geminiConfigured: info.configured,
      model: info.model,
    });
  });

  app.post('/api/ai/discover', async (req, res) => {
    try {
      const profile = req.body?.profile;
      if (!isValidProfile(profile)) {
        console.warn('[CareerOS AI] Validation failed on /api/ai/discover: missing or invalid profile');
        sendFailure(
          res,
          400,
          'INVALID_INPUT',
          'Valid student profile with name and educationCategory is required.'
        );
        return;
      }
      const analysis = await generateCareerDiscovery(profile);
      sendSuccess(res, analysis);
    } catch (err) {
      handleApiError(res, '/api/ai/discover', err);
    }
  });

  app.post('/api/ai/roadmap', async (req, res) => {
    try {
      const profile = req.body?.profile;
      const targetCareer =
        typeof req.body?.targetCareer === 'string' ? req.body.targetCareer.trim() : '';
      if (!isValidProfile(profile) || !targetCareer) {
        console.warn('[CareerOS AI] Validation failed on /api/ai/roadmap: missing profile or targetCareer');
        sendFailure(
          res,
          400,
          'INVALID_INPUT',
          'Valid student profile and targetCareer are required.'
        );
        return;
      }
      const roadmap = await generateCareerRoadmap(profile, targetCareer);
      sendSuccess(res, roadmap);
    } catch (err) {
      handleApiError(res, '/api/ai/roadmap', err);
    }
  });

  app.post('/api/ai/skill-gap', async (req, res) => {
    try {
      const profile = req.body?.profile;
      const targetCareer =
        typeof req.body?.targetCareer === 'string' ? req.body.targetCareer.trim() : '';
      if (!isValidProfile(profile) || !targetCareer) {
        console.warn('[CareerOS AI] Validation failed on /api/ai/skill-gap: missing profile or targetCareer');
        sendFailure(
          res,
          400,
          'INVALID_INPUT',
          'Valid student profile and targetCareer are required.'
        );
        return;
      }
      const report = await generateSkillGapAnalysis(profile, targetCareer);
      sendSuccess(res, report);
    } catch (err) {
      handleApiError(res, '/api/ai/skill-gap', err);
    }
  });

  app.post('/api/ai/projects', async (req, res) => {
    try {
      const profile = req.body?.profile;
      const targetCareer =
        typeof req.body?.targetCareer === 'string' ? req.body.targetCareer.trim() : '';
      const difficulty = req.body?.difficulty as ProjectDifficulty | undefined;
      if (!isValidProfile(profile) || !targetCareer) {
        console.warn('[CareerOS AI] Validation failed on /api/ai/projects: missing profile or targetCareer');
        sendFailure(
          res,
          400,
          'INVALID_INPUT',
          'Valid student profile and targetCareer are required.'
        );
        return;
      }
      const projects = await generateProjectSuggestions(profile, targetCareer, difficulty);
      sendSuccess(res, { projects });
    } catch (err) {
      handleApiError(res, '/api/ai/projects', err);
    }
  });

  app.post('/api/ai/agent', async (req, res) => {
    try {
      const context = req.body?.context as AgentWorkspaceContext | undefined;
      const history = Array.isArray(req.body?.history)
        ? (req.body.history as AgentMessage[])
        : [];
      const message =
        typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!context || !isValidProfile(context.profile) || !message) {
        console.warn('[CareerOS AI] Validation failed on /api/ai/agent: missing context or message');
        sendFailure(
          res,
          400,
          'INVALID_INPUT',
          'Workspace context with valid profile and non-empty message are required.'
        );
        return;
      }
      if (message.length > 2000) {
        sendFailure(
          res,
          400,
          'MESSAGE_TOO_LONG',
          'Message exceeds maximum length of 2000 characters.'
        );
        return;
      }
      const reply = await askCareerAgent(context, history, message);
      sendSuccess(res, { reply, source: 'gemini' });
    } catch (err) {
      handleApiError(res, '/api/ai/agent', err);
    }
  });

  app.post('/api/ai/weekly-plan', async (req, res) => {
    try {
      const context = req.body?.context as AgentWorkspaceContext | undefined;
      if (!context || !isValidProfile(context.profile)) {
        console.warn('[CareerOS AI] Validation failed on /api/ai/weekly-plan: missing context');
        sendFailure(
          res,
          400,
          'INVALID_INPUT',
          'Workspace context with valid student profile is required.'
        );
        return;
      }
      const plan = await generateWeeklyActionPlan(context);
      sendSuccess(res, plan);
    } catch (err) {
      handleApiError(res, '/api/ai/weekly-plan', err);
    }
  });

  // Catch-all for unknown /api/* paths so Express never falls through to HTML
  app.use('/api', (req, res) => {
    sendFailure(
      res,
      404,
      'API_ROUTE_NOT_FOUND',
      `Unknown API endpoint: ${req.method} ${req.originalUrl}`
    );
  });

  // Express JSON error handler (catches malformed JSON request bodies, payload too large, etc.)
  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (req.originalUrl.startsWith('/api')) {
        const statusErr = err as { status?: number; type?: string; message?: string };
        if (statusErr?.type === 'entity.parse.failed') {
          console.warn(`[CareerOS API] Malformed JSON body on ${req.originalUrl}`);
          sendFailure(res, 400, 'INVALID_REQUEST_JSON', 'Request body must be valid JSON.');
          return;
        }
        if (statusErr?.type === 'entity.too.large') {
          sendFailure(res, 413, 'PAYLOAD_TOO_LARGE', 'Request payload exceeds 1MB limit.');
          return;
        }
        console.error(`[CareerOS API] Unhandled error on ${req.originalUrl}:`, statusErr?.message);
        sendFailure(
          res,
          500,
          'INTERNAL_ERROR',
          statusErr?.message || 'Unexpected server error.'
        );
        return;
      }
      next(err);
    }
  );

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    const info = getActiveProviderInfo();
    console.log(
      `CareerOS server listening on http://0.0.0.0:${port} (` +
        `env=${process.env.NODE_ENV || 'development'}, ` +
        `node=${process.version}, ` +
        `provider=${info.provider}, ` +
        `model=${info.model}, ` +
        `aiConfigured=${isAiConfigured()}, ` +
        `renderHosted=${Boolean(process.env.RENDER)}, ` +
        `renderRegion=${process.env.RENDER_REGION || 'unset'})`
    );
  });
}

function handleApiError(res: express.Response, endpoint: string, err: unknown) {
  if (err instanceof AiServiceError) {
    console.warn(`[CareerOS AI] ${endpoint} failed [${err.code}]: ${err.message}`);
    sendFailure(res, err.status, err.code, err.message);
    return;
  }
  const message = err instanceof Error ? err.message : 'Internal server error';
  console.error(`[CareerOS AI] Unexpected error on ${endpoint}:`, message);
  sendFailure(res, 500, 'INTERNAL_ERROR', message);
}

createServer().catch((err) => {
  console.error('Failed to start CareerOS server:', err);
  process.exit(1);
});
