import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  FolderKanban,
  Loader2,
  Map,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type {
  ProjectDifficulty,
  ProjectItem,
  ProjectStatus,
  StudentProfile,
} from '../types/career';
import { sanitizeExternalUrl } from '../utils/careerLogic';
import { AiErrorBanner } from './AiErrorBanner';

interface ProjectsPageProps {
  profile: StudentProfile;
  selectedCareerTitle: string;
  projects: ProjectItem[];
  loading: boolean;
  error: string | null;
  onGenerateProjects: (difficulty?: ProjectDifficulty) => void;
  onUseOfflineProjects: () => void;
  onToggleSaveProject: (id: string) => void;
  onUpdateProjectStatus: (id: string, status: ProjectStatus) => void;
  onUpdateGithubUrl: (id: string, url: string) => void;
  onAddProjectToRoadmap: (project: ProjectItem) => void;
  onAddCustomProject: (
    project: Omit<ProjectItem, 'id' | 'saved' | 'addedToRoadmap' | 'status' | 'githubUrl' | 'source'>
  ) => void;
}

export function ProjectsPage({
  profile,
  selectedCareerTitle,
  projects,
  loading,
  error,
  onGenerateProjects,
  onUseOfflineProjects,
  onToggleSaveProject,
  onUpdateProjectStatus,
  onUpdateGithubUrl,
  onAddProjectToRoadmap,
  onAddCustomProject,
}: ProjectsPageProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | ProjectDifficulty>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [urlErrors, setUrlErrors] = useState<Record<string, string>>({});

  const [title, setTitle] = useState('');
  const [problemSolved, setProblemSolved] = useState('');
  const [description, setDescription] = useState('');
  const [techs, setTechs] = useState('');
  const [difficulty, setDifficulty] = useState<ProjectDifficulty>('Beginner');
  const [customError, setCustomError] = useState('');

  const filteredProjects = projects.filter((p) => {
    if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) {
      return false;
    }
    if (savedOnly && !p.saved) return false;
    return true;
  });

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !problemSolved.trim()) {
      setCustomError('Project title and problem solved are required.');
      return;
    }
    setCustomError('');
    onAddCustomProject({
      title: title.trim(),
      problemSolved: problemSolved.trim(),
      description:
        description.trim() || 'Self-proposed practical portfolio build.',
      technologies: techs
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      difficulty,
      learningOutcomes: ['End-to-end delivery', 'Clean repository documentation'],
      milestones: ['Design scope', 'Implement core workflow', 'Test & document'],
      suggestedDeliverable: 'Public GitHub repository with README',
    });
    setTitle('');
    setProblemSolved('');
    setDescription('');
    setTechs('');
    setShowCustomForm(false);
  };

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#777777]">
              Project Builder & Showcase · {selectedCareerTitle || profile.careerInterest}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
              Practical Projects & Portfolio Tracker
            </h1>
            <p className="mt-2 text-sm text-[#555555] leading-relaxed">
              Build proof-backed projects tailored to your education stage and skill gaps.
              Save ideas, send milestones to your roadmap, and link your own GitHub repos.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onGenerateProjects(
                difficultyFilter === 'All' ? undefined : difficultyFilter
              )
            }
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#181818] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#D9B83F]" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4 text-[#D9B83F]" aria-hidden="true" />
            )}
            Suggest Projects with Gemini
          </button>
        </div>
      </header>

      {error && (
        <AiErrorBanner
          error={error}
          onRetry={() =>
            onGenerateProjects(
              difficultyFilter === 'All' ? undefined : difficultyFilter
            )
          }
          retrying={loading}
          onUseOfflineGuide={onUseOfflineProjects}
        />
      )}

      {/* Filter & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter projects by difficulty"
            className="inline-flex items-center gap-1 rounded-xl border border-[#EAE8E1] bg-white p-1"
          >
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficultyFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  difficultyFilter === lvl
                    ? 'bg-[#F5EDCC] text-[#222222]'
                    : 'text-[#777777] hover:text-[#222222]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSavedOnly((s) => !s)}
            className={`px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap ${
              savedOnly
                ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                : 'border-[#EAE8E1] bg-white text-[#555555]'
            }`}
          >
            Saved Only ({projects.filter((p) => p.saved).length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D4C8] bg-white px-4 py-2 text-xs font-semibold text-[#222222] hover:bg-[#F7F6F2] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Custom Project
        </button>
      </div>

      {showCustomForm && (
        <form
          onSubmit={handleCustomSubmit}
          className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-[#222222]">
            Add Your Own Project Idea
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="proj-custom-title"
                className="block text-xs font-medium text-[#555555]"
              >
                Project title <span className="text-[#B83B3B]">*</span>
              </label>
              <input
                id="proj-custom-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="proj-custom-diff"
                className="block text-xs font-medium text-[#555555]"
              >
                Difficulty
              </label>
              <select
                id="proj-custom-diff"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as ProjectDifficulty)
                }
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="proj-custom-problem"
                className="block text-xs font-medium text-[#555555]"
              >
                Problem it solves <span className="text-[#B83B3B]">*</span>
              </label>
              <input
                id="proj-custom-problem"
                type="text"
                value={problemSolved}
                onChange={(e) => setProblemSolved(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="proj-custom-tech"
                className="block text-xs font-medium text-[#555555]"
              >
                Technologies (comma-separated)
              </label>
              <input
                id="proj-custom-tech"
                type="text"
                value={techs}
                onChange={(e) => setTechs(e.target.value)}
                placeholder="e.g., Python, SQL, React"
                className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm"
              />
            </div>
          </div>
          {customError && <p className="text-xs text-[#B83B3B]">{customError}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#181818] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Project
            </button>
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="rounded-lg border border-[#EAE8E1] px-4 py-2 text-xs text-[#555555]"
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
            Generating practical project recommendations with Gemini...
          </p>
        </div>
      )}

      {!loading && filteredProjects.length === 0 && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-10 text-center">
          <FolderKanban className="h-8 w-8 text-[#777777] mx-auto" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-[#222222]">
            No matching projects found
          </h2>
          <p className="mt-1.5 text-sm text-[#555555]">
            Generate tailored projects with Gemini or switch your difficulty filter.
          </p>
        </div>
      )}

      {!loading && filteredProjects.length > 0 && (
        <div className="grid grid-cols-1 gap-6">
          {filteredProjects.map((proj) => {
            const validRepoUrl = sanitizeExternalUrl(proj.githubUrl);

            return (
              <article
                key={proj.id}
                className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-1.5 max-w-3xl">
                    <p className="text-xs text-[#777777]">
                      {proj.difficulty} · {proj.technologies.join(' · ')} ·{' '}
                      {proj.source === 'gemini'
                        ? 'Gemini AI'
                        : proj.source === 'sample'
                        ? 'Sample Demo'
                        : proj.source === 'custom'
                        ? 'Custom Project'
                        : 'Offline Reference'}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#222222]">
                      {proj.title}
                    </h2>
                    <p className="text-sm font-medium text-[#222222]">
                      Problem solved: {proj.problemSolved}
                    </p>
                    <p className="text-sm text-[#555555] leading-relaxed">
                      {proj.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleSaveProject(proj.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
                        proj.saved
                          ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                          : 'border-[#EAE8E1] bg-white text-[#555555] hover:bg-[#F7F6F2]'
                      }`}
                    >
                      {proj.saved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {proj.saved ? 'Saved' : 'Save Idea'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onAddProjectToRoadmap(proj)}
                      disabled={proj.addedToRoadmap}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D4C8] bg-white px-3.5 py-2 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Map className="h-3.5 w-3.5" aria-hidden="true" />
                      {proj.addedToRoadmap ? 'In Roadmap' : 'Add to Roadmap'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#EAE8E1] text-xs text-[#555555]">
                  <div>
                    <p className="font-semibold text-[#222222]">
                      Implementation Milestones
                    </p>
                    <ul className="mt-1.5 space-y-1 list-disc pl-4">
                      {proj.milestones.map((ms, idx) => (
                        <li key={idx}>{ms}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#222222]">
                      Learning Outcomes & Deliverable
                    </p>
                    <ul className="mt-1.5 space-y-1 list-disc pl-4">
                      {proj.learningOutcomes.map((out, idx) => (
                        <li key={idx}>{out}</li>
                      ))}
                    </ul>
                    <p className="mt-2.5 text-[#777777]">
                      Suggested deliverable: {proj.suggestedDeliverable}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#EAE8E1] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label
                      htmlFor={`proj-status-${proj.id}`}
                      className="block text-xs font-medium text-[#555555]"
                    >
                      Project status
                    </label>
                    <select
                      id={`proj-status-${proj.id}`}
                      value={proj.status}
                      onChange={(e) =>
                        onUpdateProjectStatus(
                          proj.id,
                          e.target.value as ProjectStatus
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-xs font-medium text-[#222222]"
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div className="sm:col-span-8">
                    <label
                      htmlFor={`proj-github-${proj.id}`}
                      className="block text-xs font-medium text-[#555555]"
                    >
                      Your GitHub repository link (optional)
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        id={`proj-github-${proj.id}`}
                        type="url"
                        value={proj.githubUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          onUpdateGithubUrl(proj.id, val);
                          if (val.trim() && !sanitizeExternalUrl(val)) {
                            setUrlErrors((prev) => ({
                              ...prev,
                              [proj.id]: 'Enter a valid http:// or https:// repository URL.',
                            }));
                          } else {
                            setUrlErrors((prev) => {
                              const copy = { ...prev };
                              delete copy[proj.id];
                              return copy;
                            });
                          }
                        }}
                        placeholder="https://github.com/username/project"
                        className="flex-1 rounded-lg border border-[#D8D4C8] px-3 py-2 text-xs text-[#222222]"
                      />
                      {validRepoUrl && (
                        <a
                          href={validRepoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4C8] px-3 py-2 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2] whitespace-nowrap"
                        >
                          Open
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    {urlErrors[proj.id] && (
                      <p className="mt-1 text-xs text-[#B83B3B]">
                        {urlErrors[proj.id]}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
