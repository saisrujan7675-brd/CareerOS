import { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Target,
  Trash2,
} from 'lucide-react';
import type {
  SkillGapReport,
  SkillProficiency,
  StudentProfile,
  StudentSkill,
} from '../types/career';
import { computeSkillGapSummary } from '../utils/careerLogic';
import { AiErrorBanner } from './AiErrorBanner';

interface SkillsPageProps {
  profile: StudentProfile;
  selectedCareerTitle: string;
  skillGapReport: SkillGapReport | null;
  loading: boolean;
  error: string | null;
  onAnalyzeSkills: (careerTitle: string) => void;
  onUseOfflineSkills: (careerTitle: string) => void;
  onUpsertSkill: (name: string, proficiency: SkillProficiency) => void;
  onToggleSkillCompleted: (skillId: string) => void;
  onRemoveSkill: (skillId: string) => void;
}

export function SkillsPage({
  profile,
  selectedCareerTitle,
  skillGapReport,
  loading,
  error,
  onAnalyzeSkills,
  onUseOfflineSkills,
  onUpsertSkill,
  onToggleSkillCompleted,
  onRemoveSkill,
}: SkillsPageProps) {
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] =
    useState<SkillProficiency>('Beginner');
  const [skillInputError, setSkillInputError] = useState('');

  const targetCareer =
    skillGapReport?.targetCareer ||
    selectedCareerTitle ||
    profile.careerInterest ||
    'AI / Software Engineer';

  const gap = computeSkillGapSummary(
    profile.skills,
    skillGapReport?.requiredSkills ?? []
  );

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) {
      setSkillInputError('Enter a skill name.');
      return;
    }
    setSkillInputError('');
    onUpsertSkill(newSkillName.trim(), newSkillLevel);
    setNewSkillName('');
  };

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#777777]">
              Skill Intelligence Engine · Target: {targetCareer}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
              Skill-Gap Analysis & Learning Sequence
            </h1>
            <p className="mt-2 text-sm text-[#555555] leading-relaxed">
              Compares your actual saved skills against target role requirements.
              Updating your proficiency recalculates your gap immediately.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAnalyzeSkills(targetCareer)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#181818] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#D9B83F]" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4 text-[#D9B83F]" aria-hidden="true" />
            )}
            {skillGapReport ? 'Recalculate with Gemini' : 'Analyze Gap with Gemini'}
          </button>
        </div>

        {skillGapReport && (
          <div className="mt-6 pt-6 border-t border-[#EAE8E1] grid grid-cols-2 sm:grid-cols-4 gap-5">
            <div>
              <p className="text-xs text-[#777777]">Calculated Coverage</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
                {gap.coveragePercentage}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#2E7D52] font-medium">Already Possessed</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
                {gap.possessed.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#B4690E] font-medium">Needs Improvement</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
                {gap.needsImprovement.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#B83B3B] font-medium">Missing Skills</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#222222] tabular-nums">
                {gap.missing.length}
              </p>
            </div>
          </div>
        )}
      </header>

      {error && (
        <AiErrorBanner
          error={error}
          onRetry={() => onAnalyzeSkills(targetCareer)}
          retrying={loading}
          onUseOfflineGuide={() => onUseOfflineSkills(targetCareer)}
        />
      )}

      {/* Student's Editable Skills Inventory */}
      <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#222222]">
          Your Current Skills ({profile.skills.length})
        </h2>

        <form
          onSubmit={handleAddSkill}
          className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-6">
            <label
              htmlFor="skills-add-name"
              className="block text-xs font-medium text-[#555555]"
            >
              Add or update skill
            </label>
            <input
              id="skills-add-name"
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="e.g., SQL, Python, Data Structures"
              className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm text-[#222222]"
            />
            {skillInputError && (
              <p className="mt-1 text-xs text-[#B83B3B]">{skillInputError}</p>
            )}
          </div>
          <div className="sm:col-span-4">
            <label
              htmlFor="skills-add-level"
              className="block text-xs font-medium text-[#555555]"
            >
              Proficiency level
            </label>
            <select
              id="skills-add-level"
              value={newSkillLevel}
              onChange={(e) =>
                setNewSkillLevel(e.target.value as SkillProficiency)
              }
              className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-sm text-[#222222]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#181818] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2E2E2E]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Save
            </button>
          </div>
        </form>

        {profile.skills.length > 0 && (
          <ul className="mt-5 divide-y divide-[#EAE8E1] border-t border-[#EAE8E1]">
            {profile.skills.map((skill: StudentSkill) => (
              <li
                key={skill.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleSkillCompleted(skill.id)}
                    aria-label={
                      skill.completed
                        ? `Unmark ${skill.name} completed`
                        : `Mark ${skill.name} target mastered`
                    }
                    className={`h-5 w-5 rounded border flex items-center justify-center ${
                      skill.completed
                        ? 'border-[#2E7D52] bg-[#EBF5EF] text-[#2E7D52]'
                        : 'border-[#C8C3B4] bg-white'
                    }`}
                  >
                    {skill.completed && (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <span className="text-sm font-medium text-[#222222]">
                    {skill.name}
                  </span>
                  {skill.completed && (
                    <span className="text-xs font-medium text-[#2E7D52]">
                      Target mastered
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Change proficiency for ${skill.name}`}
                    value={skill.proficiency}
                    onChange={(e) =>
                      onUpsertSkill(
                        skill.name,
                        e.target.value as SkillProficiency
                      )
                    }
                    className="rounded-lg border border-[#D8D4C8] bg-white px-2.5 py-1 text-xs text-[#222222]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onRemoveSkill(skill.id)}
                    aria-label={`Delete ${skill.name}`}
                    className="p-1.5 rounded-lg text-[#777777] hover:text-[#B83B3B] hover:bg-[#FDECEC]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {loading && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-8 text-center">
          <Loader2
            className="h-6 w-6 animate-spin text-[#222222] mx-auto"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-medium text-[#222222]">
            Evaluating skill requirements and learning order with Gemini...
          </p>
        </div>
      )}

      {!loading && !skillGapReport && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-10 text-center">
          <Target className="h-8 w-8 text-[#777777] mx-auto" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-[#222222]">
            Run your AI skill-gap comparison
          </h2>
          <p className="mt-1.5 text-sm text-[#555555] max-w-md mx-auto">
            Generate the required skills, learning sequence, and practical exercises
            for {targetCareer}.
          </p>
        </div>
      )}

      {!loading && skillGapReport && (
        <div className="space-y-6">
          <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#222222]">
                Recommended Learning Plan
              </h2>
              <span className="text-xs text-[#777777]">
                Source:{' '}
                {skillGapReport.source === 'gemini'
                  ? 'Gemini AI'
                  : skillGapReport.source === 'sample'
                  ? 'Sample Demo Data'
                  : 'Offline Reference Guide (Non-AI)'}
              </span>
            </div>
            <p className="mt-2 text-sm text-[#555555] leading-relaxed">
              {skillGapReport.learningPlanSummary}
            </p>
            <div className="mt-4 pt-4 border-t border-[#EAE8E1]">
              <p className="text-xs font-semibold text-[#222222]">
                Suggested learning order
              </p>
              <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                {skillGapReport.recommendedOrder.join('  →  ')}
              </p>
            </div>
          </section>

          {(
            [
              {
                title: 'Missing Skills to Learn Next',
                items: gap.missing,
                badgeColor: 'text-[#B83B3B]',
                emptyMsg: 'No missing skills detected for this target.',
              },
              {
                title: 'Skills Requiring Improvement',
                items: gap.needsImprovement,
                badgeColor: 'text-[#B4690E]',
                emptyMsg: 'None currently below target proficiency.',
              },
              {
                title: 'Skills Already Possessed',
                items: gap.possessed,
                badgeColor: 'text-[#2E7D52]',
                emptyMsg: 'Add or upgrade skills above as you build them.',
              },
            ] as const
          ).map((group) => (
            <section
              key={group.title}
              className="bg-white border border-[#EAE8E1] rounded-2xl p-6"
            >
              <h3 className={`font-display text-base font-bold ${group.badgeColor}`}>
                {group.title} ({group.items.length})
              </h3>

              {group.items.length === 0 ? (
                <p className="mt-2 text-xs text-[#777777]">{group.emptyMsg}</p>
              ) : (
                <ul className="mt-4 divide-y divide-[#EAE8E1]">
                  {group.items.map(({ required, matchedStudentSkill }) => (
                    <li key={required.name} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#222222]">
                          {required.name}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-[#777777]">
                          <span>
                            {required.category} · Target: {required.targetLevel}
                            {matchedStudentSkill
                              ? ` · Current: ${matchedStudentSkill.proficiency}`
                              : ''}
                          </span>
                          {!matchedStudentSkill && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpsertSkill(required.name, 'Beginner')
                              }
                              className="font-semibold text-[#222222] underline underline-offset-4 hover:text-[#555555]"
                            >
                              + Start Learning
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-[#555555]">{required.whyImportant}</p>
                      <p className="text-xs text-[#777777]">
                        Resource: {required.suggestedResource} · Exercise:{' '}
                        {required.practicalExercise}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
