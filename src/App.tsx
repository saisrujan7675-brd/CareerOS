import { useEffect, useState } from 'react';
import { AgentPage } from './components/AgentPage';
import { DiscoverPage } from './components/DiscoverPage';
import { OnboardingWizard } from './components/OnboardingWizard';
import { OpportunitiesPage } from './components/OpportunitiesPage';
import { OverviewPage } from './components/OverviewPage';
import { ProfilePage, SettingsPage } from './components/ProfileSettingsPages';
import { ProjectsPage } from './components/ProjectsPage';
import { RoadmapPage } from './components/RoadmapPage';
import { Sidebar } from './components/Sidebar';
import { SkillsPage } from './components/SkillsPage';
import {
  buildOfflineCareerGuide,
  buildOfflineProjects,
  buildOfflineRoadmap,
  buildOfflineSkillGap,
  buildOfflineWeeklyPlan,
} from './data/offlineReferenceGuides';
import { SAMPLE_OPPORTUNITIES } from './data/sampleOpportunities';
import {
  AiClientError,
  checkServerHealth,
  requestAgentReply,
  requestCareerDiscovery,
  requestCareerRoadmap,
  requestProjectSuggestions,
  requestSkillGapAnalysis,
  requestWeeklyActionPlan,
} from './services/aiClient';
import type { AgentContextPayload } from './services/aiClient';
import {
  clearPersonalWorkspace,
  loadHasEntered,
  loadWorkspace,
  loadWorkspaceMode,
  resetDemoWorkspace,
  saveHasEntered,
  saveWorkspace,
  saveWorkspaceMode,
  validateImportedWorkspace,
} from './services/storageService';
import type {
  AgentMessage,
  ApplicationStatus,
  NavSection,
  ProjectDifficulty,
  ProjectItem,
  ProjectStatus,
  RoadmapMilestone,
  SkillProficiency,
  StudentProfile,
  WorkspaceMode,
  WorkspaceState,
} from './types/career';
import {
  calculateRoadmapProgress,
  computeSkillGapSummary,
  PHASE_TITLES,
} from './utils/careerLogic';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [hasEntered, setHasEntered] = useState<boolean>(() =>
    autostart ? true : loadHasEntered()
  );
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(() =>
    autostart ? 'demo' : loadWorkspaceMode()
  );
  const [workspace, setWorkspace] = useState<WorkspaceState>(() =>
    loadWorkspace(autostart ? 'demo' : loadWorkspaceMode())
  );

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  // Per-module AI loading & error states
  const [loadingDiscovery, setLoadingDiscovery] = useState(false);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);

  const [loadingRoadmapFor, setLoadingRoadmapFor] = useState<string | null>(null);
  const [roadmapError, setRoadmapError] = useState<string | null>(null);

  const [loadingSkills, setLoadingSkills] = useState(false);
  const [skillsError, setSkillsError] = useState<string | null>(null);

  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const [loadingChat, setLoadingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastQuestion, setLastQuestion] = useState<string>('');

  const [loadingWeeklyPlan, setLoadingWeeklyPlan] = useState(false);
  const [weeklyError, setWeeklyError] = useState<string | null>(null);

  const [bannerFeedback, setBannerFeedback] = useState<string | null>(null);

  useEffect(() => {
    checkServerHealth()
      .then((h) => setGeminiConfigured(h.geminiConfigured))
      .catch(() => setGeminiConfigured(false));
  }, []);

  useEffect(() => {
    if (!bannerFeedback) return;
    const timer = window.setTimeout(() => setBannerFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [bannerFeedback]);

  const updateWorkspace = (
    updater: (prev: WorkspaceState) => WorkspaceState,
    targetMode: WorkspaceMode = workspaceMode
  ) => {
    setWorkspace((prev) => {
      const next = updater(prev);
      saveWorkspace(targetMode, next);
      return next;
    });
  };

  const switchMode = (nextMode: WorkspaceMode) => {
    setWorkspaceMode(nextMode);
    saveWorkspaceMode(nextMode);
    const loaded = loadWorkspace(nextMode);
    setWorkspace(loaded);
    setEditingProfile(false);
    setDiscoveryError(null);
    setRoadmapError(null);
    setSkillsError(null);
    setProjectsError(null);
    setChatError(null);
    setWeeklyError(null);
  };

  const handleExploreDemo = () => {
    saveHasEntered(true);
    setHasEntered(true);
    switchMode('demo');
    setActiveNav('overview');
  };

  const handleCompleteOnboarding = (completedProfile: StudentProfile) => {
    const targetMode: WorkspaceMode = editingProfile ? workspaceMode : 'personal';
    saveHasEntered(true);
    setHasEntered(true);
    setWorkspaceMode(targetMode);
    saveWorkspaceMode(targetMode);

    const existing = loadWorkspace(targetMode);
    const nextState: WorkspaceState = {
      ...existing,
      profile: completedProfile,
      selectedCareerTitle:
        existing.selectedCareerTitle ||
        (completedProfile.careerInterest &&
        !completedProfile.careerInterest.toLowerCase().includes("don't know")
          ? completedProfile.careerInterest
          : ''),
    };
    saveWorkspace(targetMode, nextState);
    setWorkspace(nextState);
    setEditingProfile(false);
    setActiveNav(editingProfile ? 'profile' : 'discover');
    setBannerFeedback('Student profile saved locally.');
  };

  const buildAgentContext = (state: WorkspaceState): AgentContextPayload => {
    const rmStats = calculateRoadmapProgress(state.roadmap?.milestones ?? []);
    const skGap = computeSkillGapSummary(
      state.profile.skills,
      state.skillGapReport?.requiredSkills ?? []
    );
    return {
      profile: state.profile,
      selectedCareerTitle:
        state.selectedCareerTitle || state.profile.careerInterest || 'Exploring',
      roadmapSummary: {
        total: rmStats.total,
        completed: rmStats.completed,
        percentage: rmStats.percentage,
        nextTasks: rmStats.upcomingMilestones.slice(0, 4).map((m) => m.title),
      },
      skillSummary: {
        possessed: skGap.possessed.map((s) => s.required.name),
        needsImprovement: skGap.needsImprovement.map((s) => s.required.name),
        missing: skGap.missing.map((s) => s.required.name),
      },
      projectsSummary: state.projects.map((p) => ({
        title: p.title,
        status: p.status,
      })),
    };
  };

  const formatAiError = (err: unknown): string => {
    if (err instanceof AiClientError) return err.message;
    return err instanceof Error ? err.message : 'Unexpected error contacting Gemini.';
  };

  // --- Gemini AI Handlers ---
  const handleRunDiscovery = async () => {
    setLoadingDiscovery(true);
    setDiscoveryError(null);
    try {
      const analysis = await requestCareerDiscovery(workspace.profile);
      updateWorkspace((prev) => ({
        ...prev,
        careerAnalysis: analysis,
        selectedCareerTitle:
          prev.selectedCareerTitle || analysis.recommendations[0]?.title || '',
      }));
      setBannerFeedback('Career discovery analysis updated with Gemini.');
    } catch (err) {
      setDiscoveryError(formatAiError(err));
    } finally {
      setLoadingDiscovery(false);
    }
  };

  const handleUseOfflineDiscovery = () => {
    const guide = buildOfflineCareerGuide(workspace.profile);
    updateWorkspace((prev) => ({
      ...prev,
      careerAnalysis: guide,
      selectedCareerTitle:
        prev.selectedCareerTitle || guide.recommendations[0]?.title || '',
    }));
    setDiscoveryError(null);
    setBannerFeedback('Loaded non-AI Offline Reference Guide.');
  };

  const handleCreateRoadmap = async (careerTitle: string) => {
    setLoadingRoadmapFor(careerTitle);
    setRoadmapError(null);
    updateWorkspace((prev) => ({ ...prev, selectedCareerTitle: careerTitle }));
    setActiveNav('roadmap');
    try {
      const roadmap = await requestCareerRoadmap(workspace.profile, careerTitle);
      updateWorkspace((prev) => ({
        ...prev,
        selectedCareerTitle: careerTitle,
        roadmap,
      }));
      setBannerFeedback(`Generated roadmap for ${careerTitle}.`);
    } catch (err) {
      setRoadmapError(formatAiError(err));
    } finally {
      setLoadingRoadmapFor(null);
    }
  };

  const handleUseOfflineRoadmap = (careerTitle: string) => {
    const offline = buildOfflineRoadmap(workspace.profile, careerTitle);
    updateWorkspace((prev) => ({
      ...prev,
      selectedCareerTitle: careerTitle,
      roadmap: offline,
    }));
    setRoadmapError(null);
    setBannerFeedback('Loaded non-AI Offline Reference Roadmap.');
  };

  const handleAnalyzeSkills = async (careerTitle: string) => {
    setLoadingSkills(true);
    setSkillsError(null);
    try {
      const report = await requestSkillGapAnalysis(workspace.profile, careerTitle);
      updateWorkspace((prev) => ({ ...prev, skillGapReport: report }));
      setBannerFeedback('Skill-gap analysis updated with Gemini.');
    } catch (err) {
      setSkillsError(formatAiError(err));
    } finally {
      setLoadingSkills(false);
    }
  };

  const handleUseOfflineSkills = (careerTitle: string) => {
    const report = buildOfflineSkillGap(careerTitle);
    updateWorkspace((prev) => ({ ...prev, skillGapReport: report }));
    setSkillsError(null);
    setBannerFeedback('Loaded non-AI Offline Skill Reference.');
  };

  const handleGenerateProjects = async (difficulty?: ProjectDifficulty) => {
    const target =
      workspace.selectedCareerTitle ||
      workspace.profile.careerInterest ||
      'Software Engineering';
    setLoadingProjects(true);
    setProjectsError(null);
    try {
      const generated = await requestProjectSuggestions(
        workspace.profile,
        target,
        difficulty
      );
      updateWorkspace((prev) => {
        const preserved = prev.projects.filter(
          (p) => p.saved || p.status !== 'Not Started' || p.addedToRoadmap
        );
        const existingTitles = new Set(
          preserved.map((p) => p.title.toLowerCase())
        );
        const merged = [
          ...preserved,
          ...generated.filter((g) => !existingTitles.has(g.title.toLowerCase())),
        ];
        return { ...prev, projects: merged };
      });
      setBannerFeedback('Generated new project suggestions with Gemini.');
    } catch (err) {
      setProjectsError(formatAiError(err));
    } finally {
      setLoadingProjects(false);
    }
  };

  const handleUseOfflineProjects = () => {
    const target =
      workspace.selectedCareerTitle ||
      workspace.profile.careerInterest ||
      'Career Exploration';
    const offline = buildOfflineProjects(target);
    updateWorkspace((prev) => ({
      ...prev,
      projects: [...prev.projects, ...offline],
    }));
    setProjectsError(null);
    setBannerFeedback('Loaded non-AI Offline Project Reference.');
  };

  const handleSendAgentMessage = async (rawMessage: string, isRetry = false) => {
    const trimmed = rawMessage.trim();
    if (!trimmed) return;
    setLastQuestion(trimmed);
    setChatError(null);
    setLoadingChat(true);

    let historyForApi = workspace.agentMessages;

    if (!isRetry) {
      const userMsg: AgentMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      historyForApi = [...workspace.agentMessages, userMsg];
      updateWorkspace((prev) => ({
        ...prev,
        agentMessages: [...prev.agentMessages, userMsg],
      }));
    }

    try {
      const ctx = buildAgentContext(workspace);
      const res = await requestAgentReply(ctx, historyForApi, trimmed);
      const assistantMsg: AgentMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toISOString(),
        source: 'gemini',
      };
      updateWorkspace((prev) => ({
        ...prev,
        agentMessages: [...prev.agentMessages, assistantMsg],
      }));
    } catch (err) {
      setChatError(formatAiError(err));
    } finally {
      setLoadingChat(false);
    }
  };

  const handleGenerateWeeklyPlan = async () => {
    setLoadingWeeklyPlan(true);
    setWeeklyError(null);
    try {
      const plan = await requestWeeklyActionPlan(buildAgentContext(workspace));
      updateWorkspace((prev) => ({ ...prev, weeklyPlan: plan }));
      setBannerFeedback('Generated Weekly Action Plan with Gemini.');
    } catch (err) {
      setWeeklyError(formatAiError(err));
    } finally {
      setLoadingWeeklyPlan(false);
    }
  };

  const handleUseOfflineWeeklyPlan = () => {
    const plan = buildOfflineWeeklyPlan(
      workspace.profile,
      workspace.selectedCareerTitle || workspace.profile.careerInterest
    );
    updateWorkspace((prev) => ({ ...prev, weeklyPlan: plan }));
    setWeeklyError(null);
    setBannerFeedback('Loaded non-AI Offline Weekly Plan.');
  };

  // --- Workspace State Mutators ---
  const handleToggleMilestone = (id: string) => {
    updateWorkspace((prev) => {
      if (!prev.roadmap) return prev;
      return {
        ...prev,
        roadmap: {
          ...prev.roadmap,
          milestones: prev.roadmap.milestones.map((m) =>
            m.id === id ? { ...m, completed: !m.completed } : m
          ),
        },
      };
    });
  };

  const handleAddPersonalMilestone = (milestone: Omit<RoadmapMilestone, 'id'>) => {
    const newItem: RoadmapMilestone = {
      ...milestone,
      id: `rm-personal-${Date.now()}`,
    };
    updateWorkspace((prev) => {
      const currentRoadmap = prev.roadmap ?? {
        source: 'sample',
        targetCareer:
          prev.selectedCareerTitle || prev.profile.careerInterest || 'Personal Plan',
        generatedAt: new Date().toISOString(),
        stageContextNote: 'Personal career roadmap.',
        milestones: [],
      };
      return {
        ...prev,
        roadmap: {
          ...currentRoadmap,
          milestones: [...currentRoadmap.milestones, newItem],
        },
      };
    });
    setBannerFeedback('Added personal task to roadmap.');
  };

  const handleDeleteMilestone = (id: string) => {
    updateWorkspace((prev) => {
      if (!prev.roadmap) return prev;
      return {
        ...prev,
        roadmap: {
          ...prev.roadmap,
          milestones: prev.roadmap.milestones.filter((m) => m.id !== id),
        },
      };
    });
  };

  const handleUpsertSkill = (name: string, proficiency: SkillProficiency) => {
    updateWorkspace((prev) => {
      const existing = prev.profile.skills.find(
        (s) => s.name.toLowerCase() === name.toLowerCase()
      );
      const nextSkills = existing
        ? prev.profile.skills.map((s) =>
            s.id === existing.id ? { ...s, proficiency } : s
          )
        : [
            ...prev.profile.skills,
            {
              id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              name,
              proficiency,
            },
          ];
      return {
        ...prev,
        profile: { ...prev.profile, skills: nextSkills },
      };
    });
  };

  const handleToggleSkillCompleted = (skillId: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        skills: prev.profile.skills.map((s) =>
          s.id === skillId ? { ...s, completed: !s.completed } : s
        ),
      },
    }));
  };

  const handleRemoveSkill = (skillId: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        skills: prev.profile.skills.filter((s) => s.id !== skillId),
      },
    }));
  };

  const handleAddProjectToRoadmap = (project: ProjectItem) => {
    const milestone: RoadmapMilestone = {
      id: `rm-proj-${Date.now()}`,
      phase: 4,
      phaseLabel: PHASE_TITLES[4],
      title: `Build project: ${project.title}`,
      description: project.problemSolved,
      expectedDuration: project.difficulty === 'Beginner' ? '2 weeks' : '3–4 weeks',
      priority: 'High',
      relatedSkills: project.technologies,
      completed: project.status === 'Completed',
      resourceOrActivity: project.suggestedDeliverable,
      isPersonal: true,
    };

    updateWorkspace((prev) => {
      const currentRoadmap = prev.roadmap ?? {
        source: 'sample',
        targetCareer:
          prev.selectedCareerTitle || prev.profile.careerInterest || 'Portfolio',
        generatedAt: new Date().toISOString(),
        stageContextNote: 'Roadmap updated with project build.',
        milestones: [],
      };
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === project.id ? { ...p, addedToRoadmap: true, saved: true } : p
        ),
        roadmap: {
          ...currentRoadmap,
          milestones: [...currentRoadmap.milestones, milestone],
        },
      };
    });
    setBannerFeedback(`Added "${project.title}" to Phase 4 of My Roadmap.`);
  };

  // --- Rendering Gates ---
  if (!hasEntered) {
    return (
      <OnboardingWizard
        initialProfile={loadWorkspace('personal').profile}
        isWelcomeScreen
        onExploreDemo={handleExploreDemo}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  if (editingProfile || (workspaceMode === 'personal' && !workspace.profile.onboardingCompleted)) {
    return (
      <OnboardingWizard
        initialProfile={workspace.profile}
        isWelcomeScreen={false}
        onExploreDemo={handleExploreDemo}
        onComplete={handleCompleteOnboarding}
        onCancelEdit={editingProfile ? () => setEditingProfile(false) : undefined}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#222222] lg:flex">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onOpenMobile={() => setMobileMenuOpen(true)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        workspaceMode={workspaceMode}
        onSwitchMode={switchMode}
        studentName={workspace.profile.fullName}
      />

      <main className="flex-1 min-w-0 px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {bannerFeedback && (
            <div
              role="status"
              className="rounded-xl border border-[#E6DBA8] bg-[#F5EDCC] px-4 py-2.5 text-xs font-medium text-[#222222]"
            >
              {bannerFeedback}
            </div>
          )}

          {activeNav === 'overview' && (
            <OverviewPage
              workspace={workspace}
              opportunities={SAMPLE_OPPORTUNITIES}
              onNavigate={setActiveNav}
              onToggleMilestone={handleToggleMilestone}
              onQuickAskAgent={(prompt) => {
                setActiveNav('agent');
                void handleSendAgentMessage(prompt);
              }}
            />
          )}

          {activeNav === 'discover' && (
            <DiscoverPage
              profile={workspace.profile}
              analysis={workspace.careerAnalysis}
              selectedCareerTitle={workspace.selectedCareerTitle}
              loadingDiscovery={loadingDiscovery}
              loadingRoadmapFor={loadingRoadmapFor}
              error={discoveryError}
              onRunDiscovery={() => void handleRunDiscovery()}
              onUseOfflineGuide={handleUseOfflineDiscovery}
              onCreateRoadmap={(title) => void handleCreateRoadmap(title)}
            />
          )}

          {activeNav === 'roadmap' && (
            <RoadmapPage
              profile={workspace.profile}
              selectedCareerTitle={workspace.selectedCareerTitle}
              roadmap={workspace.roadmap}
              loading={loadingRoadmapFor !== null}
              error={roadmapError}
              onGenerateRoadmap={(title) => void handleCreateRoadmap(title)}
              onUseOfflineRoadmap={handleUseOfflineRoadmap}
              onToggleMilestone={handleToggleMilestone}
              onAddPersonalMilestone={handleAddPersonalMilestone}
              onDeleteMilestone={handleDeleteMilestone}
            />
          )}

          {activeNav === 'skills' && (
            <SkillsPage
              profile={workspace.profile}
              selectedCareerTitle={workspace.selectedCareerTitle}
              skillGapReport={workspace.skillGapReport}
              loading={loadingSkills}
              error={skillsError}
              onAnalyzeSkills={(title) => void handleAnalyzeSkills(title)}
              onUseOfflineSkills={handleUseOfflineSkills}
              onUpsertSkill={handleUpsertSkill}
              onToggleSkillCompleted={handleToggleSkillCompleted}
              onRemoveSkill={handleRemoveSkill}
            />
          )}

          {activeNav === 'projects' && (
            <ProjectsPage
              profile={workspace.profile}
              selectedCareerTitle={workspace.selectedCareerTitle}
              projects={workspace.projects}
              loading={loadingProjects}
              error={projectsError}
              onGenerateProjects={(diff) => void handleGenerateProjects(diff)}
              onUseOfflineProjects={handleUseOfflineProjects}
              onToggleSaveProject={(id) =>
                updateWorkspace((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) =>
                    p.id === id ? { ...p, saved: !p.saved } : p
                  ),
                }))
              }
              onUpdateProjectStatus={(id, status: ProjectStatus) =>
                updateWorkspace((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) =>
                    p.id === id ? { ...p, status } : p
                  ),
                }))
              }
              onUpdateGithubUrl={(id, url) =>
                updateWorkspace((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) =>
                    p.id === id ? { ...p, githubUrl: url } : p
                  ),
                }))
              }
              onAddProjectToRoadmap={handleAddProjectToRoadmap}
              onAddCustomProject={(proj) => {
                const created: ProjectItem = {
                  ...proj,
                  id: `proj-custom-${Date.now()}`,
                  saved: true,
                  addedToRoadmap: false,
                  status: 'Not Started',
                  githubUrl: '',
                  source: 'custom',
                };
                updateWorkspace((prev) => ({
                  ...prev,
                  projects: [created, ...prev.projects],
                }));
                setBannerFeedback(`Added custom project "${proj.title}".`);
              }}
            />
          )}

          {activeNav === 'opportunities' && (
            <OpportunitiesPage
              profile={workspace.profile}
              opportunities={SAMPLE_OPPORTUNITIES}
              tracking={workspace.opportunityTracking}
              onToggleSave={(opportunityId) =>
                updateWorkspace((prev) => {
                  const current = prev.opportunityTracking[opportunityId];
                  const nextSaved = !(current?.saved ?? false);
                  return {
                    ...prev,
                    opportunityTracking: {
                      ...prev.opportunityTracking,
                      [opportunityId]: {
                        opportunityId,
                        saved: nextSaved,
                        status: nextSaved
                          ? current?.status && current.status !== 'Not Saved'
                            ? current.status
                            : 'Saved'
                          : 'Not Saved',
                        reminderEnabled: current?.reminderEnabled ?? false,
                        reminderDate: current?.reminderDate ?? '',
                        notes: current?.notes ?? '',
                      },
                    },
                  };
                })
              }
              onUpdateStatus={(opportunityId, status: ApplicationStatus) =>
                updateWorkspace((prev) => {
                  const current = prev.opportunityTracking[opportunityId];
                  return {
                    ...prev,
                    opportunityTracking: {
                      ...prev.opportunityTracking,
                      [opportunityId]: {
                        opportunityId,
                        saved: status !== 'Not Saved',
                        status,
                        reminderEnabled: current?.reminderEnabled ?? false,
                        reminderDate: current?.reminderDate ?? '',
                        notes: current?.notes ?? '',
                      },
                    },
                  };
                })
              }
              onUpdateReminder={(opportunityId, enabled, date, notes) =>
                updateWorkspace((prev) => {
                  const current = prev.opportunityTracking[opportunityId];
                  return {
                    ...prev,
                    opportunityTracking: {
                      ...prev.opportunityTracking,
                      [opportunityId]: {
                        opportunityId,
                        saved: current?.saved ?? true,
                        status:
                          current?.status && current.status !== 'Not Saved'
                            ? current.status
                            : 'Saved',
                        reminderEnabled: enabled,
                        reminderDate: date,
                        notes,
                      },
                    },
                  };
                })
              }
            />
          )}

          {activeNav === 'agent' && (
            <AgentPage
              workspace={workspace}
              loadingChat={loadingChat}
              loadingWeeklyPlan={loadingWeeklyPlan}
              chatError={chatError}
              weeklyError={weeklyError}
              onSendMessage={(msg) => void handleSendAgentMessage(msg, false)}
              onRetryLastMessage={() =>
                void handleSendAgentMessage(lastQuestion, true)
              }
              onClearChat={() => {
                setChatError(null);
                updateWorkspace((prev) => ({ ...prev, agentMessages: [] }));
              }}
              onGenerateWeeklyPlan={() => void handleGenerateWeeklyPlan()}
              onUseOfflineWeeklyPlan={handleUseOfflineWeeklyPlan}
              onToggleWeeklyAction={(actionId) =>
                updateWorkspace((prev) => {
                  if (!prev.weeklyPlan) return prev;
                  return {
                    ...prev,
                    weeklyPlan: {
                      ...prev.weeklyPlan,
                      actions: prev.weeklyPlan.actions.map((a) =>
                        a.id === actionId
                          ? { ...a, completed: !a.completed }
                          : a
                      ),
                    },
                  };
                })
              }
            />
          )}

          {activeNav === 'profile' && (
            <ProfilePage
              profile={workspace.profile}
              workspaceMode={workspaceMode}
              onEditProfile={() => setEditingProfile(true)}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsPage
              workspaceMode={workspaceMode}
              workspace={workspace}
              geminiConfigured={geminiConfigured}
              onSwitchMode={switchMode}
              onResetDemo={() => {
                const fresh = resetDemoWorkspace();
                if (workspaceMode === 'demo') setWorkspace(fresh);
              }}
              onClearPersonal={() => {
                const cleared = clearPersonalWorkspace();
                if (workspaceMode === 'personal') setWorkspace(cleared);
              }}
              onImportWorkspace={(raw) => {
                const validated = validateImportedWorkspace(raw);
                if (!validated) {
                  return {
                    ok: false,
                    error: 'Backup JSON does not match CareerOS workspace format.',
                  };
                }
                saveWorkspace(workspaceMode, validated);
                setWorkspace(validated);
                return { ok: true };
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
