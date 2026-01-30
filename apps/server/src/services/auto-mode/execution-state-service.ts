/**
 * ExecutionStateService - Persists and loads feature execution state to/from disk.
 *
 * Extracted from AutoModeService (ARCH-001, Step 1).
 * Handles saving, loading, and clearing execution state for crash recovery.
 */

import { createLogger } from '@automaker/utils';
import { getExecutionStatePath, ensureAutomakerDir } from '@automaker/platform';
import { DEFAULT_MAX_CONCURRENCY } from '@automaker/types';
import * as secureFs from '../../lib/secure-fs.js';

const logger = createLogger('ExecutionState');

export interface ExecutionState {
  version: 1;
  autoLoopWasRunning: boolean;
  maxConcurrency: number;
  projectPath: string;
  branchName: string | null;
  runningFeatureIds: string[];
  savedAt: string;
}

export const DEFAULT_EXECUTION_STATE: ExecutionState = {
  version: 1,
  autoLoopWasRunning: false,
  maxConcurrency: DEFAULT_MAX_CONCURRENCY,
  projectPath: '',
  branchName: null,
  runningFeatureIds: [],
  savedAt: '',
};

export class ExecutionStateService {
  /**
   * Save execution state for the legacy global auto mode.
   * @param projectPath - The project root path
   * @param autoLoopRunning - Whether the auto loop is currently running
   * @param maxConcurrency - Max concurrent features
   * @param runningFeatureIds - IDs of currently running features
   */
  async saveExecutionState(
    projectPath: string,
    autoLoopRunning: boolean,
    maxConcurrency: number,
    runningFeatureIds: string[]
  ): Promise<void> {
    try {
      await ensureAutomakerDir(projectPath);
      const statePath = getExecutionStatePath(projectPath);
      const state: ExecutionState = {
        version: 1,
        autoLoopWasRunning: autoLoopRunning,
        maxConcurrency,
        projectPath,
        branchName: null,
        runningFeatureIds,
        savedAt: new Date().toISOString(),
      };
      await secureFs.writeFile(statePath, JSON.stringify(state, null, 2), 'utf-8');
      logger.info(`Saved execution state: ${runningFeatureIds.length} running features`);
    } catch (error) {
      logger.error('Failed to save execution state:', error);
    }
  }

  /**
   * Save execution state for a specific project/worktree.
   * @param projectPath - The project root path
   * @param branchName - The branch name (null for main worktree)
   * @param maxConcurrency - Max concurrent features
   * @param runningFeatureIds - IDs of currently running features for this project
   */
  async saveExecutionStateForProject(
    projectPath: string,
    branchName: string | null,
    maxConcurrency: number,
    runningFeatureIds: string[]
  ): Promise<void> {
    try {
      await ensureAutomakerDir(projectPath);
      const statePath = getExecutionStatePath(projectPath);
      const state: ExecutionState = {
        version: 1,
        autoLoopWasRunning: true,
        maxConcurrency,
        projectPath,
        branchName,
        runningFeatureIds,
        savedAt: new Date().toISOString(),
      };
      await secureFs.writeFile(statePath, JSON.stringify(state, null, 2), 'utf-8');
      const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';
      logger.info(
        `Saved execution state for ${worktreeDesc} in ${projectPath}: ${runningFeatureIds.length} running features`
      );
    } catch (error) {
      const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';
      logger.error(`Failed to save execution state for ${worktreeDesc} in ${projectPath}:`, error);
    }
  }

  /**
   * Load execution state from disk.
   */
  async loadExecutionState(projectPath: string): Promise<ExecutionState> {
    try {
      const statePath = getExecutionStatePath(projectPath);
      const content = (await secureFs.readFile(statePath, 'utf-8')) as string;
      const state = JSON.parse(content) as ExecutionState;
      return state;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        logger.error('Failed to load execution state:', error);
      }
      return DEFAULT_EXECUTION_STATE;
    }
  }

  /**
   * Clear execution state (called on successful shutdown or when auto-loop stops).
   */
  async clearExecutionState(projectPath: string, branchName: string | null = null): Promise<void> {
    try {
      const statePath = getExecutionStatePath(projectPath);
      await secureFs.unlink(statePath);
      const worktreeDesc = branchName ? `worktree ${branchName}` : 'main worktree';
      logger.info(`Cleared execution state for ${worktreeDesc}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        logger.error('Failed to clear execution state:', error);
      }
    }
  }
}
