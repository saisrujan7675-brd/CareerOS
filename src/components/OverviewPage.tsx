import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  Compass,
  FolderKanban,
  Map,
  Target,
} from 'lucide-react';
import type {
  NavSection,
  OpportunityItem,
  WorkspaceState,
} from '../types/career';
import {
  calculateRoadmapProgress,
  computeReadinessSnapshot,
  computeSkillGapSummary,
  formatEducationLabel,
  getEducationGuidanceFocus,
} from '../utils/careerLogic';

interface OverviewPageProps {
  workspace: WorkspaceState;
  opportunities: OpportunityItem[];
  onNavigate: (nav: NavSection) => void;
  onQuickAskAgent: (prompt: string) => void;
  onToggleMilestone: (id: string) => void;
}

export function OverviewPage({
  workspace,
  opportunities,
  onNavigate,
  onQuickAskAgent,
  onToggleMilestone,
}: OverviewPageProps) {
  const [quickPrompt, setQuickPrompt] = useState('');
  const { profile, roadmap, skillGapReport, projects, opportunityTracking, weeklyPlan } =
    workspace;

  const milestones = roadmap?.milestones ?? [];
  const roadmapStats = calculateRoadmapProgress(milestones);
  const skillSummary = computeSkillGapSummary(
    profile.skills,
    skillGapReport?.requiredSkills ?? []
  );
  const readiness = computeReadinessSnapshot({
    profile,
    milestones,
    skillGap: skillSummary,
    projects,
    tracking: opportunityTracking,
    weeklyPlan,
  });

  const stageFocus = getEducationGuidanceFocus(
    profile.educationCategory,
    profile.currentClassOrYear
  );

  const matchedOpportunities = opportunities
    .filter((o) => o.eligibleCategories.includes(profile.educationCategory))
    .slice(0, 3);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (!trimmed) return;
    setQuickPrompt('');
    onQuickAskAgent(trimmed);
  };

  return (
    <div className="space-y-8">
      {/* Personalized Header & Primary Next Action */}
      <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#777777]">
              {formatEducationLabel(profile)}
              {workspace.selectedCareerTitle
                ? ` · Target: ${workspace.selectedCareerTitle}`
                : ' · Exploring Career Paths'}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#222222]">
              Welcome back, {profile.fullName || 'Student'}.
            </h1>
            <p className="mt-2 text-sm text-[#555555] leading-relaxed">
              Stage focus: {stageFocus.headline}.
            </p>
          </div>

          <div className="rounded-xl bg-[#F5EDCC] border border-[#E6DBA8] p-4 lg:max-w-sm w-full">
            <p className="text-xs font-semibold text-[#222222]">
              Recommended Next Action
            </p>
            <p className="mt-1 text-sm text-[#222222] leading-snug">
              {readiness.recommendedNextAction}
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  milestones.length > 0
                    ? 'roadmap'
                    : workspace.careerAnalysis
                    ? 'discover'
                    : 'discover'
                )
              }
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#222222] underline underline-offset-4 hover:text-[#555555]"
            >
              {milestones.length > 0 ? 'Open My Roadmap' : 'Explore Discover Careers'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Real Progress Strip (strictly computed from actual workspace records) */}
        <div className="mt-7 pt-6 border-t border-[#EAE8E1] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[#777777]">Roadmap Progress</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
              {roadmapStats.total > 0 ? `${roadmapStats.percentage}%` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-[#777777] tabular-nums">
              {roadmapStats.total > 0
                ? `${roadmapStats.completed} of ${roadmapStats.total} milestones`
                : 'No roadmap generated yet'}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#777777]">Target Skill Coverage</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
              {skillSummary.totalRequired > 0
                ? `${skillSummary.coveragePercentage}%`
                : '—'}
            </p>
            <p className="mt-0.5 text-xs text-[#777777] tabular-nums">
              {skillSummary.totalRequired > 0
                ? `${skillSummary.possessed.length} ready · ${skillSummary.missing.length} missing`
                : `${profile.skills.length} personal skills listed`}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#777777]">Projects Tracked</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
              {projects.length}
            </p>
            <p className="mt-0.5 text-xs text-[#777777] tabular-nums">
              {readiness.completedProjectsCount} completed ·{' '}
              {readiness.activeProjectsCount} in progress
            </p>
          </div>

          <div>
            <p className="text-xs text-[#777777]">Saved Opportunities</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
              {readiness.savedOpportunitiesCount}
            </p>
            <p className="mt-0.5 text-xs text-[#777777]">
              Sample & tracked items
            </p>
          </div>
        </div>
      </section>

      {/* Main 2-column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 cols: Upcoming Milestones & Skill Summary */}
        <div className="lg:col-span-7 space-y-8">
          <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Map className="h-4 w-4 shrink-0 text-[#777777]" aria-hidden="true" />
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#222222]">
                  Upcoming Roadmap Milestones
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="text-xs font-medium text-[#222222] hover:underline whitespace-nowrap shrink-0"
              >
                View full roadmap
              </button>
            </div>

            {roadmapStats.upcomingMilestones.length === 0 ? (
              <div className="mt-5 py-6 text-center border-t border-[#EAE8E1]">
                <p className="text-sm text-[#555555]">
                  {milestones.length === 0
                    ? 'No roadmap generated yet for this profile.'
                    : 'All current roadmap milestones are completed.'}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(milestones.length === 0 ? 'discover' : 'roadmap')
                  }
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#181818] px-4 py-2 text-xs font-medium text-white hover:bg-[#2E2E2E]"
                >
                  <Compass className="h-3.5 w-3.5 text-[#D9B83F]" aria-hidden="true" />
                  {milestones.length === 0
                    ? 'Discover Careers & Create Roadmap'
                    : 'Review Completed Roadmap'}
                </button>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#EAE8E1]">
                {roadmapStats.upcomingMilestones.slice(0, 4).map((m) => (
                  <li
                    key={m.id}
                    className="py-3.5 flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleMilestone(m.id)}
                        aria-label={`Mark "${m.title}" complete`}
                        className="mt-0.5 h-5 w-5 shrink-0 rounded border border-[#C8C3B4] bg-white hover:border-[#222222] flex items-center justify-center"
                      >
                        {m.completed && (
                          <CheckCircle2
                            className="h-4 w-4 text-[#2E7D52]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#222222]">
                          {m.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#777777]">
                          {m.phaseLabel} · {m.expectedDuration} · {m.priority} priority
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#777777]" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-[#222222]">
                  Skill Intelligence Snapshot
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="text-xs font-medium text-[#222222] hover:underline whitespace-nowrap"
              >
                Analyze skill gap
              </button>
            </div>

            {skillSummary.totalRequired === 0 ? (
              <div className="mt-4 pt-4 border-t border-[#EAE8E1]">
                <p className="text-sm text-[#555555]">
                  Current listed skills:{' '}
                  {profile.skills.length > 0
                    ? profile.skills
                        .map((s) => `${s.name} (${s.proficiency})`)
                        .join(' · ')
                    : 'None added yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('skills')}
                  className="mt-3 text-xs font-semibold text-[#222222] underline underline-offset-4"
                >
                  Run AI skill-gap comparison
                </button>
              </div>
            ) : (
              <div className="mt-4 pt-4 border-t border-[#EAE8E1] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-[#2E7D52]">
                    Ready ({skillSummary.possessed.length})
                  </p>
                  <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                    {skillSummary.possessed
                      .map((i) => i.required.name)
                      .slice(0, 4)
                      .join(' · ') || 'None matched yet'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#B4690E]">
                    Improve ({skillSummary.needsImprovement.length})
                  </p>
                  <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                    {skillSummary.needsImprovement
                      .map((i) => i.required.name)
                      .slice(0, 4)
                      .join(' · ') || 'None'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#B83B3B]">
                    Missing ({skillSummary.missing.length})
                  </p>
                  <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                    {skillSummary.missing
                      .map((i) => i.required.name)
                      .slice(0, 4)
                      .join(' · ') || 'All covered'}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right 5 cols: Compact AI Career Agent & Relevant Opportunities */}
        <div className="lg:col-span-5 space-y-8">
          <section className="bg-[#181818] text-white rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#D9B83F]" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold">
                  CareerOS Career Agent
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('agent')}
                className="text-xs font-medium text-[#D9B83F] hover:underline whitespace-nowrap"
              >
                Open full agent
              </button>
            </div>
            <p className="mt-2 text-xs text-[#BDBDBD] leading-relaxed">
              Ask grounded questions using your profile, roadmap, and skill gaps—or
              generate your Weekly Action Plan.
            </p>

            <form onSubmit={handleQuickSubmit} className="mt-4 space-y-2.5">
              <label htmlFor="overview-agent-input" className="sr-only">
                Ask CareerOS Career Agent
              </label>
              <input
                id="overview-agent-input"
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="What should I learn this week?"
                className="w-full rounded-lg border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-[#9A9A9A] focus:border-[#D9B83F] focus:outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#D9B83F] px-3.5 py-2 text-xs font-semibold text-[#181818] hover:bg-[#E4C75C]"
                >
                  Ask Agent
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAskAgent('Am I ready to apply for an internship?')}
                  className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#E5E5E5] hover:bg-white/10"
                >
                  Internship readiness?
                </button>
              </div>
            </form>
          </section>

          <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#777777]" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-[#222222]">
                  Stage-Matched Opportunities
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="text-xs font-medium text-[#222222] hover:underline whitespace-nowrap"
              >
                Explore all
              </button>
            </div>
            <p className="mt-1 text-xs text-[#777777]">
              Sample dataset · Focused on {stageFocus.opportunityFocus}
            </p>

            <ul className="mt-4 divide-y divide-[#EAE8E1]">
              {matchedOpportunities.map((opp) => (
                <li key={opp.id} className="py-3">
                  <p className="text-sm font-medium text-[#222222]">{opp.title}</p>
                  <p className="mt-0.5 text-xs text-[#777777]">
                    {opp.category} · {opp.mode} · {opp.deadline}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-4 pt-3 border-t border-[#EAE8E1] flex items-center justify-between text-xs text-[#777777]">
              <span className="inline-flex items-center gap-1.5">
                <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                {weeklyPlan
                  ? `Weekly plan: ${weeklyPlan.actions.filter((a) => a.completed).length}/${weeklyPlan.actions.length} done`
                  : 'No weekly plan generated yet'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('agent')}
                className="font-medium text-[#222222] hover:underline"
              >
                Weekly plan
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
