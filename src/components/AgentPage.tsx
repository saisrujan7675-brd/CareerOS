import { useState } from 'react';
import {
  Bot,
  CalendarCheck,
  Check,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
} from 'lucide-react';
import type {
  AgentMessage,
  WeeklyActionPlan,
  WorkspaceState,
} from '../types/career';
import {
  calculateRoadmapProgress,
  computeSkillGapSummary,
  formatEducationLabel,
} from '../utils/careerLogic';
import { AiErrorBanner } from './AiErrorBanner';

interface AgentPageProps {
  workspace: WorkspaceState;
  loadingChat: boolean;
  loadingWeeklyPlan: boolean;
  chatError: string | null;
  weeklyError: string | null;
  onSendMessage: (message: string) => void;
  onRetryLastMessage: () => void;
  onClearChat: () => void;
  onGenerateWeeklyPlan: () => void;
  onUseOfflineWeeklyPlan: () => void;
  onToggleWeeklyAction: (actionId: string) => void;
}

const STARTER_QUESTIONS = [
  'What should I learn this week?',
  'Am I ready to apply for an internship?',
  'Which skill should I focus on next?',
  'Suggest a project based on my current skills.',
  'How can I improve my career roadmap?',
];

export function AgentPage({
  workspace,
  loadingChat,
  loadingWeeklyPlan,
  chatError,
  weeklyError,
  onSendMessage,
  onRetryLastMessage,
  onClearChat,
  onGenerateWeeklyPlan,
  onUseOfflineWeeklyPlan,
  onToggleWeeklyAction,
}: AgentPageProps) {
  const [input, setInput] = useState('');
  const { profile, roadmap, skillGapReport, agentMessages, weeklyPlan } =
    workspace;

  const roadmapStats = calculateRoadmapProgress(roadmap?.milestones ?? []);
  const skillSummary = computeSkillGapSummary(
    profile.skills,
    skillGapReport?.requiredSkills ?? []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loadingChat) return;
    setInput('');
    onSendMessage(trimmed);
  };

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#777777]">
              CareerOS Career Agent · Connected to {formatEducationLabel(profile)}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
              Personal AI Career Agent & Weekly Plan
            </h1>
            <p className="mt-2 text-sm text-[#555555] leading-relaxed">
              Grounded in your live workspace: {roadmapStats.completed}/
              {roadmapStats.total} roadmap tasks completed,{' '}
              {skillSummary.missing.length} missing skills, and{' '}
              {workspace.projects.length} tracked projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New Conversation
            </button>
            <button
              type="button"
              onClick={onGenerateWeeklyPlan}
              disabled={loadingWeeklyPlan}
              className="inline-flex items-center gap-2 rounded-xl bg-[#181818] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50 whitespace-nowrap"
            >
              {loadingWeeklyPlan ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-[#D9B83F]"
                  aria-hidden="true"
                />
              ) : (
                <CalendarCheck
                  className="h-3.5 w-3.5 text-[#D9B83F]"
                  aria-hidden="true"
                />
              )}
              Generate My Weekly Action Plan
            </button>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Chat Column */}
        <section className="lg:col-span-7 bg-white border border-[#EAE8E1] rounded-2xl flex flex-col">
          <div className="px-6 py-4 border-b border-[#EAE8E1] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#222222]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#222222]">
                CareerOS Career Agent
              </h2>
            </div>
            <span className="text-xs text-[#777777]">
              Target: {workspace.selectedCareerTitle || profile.careerInterest || 'Exploring'}
            </span>
          </div>

          <div className="p-6 space-y-4 max-h-[520px] overflow-y-auto">
            {agentMessages.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-sm text-[#555555]">
                  Start a grounded conversation based on your saved profile and
                  roadmap.
                </p>
              </div>
            ) : (
              agentMessages.map((msg: AgentMessage) => (
                <div
                  key={msg.id}
                  className={`rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#F5EDCC] text-[#222222] ml-6 sm:ml-12'
                      : 'bg-[#F7F6F2] text-[#222222] mr-4 sm:mr-10 border border-[#EAE8E1]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#777777] mb-1">
                    {msg.role === 'user'
                      ? profile.fullName || 'You'
                      : msg.source === 'gemini'
                      ? 'CareerOS Career Agent · Gemini AI'
                      : 'CareerOS Career Agent'}
                  </p>
                  <FormattedAgentText content={msg.content} />
                </div>
              ))
            )}

            {loadingChat && (
              <div className="rounded-xl bg-[#F7F6F2] border border-[#EAE8E1] p-4 flex items-center gap-2.5 text-sm text-[#555555]">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Reviewing your profile, skills, and roadmap with Gemini...
              </div>
            )}

            {chatError && (
              <AiErrorBanner
                error={chatError}
                onRetry={onRetryLastMessage}
                retrying={loadingChat}
              />
            )}
          </div>

          <div className="px-6 py-4 border-t border-[#EAE8E1] space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loadingChat}
                  onClick={() => onSendMessage(q)}
                  className="rounded-lg border border-[#EAE8E1] bg-[#F7F6F2] px-2.5 py-1.5 text-xs text-[#222222] hover:bg-[#EFECE3] disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex gap-2">
              <label htmlFor="agent-chat-input" className="sr-only">
                Message CareerOS Career Agent
              </label>
              <input
                id="agent-chat-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your weekly focus, skills, projects, or readiness..."
                className="flex-1 rounded-xl border border-[#D8D4C8] px-4 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingChat || !input.trim()}
                aria-label="Send message to Career Agent"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#181818] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5 text-[#D9B83F]" aria-hidden="true" />
                Send
              </button>
            </form>
          </div>
        </section>

        {/* Weekly Action Plan Column */}
        <section className="lg:col-span-5 bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#222222]">
              Weekly Action Plan
            </h2>
            <button
              type="button"
              onClick={onGenerateWeeklyPlan}
              disabled={loadingWeeklyPlan}
              aria-label="Regenerate Weekly Action Plan"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#222222] hover:underline"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingWeeklyPlan ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          {weeklyError && (
            <AiErrorBanner
              error={weeklyError}
              onRetry={onGenerateWeeklyPlan}
              retrying={loadingWeeklyPlan}
              onUseOfflineGuide={onUseOfflineWeeklyPlan}
              offlineLabel="Load Offline Weekly Plan (Non-AI)"
            />
          )}

          {loadingWeeklyPlan && (
            <div className="py-8 text-center">
              <Loader2
                className="h-5 w-5 animate-spin text-[#222222] mx-auto"
                aria-hidden="true"
              />
              <p className="mt-2 text-xs text-[#555555]">
                Prioritizing 3–5 actions from your current progress...
              </p>
            </div>
          )}

          {!loadingWeeklyPlan && !weeklyPlan && !weeklyError && (
            <div className="py-8 text-center border-t border-[#EAE8E1]">
              <p className="text-sm text-[#555555]">
                No weekly action plan generated yet.
              </p>
              <button
                type="button"
                onClick={onGenerateWeeklyPlan}
                className="mt-3 rounded-xl bg-[#181818] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2C2C2C]"
              >
                Generate My Weekly Action Plan
              </button>
            </div>
          )}

          {!loadingWeeklyPlan && weeklyPlan && (
            <WeeklyPlanContent
              plan={weeklyPlan}
              onToggleAction={onToggleWeeklyAction}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function WeeklyPlanContent({
  plan,
  onToggleAction,
}: {
  plan: WeeklyActionPlan;
  onToggleAction: (id: string) => void;
}) {
  const doneCount = plan.actions.filter((a) => a.completed).length;

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#F7F6F2] border border-[#EAE8E1] p-3.5">
        <p className="text-xs text-[#777777]">
          Source:{' '}
          {plan.source === 'gemini'
            ? 'Gemini AI'
            : plan.source === 'sample'
            ? 'Sample Demo Plan'
            : 'Offline Reference Plan (Non-AI)'}{' '}
          · {doneCount}/{plan.actions.length} completed
        </p>
        <p className="mt-1 text-sm font-semibold text-[#222222]">
          {plan.focusTheme}
        </p>
      </div>

      <ul className="divide-y divide-[#EAE8E1]">
        {plan.actions.map((action) => (
          <li key={action.id} className="py-3.5 flex items-start gap-3">
            <button
              type="button"
              onClick={() => onToggleAction(action.id)}
              aria-label={`Toggle "${action.title}"`}
              className={`mt-0.5 h-5 w-5 shrink-0 rounded border flex items-center justify-center ${
                action.completed
                  ? 'border-[#2E7D52] bg-[#EBF5EF] text-[#2E7D52]'
                  : 'border-[#C8C3B4] bg-white'
              }`}
            >
              {action.completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
            <div className="min-w-0">
              <p
                className={`text-sm font-medium ${
                  action.completed
                    ? 'line-through text-[#777777]'
                    : 'text-[#222222]'
                }`}
              >
                {action.title}
              </p>
              <p className="mt-0.5 text-xs text-[#777777]">
                {action.category} · Est. {action.estimatedTime}
              </p>
              <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                {action.description}
              </p>
              <p className="mt-1 text-xs text-[#777777]">
                Expected outcome: {action.expectedOutcome}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#222222]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-white border border-[#EAE8E1] px-1 py-0.5 font-mono text-xs text-[#222222]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedAgentText({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-sm text-[#222222] leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed === '---') {
          return <hr key={i} className="my-2 border-[#EAE8E1]" />;
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={i} className="font-display text-sm font-bold text-[#222222] pt-2">
              {renderInlineFormatting(trimmed.slice(4))}
            </h3>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={i} className="font-display text-base font-bold text-[#222222] pt-2">
              {renderInlineFormatting(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-2">
              <span className="mt-2 h-1 w-1 rounded-full bg-[#777777] shrink-0" aria-hidden="true" />
              <span>{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}

