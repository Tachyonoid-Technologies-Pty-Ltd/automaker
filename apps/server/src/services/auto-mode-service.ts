/**
 * Auto Mode Service - Autonomous feature implementation using Claude Agent SDK
 *
 * Manages:
 * - Worktree creation for isolated development
 * - Feature execution with Claude
 * - Concurrent execution with max concurrency limits
 * - Progress streaming via events
 * - Verification and merge workflows
 */

import { ProviderFactory } from '../providers/provider-factory.js';
import type {
  ExecuteOptions,
  Feature,
  ModelProvider,
  FeatureStatusWithPipeline,
  ThinkingLevel,
  PlanningMode,
} from '@automaker/types';
import { DEFAULT_MAX_CONCURRENCY } from '@automaker/types';
import {
  classifyError,
  createLogger,
  readJsonWithRecovery,
  logRecoveryWarning,
  DEFAULT_BACKUP_COUNT,
} from '@automaker/utils';

const logger = createLogger('AutoMode');
import { resolvePhaseModel } from '@automaker/model-resolver';
import { resolveDependencies, areDependenciesSatisfied } from '@automaker/dependency-resolver';
import { getFeatureDir, getAutomakerDir, getFeaturesDir } from '@automaker/platform';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import * as secureFs from '../lib/secure-fs.js';
import type { EventEmitter } from '../lib/events.js';
import { createCustomOptions } from '../lib/sdk-options.js';
import { FeatureLoader } from './feature-loader.js';
import { ExecutionStateService } from './auto-mode/execution-state-service.js';
import type { ExecutionState } from './auto-mode/execution-state-service.js';
import { LearningExtractionService } from './auto-mode/learning-extraction-service.js';
import { FeatureDataService } from './auto-mode/feature-data-service.js';
import { PromptBuilderService } from './auto-mode/prompt-builder-service.js';
import {
  FailureTrackerService,
  CONSECUTIVE_FAILURE_THRESHOLD,
} from './auto-mode/failure-tracker-service.js';
import { RunningFeaturesRegistry } from './auto-mode/running-features-registry.js';
import { AutoLoopService } from './auto-mode/auto-loop-service.js';
import type { AutoModeConfig, ProjectAutoLoopState } from './auto-mode/auto-loop-service.js';
import { PipelineExecutionService } from './auto-mode/pipeline-execution-service.js';
import type { PipelineStatusInfo } from './auto-mode/pipeline-execution-service.js';
import { AgentRunnerService } from './auto-mode/agent-runner-service.js';
import type { PendingApproval, ParsedTask } from './auto-mode/agent-runner-service.js';
import { FeatureExecutionService } from './auto-mode/feature-execution-service.js';
import type { SettingsService } from './settings-service.js';
import { pipelineService, PipelineService } from './pipeline-service.js';
import {
  getAutoLoadClaudeMdSetting,
  getPromptCustomization,
  getPhaseModelWithOverrides,
} from '../lib/settings-helpers.js';
import { getNotificationService } from './notification-service.js';

const execAsync = promisify(exec);

/**
 * Get the current branch name for a git repository
 * @param projectPath - Path to the git repository
 * @returns The current branch name, or null if not in a git repo or on detached HEAD
 */
async function getCurrentBranch(projectPath: string): Promise<string | null> {
  try {
    const { stdout } = await execAsync('git branch --show-current', { cwd: projectPath });
    const branch = stdout.trim();
    return branch || null;
  } catch {
    return null;
  }
}

interface PlanSpec {
  status: 'pending' | 'generating' | 'generated' | 'approved' | 'rejected';
  content?: string;
  version: number;
  generatedAt?: string;
  approvedAt?: string;
  reviewedByUser: boolean;
  tasksCompleted?: number;
  tasksTotal?: number;
  currentTaskId?: string;
  tasks?: ParsedTask[];
}

export class AutoModeService {
  private events: EventEmitter;
  private registry: RunningFeaturesRegistry;
  private featureLoader = new FeatureLoader();
  private pendingApprovals = new Map<string, PendingApproval>();
  private settingsService: SettingsService | null = null;
  private executionStateService: ExecutionStateService;
  private learningExtractionService: LearningExtractionService;
  private featureDataService: FeatureDataService;
  private promptBuilderService: PromptBuilderService;
  private failureTrackerService: FailureTrackerService;
  private autoLoopService: AutoLoopService;
  private pipelineExecutionService: PipelineExecutionService;
  private agentRunnerService: AgentRunnerService;
  private featureExecutionService: FeatureExecutionService;

  constructor(
    events: EventEmitter,
    settingsService?: SettingsService,
    deps?: {
      executionStateService?: ExecutionStateService;
      learningExtractionService?: LearningExtractionService;
      featureDataService?: FeatureDataService;
      promptBuilderService?: PromptBuilderService;
      failureTrackerService?: FailureTrackerService;
      registry?: RunningFeaturesRegistry;
      autoLoopService?: AutoLoopService;
      pipelineExecutionService?: PipelineExecutionService;
      agentRunnerService?: AgentRunnerService;
      featureExecutionService?: FeatureExecutionService;
    }
  ) {
    this.events = events;
    this.settingsService = settingsService ?? null;

    // Dependency injection with defaults
    this.featureDataService = deps?.featureDataService ?? new FeatureDataService();
    this.executionStateService = deps?.executionStateService ?? new ExecutionStateService();
    this.learningExtractionService =
      deps?.learningExtractionService ?? new LearningExtractionService(this.settingsService);
    this.promptBuilderService =
      deps?.promptBuilderService ??
      new PromptBuilderService(this.settingsService, this.featureDataService);
    this.failureTrackerService = deps?.failureTrackerService ?? new FailureTrackerService();
    this.registry = deps?.registry ?? new RunningFeaturesRegistry();
    this.autoLoopService =
      deps?.autoLoopService ??
      new AutoLoopService(
        this.events,
        this.registry,
        this.executionStateService,
        this.featureDataService,
        this.settingsService,
        (projectPath, featureId, useWorktrees, isAutoMode) =>
          this.executeFeature(projectPath, featureId, useWorktrees, isAutoMode),
        (projectPath, branchName) => this.loadPendingFeatures(projectPath, branchName)
      );
    this.pipelineExecutionService =
      deps?.pipelineExecutionService ??
      new PipelineExecutionService(
        this.settingsService,
        this.featureDataService,
        this.promptBuilderService,
        (workDir, featureId, prompt, abortController, projectPath, images, model, options) =>
          this.runAgent(
            workDir,
            featureId,
            prompt,
            abortController,
            projectPath,
            images,
            model,
            options as any
          ),
        (projectPath, featureId, status) =>
          this.updateFeatureStatus(projectPath, featureId, status),
        (eventType, data) => this.emitAutoModeEvent(eventType, data)
      );
    this.agentRunnerService =
      deps?.agentRunnerService ??
      new AgentRunnerService(
        this.settingsService,
        this.featureDataService,
        this.events,
        (eventType, data) => this.emitAutoModeEvent(eventType, data),
        (projectPath, featureId, updates) =>
          this.updateFeaturePlanSpec(projectPath, featureId, updates),
        this.pendingApprovals
      );
    this.featureExecutionService =
      deps?.featureExecutionService ??
      new FeatureExecutionService({
        registry: this.registry,
        featureDataService: this.featureDataService,
        promptBuilderService: this.promptBuilderService,
        settingsService: this.settingsService,
        featureLoader: this.featureLoader,
        emitAutoModeEvent: (eventType, data) => this.emitAutoModeEvent(eventType, data),
        updateFeatureStatus: (projectPath, featureId, status) =>
          this.updateFeatureStatus(projectPath, featureId, status),
        runAgent: (workDir, featureId, prompt, abortController, projectPath, images, model, opts) =>
          this.runAgent(
            workDir,
            featureId,
            prompt,
            abortController,
            projectPath,
            images,
            model,
            opts
          ),
        saveExecutionState: (projectPath) => this.saveExecutionState(projectPath),
        recordLearnings: (projectPath, feature, agentOutput) =>
          this.recordLearningsFromFeature(projectPath, feature, agentOutput),
        executePipelineSteps: (
          projectPath,
          featureId,
          feature,
          steps,
          workDir,
          abortController,
          autoLoadClaudeMd
        ) =>
          this.executePipelineSteps(
            projectPath,
            featureId,
            feature,
            steps,
            workDir,
            abortController,
            autoLoadClaudeMd
          ),
        detectPipelineStatus: (projectPath, featureId, currentStatus) =>
          this.detectPipelineStatus(projectPath, featureId, currentStatus),
        trackFailureAndCheckPause: (errorInfo) => this.trackFailureAndCheckPause(errorInfo),
        signalShouldPause: (errorInfo) => this.signalShouldPause(errorInfo),
        recordSuccess: () => this.recordSuccess(),
        cancelPlanApproval: (featureId) => this.cancelPlanApproval(featureId),
        getPendingApprovalKeys: () => this.agentRunnerService.getPendingApprovalKeys(),
        isLegacyAutoLoopRunning: () => this.autoLoopService.legacyAutoLoopRunning,
        getPipelineConfig: (projectPath) => pipelineService.getPipelineConfig(projectPath),
      });
  }

  /**
   * Track a failure and check if we should pause due to consecutive failures.
   * This handles cases where the SDK doesn't return useful error messages.
   * @param projectPath - The project to track failure for
   * @param errorInfo - Error information
   */
  private trackFailureAndCheckPauseForProject(
    projectPath: string,
    errorInfo: { type: string; message: string }
  ): boolean {
    const result = this.autoLoopService.trackFailureAndCheckPauseForProject(projectPath, errorInfo);
    // Fall back to legacy global tracking if no project state
    return result || this.failureTrackerService.trackFailureAndCheckPause(errorInfo);
  }

  private trackFailureAndCheckPause(errorInfo: { type: string; message: string }): boolean {
    return this.failureTrackerService.trackFailureAndCheckPause(errorInfo);
  }

  private signalShouldPauseForProject(
    projectPath: string,
    errorInfo: { type: string; message: string }
  ): void {
    if (this.autoLoopService.getProjectAutoLoopState(projectPath)) {
      this.autoLoopService.signalShouldPauseForProject(projectPath, errorInfo);
    } else {
      this.signalShouldPause(errorInfo);
    }
  }

  private signalShouldPause(errorInfo: { type: string; message: string }): void {
    if (this.failureTrackerService.pausedDueToFailures) {
      return;
    }
    this.failureTrackerService.pausedDueToFailures = true;
    const failureCount = this.failureTrackerService.failureCount;
    logger.info(
      `Pausing auto loop after ${failureCount} consecutive failures. Last error: ${errorInfo.type}`
    );
    this.emitAutoModeEvent('auto_mode_paused_failures', {
      message:
        failureCount >= CONSECUTIVE_FAILURE_THRESHOLD
          ? `Auto Mode paused: ${failureCount} consecutive failures detected. This may indicate a quota limit or API issue. Please check your usage and try again.`
          : 'Auto Mode paused: Usage limit or API error detected. Please wait for your quota to reset or check your API configuration.',
      errorType: errorInfo.type,
      originalError: errorInfo.message,
      failureCount,
      projectPath: this.autoLoopService.legacyConfig?.projectPath,
    });
    this.stopAutoLoop();
  }

  private resetFailureTrackingForProject(projectPath: string): void {
    this.autoLoopService.resetFailureTrackingForProject(projectPath);
  }

  private resetFailureTracking(): void {
    this.failureTrackerService.reset();
  }

  private recordSuccessForProject(projectPath: string): void {
    this.autoLoopService.recordSuccessForProject(projectPath);
  }

  private recordSuccess(): void {
    this.failureTrackerService.recordSuccess();
  }

  // ── Auto loop delegation (Step 7: AutoLoopService) ──────────────────

  async startAutoLoopForProject(
    projectPath: string,
    branchName: string | null = null,
    maxConcurrency?: number
  ): Promise<number> {
    return this.autoLoopService.startAutoLoopForProject(projectPath, branchName, maxConcurrency);
  }

  async stopAutoLoopForProject(
    projectPath: string,
    branchName: string | null = null
  ): Promise<number> {
    return this.autoLoopService.stopAutoLoopForProject(projectPath, branchName);
  }

  isAutoLoopRunningForProject(projectPath: string, branchName: string | null = null): boolean {
    return this.autoLoopService.isAutoLoopRunningForProject(projectPath, branchName);
  }

  getAutoLoopConfigForProject(
    projectPath: string,
    branchName: string | null = null
  ): AutoModeConfig | null {
    return this.autoLoopService.getAutoLoopConfigForProject(projectPath, branchName);
  }

  /**
   * @deprecated Use startAutoLoopForProject instead for multi-project support
   */
  async startAutoLoop(
    projectPath: string,
    maxConcurrency = DEFAULT_MAX_CONCURRENCY
  ): Promise<void> {
    this.resetFailureTracking();
    await this.autoLoopService.startAutoLoop(projectPath, maxConcurrency);
  }

  /**
   * @deprecated Use stopAutoLoopForProject instead for multi-project support
   */
  async stopAutoLoop(): Promise<number> {
    return this.autoLoopService.stopAutoLoop();
  }

  /**
   * Check if there's capacity to start a feature on a worktree.
   */
  async checkWorktreeCapacity(
    projectPath: string,
    featureId: string
  ): Promise<{
    hasCapacity: boolean;
    currentAgents: number;
    maxAgents: number;
    branchName: string | null;
  }> {
    const feature = await this.loadFeature(projectPath, featureId);
    const branchName = feature?.branchName ?? null;
    return this.autoLoopService.checkWorktreeCapacity(projectPath, branchName);
  }

  /**
   * Execute a single feature
   * @param projectPath - The main project path
   * @param featureId - The feature ID to execute
   * @param useWorktrees - Whether to use worktrees for isolation
   * @param isAutoMode - Whether this is running in auto mode
   */
  async executeFeature(
    projectPath: string,
    featureId: string,
    useWorktrees = false,
    isAutoMode = false,
    providedWorktreePath?: string,
    options?: {
      continuationPrompt?: string;
    }
  ): Promise<void> {
    return this.featureExecutionService.executeFeature(
      projectPath,
      featureId,
      useWorktrees,
      isAutoMode,
      providedWorktreePath,
      options
    );
  }

  /**
   * Execute pipeline steps sequentially after initial feature implementation.
   * Delegates to PipelineExecutionService.
   */
  private async executePipelineSteps(
    projectPath: string,
    featureId: string,
    feature: Feature,
    steps: PipelineStep[],
    workDir: string,
    abortController: AbortController,
    autoLoadClaudeMd: boolean
  ): Promise<void> {
    return this.pipelineExecutionService.executePipelineSteps(
      projectPath,
      featureId,
      feature,
      steps,
      workDir,
      abortController,
      autoLoadClaudeMd
    );
  }

  /**
   * Stop a specific feature
   */
  async stopFeature(featureId: string): Promise<boolean> {
    return this.featureExecutionService.stopFeature(featureId);
  }

  /**
   * Resume a feature (continues from saved context)
   */
  async resumeFeature(projectPath: string, featureId: string, useWorktrees = false): Promise<void> {
    return this.featureExecutionService.resumeFeature(projectPath, featureId, useWorktrees);
  }

  /**
   * Follow up on a feature with additional instructions
   */
  async followUpFeature(
    projectPath: string,
    featureId: string,
    prompt: string,
    imagePaths?: string[],
    useWorktrees = true
  ): Promise<void> {
    return this.featureExecutionService.followUpFeature(
      projectPath,
      featureId,
      prompt,
      imagePaths,
      useWorktrees
    );
  }

  /**
   * Verify a feature's implementation
   */
  async verifyFeature(projectPath: string, featureId: string): Promise<boolean> {
    return this.featureExecutionService.verifyFeature(projectPath, featureId);
  }

  /**
   * Commit feature changes
   * @param projectPath - The main project path
   * @param featureId - The feature ID to commit
   * @param providedWorktreePath - Optional: the worktree path where the feature's changes are located
   */
  async commitFeature(
    projectPath: string,
    featureId: string,
    providedWorktreePath?: string
  ): Promise<string | null> {
    return this.featureExecutionService.commitFeature(projectPath, featureId, providedWorktreePath);
  }

  /**
   * Check if context exists for a feature
   */
  async contextExists(projectPath: string, featureId: string): Promise<boolean> {
    return this.featureExecutionService.contextExists(projectPath, featureId);
  }

  /**
   * Analyze project to gather context
   */
  async analyzeProject(projectPath: string): Promise<void> {
    const abortController = new AbortController();

    const analysisFeatureId = `analysis-${Date.now()}`;
    this.emitAutoModeEvent('auto_mode_feature_start', {
      featureId: analysisFeatureId,
      projectPath,
      branchName: null, // Project analysis is not worktree-specific
      feature: {
        id: analysisFeatureId,
        title: 'Project Analysis',
        description: 'Analyzing project structure',
      },
    });

    const prompt = `Analyze this project and provide a summary of:
1. Project structure and architecture
2. Main technologies and frameworks used
3. Key components and their responsibilities
4. Build and test commands
5. Any existing conventions or patterns

Format your response as a structured markdown document.`;

    try {
      // Get model from phase settings with provider info
      const {
        phaseModel: phaseModelEntry,
        provider: analysisClaudeProvider,
        credentials,
      } = await getPhaseModelWithOverrides(
        'projectAnalysisModel',
        this.settingsService,
        projectPath,
        '[AutoMode]'
      );
      const { model: analysisModel, thinkingLevel: analysisThinkingLevel } =
        resolvePhaseModel(phaseModelEntry);
      logger.info(
        'Using model for project analysis:',
        analysisModel,
        analysisClaudeProvider ? `via provider: ${analysisClaudeProvider.name}` : 'direct API'
      );

      const provider = ProviderFactory.getProviderForModel(analysisModel);

      // Load autoLoadClaudeMd setting
      const autoLoadClaudeMd = await getAutoLoadClaudeMdSetting(
        projectPath,
        this.settingsService,
        '[AutoMode]'
      );

      // Use createCustomOptions for centralized SDK configuration with CLAUDE.md support
      const sdkOptions = createCustomOptions({
        cwd: projectPath,
        model: analysisModel,
        maxTurns: 5,
        allowedTools: ['Read', 'Glob', 'Grep'],
        abortController,
        autoLoadClaudeMd,
        thinkingLevel: analysisThinkingLevel,
      });

      const options: ExecuteOptions = {
        prompt,
        model: sdkOptions.model ?? analysisModel,
        cwd: sdkOptions.cwd ?? projectPath,
        maxTurns: sdkOptions.maxTurns,
        allowedTools: sdkOptions.allowedTools as string[],
        abortController,
        settingSources: sdkOptions.settingSources,
        thinkingLevel: analysisThinkingLevel, // Pass thinking level
        credentials, // Pass credentials for resolving 'credentials' apiKeySource
        claudeCompatibleProvider: analysisClaudeProvider, // Pass provider for alternative endpoint configuration
      };

      const stream = provider.executeQuery(options);
      let analysisResult = '';

      for await (const msg of stream) {
        if (msg.type === 'assistant' && msg.message?.content) {
          for (const block of msg.message.content) {
            if (block.type === 'text') {
              analysisResult = block.text || '';
              this.emitAutoModeEvent('auto_mode_progress', {
                featureId: analysisFeatureId,
                content: block.text,
                projectPath,
              });
            }
          }
        } else if (msg.type === 'result' && msg.subtype === 'success') {
          analysisResult = msg.result || analysisResult;
        }
      }

      // Save analysis to .automaker directory
      const automakerDir = getAutomakerDir(projectPath);
      const analysisPath = path.join(automakerDir, 'project-analysis.md');
      await secureFs.mkdir(automakerDir, { recursive: true });
      await secureFs.writeFile(analysisPath, analysisResult);

      this.emitAutoModeEvent('auto_mode_feature_complete', {
        featureId: analysisFeatureId,
        featureName: 'Project Analysis',
        branchName: null, // Project analysis is not worktree-specific
        passes: true,
        message: 'Project analysis completed',
        projectPath,
      });
    } catch (error) {
      const errorInfo = classifyError(error);
      this.emitAutoModeEvent('auto_mode_error', {
        featureId: analysisFeatureId,
        featureName: 'Project Analysis',
        branchName: null, // Project analysis is not worktree-specific
        error: errorInfo.message,
        errorType: errorInfo.type,
        projectPath,
      });
    }
  }

  /**
   * Get current status
   */
  getStatus(): {
    isRunning: boolean;
    runningFeatures: string[];
    runningCount: number;
  } {
    return {
      isRunning: this.registry.size > 0,
      runningFeatures: Array.from(this.registry.keys()),
      runningCount: this.registry.size,
    };
  }

  /**
   * Get status for a specific project/worktree
   * @param projectPath - The project path
   * @param branchName - The branch name, or null for main worktree
   */
  getStatusForProject(
    projectPath: string,
    branchName: string | null = null
  ): {
    isAutoLoopRunning: boolean;
    runningFeatures: string[];
    runningCount: number;
    maxConcurrency: number;
    branchName: string | null;
  } {
    const config = this.autoLoopService.getAutoLoopConfigForProject(projectPath, branchName);
    const runningFeatures: string[] = [];

    for (const [featureId, feature] of this.registry) {
      if (feature.projectPath === projectPath && feature.branchName === branchName) {
        runningFeatures.push(featureId);
      }
    }

    return {
      isAutoLoopRunning: this.autoLoopService.isAutoLoopRunningForProject(projectPath, branchName),
      runningFeatures,
      runningCount: runningFeatures.length,
      maxConcurrency: config?.maxConcurrency ?? DEFAULT_MAX_CONCURRENCY,
      branchName,
    };
  }

  /**
   * Get all active auto loop worktrees with their project paths and branch names
   */
  getActiveAutoLoopWorktrees(): Array<{ projectPath: string; branchName: string | null }> {
    const activeWorktrees: Array<{ projectPath: string; branchName: string | null }> = [];
    for (const [, state] of this.autoLoopService.getAllAutoLoopStates()) {
      if (state.isRunning) {
        activeWorktrees.push({
          projectPath: state.config.projectPath,
          branchName: state.branchName,
        });
      }
    }
    return activeWorktrees;
  }

  /**
   * Get all projects that have auto mode running (legacy, returns unique project paths)
   * @deprecated Use getActiveAutoLoopWorktrees instead for full worktree information
   */
  getActiveAutoLoopProjects(): string[] {
    const activeProjects = new Set<string>();
    for (const [, state] of this.autoLoopService.getAllAutoLoopStates()) {
      if (state.isRunning) {
        activeProjects.add(state.config.projectPath);
      }
    }
    return Array.from(activeProjects);
  }

  /**
   * Get detailed info about all running agents
   */
  async getRunningAgents(): Promise<
    Array<{
      featureId: string;
      projectPath: string;
      projectName: string;
      isAutoMode: boolean;
      model?: string;
      provider?: ModelProvider;
      title?: string;
      description?: string;
      branchName?: string;
    }>
  > {
    const agents = await Promise.all(
      Array.from(this.registry.values()).map(async (rf) => {
        // Try to fetch feature data to get title, description, and branchName
        let title: string | undefined;
        let description: string | undefined;
        let branchName: string | undefined;

        try {
          const feature = await this.featureLoader.get(rf.projectPath, rf.featureId);
          if (feature) {
            title = feature.title;
            description = feature.description;
            branchName = feature.branchName;
          }
        } catch (error) {
          // Silently ignore errors - title/description/branchName are optional
        }

        return {
          featureId: rf.featureId,
          projectPath: rf.projectPath,
          projectName: path.basename(rf.projectPath),
          isAutoMode: rf.isAutoMode,
          model: rf.model,
          provider: rf.provider,
          title,
          description,
          branchName,
        };
      })
    );
    return agents;
  }

  /**
   * Wait for plan approval from the user.
   * Delegates to AgentRunnerService which owns the pendingApprovals map.
   */
  waitForPlanApproval(
    featureId: string,
    projectPath: string
  ): Promise<{ approved: boolean; editedPlan?: string; feedback?: string }> {
    return this.agentRunnerService.waitForPlanApproval(featureId, projectPath);
  }

  /**
   * Resolve a pending plan approval.
   * Called when the user approves or rejects the plan via API.
   */
  async resolvePlanApproval(
    featureId: string,
    approved: boolean,
    editedPlan?: string,
    feedback?: string,
    projectPathFromClient?: string
  ): Promise<{ success: boolean; error?: string }> {
    logger.info(`resolvePlanApproval called for feature ${featureId}, approved=${approved}`);
    logger.info(
      `Current pending approvals: ${this.agentRunnerService.getPendingApprovalKeys().join(', ') || 'none'}`
    );
    const pending = this.agentRunnerService.getPendingApproval(featureId);

    if (!pending) {
      logger.info(`No pending approval in Map for feature ${featureId}`);

      // RECOVERY: If no pending approval but we have projectPath from client,
      // check if feature's planSpec.status is 'generated' and handle recovery
      if (projectPathFromClient) {
        logger.info(`Attempting recovery with projectPath: ${projectPathFromClient}`);
        const feature = await this.loadFeature(projectPathFromClient, featureId);

        if (feature?.planSpec?.status === 'generated') {
          logger.info(`Feature ${featureId} has planSpec.status='generated', performing recovery`);

          if (approved) {
            // Update planSpec to approved
            await this.updateFeaturePlanSpec(projectPathFromClient, featureId, {
              status: 'approved',
              approvedAt: new Date().toISOString(),
              reviewedByUser: true,
              content: editedPlan || feature.planSpec.content,
            });

            // Get customized prompts from settings
            const prompts = await getPromptCustomization(this.settingsService, '[AutoMode]');

            // Build continuation prompt using centralized template
            const planContent = editedPlan || feature.planSpec.content || '';
            let continuationPrompt = prompts.taskExecution.continuationAfterApprovalTemplate;
            continuationPrompt = continuationPrompt.replace(
              /\{\{userFeedback\}\}/g,
              feedback || ''
            );
            continuationPrompt = continuationPrompt.replace(/\{\{approvedPlan\}\}/g, planContent);

            logger.info(`Starting recovery execution for feature ${featureId}`);

            // Start feature execution with the continuation prompt (async, don't await)
            // Pass undefined for providedWorktreePath, use options for continuation prompt
            this.executeFeature(projectPathFromClient, featureId, true, false, undefined, {
              continuationPrompt,
            }).catch((error) => {
              logger.error(`Recovery execution failed for feature ${featureId}:`, error);
            });

            return { success: true };
          } else {
            // Rejected - update status and emit event
            await this.updateFeaturePlanSpec(projectPathFromClient, featureId, {
              status: 'rejected',
              reviewedByUser: true,
            });

            await this.updateFeatureStatus(projectPathFromClient, featureId, 'backlog');

            this.emitAutoModeEvent('plan_rejected', {
              featureId,
              projectPath: projectPathFromClient,
              feedback,
            });

            return { success: true };
          }
        }
      }

      logger.info(
        `ERROR: No pending approval found for feature ${featureId} and recovery not possible`
      );
      return {
        success: false,
        error: `No pending approval for feature ${featureId}`,
      };
    }
    logger.info(`Found pending approval for feature ${featureId}, proceeding...`);

    const { projectPath } = pending;

    // Update feature's planSpec status
    await this.updateFeaturePlanSpec(projectPath, featureId, {
      status: approved ? 'approved' : 'rejected',
      approvedAt: approved ? new Date().toISOString() : undefined,
      reviewedByUser: true,
      content: editedPlan, // Update content if user provided an edited version
    });

    // If rejected with feedback, we can store it for the user to see
    if (!approved && feedback) {
      // Emit event so client knows the rejection reason
      this.emitAutoModeEvent('plan_rejected', {
        featureId,
        projectPath,
        feedback,
      });
    }

    // Resolve the promise with all data including feedback
    pending.resolve({ approved, editedPlan, feedback });
    this.agentRunnerService.deletePendingApproval(featureId);

    return { success: true };
  }

  /**
   * Cancel a pending plan approval (e.g., when feature is stopped).
   */
  cancelPlanApproval(featureId: string): void {
    logger.info(`cancelPlanApproval called for feature ${featureId}`);
    const pending = this.agentRunnerService.getPendingApproval(featureId);
    if (pending) {
      logger.info(`Found and cancelling pending approval for feature ${featureId}`);
      pending.reject(new Error('Plan approval cancelled - feature was stopped'));
      this.agentRunnerService.deletePendingApproval(featureId);
    } else {
      logger.info(`No pending approval to cancel for feature ${featureId}`);
    }
  }

  /**
   * Check if a feature has a pending plan approval.
   */
  hasPendingApproval(featureId: string): boolean {
    return this.agentRunnerService.hasPendingApproval(featureId);
  }

  // Private helpers

  /**
   * Find an existing worktree for a given branch by checking git worktree list
   */
  private async findExistingWorktreeForBranch(
    projectPath: string,
    branchName: string
  ): Promise<string | null> {
    return this.featureExecutionService.findExistingWorktreeForBranch(projectPath, branchName);
  }

  private async loadFeature(projectPath: string, featureId: string): Promise<Feature | null> {
    return this.featureDataService.loadFeature(projectPath, featureId);
  }

  private async updateFeatureStatus(
    projectPath: string,
    featureId: string,
    status: string
  ): Promise<void> {
    try {
      const feature = await this.featureDataService.updateFeatureStatus(
        projectPath,
        featureId,
        status
      );
      if (!feature) return;

      // Create notifications for important status changes
      const notificationService = getNotificationService();
      if (status === 'waiting_approval') {
        await notificationService.createNotification({
          type: 'feature_waiting_approval',
          title: 'Feature Ready for Review',
          message: `"${feature.name || featureId}" is ready for your review and approval.`,
          featureId,
          projectPath,
        });
      } else if (status === 'verified') {
        await notificationService.createNotification({
          type: 'feature_verified',
          title: 'Feature Verified',
          message: `"${feature.name || featureId}" has been verified and is complete.`,
          featureId,
          projectPath,
        });
      }

      // Sync completed/verified features to app_spec.txt
      if (status === 'verified' || status === 'completed') {
        try {
          await this.featureLoader.syncFeatureToAppSpec(projectPath, feature);
        } catch (syncError) {
          logger.warn(`Failed to sync feature ${featureId} to app_spec.txt:`, syncError);
        }
      }
    } catch (error) {
      logger.error(`Failed to update feature status for ${featureId}:`, error);
    }
  }

  private isFeatureFinished(feature: Feature): boolean {
    return this.featureDataService.isFeatureFinished(feature);
  }

  /**
   * Update the planSpec of a feature
   */
  private async updateFeaturePlanSpec(
    projectPath: string,
    featureId: string,
    updates: Partial<PlanSpec>
  ): Promise<void> {
    await this.featureDataService.updateFeaturePlanSpec(projectPath, featureId, updates);
  }

  /**
   * Load pending features for a specific project/worktree
   * @param projectPath - The project path
   * @param branchName - The branch name to filter by, or null for main worktree (features without branchName)
   */
  private async loadPendingFeatures(
    projectPath: string,
    branchName: string | null = null
  ): Promise<Feature[]> {
    // Features are stored in .automaker directory
    const featuresDir = getFeaturesDir(projectPath);

    // Get the actual primary branch name for the project (e.g., "main", "master", "develop")
    // This is needed to correctly match features when branchName is null (main worktree)
    const primaryBranch = await getCurrentBranch(projectPath);

    try {
      const entries = await secureFs.readdir(featuresDir, {
        withFileTypes: true,
      });
      const allFeatures: Feature[] = [];
      const pendingFeatures: Feature[] = [];

      // Load all features (for dependency checking) with recovery support
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const featurePath = path.join(featuresDir, entry.name, 'feature.json');

          // Use recovery-enabled read for corrupted file handling
          const result = await readJsonWithRecovery<Feature | null>(featurePath, null, {
            maxBackups: DEFAULT_BACKUP_COUNT,
            autoRestore: true,
          });

          logRecoveryWarning(result, `Feature ${entry.name}`, logger);

          const feature = result.data;
          if (!feature) {
            // Skip features that couldn't be loaded or recovered
            continue;
          }

          allFeatures.push(feature);

          // Track pending features separately, filtered by worktree/branch
          // Note: waiting_approval is NOT included - those features have completed execution
          // and are waiting for user review, they should not be picked up again
          if (
            feature.status === 'pending' ||
            feature.status === 'ready' ||
            feature.status === 'backlog' ||
            (feature.planSpec?.status === 'approved' &&
              (feature.planSpec.tasksCompleted ?? 0) < (feature.planSpec.tasksTotal ?? 0))
          ) {
            // Filter by branchName:
            // - If branchName is null (main worktree), include features with:
            //   - branchName === null, OR
            //   - branchName === primaryBranch (e.g., "main", "master", "develop")
            // - If branchName is set, only include features with matching branchName
            const featureBranch = feature.branchName ?? null;
            if (branchName === null) {
              // Main worktree: include features without branchName OR with branchName matching primary branch
              // This handles repos where the primary branch is named something other than "main"
              const isPrimaryBranch =
                featureBranch === null || (primaryBranch && featureBranch === primaryBranch);
              if (isPrimaryBranch) {
                pendingFeatures.push(feature);
              } else {
                logger.debug(
                  `[loadPendingFeatures] Filtering out feature ${feature.id} (branchName: ${featureBranch}, primaryBranch: ${primaryBranch}) for main worktree`
                );
              }
            } else {
              // Feature worktree: include features with matching branchName
              if (featureBranch === branchName) {
                pendingFeatures.push(feature);
              } else {
                logger.debug(
                  `[loadPendingFeatures] Filtering out feature ${feature.id} (branchName: ${featureBranch}, expected: ${branchName}) for worktree ${branchName}`
                );
              }
            }
          }
        }
      }

      const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';
      logger.info(
        `[loadPendingFeatures] Found ${allFeatures.length} total features, ${pendingFeatures.length} candidates (pending/ready/backlog/approved_with_pending_tasks) for ${worktreeDesc}`
      );

      if (pendingFeatures.length === 0) {
        logger.warn(
          `[loadPendingFeatures] No pending features found for ${worktreeDesc}. Check branchName matching - looking for branchName: ${branchName === null ? 'null (main)' : branchName}`
        );
        // Log all backlog features to help debug branchName matching
        const allBacklogFeatures = allFeatures.filter(
          (f) =>
            f.status === 'backlog' ||
            f.status === 'pending' ||
            f.status === 'ready' ||
            (f.planSpec?.status === 'approved' &&
              (f.planSpec.tasksCompleted ?? 0) < (f.planSpec.tasksTotal ?? 0))
        );
        if (allBacklogFeatures.length > 0) {
          logger.info(
            `[loadPendingFeatures] Found ${allBacklogFeatures.length} backlog features with branchNames: ${allBacklogFeatures.map((f) => `${f.id}(${f.branchName ?? 'null'})`).join(', ')}`
          );
        }
      }

      // Apply dependency-aware ordering
      const { orderedFeatures, missingDependencies } = resolveDependencies(pendingFeatures);

      // Remove missing dependencies from features and save them
      // This allows features to proceed when their dependencies have been deleted or don't exist
      if (missingDependencies.size > 0) {
        for (const [featureId, missingDepIds] of missingDependencies) {
          const feature = pendingFeatures.find((f) => f.id === featureId);
          if (feature && feature.dependencies) {
            // Filter out the missing dependency IDs
            const validDependencies = feature.dependencies.filter(
              (depId) => !missingDepIds.includes(depId)
            );

            logger.warn(
              `[loadPendingFeatures] Feature ${featureId} has missing dependencies: ${missingDepIds.join(', ')}. Removing them automatically.`
            );

            // Update the feature in memory
            feature.dependencies = validDependencies.length > 0 ? validDependencies : undefined;

            // Save the updated feature to disk
            try {
              await this.featureLoader.update(projectPath, featureId, {
                dependencies: feature.dependencies,
              });
              logger.info(
                `[loadPendingFeatures] Updated feature ${featureId} - removed missing dependencies`
              );
            } catch (error) {
              logger.error(
                `[loadPendingFeatures] Failed to save feature ${featureId} after removing missing dependencies:`,
                error
              );
            }
          }
        }
      }

      // Get skipVerificationInAutoMode setting
      const settings = await this.settingsService?.getGlobalSettings();
      const skipVerification = settings?.skipVerificationInAutoMode ?? false;

      // Filter to only features with satisfied dependencies
      const readyFeatures: Feature[] = [];
      const blockedFeatures: Array<{ feature: Feature; reason: string }> = [];

      for (const feature of orderedFeatures) {
        const isSatisfied = areDependenciesSatisfied(feature, allFeatures, { skipVerification });
        if (isSatisfied) {
          readyFeatures.push(feature);
        } else {
          // Find which dependencies are blocking
          const blockingDeps =
            feature.dependencies?.filter((depId) => {
              const dep = allFeatures.find((f) => f.id === depId);
              if (!dep) return true; // Missing dependency
              if (skipVerification) {
                return dep.status === 'running';
              }
              return dep.status !== 'completed' && dep.status !== 'verified';
            }) || [];
          blockedFeatures.push({
            feature,
            reason:
              blockingDeps.length > 0
                ? `Blocked by dependencies: ${blockingDeps.join(', ')}`
                : 'Unknown dependency issue',
          });
        }
      }

      if (blockedFeatures.length > 0) {
        logger.info(
          `[loadPendingFeatures] ${blockedFeatures.length} features blocked by dependencies: ${blockedFeatures.map((b) => `${b.feature.id} (${b.reason})`).join('; ')}`
        );
      }

      logger.info(
        `[loadPendingFeatures] After dependency filtering: ${readyFeatures.length} ready features (skipVerification=${skipVerification})`
      );

      return readyFeatures;
    } catch (error) {
      logger.error(`[loadPendingFeatures] Error loading features:`, error);
      return [];
    }
  }

  /**
   * Extract a title from feature description (first line or truncated)
   */
  private extractTitleFromDescription(description: string): string {
    return this.featureDataService.extractTitleFromDescription(description);
  }

  /**
   * Get the planning prompt prefix based on feature's planning mode
   */
  private async getPlanningPromptPrefix(feature: Feature): Promise<string> {
    return this.promptBuilderService.getPlanningPromptPrefix(feature);
  }

  private buildFeaturePrompt(
    feature: Feature,
    taskExecutionPrompts: {
      implementationInstructions: string;
      playwrightVerificationInstructions: string;
    }
  ): string {
    return this.promptBuilderService.buildFeaturePrompt(feature, taskExecutionPrompts);
  }

  private async runAgent(
    workDir: string,
    featureId: string,
    prompt: string,
    abortController: AbortController,
    projectPath: string,
    imagePaths?: string[],
    model?: string,
    options?: {
      projectPath?: string;
      planningMode?: PlanningMode;
      requirePlanApproval?: boolean;
      previousContent?: string;
      systemPrompt?: string;
      autoLoadClaudeMd?: boolean;
      thinkingLevel?: ThinkingLevel;
      branchName?: string | null;
    }
  ): Promise<void> {
    return this.agentRunnerService.runAgent(
      workDir,
      featureId,
      prompt,
      abortController,
      projectPath,
      imagePaths,
      model,
      options
    );
  }

  private async executeFeatureWithContext(
    projectPath: string,
    featureId: string,
    context: string,
    useWorktrees: boolean
  ): Promise<void> {
    return this.featureExecutionService.executeFeatureWithContext(
      projectPath,
      featureId,
      context,
      useWorktrees
    );
  }

  /**
   * Detect if a feature is stuck in a pipeline step and extract step information.
   * Parses the feature status to determine if it's a pipeline status (e.g., 'pipeline_step_xyz'),
   * loads the pipeline configuration, and validates that the step still exists.
   *
   * This method handles several scenarios:
   * - Non-pipeline status: Returns default PipelineStatusInfo with isPipeline=false
   * - Invalid pipeline status format: Returns isPipeline=true but null step info
   * - Step deleted from config: Returns stepIndex=-1 to signal missing step
   * - Valid pipeline step: Returns full step information and config
   *
   * @param {string} projectPath - Absolute path to the project directory
   * @param {string} featureId - Unique identifier of the feature
   * @param {FeatureStatusWithPipeline} currentStatus - Current feature status (may include pipeline step info)
   * @returns {Promise<PipelineStatusInfo>} Information about the pipeline status and step
   * @private
   */
  private async detectPipelineStatus(
    projectPath: string,
    featureId: string,
    currentStatus: FeatureStatusWithPipeline
  ): Promise<PipelineStatusInfo> {
    return this.pipelineExecutionService.detectPipelineStatus(
      projectPath,
      featureId,
      currentStatus
    );
  }

  /**
   * Build a focused prompt for executing a single task.
   * Delegates to AgentRunnerService.
   */
  private buildTaskPrompt(
    task: ParsedTask,
    allTasks: ParsedTask[],
    taskIndex: number,
    planContent: string,
    taskPromptTemplate: string,
    userFeedback?: string
  ): string {
    return this.agentRunnerService.buildTaskPrompt(
      task,
      allTasks,
      taskIndex,
      planContent,
      taskPromptTemplate,
      userFeedback
    );
  }

  /**
   * Emit an auto-mode event wrapped in the correct format for the client.
   * All auto-mode events are sent as type "auto-mode:event" with the actual
   * event type and data in the payload.
   */
  private emitAutoModeEvent(eventType: string, data: Record<string, unknown>): void {
    // Wrap the event in auto-mode:event format expected by the client
    this.events.emit('auto-mode:event', {
      type: eventType,
      ...data,
    });
  }

  private sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(resolve, ms);

      // If signal is provided and already aborted, reject immediately
      if (signal?.aborted) {
        clearTimeout(timeout);
        reject(new Error('Aborted'));
        return;
      }

      // Listen for abort signal
      if (signal) {
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timeout);
            reject(new Error('Aborted'));
          },
          { once: true }
        );
      }
    });
  }

  // ============================================================================
  // Execution State Persistence - For recovery after server restart
  // ============================================================================

  /**
   * Save execution state to disk for recovery after server restart
   */
  private async saveExecutionState(projectPath: string): Promise<void> {
    await this.executionStateService.saveExecutionState(
      projectPath,
      this.autoLoopService.legacyAutoLoopRunning,
      this.autoLoopService.legacyConfig?.maxConcurrency ?? DEFAULT_MAX_CONCURRENCY,
      Array.from(this.registry.keys())
    );
  }

  /**
   * Load execution state from disk
   */
  private async loadExecutionState(projectPath: string): Promise<ExecutionState> {
    return this.executionStateService.loadExecutionState(projectPath);
  }

  /**
   * Clear execution state (called on successful shutdown or when auto-loop stops)
   */
  private async clearExecutionState(
    projectPath: string,
    branchName: string | null = null
  ): Promise<void> {
    await this.executionStateService.clearExecutionState(projectPath, branchName);
  }

  /**
   * Check for and resume interrupted features after server restart
   * This should be called during server initialization
   */
  async resumeInterruptedFeatures(projectPath: string): Promise<void> {
    logger.info('Checking for interrupted features to resume...');

    // Load all features and find those that were interrupted
    const featuresDir = getFeaturesDir(projectPath);

    try {
      const entries = await secureFs.readdir(featuresDir, { withFileTypes: true });
      const interruptedFeatures: Feature[] = [];

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const featurePath = path.join(featuresDir, entry.name, 'feature.json');

          // Use recovery-enabled read for corrupted file handling
          const result = await readJsonWithRecovery<Feature | null>(featurePath, null, {
            maxBackups: DEFAULT_BACKUP_COUNT,
            autoRestore: true,
          });

          logRecoveryWarning(result, `Feature ${entry.name}`, logger);

          const feature = result.data;
          if (!feature) {
            // Skip features that couldn't be loaded or recovered
            continue;
          }

          // Check if feature was interrupted (in_progress or pipeline_*)
          if (
            feature.status === 'in_progress' ||
            (feature.status && feature.status.startsWith('pipeline_'))
          ) {
            // Verify it has existing context (agent-output.md)
            const featureDir = getFeatureDir(projectPath, feature.id);
            const contextPath = path.join(featureDir, 'agent-output.md');
            try {
              await secureFs.access(contextPath);
              interruptedFeatures.push(feature);
              logger.info(
                `Found interrupted feature: ${feature.id} (${feature.title}) - status: ${feature.status}`
              );
            } catch {
              // No context file, skip this feature - it will be restarted fresh
              logger.info(`Interrupted feature ${feature.id} has no context, will restart fresh`);
            }
          }
        }
      }

      if (interruptedFeatures.length === 0) {
        logger.info('No interrupted features found');
        return;
      }

      logger.info(`Found ${interruptedFeatures.length} interrupted feature(s) to resume`);

      // Emit event to notify UI
      this.emitAutoModeEvent('auto_mode_resuming_features', {
        message: `Resuming ${interruptedFeatures.length} interrupted feature(s) after server restart`,
        projectPath,
        featureIds: interruptedFeatures.map((f) => f.id),
        features: interruptedFeatures.map((f) => ({
          id: f.id,
          title: f.title,
          status: f.status,
          branchName: f.branchName ?? null,
        })),
      });

      // Resume each interrupted feature
      for (const feature of interruptedFeatures) {
        try {
          logger.info(`Resuming feature: ${feature.id} (${feature.title})`);
          // Use resumeFeature which will detect the existing context and continue
          await this.resumeFeature(projectPath, feature.id, true);
        } catch (error) {
          logger.error(`Failed to resume feature ${feature.id}:`, error);
          // Continue with other features
        }
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        logger.info('No features directory found, nothing to resume');
      } else {
        logger.error('Error checking for interrupted features:', error);
      }
    }
  }

  /**
   * Extract and record learnings from a completed feature
   * Uses a quick Claude call to identify important decisions and patterns
   */
  private async recordLearningsFromFeature(
    projectPath: string,
    feature: Feature,
    agentOutput: string
  ): Promise<void> {
    await this.learningExtractionService.recordLearningsFromFeature(
      projectPath,
      feature,
      agentOutput
    );
  }
}
