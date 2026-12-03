import {
  createBlankPersonalWorkspace,
  createDemoArjunWorkspace,
} from '../data/demoProfile';
import type { WorkspaceMode, WorkspaceState } from '../types/career';

const STORAGE_KEYS = {
  mode: 'careeros_workspace_mode_v1',
  demo: 'careeros_demo_workspace_v1',
  personal: 'careeros_personal_workspace_v1',
  hasEntered: 'careeros_has_entered_v1',
} as const;

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadWorkspaceMode(): WorkspaceMode {
  const stored = window.localStorage.getItem(STORAGE_KEYS.mode);
  return stored === 'personal' ? 'personal' : 'demo';
}

export function saveWorkspaceMode(mode: WorkspaceMode): void {
  window.localStorage.setItem(STORAGE_KEYS.mode, mode);
}

export function loadHasEntered(): boolean {
  return window.localStorage.getItem(STORAGE_KEYS.hasEntered) === 'true';
}

export function saveHasEntered(entered: boolean): void {
  window.localStorage.setItem(STORAGE_KEYS.hasEntered, entered ? 'true' : 'false');
}

export function loadWorkspace(mode: WorkspaceMode): WorkspaceState {
  const key = mode === 'demo' ? STORAGE_KEYS.demo : STORAGE_KEYS.personal;
  const parsed = safeParse<WorkspaceState>(window.localStorage.getItem(key));
  if (parsed && parsed.profile) {
    return parsed;
  }
  const initial =
    mode === 'demo' ? createDemoArjunWorkspace() : createBlankPersonalWorkspace();
  saveWorkspace(mode, initial);
  return initial;
}

export function saveWorkspace(mode: WorkspaceMode, state: WorkspaceState): void {
  const key = mode === 'demo' ? STORAGE_KEYS.demo : STORAGE_KEYS.personal;
  window.localStorage.setItem(key, JSON.stringify(state));
}

export function resetDemoWorkspace(): WorkspaceState {
  const fresh = createDemoArjunWorkspace();
  saveWorkspace('demo', fresh);
  return fresh;
}

export function clearPersonalWorkspace(): WorkspaceState {
  const fresh = createBlankPersonalWorkspace();
  saveWorkspace('personal', fresh);
  return fresh;
}

export function validateImportedWorkspace(raw: unknown): WorkspaceState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<WorkspaceState>;
  if (!obj.profile || typeof obj.profile.fullName !== 'string') return null;
  if (!obj.profile.educationCategory) return null;
  return {
    profile: obj.profile,
    selectedCareerTitle: obj.selectedCareerTitle || '',
    careerAnalysis: obj.careerAnalysis ?? null,
    roadmap: obj.roadmap ?? null,
    skillGapReport: obj.skillGapReport ?? null,
    projects: Array.isArray(obj.projects) ? obj.projects : [],
    opportunityTracking: obj.opportunityTracking || {},
    agentMessages: Array.isArray(obj.agentMessages) ? obj.agentMessages : [],
    weeklyPlan: obj.weeklyPlan ?? null,
  };
}
