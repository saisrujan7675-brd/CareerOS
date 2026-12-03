# CareerOS — Personal AI Career Intelligence System

CareerOS is an adaptive career operating system designed to guide students from career confusion to structured readiness across every stage—from **Class 10–12** and **Intermediate (MPC/BiPC/MEC/CEC)** through **Undergraduate (1st–4th Year)**, **Postgraduate**, and **Fresh Graduates**.

## Key Features

- **Education-Adaptive Onboarding**: Multi-step validated student profile capturing education stage, stream/branch, interests, strengths, existing skill proficiencies, career aspirations (including *"I don't know yet"*), and learning preferences.
- **Built-In Demo Profile (Arjun)**: Instant exploration of a 2nd-Year B.Tech Computer Science student workspace without requiring sign-up, kept cleanly separate from personal browser-local profiles.
- **AI Career Discovery Engine**: Server-side Gemini (`gemini-4-hydrogen`) structured analysis recommending 3–5 tailored career paths with rationale, education requirements, technical & soft skills, starter projects, and exploratory alternatives.
- **Personalized 5-Phase Career Roadmap**: Dynamic milestones across Foundation, Core Skill Development, Practical Learning, Projects & Portfolio, and Career Preparation—adapted to the student's education stage with real calculated completion percentages and custom task creation.
- **Skill Intelligence Engine**: Real calculation comparing saved student skills against target career requirements (`Already Possessed`, `Needs Improvement`, `Missing Skills`) with suggested resources and practical exercises.
- **Project Builder & Showcase**: Difficulty-filtered project suggestions, roadmap milestone linking, status tracking, and GitHub repository link validation.
- **Opportunity Radar**: Clearly labeled sample opportunities across 8 categories (Hackathons, Buildathons, Internships, Scholarships, Workshops, Competitions, Jobs, Fellowships) with eligibility filtering, application tracking, and in-app deadline reminders.
- **CareerOS Career Agent & Weekly Action Plan**: Context-aware Gemini chat referencing the student's actual profile, roadmap tasks, and skill gaps, plus a structured 3–5 action Weekly Plan generator.
- **Honest Error & Offline Reference Handling**: Never masks Gemini outages as AI responses; surfaces clear retry options alongside explicit non-AI Offline Reference Guides.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express, Vite middleware
- **AI Integration**: `@google/genai` SDK (`gemini-4-hydrogen`) via server-side `/api/ai/*` routes with structured JSON schemas
- **Persistence**: Separated browser `localStorage` workspaces (`demo` vs `personal`) with JSON backup export/import
- **Testing**: `node:test` + `tsx` unit test suite (`src/utils/careerLogic.test.ts`)

## Setup & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (see `.env.example`):
   - `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser JavaScript).
   - `PORT`: Server port (defaults to `3000`).
3. Run unit tests:
   ```bash
   npx tsx --test src/utils/careerLogic.test.ts
   ```
4. Start the full-stack development server:
   ```bash
   npm run dev
   ```
5. Build for production & start:
   ```bash
   npm run build
   npm start
   ```

## Environment Variables

| Variable | Scope | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server only | Google Gemini API key read by `server/gemini.ts` |
| `APP_URL` | Server / Host | Hosted application URL |
| `PORT` | Server | HTTP port (defaults to `3000`) |

## Project Structure

- `server.ts` — Express server + Vite dev middleware + `/api/health` and `/api/ai/*` routes
- `server/gemini.ts` — Server-side `@google/genai` client and structured schema generators
- `src/types/career.ts` — Shared TypeScript domain contracts
- `src/utils/careerLogic.ts` — Pure calculations, skill-gap comparison, filtering, and validation
- `src/utils/careerLogic.test.ts` — Unit tests for pure domain logic
- `src/data/` — Arjun demo workspace, clearly labeled sample opportunities, and offline reference guides
- `src/services/` — Frontend API client and `localStorage` workspace persistence
- `src/components/` — Modular UI views for onboarding and all 9 workspace sections
