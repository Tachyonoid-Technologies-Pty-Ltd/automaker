/**
 * RunningFeaturesRegistry - Shared registry of currently running features.
 *
 * Extracted from AutoModeService (ARCH-001, Step 7).
 * Provides a centralised Map that multiple services can read/write.
 */

import type { ModelProvider } from '@automaker/types';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface RunningFeature {
  featureId: string;
  projectPath: string;
  worktreePath: string | null;
  branchName: string | null;
  abortController: AbortController;
  isAutoMode: boolean;
  startTime: number;
  model?: string;
  provider?: ModelProvider;
}

/**
 * Get the current branch name for a git repository.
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

export class RunningFeaturesRegistry {
  private runningFeatures = new Map<string, RunningFeature>();

  get size(): number {
    return this.runningFeatures.size;
  }

  has(featureId: string): boolean {
    return this.runningFeatures.has(featureId);
  }

  get(featureId: string): RunningFeature | undefined {
    return this.runningFeatures.get(featureId);
  }

  set(featureId: string, feature: RunningFeature): void {
    this.runningFeatures.set(featureId, feature);
  }

  delete(featureId: string): boolean {
    return this.runningFeatures.delete(featureId);
  }

  entries(): IterableIterator<[string, RunningFeature]> {
    return this.runningFeatures.entries();
  }

  keys(): IterableIterator<string> {
    return this.runningFeatures.keys();
  }

  values(): IterableIterator<RunningFeature> {
    return this.runningFeatures.values();
  }

  /**
   * Get IDs of all running features.
   */
  getRunningIds(): string[] {
    return Array.from(this.runningFeatures.keys());
  }

  /**
   * Get IDs of running features for a specific project.
   */
  getRunningIdsForProject(projectPath: string): string[] {
    return Array.from(this.runningFeatures.entries())
      .filter(([, f]) => f.projectPath === projectPath)
      .map(([id]) => id);
  }

  /**
   * Get count of running features for a specific project.
   */
  getRunningCountForProject(projectPath: string): number {
    let count = 0;
    for (const [, feature] of this.runningFeatures) {
      if (feature.projectPath === projectPath) {
        count++;
      }
    }
    return count;
  }

  /**
   * Get count of running features for a specific worktree.
   */
  async getRunningCountForWorktree(
    projectPath: string,
    branchName: string | null
  ): Promise<number> {
    const primaryBranch = await getCurrentBranch(projectPath);

    let count = 0;
    for (const [, feature] of this.runningFeatures) {
      const featureBranch = feature.branchName ?? null;
      if (branchName === null) {
        const isPrimaryBranch =
          featureBranch === null || (primaryBranch && featureBranch === primaryBranch);
        if (feature.projectPath === projectPath && isPrimaryBranch) {
          count++;
        }
      } else {
        if (feature.projectPath === projectPath && featureBranch === branchName) {
          count++;
        }
      }
    }
    return count;
  }
}
