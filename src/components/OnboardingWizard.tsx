import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  CommitmentLevel,
  EducationCategory,
  LearningPreference,
  SkillProficiency,
  StudentProfile,
  StudentSkill,
  TimelineOption,
} from '../types/career';
import { validateOnboardingStep } from '../utils/careerLogic';

interface OnboardingWizardProps {
  initialProfile: StudentProfile;
  isWelcomeScreen?: boolean;
  onExploreDemo?: () => void;
  onComplete: (profile: StudentProfile) => void;
  onCancelEdit?: () => void;
}

const EDUCATION_OPTIONS: Array<{
  value: EducationCategory;
  label: string;
  subHint: string;
  yearOptions: string[];
  streamSuggestions: string[];
}> = [
  {
    value: 'school',
    label: 'School Student',
    subHint: 'Class 10, Class 11, or Class 12',
    yearOptions: ['Class 10', 'Class 11', 'Class 12'],
    streamSuggestions: [
      'General Studies (Class 10)',
      'Science & Mathematics',
      'Commerce',
      'Humanities / Arts',
    ],
  },
  {
    value: 'intermediate',
    label: 'Intermediate Student',
    subHint: 'MPC, BiPC, MEC, CEC, or Other',
    yearOptions: ['1st Year Intermediate', '2nd Year Intermediate'],
    streamSuggestions: ['MPC', 'BiPC', 'MEC', 'CEC', 'Other Intermediate Stream'],
  },
  {
    value: 'undergraduate',
    label: 'Undergraduate College',
    subHint: '1st to 4th Year (Engineering, Science, Commerce, Arts, Management)',
    yearOptions: ['1st Year', '2nd Year', '3rd Year', '4th Year'],
    streamSuggestions: [
      'B.Tech Computer Science',
      'B.Tech / B.E. Engineering',
      'B.Sc Science / Data',
      'B.Com Commerce',
      'BA Arts / Humanities',
      'BBA Management',
    ],
  },
  {
    value: 'postgraduate',
    label: 'Postgraduate Student',
    subHint: "Master's or Specialized Professional Program",
    yearOptions: ['1st Year', '2nd Year', 'Specialized Program'],
    streamSuggestions: [
      'M.Tech / M.E.',
      'M.Sc Computer Science / Data',
      'MBA Management',
      'MCA',
      'Specialized Postgraduate Diploma',
    ],
  },
  {
    value: 'fresh_graduate',
    label: 'Fresh Graduate',
    subHint: 'Preparing for first job, internship, or career transition',
    yearOptions: ['Job Seeker', 'Internship Seeker', 'Career Explorer'],
    streamSuggestions: [
      'Computer Science / IT Graduate',
      'Engineering Graduate',
      'Science Graduate',
      'Commerce / Management Graduate',
      'Arts / Humanities Graduate',
    ],
  },
];

const PRESET_INTERESTS = [
  'Technology',
  'Programming',
  'Artificial Intelligence',
  'Business',
  'Finance',
  'Design',
  'Healthcare',
  'Research',
  'Entrepreneurship',
  'Communication',
  'Management',
  'Science',
];

const PRESET_STRENGTHS = [
  'Analytical thinking',
  'Problem solving',
  'Visual creativity',
  'Writing & explaining',
  'Leadership & coordination',
  'Quantitative reasoning',
  'Self-paced learning',
  'Attention to detail',
];

const PRESET_WORKING_STYLES = [
  'Hands-on building',
  'Deep independent research',
  'Collaborative teams',
  'Structured checklists',
];

const PRESET_SKILLS = [
  'Basic programming',
  'HTML',
  'CSS',
  'Java basics',
  'Python',
  'JavaScript',
  'SQL',
  'Spreadsheets',
  'Public speaking',
  'UI Design',
  'Mathematics',
  'Writing',
];

const LEARNING_PREFERENCES: LearningPreference[] = [
  'Video learning',
  'Reading',
  'Practical projects',
  'Interactive exercises',
  'Structured courses',
];

export function OnboardingWizard({
  initialProfile,
  isWelcomeScreen = false,
  onExploreDemo,
  onComplete,
  onCancelEdit,
}: OnboardingWizardProps) {
  const [showWizard, setShowWizard] = useState(!isWelcomeScreen);
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<StudentProfile>(initialProfile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customInterest, setCustomInterest] = useState('');
  const [customStrength, setCustomStrength] = useState('');
  const [customSkillName, setCustomSkillName] = useState('');
  const [customSkillLevel, setCustomSkillLevel] =
    useState<SkillProficiency>('Beginner');

  const currentEduConfig =
    EDUCATION_OPTIONS.find((e) => e.value === draft.educationCategory) ??
    EDUCATION_OPTIONS[2];

  const toggleItem = (
    key: 'interests' | 'strengths' | 'workingStyles' | 'learningPreferences',
    value: string
  ) => {
    setDraft((prev) => {
      const list = prev[key] as string[];
      const next = list.includes(value)
        ? list.filter((i) => i !== value)
        : [...list, value];
      return { ...prev, [key]: next };
    });
  };

  const addCustomTag = (
    key: 'interests' | 'strengths',
    raw: string,
    clearFn: (v: string) => void
  ) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setDraft((prev) => {
      const list = prev[key];
      if (list.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return { ...prev, [key]: [...list, trimmed] };
    });
    clearFn('');
  };

  const upsertSkill = (name: string, proficiency: SkillProficiency) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setDraft((prev) => {
      const existing = prev.skills.find(
        (s) => s.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        return {
          ...prev,
          skills: prev.skills.map((s) =>
            s.id === existing.id ? { ...s, proficiency } : s
          ),
        };
      }
      const added: StudentSkill = {
        id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        proficiency,
      };
      return { ...prev, skills: [...prev.skills, added] };
    });
  };

  const removeSkill = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id),
    }));
  };

  const handleNext = () => {
    const stepErrors = validateOnboardingStep(step, draft);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    if (step < 6) {
      setStep(step + 1);
    } else {
      onComplete({
        ...draft,
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  if (!showWizard && isWelcomeScreen) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex flex-col justify-center px-6 py-12">
        <div className="mx-auto w-full max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 bg-white border border-[#EAE8E1] rounded-2xl p-8 md:p-10 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#777777]">
                  CareerOS · Personal AI Career Intelligence
                </p>
                <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#222222] leading-[1.15]">
                  From career confusion to structured, practical readiness.
                </h1>
                <p className="mt-4 text-base text-[#555555] leading-relaxed max-w-xl">
                  One adaptive career workspace spanning Class 10 stream discovery,
                  intermediate degree planning, undergraduate engineering builds,
                  postgraduate specialization, and first-job readiness.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {onExploreDemo && (
                    <button
                      type="button"
                      onClick={onExploreDemo}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#181818] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2B2B2B] transition-colors whitespace-nowrap"
                    >
                      <UserCheck className="h-4 w-4 text-[#D9B83F]" aria-hidden="true" />
                      Explore Demo Profile (Arjun)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowWizard(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D8D4C8] bg-[#F5EDCC] px-5 py-3 text-sm font-semibold text-[#222222] hover:bg-[#EDE1B4] transition-colors whitespace-nowrap"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    Create My Student Profile
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#EAE8E1] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#555555]">
                <div>
                  <p className="font-semibold text-[#222222]">Stage-Adapted Guidance</p>
                  <p className="mt-1 text-[#777777]">
                    Class 10 stream choice differs from 4th-year placement prep.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#222222]">Real Skill Calculations</p>
                  <p className="mt-1 text-[#777777]">
                    Compare your current skills against target role requirements.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#222222]">Context-Aware Agent</p>
                  <p className="mt-1 text-[#777777]">
                    Gemini AI grounded in your saved roadmap, projects, and goals.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#181818] text-white rounded-2xl p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#D9B83F]">
                  Built-In Sample Student · No Login Required
                </p>
                <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
                  Meet Arjun
                </h2>
                <p className="mt-2 text-sm text-[#CFCFCF] leading-relaxed">
                  2nd-Year B.Tech Computer Science student exploring AI & Software
                  Engineering with Java basics, HTML, and CSS.
                </p>

                <dl className="mt-6 space-y-3 text-sm border-t border-white/10 pt-5">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#9E9E9E]">Stage</dt>
                    <dd className="font-medium text-right">Undergraduate · 2nd Year</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#9E9E9E]">Goal</dt>
                    <dd className="font-medium text-right">AI / Software Engineer</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#9E9E9E] shrink-0">Included</dt>
                    <dd className="font-medium text-right">
                      Roadmap · Skills · Projects · Weekly Plan
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-8 pt-5 border-t border-white/10 text-xs text-[#A8A8A8] leading-relaxed">
                Demo data stays completely separate from your personal profile in
                browser-local storage. You can edit Arjun or switch anytime.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stepsMeta = [
    'Personal Info',
    'Education',
    'Interests & Strengths',
    'Current Skills',
    'Career Goals',
    'Learning Style',
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F2] px-4 py-8 md:py-12">
      <div className="mx-auto max-w-3xl bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#EAE8E1]">
          <div>
            <p className="text-xs font-medium text-[#777777] tabular-nums">
              Step {step} of 6 · {stepsMeta[step - 1]}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#222222]">
              {onCancelEdit ? 'Update Your Student Profile' : 'Set Up Your CareerOS Profile'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {isWelcomeScreen && onExploreDemo && (
              <button
                type="button"
                onClick={onExploreDemo}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#EAE8E1] text-[#222222] hover:bg-[#F7F6F2] whitespace-nowrap"
              >
                Explore Demo Instead
              </button>
            )}
            {onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#EAE8E1] text-[#555555] hover:bg-[#F7F6F2]"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Step progress bar */}
        <div className="mt-5 grid grid-cols-6 gap-1.5" aria-hidden="true">
          {stepsMeta.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx + 1 <= step ? 'bg-[#D9B83F]' : 'bg-[#EAE8E1]'
              }`}
            />
          ))}
        </div>

        <div className="mt-8 space-y-6">
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="ob-fullname"
                  className="block text-sm font-medium text-[#222222]"
                >
                  Full name <span className="text-[#B83B3B]">*</span>
                </label>
                <input
                  id="ob-fullname"
                  type="text"
                  value={draft.fullName}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, fullName: e.target.value }))
                  }
                  placeholder="e.g., Ananya Rao"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-[#B83B3B]">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ob-location"
                  className="block text-sm font-medium text-[#222222]"
                >
                  City / Location <span className="text-[#B83B3B]">*</span>
                </label>
                <input
                  id="ob-location"
                  type="text"
                  value={draft.location}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, location: e.target.value }))
                  }
                  placeholder="e.g., Pune, India"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:outline-none"
                />
                {errors.location && (
                  <p className="mt-1 text-xs text-[#B83B3B]">{errors.location}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ob-email"
                  className="block text-sm font-medium text-[#222222]"
                >
                  Email (optional)
                </label>
                <input
                  id="ob-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#B83B3B]">{errors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ob-age"
                  className="block text-sm font-medium text-[#222222]"
                >
                  Age range (optional)
                </label>
                <select
                  id="ob-age"
                  value={draft.ageRange}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, ageRange: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:outline-none"
                >
                  <option value="">Prefer not to say</option>
                  <option value="14-17">14–17</option>
                  <option value="18-20">18–20</option>
                  <option value="21-24">21–24</option>
                  <option value="25+">25+</option>
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <p className="text-sm font-medium text-[#222222]">
                  Education stage <span className="text-[#B83B3B]">*</span>
                </p>
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {EDUCATION_OPTIONS.map((opt) => {
                    const selected = draft.educationCategory === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            educationCategory: opt.value,
                            currentClassOrYear: opt.yearOptions[0],
                            degreeOrStream: opt.streamSuggestions[0],
                          }))
                        }
                        className={`text-left rounded-xl border p-3.5 transition-colors ${
                          selected
                            ? 'border-[#222222] bg-[#F5EDCC]'
                            : 'border-[#EAE8E1] bg-white hover:bg-[#F7F6F2]'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[#222222]">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[#777777]">{opt.subHint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="ob-year"
                    className="block text-sm font-medium text-[#222222]"
                  >
                    Current class or year <span className="text-[#B83B3B]">*</span>
                  </label>
                  <select
                    id="ob-year"
                    value={draft.currentClassOrYear}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        currentClassOrYear: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222]"
                  >
                    {currentEduConfig.yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                  {errors.currentClassOrYear && (
                    <p className="mt-1 text-xs text-[#B83B3B]">
                      {errors.currentClassOrYear}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="ob-stream"
                    className="block text-sm font-medium text-[#222222]"
                  >
                    Degree, branch, or stream <span className="text-[#B83B3B]">*</span>
                  </label>
                  <input
                    id="ob-stream"
                    type="text"
                    list="stream-suggestions"
                    value={draft.degreeOrStream}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, degreeOrStream: e.target.value }))
                    }
                    placeholder="e.g., MPC, B.Tech CSE, B.Com..."
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222]"
                  />
                  <datalist id="stream-suggestions">
                    {currentEduConfig.streamSuggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                  {errors.degreeOrStream && (
                    <p className="mt-1 text-xs text-[#B83B3B]">
                      {errors.degreeOrStream}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="ob-inst"
                    className="block text-sm font-medium text-[#222222]"
                  >
                    School or college name (optional)
                  </label>
                  <input
                    id="ob-inst"
                    type="text"
                    value={draft.institution}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, institution: e.target.value }))
                    }
                    placeholder="e.g., Central Public School / NIT / State University"
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <p className="text-sm font-medium text-[#222222]">
                  Select your interests <span className="text-[#B83B3B]">*</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    ...new Set([...PRESET_INTERESTS, ...draft.interests]),
                  ].map((item) => {
                    const active = draft.interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem('interests', item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                            : 'border-[#EAE8E1] bg-white text-[#555555] hover:bg-[#F7F6F2]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    aria-label="Add custom interest"
                    value={customInterest}
                    onChange={(e) => setCustomInterest(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomTag('interests', customInterest, setCustomInterest);
                      }
                    }}
                    placeholder="Add custom interest (e.g., Robotics, Journalism)"
                    className="flex-1 rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm text-[#222222]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustomTag('interests', customInterest, setCustomInterest)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </div>
                {errors.interests && (
                  <p className="mt-1 text-xs text-[#B83B3B]">{errors.interests}</p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-[#222222]">
                  Key strengths <span className="text-[#B83B3B]">*</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    ...new Set([...PRESET_STRENGTHS, ...draft.strengths]),
                  ].map((item) => {
                    const active = draft.strengths.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem('strengths', item)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                            : 'border-[#EAE8E1] bg-white text-[#555555] hover:bg-[#F7F6F2]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    aria-label="Add custom strength"
                    value={customStrength}
                    onChange={(e) => setCustomStrength(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomTag('strengths', customStrength, setCustomStrength);
                      }
                    }}
                    placeholder="Add custom strength"
                    className="flex-1 rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm text-[#222222]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustomTag('strengths', customStrength, setCustomStrength)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </div>
                {errors.strengths && (
                  <p className="mt-1 text-xs text-[#B83B3B]">{errors.strengths}</p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-[#222222]">
                  Preferred working style
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {PRESET_WORKING_STYLES.map((style) => {
                    const active = draft.workingStyles.includes(style);
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => toggleItem('workingStyles', style)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                            : 'border-[#EAE8E1] bg-white text-[#555555] hover:bg-[#F7F6F2]'
                        }`}
                      >
                        {style}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <p className="text-sm font-medium text-[#222222]">
                  Quick-add common skills (optional if starting fresh)
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {PRESET_SKILLS.map((sk) => {
                    const added = draft.skills.some(
                      (s) => s.name.toLowerCase() === sk.toLowerCase()
                    );
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() =>
                          added
                            ? removeSkill(
                                draft.skills.find(
                                  (s) => s.name.toLowerCase() === sk.toLowerCase()
                                )!.id
                              )
                            : upsertSkill(sk, 'Beginner')
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          added
                            ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                            : 'border-[#EAE8E1] bg-white text-[#555555] hover:bg-[#F7F6F2]'
                        }`}
                      >
                        {added ? `✓ ${sk}` : `+ ${sk}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end pt-2 border-t border-[#EAE8E1]">
                <div className="sm:col-span-6">
                  <label
                    htmlFor="ob-custom-skill"
                    className="block text-xs font-medium text-[#555555]"
                  >
                    Custom skill name
                  </label>
                  <input
                    id="ob-custom-skill"
                    type="text"
                    value={customSkillName}
                    onChange={(e) => setCustomSkillName(e.target.value)}
                    placeholder="e.g., Figma, C++, Financial Accounting"
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="ob-custom-level"
                    className="block text-xs font-medium text-[#555555]"
                  >
                    Proficiency
                  </label>
                  <select
                    id="ob-custom-level"
                    value={customSkillLevel}
                    onChange={(e) =>
                      setCustomSkillLevel(e.target.value as SkillProficiency)
                    }
                    className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-sm bg-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => {
                      upsertSkill(customSkillName, customSkillLevel);
                      setCustomSkillName('');
                    }}
                    className="w-full rounded-lg bg-[#181818] px-3 py-2 text-xs font-medium text-white hover:bg-[#2E2E2E]"
                  >
                    Add Skill
                  </button>
                </div>
              </div>

              {draft.skills.length > 0 && (
                <div className="divide-y divide-[#EAE8E1] border border-[#EAE8E1] rounded-xl">
                  {draft.skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <span className="text-sm font-medium text-[#222222]">
                        {skill.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Proficiency for ${skill.name}`}
                          value={skill.proficiency}
                          onChange={(e) =>
                            upsertSkill(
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
                          onClick={() => removeSkill(skill.id)}
                          aria-label={`Remove ${skill.name}`}
                          className="p-1.5 rounded-lg text-[#777777] hover:text-[#B83B3B] hover:bg-[#FDECEC]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ob-career-interest"
                    className="block text-sm font-medium text-[#222222]"
                  >
                    What career are you interested in? <span className="text-[#B83B3B]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        careerInterest: "I don't know yet",
                        commitmentLevel: 'Unsure',
                      }))
                    }
                    className="text-xs font-medium text-[#222222] underline underline-offset-4 hover:text-[#777777]"
                  >
                    Select "I don't know yet"
                  </button>
                </div>
                <input
                  id="ob-career-interest"
                  type="text"
                  value={draft.careerInterest}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, careerInterest: e.target.value }))
                  }
                  placeholder="e.g., AI/Software Engineer, Product Designer, Doctor, or I don't know yet"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] px-3.5 py-2.5 text-sm text-[#222222]"
                />
                {errors.careerInterest && (
                  <p className="mt-1 text-xs text-[#B83B3B]">
                    {errors.careerInterest}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ob-goal"
                  className="block text-sm font-medium text-[#222222]"
                >
                  What is your primary goal? <span className="text-[#B83B3B]">*</span>
                </label>
                <textarea
                  id="ob-goal"
                  rows={3}
                  value={draft.primaryGoal}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, primaryGoal: e.target.value }))
                  }
                  placeholder="e.g., Choose the right Class 11 stream, land my first summer internship, or build 2 solid portfolio projects."
                  className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] px-3.5 py-2.5 text-sm text-[#222222]"
                />
                {errors.primaryGoal && (
                  <p className="mt-1 text-xs text-[#B83B3B]">{errors.primaryGoal}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ob-commitment"
                    className="block text-sm font-medium text-[#222222]"
                  >
                    Exploration vs commitment
                  </label>
                  <select
                    id="ob-commitment"
                    value={draft.commitmentLevel}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        commitmentLevel: e.target.value as CommitmentLevel,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222]"
                  >
                    <option value="Exploring options">Exploring options</option>
                    <option value="Committed to a career">
                      Committed to a career
                    </option>
                    <option value="Unsure">Unsure / Open to discovery</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ob-timeline"
                    className="block text-sm font-medium text-[#222222]"
                  >
                    Expected timeline
                  </label>
                  <select
                    id="ob-timeline"
                    value={draft.timeline}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        timeline: e.target.value as TimelineOption,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#D8D4C8] bg-white px-3.5 py-2.5 text-sm text-[#222222]"
                  >
                    <option value="3 months">3 months</option>
                    <option value="6 months">6 months</option>
                    <option value="1 year">1 year</option>
                    <option value="2+ years">2+ years</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-[#222222]">
                How do you prefer to learn? <span className="text-[#B83B3B]">*</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LEARNING_PREFERENCES.map((pref) => {
                  const active = draft.learningPreferences.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => toggleItem('learningPreferences', pref)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                          : 'border-[#EAE8E1] bg-white text-[#555555] hover:bg-[#F7F6F2]'
                      }`}
                    >
                      <span>{pref}</span>
                      {active && <Check className="h-4 w-4 text-[#222222]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              {errors.learningPreferences && (
                <p className="text-xs text-[#B83B3B]">
                  {errors.learningPreferences}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-10 pt-6 border-t border-[#EAE8E1] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setErrors({});
              if (step > 1) {
                setStep(step - 1);
              } else if (isWelcomeScreen) {
                setShowWizard(false);
              } else if (onCancelEdit) {
                onCancelEdit();
              }
            }}
            disabled={step === 1 && !isWelcomeScreen && !onCancelEdit}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D4C8] bg-white px-4 py-2 text-sm font-medium text-[#222222] hover:bg-[#F7F6F2] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-lg bg-[#181818] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2C2C2C]"
          >
            {step === 6 ? 'Save Profile & Open Workspace' : 'Continue'}
            <ArrowRight className="h-4 w-4 text-[#D9B83F]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
