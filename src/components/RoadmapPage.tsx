import { useState } from 'react';
import {
  Check,
  Loader2,
  Map,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  CareerRoadmap,
  RoadmapMilestone,
  RoadmapPhaseNumber,
  StudentProfile,
} from '../types/career';
import {
  calculateRoadmapProgress,
  formatEducationLabel,
  PHASE_TITLES,
} from '../utils/careerLogic';
import { AiErrorBanner } from './AiErrorBanner';

interface RoadmapPageProps {
  profile: StudentProfile;
  selectedCareerTitle: string;
  roadmap: CareerRoadmap | null;
  loading: boolean;
  error: string | null;
  onGenerateRoadmap: (careerTitle: string) => void;
  onUseOfflineRoadmap: (careerTitle: string) => void;
  onToggleMilestone: (id: string) => void;
  onAddPersonalMilestone: (milestone: Omit<RoadmapMilestone, 'id'>) => void;
  onDeleteMilestone: (id: string) => void;
}

export function RoadmapPage({
  profile,
  selectedCareerTitle,
  roadmap,
  loading,
  error,
  onGenerateRoadmap,
  onUseOfflineRoadmap,
  onToggleMilestone,
  onAddPersonalMilestone,
  onDeleteMilestone,
}: RoadmapPageProps) {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [careerInput, setCareerInput] = useState(
    selectedCareerTitle || profile.careerInterest || 'Software Engineer'
  );
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPhase, setNewPhase] = useState<RoadmapPhaseNumber>(2);
  const [newDuration, setNewDuration] = useState('1 week');
  const [newPriority, setNewPriority] =
    useState<RoadmapMilestone['priority']>('Medium');
  const [newResource, setNewResource] = useState('');
  const [formError, setFormError] = useState('');

  const milestones = roadmap?.milestones ?? [];
  const stats = calculateRoadmapProgress(milestones);

  const filteredMilestones = milestones.filter((m) => {
    if (filter === 'upcoming') return !m.completed;
    if (filter === 'completed') return m.completed;
    return true;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError('Task title is required.');
      return;
    }
    setFormError('');
    onAddPersonalMilestone({
      phase: newPhase,
      phaseLabel: PHASE_TITLES[newPhase],
      title: newTitle.trim(),
      description: newDesc.trim() || 'Personal learning milestone.',
      expectedDuration: newDuration.trim() || '1 week',
      priority: newPriority,
      relatedSkills: [],
      completed: false,
      resourceOrActivity: newResource.trim() || 'Self-directed study',
      isPersonal: true,
    });
    setNewTitle('');
    setNewDesc('');
    setNewResource('');
    setShowAddForm(false);
  };

  const targetTitle =
    careerInput.trim() || selectedCareerTitle || profile.careerInterest || 'Career Exploration';

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#777777]">
              Personalized Career Roadmap · {formatEducationLabel(profile)}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
              {roadmap?.targetCareer || targetTitle}
            </h1>
            {roadmap?.stageContextNote && (
              <p className="mt-2 text-sm text-[#555555] leading-relaxed">
                {roadmap.stageContextNote}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="roadmap-target-input" className="sr-only">
              Target career title
            </label>
            <input
              id="roadmap-target-input"
              type="text"
              value={careerInput}
              onChange={(e) => setCareerInput(e.target.value)}
              placeholder="Target career goal"
              className="rounded-xl border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222] w-56"
            />
            <button
              type="button"
              onClick={() => onGenerateRoadmap(targetTitle)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#181818] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D9B83F]" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 text-[#D9B83F]" aria-hidden="true" />
              )}
              {roadmap ? 'Regenerate Roadmap' : 'Generate Roadmap'}
            </button>
          </div>
        </div>

        {/* Calculated Progress Bar */}
        {roadmap && (
          <div className="mt-6 pt-6 border-t border-[#EAE8E1]">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xl font-semibold text-[#222222] tabular-nums">
                  {stats.percentage}%
                </span>
                <span className="text-xs text-[#777777] tabular-nums">
                  {stats.completed} of {stats.total} milestones completed
                </span>
              </div>
              <span className="text-xs text-[#777777]">
                Source:{' '}
                {roadmap.source === 'gemini'
                  ? 'Gemini AI'
                  : roadmap.source === 'sample'
                  ? 'Sample Demo Data'
                  : 'Offline Reference Guide (Non-AI)'}
              </span>
            </div>
            <div
              className="mt-2.5 h-2 w-full rounded-full bg-[#EAE8E1] overflow-hidden"
              role="progressbar"
              aria-valuenow={stats.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Roadmap completion percentage"
            >
              <div
                className="h-full bg-[#D9B83F] transition-[width] duration-300"
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
          </div>
        )}
      </header>

      {error && (
        <AiErrorBanner
          error={error}
          onRetry={() => onGenerateRoadmap(targetTitle)}
          retrying={loading}
          onUseOfflineGuide={() => onUseOfflineRoadmap(targetTitle)}
        />
      )}

      {/* Action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter roadmap tasks"
          className="inline-flex items-center gap-1 rounded-xl border border-[#EAE8E1] bg-white p-1"
        >
          {(['all', 'upcoming', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-[#F5EDCC] text-[#222222]'
                  : 'text-[#777777] hover:text-[#222222]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D4C8] bg-white px-4 py-2 text-xs font-semibold text-[#222222] hover:bg-[#F7F6F2] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Personal Task
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-[#222222]">
            Add Personal Roadmap Task
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="rm-new-title"
                className="block text-xs font-medium text-[#555555]"
              >
                Task title <span className="text-[#B83B3B]">*</span>
              </label>
              <input
                id="rm-new-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Practice 10 SQL join queries"
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm"
              />
              {formError && (
                <p className="mt-1 text-xs text-[#B83B3B]">{formError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="rm-new-phase"
                className="block text-xs font-medium text-[#555555]"
              >
                Phase
              </label>
              <select
                id="rm-new-phase"
                value={newPhase}
                onChange={(e) =>
                  setNewPhase(Number(e.target.value) as RoadmapPhaseNumber)
                }
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-sm"
              >
                {([1, 2, 3, 4, 5] as RoadmapPhaseNumber[]).map((p) => (
                  <option key={p} value={p}>
                    {PHASE_TITLES[p]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rm-new-duration"
                  className="block text-xs font-medium text-[#555555]"
                >
                  Duration
                </label>
                <input
                  id="rm-new-duration"
                  type="text"
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="rm-new-priority"
                  className="block text-xs font-medium text-[#555555]"
                >
                  Priority
                </label>
                <select
                  id="rm-new-priority"
                  value={newPriority}
                  onChange={(e) =>
                    setNewPriority(
                      e.target.value as RoadmapMilestone['priority']
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-sm"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="rm-new-desc"
                className="block text-xs font-medium text-[#555555]"
              >
                Description & resource
              </label>
              <input
                id="rm-new-desc"
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Notes or resource link"
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              className="rounded-lg bg-[#181818] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E2E2E]"
            >
              Save Task
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-[#EAE8E1] px-4 py-2 text-xs font-medium text-[#555555]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-8 text-center">
          <Loader2
            className="h-6 w-6 animate-spin text-[#222222] mx-auto"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-medium text-[#222222]">
            Building your 5-phase personalized roadmap with Gemini...
          </p>
        </div>
      )}

      {!loading && milestones.length === 0 && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-10 text-center">
          <Map className="h-8 w-8 text-[#777777] mx-auto" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-[#222222]">
            No roadmap generated yet
          </h2>
          <p className="mt-1.5 text-sm text-[#555555] max-w-md mx-auto">
            Enter a target career above and click Generate Roadmap, or pick a path
            from Discover Careers.
          </p>
        </div>
      )}

      {/* Phase sections */}
      {!loading && milestones.length > 0 && (
        <div className="space-y-6">
          {([1, 2, 3, 4, 5] as RoadmapPhaseNumber[]).map((phaseNum) => {
            const phaseTasks = filteredMilestones.filter(
              (m) => m.phase === phaseNum
            );
            const phaseStat = stats.byPhase.find((p) => p.phase === phaseNum)!;
            if (phaseTasks.length === 0 && filter !== 'all') return null;

            return (
              <section
                key={phaseNum}
                className="bg-white border border-[#EAE8E1] rounded-2xl p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EAE8E1]">
                  <h2 className="font-display text-base font-bold text-[#222222]">
                    {PHASE_TITLES[phaseNum]}
                  </h2>
                  <span className="font-mono text-xs text-[#777777] tabular-nums">
                    {phaseStat.completed}/{phaseStat.total} completed ({phaseStat.percentage}%)
                  </span>
                </div>

                {phaseTasks.length === 0 ? (
                  <p className="py-4 text-xs text-[#777777]">
                    No tasks in this phase yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EAE8E1]">
                    {phaseTasks.map((task) => (
                      <li
                        key={task.id}
                        className="py-4 flex items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleMilestone(task.id)}
                            aria-label={
                              task.completed
                                ? `Reopen "${task.title}"`
                                : `Mark "${task.title}" complete`
                            }
                            className={`mt-0.5 h-5 w-5 shrink-0 rounded border flex items-center justify-center transition-colors ${
                              task.completed
                                ? 'border-[#2E7D52] bg-[#EBF5EF] text-[#2E7D52]'
                                : 'border-[#C8C3B4] bg-white hover:border-[#222222]'
                            }`}
                          >
                            {task.completed && (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold ${
                                task.completed
                                  ? 'line-through text-[#777777]'
                                  : 'text-[#222222]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="mt-1 text-sm text-[#555555] leading-relaxed">
                              {task.description}
                            </p>
                            <p className="mt-2 text-xs text-[#777777]">
                              Duration: {task.expectedDuration} · Priority:{' '}
                              <span
                                className={
                                  task.priority === 'High'
                                    ? 'font-semibold text-[#B83B3B]'
                                    : task.priority === 'Medium'
                                    ? 'font-semibold text-[#B4690E]'
                                    : 'text-[#555555]'
                                }
                              >
                                {task.priority}
                              </span>
                              {task.relatedSkills.length > 0
                                ? ` · Skills: ${task.relatedSkills.join(', ')}`
                                : ''}
                            </p>
                            <p className="mt-1 text-xs text-[#555555]">
                              Suggested activity: {task.resourceOrActivity}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteMilestone(task.id)}
                          aria-label={`Delete task "${task.title}"`}
                          className="p-1.5 rounded-lg text-[#777777] hover:text-[#B83B3B] hover:bg-[#FDECEC] shrink-0"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
