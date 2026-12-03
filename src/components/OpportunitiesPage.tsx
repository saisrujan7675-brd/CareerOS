import { useState } from 'react';
import {
  Bell,
  BellOff,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  ExternalLink,
  Info,
  Search,
} from 'lucide-react';
import type {
  ApplicationStatus,
  OpportunityCategory,
  OpportunityItem,
  OpportunityTracking,
  StudentProfile,
} from '../types/career';
import {
  APPLICATION_STATUS_OPTIONS,
  filterOpportunities,
  sanitizeExternalUrl,
} from '../utils/careerLogic';

interface OpportunitiesPageProps {
  profile: StudentProfile;
  opportunities: OpportunityItem[];
  tracking: Record<string, OpportunityTracking>;
  onToggleSave: (opportunityId: string) => void;
  onUpdateStatus: (opportunityId: string, status: ApplicationStatus) => void;
  onUpdateReminder: (
    opportunityId: string,
    enabled: boolean,
    date: string,
    notes: string
  ) => void;
}

const CATEGORIES: Array<'All' | OpportunityCategory> = [
  'All',
  'Hackathons',
  'Buildathons',
  'Internships',
  'Scholarships',
  'Workshops',
  'Competitions',
  'Jobs',
  'Fellowships',
];

export function OpportunitiesPage({
  profile,
  opportunities,
  tracking,
  onToggleSave,
  onUpdateStatus,
  onUpdateReminder,
}: OpportunitiesPageProps) {
  const [category, setCategory] = useState<'All' | OpportunityCategory>('All');
  const [educationFilter, setEducationFilter] = useState<string>('All');
  const [modeFilter, setModeFilter] = useState<string>('All');
  const [skillQuery, setSkillQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const filtered = filterOpportunities(opportunities, tracking, {
    category,
    educationCategory: educationFilter,
    mode: modeFilter,
    skillQuery,
    searchQuery,
    savedOnly,
  });

  const savedCount = Object.values(tracking).filter((t) => t.saved).length;
  const remindersCount = Object.values(tracking).filter(
    (t) => t.reminderEnabled
  ).length;

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#777777]">
              Opportunity Radar · {savedCount} saved · {remindersCount} reminders active
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
              Explore Hackathons, Internships & Scholarships
            </h1>
          </div>
          <button
            type="button"
            onClick={() =>
              setEducationFilter((prev) =>
                prev === 'All' ? profile.educationCategory : 'All'
              )
            }
            className={`px-4 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
              educationFilter !== 'All'
                ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                : 'border-[#D8D4C8] bg-white text-[#222222] hover:bg-[#F7F6F2]'
            }`}
          >
            {educationFilter !== 'All'
              ? 'Showing My Stage Only (Reset)'
              : 'Filter to My Education Stage'}
          </button>
        </div>

        {/* Honest Sample Dataset Notice */}
        <div className="mt-5 rounded-xl border border-[#E6DBA8] bg-[#F5EDCC]/60 p-4 flex items-start gap-3 text-xs text-[#222222]">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#777777]" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Sample / Demo Opportunity Dataset:</strong> Because verified live
            external opportunity feeds are not connected in this prototype, the entries
            below are clearly labeled sample records demonstrating category filtering,
            eligibility matching, application tracking, and in-app deadline reminders.
            Do not treat sample deadlines or example links as live open applications.
          </p>
        </div>
      </header>

      {/* Filters */}
      <section className="bg-white border border-[#EAE8E1] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#181818] text-white'
                  : 'bg-[#F7F6F2] text-[#555555] hover:text-[#222222]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              className="h-4 w-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search opportunities"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or organization"
              className="w-full rounded-lg border border-[#D8D4C8] pl-9 pr-3 py-2 text-xs text-[#222222]"
            />
          </div>

          <input
            type="text"
            aria-label="Filter by required skill"
            value={skillQuery}
            onChange={(e) => setSkillQuery(e.target.value)}
            placeholder="Filter by skill (e.g., Python, SQL)"
            className="w-full rounded-lg border border-[#D8D4C8] px-3 py-2 text-xs text-[#222222]"
          />

          <select
            aria-label="Filter by education eligibility"
            value={educationFilter}
            onChange={(e) => setEducationFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-xs text-[#222222]"
          >
            <option value="All">All Education Stages</option>
            <option value="school">School (Class 10–12)</option>
            <option value="intermediate">Intermediate</option>
            <option value="undergraduate">Undergraduate</option>
            <option value="postgraduate">Postgraduate</option>
            <option value="fresh_graduate">Fresh Graduate</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="flex-1 rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-xs text-[#222222]"
            >
              <option value="All">All Modes</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
              <option value="Hybrid">Hybrid</option>
            </select>

            <button
              type="button"
              onClick={() => setSavedOnly((s) => !s)}
              className={`px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap ${
                savedOnly
                  ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                  : 'border-[#D8D4C8] bg-white text-[#555555]'
              }`}
            >
              Saved ({savedCount})
            </button>
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#EAE8E1] rounded-2xl p-10 text-center">
          <Briefcase className="h-8 w-8 text-[#777777] mx-auto" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-[#222222]">
            No opportunities match your filters
          </h2>
          <p className="mt-1.5 text-sm text-[#555555]">
            Clear your search or switch category/stage filters to see all sample
            opportunities.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {filtered.map((opp) => {
            const tr = tracking[opp.id] ?? {
              opportunityId: opp.id,
              saved: false,
              status: 'Not Saved' as ApplicationStatus,
              reminderEnabled: false,
              reminderDate: '',
              notes: '',
            };
            const safeUrl = sanitizeExternalUrl(opp.officialUrl);

            return (
              <article
                key={opp.id}
                className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-1.5 max-w-3xl">
                    <p className="text-xs text-[#777777]">
                      {opp.isSampleRecord ? 'Sample Record · ' : ''}
                      {opp.category} · {opp.mode} · {opp.deadline}
                    </p>
                    <h2 className="font-display text-lg font-bold text-[#222222]">
                      {opp.title}
                    </h2>
                    <p className="text-xs font-medium text-[#555555]">
                      {opp.organization} · Eligibility: {opp.eligibility}
                    </p>
                    <p className="text-sm text-[#555555] leading-relaxed">
                      {opp.description}
                    </p>
                    <p className="text-xs text-[#777777]">
                      Skills: {opp.requiredSkills.join(' · ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleSave(opp.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
                        tr.saved
                          ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                          : 'border-[#EAE8E1] bg-white text-[#555555] hover:bg-[#F7F6F2]'
                      }`}
                    >
                      {tr.saved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {tr.saved ? 'Saved' : 'Save'}
                    </button>

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D4C8] bg-white px-3.5 py-2 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2] whitespace-nowrap"
                      >
                        Sample Link
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Tracking & In-app Deadline Reminder */}
                <div className="pt-4 border-t border-[#EAE8E1] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-3">
                    <label
                      htmlFor={`opp-status-${opp.id}`}
                      className="block text-xs text-[#777777]"
                    >
                      Application status
                    </label>
                    <select
                      id={`opp-status-${opp.id}`}
                      value={tr.saved ? tr.status : 'Not Saved'}
                      onChange={(e) =>
                        onUpdateStatus(
                          opp.id,
                          e.target.value as ApplicationStatus
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-[#D8D4C8] bg-white px-2.5 py-1.5 text-xs text-[#222222]"
                    >
                      <option value="Not Saved">Not Saved</option>
                      {APPLICATION_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4">
                    <label
                      htmlFor={`opp-reminder-${opp.id}`}
                      className="block text-xs text-[#777777]"
                    >
                      In-app reminder date
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        id={`opp-reminder-${opp.id}`}
                        type="date"
                        value={tr.reminderDate}
                        onChange={(e) =>
                          onUpdateReminder(
                            opp.id,
                            Boolean(e.target.value),
                            e.target.value,
                            tr.notes
                          )
                        }
                        className="flex-1 rounded-lg border border-[#D8D4C8] px-2.5 py-1.5 text-xs text-[#222222]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateReminder(
                            opp.id,
                            !tr.reminderEnabled,
                            tr.reminderDate || '2026-12-15',
                            tr.notes
                          )
                        }
                        aria-label={
                          tr.reminderEnabled
                            ? `Disable reminder for ${opp.title}`
                            : `Enable reminder for ${opp.title}`
                        }
                        className={`p-2 rounded-lg border ${
                          tr.reminderEnabled
                            ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                            : 'border-[#D8D4C8] bg-white text-[#777777]'
                        }`}
                      >
                        {tr.reminderEnabled ? (
                          <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-5">
                    <label
                      htmlFor={`opp-notes-${opp.id}`}
                      className="block text-xs text-[#777777]"
                    >
                      Preparation notes
                    </label>
                    <input
                      id={`opp-notes-${opp.id}`}
                      type="text"
                      value={tr.notes}
                      onChange={(e) =>
                        onUpdateReminder(
                          opp.id,
                          tr.reminderEnabled,
                          tr.reminderDate,
                          e.target.value
                        )
                      }
                      placeholder="Track team, eligibility docs, or prep checklist"
                      className="mt-1 w-full rounded-lg border border-[#D8D4C8] px-2.5 py-1.5 text-xs text-[#222222]"
                    />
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
