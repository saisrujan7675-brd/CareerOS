import { useState } from 'react';
import {
  Download,
  Edit3,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  StudentProfile,
  WorkspaceMode,
  WorkspaceState,
} from '../types/career';
import {
  formatEducationLabel,
  getEducationGuidanceFocus,
} from '../utils/careerLogic';

interface ProfilePageProps {
  profile: StudentProfile;
  workspaceMode: WorkspaceMode;
  onEditProfile: () => void;
}

export function ProfilePage({
  profile,
  workspaceMode,
  onEditProfile,
}: ProfilePageProps) {
  const focus = getEducationGuidanceFocus(
    profile.educationCategory,
    profile.currentClassOrYear
  );

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#777777]">
            {workspaceMode === 'demo' ? 'Demo Student Profile' : 'Personal Student Profile'}
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
            {profile.fullName || 'Unfinished Profile'}
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            {formatEducationLabel(profile)}
            {profile.location ? ` · ${profile.location}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex items-center gap-2 rounded-xl bg-[#181818] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2C2C2C] whitespace-nowrap shrink-0"
        >
          <Edit3 className="h-3.5 w-3.5 text-[#D9B83F]" aria-hidden="true" />
          Edit Onboarding Profile
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#222222]">
            Education & Adaptation Context
          </h2>
          <dl className="space-y-3 text-sm border-t border-[#EAE8E1] pt-4">
            <div className="flex justify-between gap-4">
              <dt className="text-[#777777]">Education Stage</dt>
              <dd className="font-medium text-right text-[#222222]">
                {formatEducationLabel(profile)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#777777]">Institution</dt>
              <dd className="font-medium text-right text-[#222222]">
                {profile.institution || 'Not specified'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#777777]">Career Interest</dt>
              <dd className="font-medium text-right text-[#222222]">
                {profile.careerInterest || 'Exploring'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#777777]">Commitment & Timeline</dt>
              <dd className="font-medium text-right text-[#222222]">
                {profile.commitmentLevel} · {profile.timeline}
              </dd>
            </div>
          </dl>
          <div className="rounded-xl bg-[#F7F6F2] border border-[#EAE8E1] p-4 text-xs text-[#555555] leading-relaxed">
            <strong className="text-[#222222]">Active Stage Adaptation:</strong>{' '}
            {focus.phaseFocus}
          </div>
        </section>

        <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#222222]">
            Interests, Strengths & Preferences
          </h2>
          <div className="space-y-4 border-t border-[#EAE8E1] pt-4 text-sm">
            <div>
              <p className="text-xs font-semibold text-[#777777]">Primary Goal</p>
              <p className="mt-1 text-[#222222] leading-relaxed">
                {profile.primaryGoal || 'Not specified yet'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#777777]">Interests</p>
              <p className="mt-1 text-[#222222]">
                {profile.interests.join(' · ') || 'None selected'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#777777]">Strengths</p>
              <p className="mt-1 text-[#222222]">
                {profile.strengths.join(' · ') || 'None selected'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#777777]">
                Learning Preferences
              </p>
              <p className="mt-1 text-[#222222]">
                {profile.learningPreferences.join(' · ') || 'None selected'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#777777]">Saved Skills</p>
              <p className="mt-1 text-[#222222]">
                {profile.skills.length > 0
                  ? profile.skills
                      .map((s) => `${s.name} (${s.proficiency})`)
                      .join(' · ')
                  : 'None listed'}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

interface SettingsPageProps {
  workspaceMode: WorkspaceMode;
  workspace: WorkspaceState;
  geminiConfigured: boolean | null;
  onSwitchMode: (mode: WorkspaceMode) => void;
  onResetDemo: () => void;
  onClearPersonal: () => void;
  onImportWorkspace: (raw: unknown) => { ok: boolean; error?: string };
}

export function SettingsPage({
  workspaceMode,
  workspace,
  geminiConfigured,
  onSwitchMode,
  onResetDemo,
  onClearPersonal,
  onImportWorkspace,
}: SettingsPageProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmClearPersonal, setConfirmClearPersonal] = useState(false);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `careeros-${workspaceMode}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Exported current workspace JSON backup.');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = onImportWorkspace(parsed);
      if (result.ok) {
        setImportError(null);
        setStatusMessage('Workspace backup imported and persisted locally.');
      } else {
        setImportError(result.error || 'Invalid backup format.');
      }
    } catch {
      setImportError('Unable to parse JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <header className="bg-white border border-[#EAE8E1] rounded-2xl p-6 md:p-8">
        <p className="text-xs font-medium text-[#777777]">
          Workspace & Persistence Controls
        </p>
        <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#222222]">
          Settings
        </h1>
        <p className="mt-2 text-sm text-[#555555] leading-relaxed max-w-2xl">
          CareerOS persists your Demo and Personal workspaces separately in your
          browser&apos;s localStorage so refreshes preserve your progress without
          forcing registration or login.
        </p>
      </header>

      {statusMessage && (
        <div className="rounded-xl border border-[#B7DBC6] bg-[#EBF5EF] px-4 py-3 text-sm text-[#2E7D52]">
          {statusMessage}
        </div>
      )}

      {importError && (
        <div className="rounded-xl border border-[#E5C7C7] bg-[#FDECEC] px-4 py-3 text-sm text-[#B83B3B]">
          {importError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#222222]">
            Active Workspace Mode
          </h2>
          <p className="text-sm text-[#555555]">
            Switch cleanly between the built-in Arjun demo profile and your own
            personal student profile.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onSwitchMode('demo')}
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                workspaceMode === 'demo'
                  ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                  : 'border-[#D8D4C8] bg-white text-[#555555]'
              }`}
            >
              Demo Mode (Arjun)
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('personal')}
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                workspaceMode === 'personal'
                  ? 'border-[#222222] bg-[#F5EDCC] text-[#222222]'
                  : 'border-[#D8D4C8] bg-white text-[#555555]'
              }`}
            >
              Personal Profile Workspace
            </button>
          </div>

          <div className="pt-4 border-t border-[#EAE8E1] text-xs text-[#777777]">
            Server Gemini Integration:{' '}
            <span className="font-semibold text-[#222222]">
              {geminiConfigured === null
                ? 'Checking...'
                : geminiConfigured
                ? 'Configured via server environment (gemini-4-hydrogen)'
                : 'Server GEMINI_API_KEY not detected — Offline Reference Guides available on fallback'}
            </span>
          </div>
        </section>

        <section className="bg-white border border-[#EAE8E1] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#222222]">
            Data Backup & Reset
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D8D4C8] bg-white px-4 py-2.5 text-xs font-semibold text-[#222222] hover:bg-[#F7F6F2]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON Backup
            </button>

            <label className="inline-flex items-center gap-2 rounded-xl border border-[#D8D4C8] bg-white px-4 py-2.5 text-xs font-semibold text-[#222222] hover:bg-[#F7F6F2] cursor-pointer">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import JSON Backup
              <input
                type="file"
                accept="application/json"
                onChange={handleFileImport}
                className="sr-only"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-[#EAE8E1] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                setStatusMessage('Demo profile (Arjun) restored to default state.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D4C8] bg-white px-3.5 py-2 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo Profile
            </button>

            {!confirmClearPersonal ? (
              <button
                type="button"
                onClick={() => setConfirmClearPersonal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5C7C7] bg-[#FDECEC] px-3.5 py-2 text-xs font-medium text-[#B83B3B]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Personal Workspace
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearPersonal();
                    setConfirmClearPersonal(false);
                    setStatusMessage('Personal workspace cleared.');
                  }}
                  className="rounded-xl bg-[#B83B3B] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearPersonal(false)}
                  className="rounded-xl border border-[#D8D4C8] px-3 py-2 text-xs text-[#555555]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
