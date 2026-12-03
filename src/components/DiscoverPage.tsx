import { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Loader2,
  Map,
  RefreshCw,
} from 'lucide-react';
import type { CareerAnalysis, StudentProfile } from '../types/career';
import { formatEducationLabel } from '../utils/careerLogic';
import { AiErrorBanner } from './AiErrorBanner';

interface DiscoverPageProps {
  profile: StudentProfile;
  analysis: CareerAnalysis | null;
  selectedCareerTitle: string;
  loadingDiscovery: boolean;
  loadingRoadmapFor: string | null;
  error: string | null;
  onRunDiscovery: () => void;
  onUseOfflineGuide: () => void;
  onCreateRoadmap: (careerTitle: string) => void;
}

export function DiscoverPage({
  profile,
  analysis,
  selectedCareerTitle,
  loadingDiscovery,
  loadingRoadmapFor,
  error,
  onRunDiscovery,
  onUseOfflineGuide,
  onCreateRoadmap,
}: DiscoverPageProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#777777]">
              AI Career Discovery Engine · {formatEducationLabel(profile)}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
              Discover Career Directions
            </h1>
            <p className="mt-2 text-sm text-[#555555] leading-relaxed">
              Gemini analyzes your education stage, interests, current skills, and
              aspirations to suggest realistic paths—presented as thoughtful guidance,
              never fixed guarantees.
            </p>
          </div>

          <button
            type="button"
            onClick={onRunDiscovery}
            disabled={loadingDiscovery}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#181818] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loadingDiscovery ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#D9B83F]" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4 text-[#D9B83F]" aria-hidden="true" />
            )}
            {analysis ? 'Regenerate with Gemini' : 'Analyze My Profile with Gemini'}
          </button>
        </div>

        {analysis && (
          <div className="mt-6 pt-5 border-t border-[#EAE8E1] flex flex-wrap items-center justify-between gap-3 text-xs text-[#555555]">
            <p className="max-w-3xl leading-relaxed">{analysis.exploratoryNote}</p>
            <span className="font-medium text-[#222222] whitespace-nowrap">
              Source:{' '}
              {analysis.source === 'gemini'
                ? 'Gemini AI'
                : analysis.source === 'sample'
                ? 'Sample Demo Data'
                : 'Offline Reference Guide (Non-AI)'}
            </span>
          </div>
        )}
      </header>

      {error && (
        <AiErrorBanner
          error={error}
          onRetry={onRunDiscovery}
          retrying={loadingDiscovery}
          onUseOfflineGuide={onUseOfflineGuide}
        />
      )}

      {loadingDiscovery && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-8 text-center">
          <Loader2
            className="h-6 w-6 animate-spin text-[#222222] mx-auto"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-medium text-[#222222]">
            Analyzing your education stage, skills, and goals with Gemini...
          </p>
          <p className="mt-1 text-xs text-[#777777]">
            Generating 3–5 tailored career recommendations and first steps.
          </p>
        </div>
      )}

      {!loadingDiscovery && !analysis && !error && (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-10 text-center">
          <Compass className="h-8 w-8 text-[#777777] mx-auto" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-[#222222]">
            Ready to discover tailored career paths
          </h2>
          <p className="mt-2 text-sm text-[#555555] max-w-md mx-auto">
            Run Gemini analysis to get personalized career options based on your{' '}
            {profile.currentClassOrYear} background, interests, and skills.
          </p>
          <button
            type="button"
            onClick={onRunDiscovery}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#181818] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2C2C2C]"
          >
            Analyze My Profile with Gemini
          </button>
        </div>
      )}

      {!loadingDiscovery && analysis && (
        <>
          <div className="grid grid-cols-1 gap-6">
            {analysis.recommendations.map((rec) => {
              const isSelected =
                selectedCareerTitle.toLowerCase() === rec.title.toLowerCase();
              const isExpanded = expandedId === rec.id;
              const isGeneratingRoadmap = loadingRoadmapFor === rec.title;

              return (
                <article
                  key={rec.id}
                  className={`bg-white rounded-2xl border p-6 md:p-7 transition-colors ${
                    isSelected ? 'border-[#222222]' : 'border-[#EAE8E1]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                    <div className="space-y-2 max-w-3xl">
                      <p className="text-xs text-[#777777]">
                        Difficulty: {rec.learningDifficulty}
                        {isSelected ? ' · Currently Selected Target' : ''}
                      </p>
                      <h2 className="font-display text-xl font-bold text-[#222222]">
                        {rec.title}
                      </h2>
                      <p className="text-sm text-[#555555] leading-relaxed">
                        {rec.shortDescription}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCreateRoadmap(rec.title)}
                        disabled={loadingRoadmapFor !== null}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#181818] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50 whitespace-nowrap"
                      >
                        {isGeneratingRoadmap ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-[#D9B83F]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Map className="h-3.5 w-3.5 text-[#D9B83F]" aria-hidden="true" />
                        )}
                        {isGeneratingRoadmap
                          ? 'Building Roadmap...'
                          : 'Create My Career Roadmap'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : rec.id)
                        }
                        aria-expanded={isExpanded}
                        className="rounded-xl border border-[#EAE8E1] bg-[#F7F6F2] px-3.5 py-2.5 text-xs font-medium text-[#222222] hover:bg-[#EFECE3] whitespace-nowrap"
                      >
                        {isExpanded ? 'Hide Details' : 'Inspect Details'}
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 pt-5 border-t border-[#EAE8E1] grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-[#222222]">
                        Why it suits you
                      </p>
                      <p className="mt-1 text-sm text-[#555555] leading-relaxed">
                        {rec.whyItSuitsYou}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#222222]">
                        Recommended next action
                      </p>
                      <p className="mt-1 text-sm text-[#555555] leading-relaxed">
                        {rec.recommendedNextAction}
                      </p>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-5 pt-5 border-t border-[#EAE8E1] grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                      <div>
                        <p className="text-xs font-semibold text-[#222222]">
                          Education requirements
                        </p>
                        <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                          {rec.requiredEducation}
                        </p>

                        <p className="mt-4 text-xs font-semibold text-[#222222]">
                          Key technical & soft skills
                        </p>
                        <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                          Technical: {rec.technicalSkills.join(' · ')}
                        </p>
                        <p className="mt-1 text-xs text-[#555555] leading-relaxed">
                          Soft: {rec.softSkills.join(' · ')}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-[#222222]">
                          Suggested first steps
                        </p>
                        <ul className="mt-1.5 space-y-1.5 text-xs text-[#555555] list-disc pl-4">
                          {rec.suggestedFirstSteps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ul>

                        <p className="mt-4 text-xs font-semibold text-[#222222]">
                          Starter project ideas
                        </p>
                        <p className="mt-1 text-xs text-[#555555]">
                          {rec.suggestedProjects.join(' · ')}
                        </p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-display text-base font-semibold text-[#222222]">
                Alternative Career Paths
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-sm text-[#555555]">
                {analysis.alternativePaths.map((p, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <ArrowRight className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-base font-semibold text-[#222222]">
                Areas to Explore Further
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-sm text-[#555555]">
                {analysis.areasToExploreFurther.map((area, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <ArrowRight className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
