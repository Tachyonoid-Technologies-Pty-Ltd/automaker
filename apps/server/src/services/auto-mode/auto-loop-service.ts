/**
 * AutoLoopService - Auto-mode loop lifecycle and queue management.
 *
 * Extracted from AutoModeService (ARCH-001, Step 7).
 * Manages starting/stopping auto loops per project/worktree,
 * iterating over pending features, and dispatching execution.
 */

import type { Feature } from '@automaker/types';
import { DEFAULT_MAX_CONCURRENCY } from '@automaker/types';
import { createLogger, classifyError } from '@automaker/utils';
import type { EventEmitter } from '../../lib/events.js';
import type { ExecutionStateService } from './execution-state-service.js';
import type { FeatureDataService } from './feature-data-service.js';
import { CONSECUTIVE_FAILURE_THRESHOLD, FAILURE_WINDOW_MS } from './failure-tracker-service.js';
import type { RunningFeaturesRegistry } from './running-features-registry.js';
import type { SettingsService } from '../settings-service.js';

const logger = createLogger('AutoLoop');

export interface AutoModeConfig {
  maxConcurrency: number;
  useWorktrees: boolean;
  projectPath: string;
  branchName: string | null;
}

export interface ProjectAutoLoopState {
  abortController: AbortController;
  config: AutoModeConfig;
  isRunning: boolean;
  consecutiveFailures: { timestamp: number; error: string }[];
  pausedDueToFailures: boolean;
  hasEmittedIdleEvent: boolean;
  branchName: string | null;
}

/**
 * Generate a unique key for worktree-scoped auto loop state.
 */
export function getWorktreeAutoLoopKey(projectPath: string, branchName: string | null): string {
  const normalizedBranch = branchName === 'main' ? null : branchName;
  return `${projectPath}::${normalizedBranch ?? '__main__'}`;
}

/**
 * Callback to execute a feature. Injected from the facade.
 */
export type ExecuteFeatureFn = (
  projectPath: string,
  featureId: string,
  useWorktrees: boolean,
  isAutoMode: boolean
) => Promise<void>;

/**
 * Callback to load pending features. Injected from the facade.
 */
export type LoadPendingFeaturesFn = (
  projectPath: string,
  branchName: string | null
) => Promise<Feature[]>;

export class AutoLoopService {
  private autoLoopsByProject = new Map<string, ProjectAutoLoopState>();

  // Legacy single-project properties
  private autoLoopRunning = false;
  private autoLoopAbortController: AbortController | null = null;
  private config: AutoModeConfig | null = null;
  private hasEmittedIdleEvent = false;

  constructor(
    private events: EventEmitter,
    private registry: RunningFeaturesRegistry,
    private executionStateService: ExecutionStateService,
    private featureDataService: FeatureDataService,
    private settingsService: SettingsService | null,
    private executeFeature: ExecuteFeatureFn,
    private loadPendingFeatures: LoadPendingFeaturesFn
  ) {}

  // ── Per-project auto loop ──────────────────────────────────────────

  async startAutoLoopForProject(
    projectPath: string,
    branchName: string | null = null,
    maxConcurrency?: number
  ): Promise<number> {
    const resolvedMaxConcurrency = await this.resolveMaxConcurrency(
      projectPath,
      branchName,
      maxConcurrency
    );

    const worktreeKey = getWorktreeAutoLoopKey(projectPath, branchName);

    const existingState = this.autoLoopsByProject.get(worktreeKey);
    if (existingState?.isRunning) {
      const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';
      throw new Error(
        `Auto mode is already running for ${worktreeDesc} in project: ${projectPath}`
      );
    }

    const abortController = new AbortController();
    const config: AutoModeConfig = {
      maxConcurrency: resolvedMaxConcurrency,
      useWorktrees: true,
      projectPath,
      branchName,
    };

    const projectState: ProjectAutoLoopState = {
      abortController,
      config,
      isRunning: true,
      consecutiveFailures: [],
      pausedDueToFailures: false,
      hasEmittedIdleEvent: false,
      branchName,
    };

    this.autoLoopsByProject.set(worktreeKey, projectState);

    const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';
    logger.info(
      `Starting auto loop for ${worktreeDesc} in project: ${projectPath} with maxConcurrency: ${resolvedMaxConcurrency}`
    );

    this.emitAutoModeEvent('auto_mode_started', {
      message: `Auto mode started with max ${resolvedMaxConcurrency} concurrent features`,
      projectPath,
      branchName,
      maxConcurrency: resolvedMaxConcurrency,
    });

    await this.executionStateService.saveExecutionStateForProject(
      projectPath,
      branchName,
      resolvedMaxConcurrency,
      this.registry.getRunningIdsForProject(projectPath)
    );

    this.runAutoLoopForProject(worktreeKey).catch((error) => {
      const worktreeDescErr = branchName ? `worktree ${branchName}` : 'main worktree';
      logger.error(`Loop error for ${worktreeDescErr} in ${projectPath}:`, error);
      const errorInfo = classifyError(error);
      this.emitAutoModeEvent('auto_mode_error', {
        error: errorInfo.message,
        errorType: errorInfo.type,
        projectPath,
        branchName,
      });
    });

    return resolvedMaxConcurrency;
  }

  private async runAutoLoopForProject(worktreeKey: string): Promise<void> {
    const projectState = this.autoLoopsByProject.get(worktreeKey);
    if (!projectState) {
      logger.warn(`No project state found for ${worktreeKey}, stopping loop`);
      return;
    }

    const { projectPath, branchName } = projectState.config;
    const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';

    logger.info(
      `[AutoLoop] Starting loop for ${worktreeDesc} in ${projectPath}, maxConcurrency: ${projectState.config.maxConcurrency}`
    );
    let iterationCount = 0;

    while (projectState.isRunning && !projectState.abortController.signal.aborted) {
      iterationCount++;
      try {
        const projectRunningCount = await this.registry.getRunningCountForWorktree(
          projectPath,
          branchName
        );

        if (projectRunningCount >= projectState.config.maxConcurrency) {
          logger.debug(
            `[AutoLoop] At capacity (${projectRunningCount}/${projectState.config.maxConcurrency}), waiting...`
          );
          await this.sleep(5000);
          continue;
        }

        const pendingFeatures = await this.loadPendingFeatures(projectPath, branchName);

        logger.info(
          `[AutoLoop] Iteration ${iterationCount}: Found ${pendingFeatures.length} pending features, ${projectRunningCount}/${projectState.config.maxConcurrency} running for ${worktreeDesc}`
        );

        if (pendingFeatures.length === 0) {
          if (projectRunningCount === 0 && !projectState.hasEmittedIdleEvent) {
            this.emitAutoModeEvent('auto_mode_idle', {
              message: 'No pending features - auto mode idle',
              projectPath,
              branchName,
            });
            projectState.hasEmittedIdleEvent = true;
            logger.info(`[AutoLoop] Backlog complete, auto mode now idle for ${worktreeDesc}`);
          } else if (projectRunningCount > 0) {
            logger.info(
              `[AutoLoop] No pending features available, ${projectRunningCount} still running, waiting...`
            );
          } else {
            logger.warn(
              `[AutoLoop] No pending features found for ${worktreeDesc} (branchName: ${branchName === null ? 'null (main)' : branchName}). Check server logs for filtering details.`
            );
          }
          await this.sleep(10000);
          continue;
        }

        const nextFeature = pendingFeatures.find(
          (f) => !this.registry.has(f.id) && !this.featureDataService.isFeatureFinished(f)
        );

        if (nextFeature) {
          logger.info(`[AutoLoop] Starting feature ${nextFeature.id}: ${nextFeature.title}`);
          projectState.hasEmittedIdleEvent = false;
          this.executeFeature(
            projectPath,
            nextFeature.id,
            projectState.config.useWorktrees,
            true
          ).catch((error) => {
            logger.error(`Feature ${nextFeature.id} error:`, error);
          });
        } else {
          logger.debug(`[AutoLoop] All pending features are already running`);
        }

        await this.sleep(2000);
      } catch (error) {
        logger.error(`[AutoLoop] Loop iteration error for ${projectPath}:`, error);
        await this.sleep(5000);
      }
    }

    projectState.isRunning = false;
    logger.info(
      `[AutoLoop] Loop stopped for project: ${projectPath} after ${iterationCount} iterations`
    );
  }

  async stopAutoLoopForProject(
    projectPath: string,
    branchName: string | null = null
  ): Promise<number> {
    const worktreeKey = getWorktreeAutoLoopKey(projectPath, branchName);
    const projectState = this.autoLoopsByProject.get(worktreeKey);
    if (!projectState) {
      const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';
      logger.warn(`No auto loop running for ${worktreeDesc} in project: ${projectPath}`);
      return 0;
    }

    const wasRunning = projectState.isRunning;
    projectState.isRunning = false;
    projectState.abortController.abort();

    await this.executionStateService.clearExecutionState(projectPath, branchName);

    if (wasRunning) {
      this.emitAutoModeEvent('auto_mode_stopped', {
        message: 'Auto mode stopped',
        projectPath,
        branchName,
      });
    }

    this.autoLoopsByProject.delete(worktreeKey);

    return await this.registry.getRunningCountForWorktree(projectPath, branchName);
  }

  isAutoLoopRunningForProject(projectPath: string, branchName: string | null = null): boolean {
    const worktreeKey = getWorktreeAutoLoopKey(projectPath, branchName);
    const projectState = this.autoLoopsByProject.get(worktreeKey);
    return projectState?.isRunning ?? false;
  }

  getAutoLoopConfigForProject(
    projectPath: string,
    branchName: string | null = null
  ): AutoModeConfig | null {
    const worktreeKey = getWorktreeAutoLoopKey(projectPath, branchName);
    const projectState = this.autoLoopsByProject.get(worktreeKey);
    return projectState?.config ?? null;
  }

  getProjectAutoLoopState(
    projectPath: string,
    branchName: string | null = null
  ): ProjectAutoLoopState | undefined {
    const worktreeKey = getWorktreeAutoLoopKey(projectPath, branchName);
    return this.autoLoopsByProject.get(worktreeKey);
  }

  getAllAutoLoopStates(): Map<string, ProjectAutoLoopState> {
    return this.autoLoopsByProject;
  }

  // ── Per-project failure tracking ───────────────────────────────────

  trackFailureAndCheckPauseForProject(
    projectPath: string,
    errorInfo: { type: string; message: string }
  ): boolean {
    const projectState = this.autoLoopsByProject.get(projectPath);
    if (!projectState) {
      return false;
    }

    const now = Date.now();
    projectState.consecutiveFailures.push({ timestamp: now, error: errorInfo.message });
    projectState.consecutiveFailures = projectState.consecutiveFailures.filter(
      (f) => now - f.timestamp < FAILURE_WINDOW_MS
    );

    if (projectState.consecutiveFailures.length >= CONSECUTIVE_FAILURE_THRESHOLD) {
      return true;
    }

    if (errorInfo.type === 'quota_exhausted' || errorInfo.type === 'rate_limit') {
      return true;
    }

    return false;
  }

  signalShouldPauseForProject(
    projectPath: string,
    errorInfo: { type: string; message: string }
  ): void {
    const projectState = this.autoLoopsByProject.get(projectPath);
    if (!projectState) {
      return;
    }

    if (projectState.pausedDueToFailures) {
      return;
    }

    projectState.pausedDueToFailures = true;
    const failureCount = projectState.consecutiveFailures.length;
    logger.info(
      `Pausing auto loop for ${projectPath} after ${failureCount} consecutive failures. Last error: ${errorInfo.type}`
    );

    this.emitAutoModeEvent('auto_mode_paused_failures', {
      message:
        failureCount >= CONSECUTIVE_FAILURE_THRESHOLD
          ? `Auto Mode paused: ${failureCount} consecutive failures detected. This may indicate a quota limit or API issue. Please check your usage and try again.`
          : 'Auto Mode paused: Usage limit or API error detected. Please wait for your quota to reset or check your API configuration.',
      errorType: errorInfo.type,
      originalError: errorInfo.message,
      failureCount,
      projectPath,
    });

    this.stopAutoLoopForProject(projectPath);
  }

  resetFailureTrackingForProject(projectPath: string): void {
    const projectState = this.autoLoopsByProject.get(projectPath);
    if (projectState) {
      projectState.consecutiveFailures = [];
      projectState.pausedDueToFailures = false;
    }
  }

  recordSuccessForProject(projectPath: string): void {
    const projectState = this.autoLoopsByProject.get(projectPath);
    if (projectState) {
      projectState.consecutiveFailures = [];
    }
  }

  // ── Legacy single-project auto loop ────────────────────────────────

  get legacyAutoLoopRunning(): boolean {
    return this.autoLoopRunning;
  }

  get legacyConfig(): AutoModeConfig | null {
    return this.config;
  }

  /**
   * @deprecated Use startAutoLoopForProject instead.
   */
  async startAutoLoop(
    projectPath: string,
    maxConcurrency = DEFAULT_MAX_CONCURRENCY
  ): Promise<void> {
    if (this.autoLoopRunning) {
      throw new Error('Auto mode is already running');
    }

    this.autoLoopRunning = true;
    this.autoLoopAbortController = new AbortController();
    this.config = {
      maxConcurrency,
      useWorktrees: true,
      projectPath,
      branchName: null,
    };

    this.emitAutoModeEvent('auto_mode_started', {
      message: `Auto mode started with max ${maxConcurrency} concurrent features`,
      projectPath,
    });

    await this.executionStateService.saveExecutionState(
      projectPath,
      this.autoLoopRunning,
      maxConcurrency,
      this.registry.getRunningIds()
    );

    this.runAutoLoop().catch((error) => {
      logger.error('Loop error:', error);
      const errorInfo = classifyError(error);
      this.emitAutoModeEvent('auto_mode_error', {
        error: errorInfo.message,
        errorType: errorInfo.type,
        projectPath,
      });
    });
  }

  /**
   * @deprecated Use runAutoLoopForProject instead.
   */
  private async runAutoLoop(): Promise<void> {
    while (
      this.autoLoopRunning &&
      this.autoLoopAbortController &&
      !this.autoLoopAbortController.signal.aborted
    ) {
      try {
        if (this.registry.size >= (this.config?.maxConcurrency || DEFAULT_MAX_CONCURRENCY)) {
          await this.sleep(5000);
          continue;
        }

        const pendingFeatures = await this.loadPendingFeatures(this.config!.projectPath, null);

        if (pendingFeatures.length === 0) {
          const runningCount = this.registry.size;
          if (runningCount === 0 && !this.hasEmittedIdleEvent) {
            this.emitAutoModeEvent('auto_mode_idle', {
              message: 'No pending features - auto mode idle',
              projectPath: this.config!.projectPath,
            });
            this.hasEmittedIdleEvent = true;
            logger.info(`[AutoLoop] Backlog complete, auto mode now idle`);
          } else if (runningCount > 0) {
            logger.debug(
              `[AutoLoop] No pending features, ${runningCount} still running, waiting...`
            );
          } else {
            logger.debug(`[AutoLoop] No pending features, waiting for new items...`);
          }
          await this.sleep(10000);
          continue;
        }

        const nextFeature = pendingFeatures.find((f) => !this.registry.has(f.id));

        if (nextFeature) {
          this.hasEmittedIdleEvent = false;
          this.executeFeature(
            this.config!.projectPath,
            nextFeature.id,
            this.config!.useWorktrees,
            true
          ).catch((error) => {
            logger.error(`Feature ${nextFeature.id} error:`, error);
          });
        }

        await this.sleep(2000);
      } catch (error) {
        logger.error('Loop iteration error:', error);
        await this.sleep(5000);
      }
    }

    this.autoLoopRunning = false;
  }

  /**
   * @deprecated Use stopAutoLoopForProject instead.
   */
  async stopAutoLoop(): Promise<number> {
    const wasRunning = this.autoLoopRunning;
    const projectPath = this.config?.projectPath;
    this.autoLoopRunning = false;
    if (this.autoLoopAbortController) {
      this.autoLoopAbortController.abort();
      this.autoLoopAbortController = null;
    }

    if (projectPath) {
      await this.executionStateService.clearExecutionState(projectPath);
    }

    if (wasRunning) {
      this.emitAutoModeEvent('auto_mode_stopped', {
        message: 'Auto mode stopped',
        projectPath,
      });
    }

    return this.registry.size;
  }

  // ── Capacity check ─────────────────────────────────────────────────

  async checkWorktreeCapacity(
    projectPath: string,
    branchName: string | null
  ): Promise<{
    hasCapacity: boolean;
    currentAgents: number;
    maxAgents: number;
    branchName: string | null;
  }> {
    const maxAgents = await this.resolveMaxConcurrency(projectPath, branchName);
    const currentAgents = await this.registry.getRunningCountForWorktree(projectPath, branchName);
    return {
      hasCapacity: currentAgents < maxAgents,
      currentAgents,
      maxAgents,
      branchName,
    };
  }

  // ── Shared helpers ─────────────────────────────────────────────────

  private emitAutoModeEvent(eventType: string, data: Record<string, unknown>): void {
    this.events.emit('auto-mode:event', {
      type: eventType,
      ...data,
    });
  }

  private sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(resolve, ms);
      if (signal?.aborted) {
        clearTimeout(timeout);
        reject(new Error('Aborted'));
        return;
      }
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

  private async resolveMaxConcurrency(
    projectPath: string,
    branchName: string | null,
    provided?: number
  ): Promise<number> {
    if (typeof provided === 'number' && Number.isFinite(provided)) {
      return provided;
    }
    try {
      const settings = await this.settingsService?.getGlobalSettings();
      if (settings?.maxConcurrency && Number.isFinite(settings.maxConcurrency)) {
        return settings.maxConcurrency;
      }
    } catch {
      // Fall through to default
    }
    return DEFAULT_MAX_CONCURRENCY;
  }
}
