/**
 * FeatureDataService - Feature file I/O and data access.
 *
 * Extracted from AutoModeService (ARCH-001, Step 3).
 * Handles loading individual features, updating feature status/planSpec,
 * and helper utilities for feature data.
 */

import type { Feature } from '@automaker/types';
import {
  createLogger,
  atomicWriteJson,
  readJsonWithRecovery,
  logRecoveryWarning,
  DEFAULT_BACKUP_COUNT,
} from '@automaker/utils';
import { getFeatureDir } from '@automaker/platform';
import path from 'path';
import * as secureFs from '../../lib/secure-fs.js';

const logger = createLogger('FeatureData');

export interface PlanSpec {
  status: 'pending' | 'generating' | 'generated' | 'approved' | 'rejected';
  content?: string;
  version: number;
  generatedAt?: string;
  approvedAt?: string;
  reviewedByUser: boolean;
  tasksCompleted?: number;
  tasksTotal?: number;
  currentTaskId?: string;
  tasks?: unknown[];
}

export class FeatureDataService {
  /**
   * Load a single feature by ID.
   */
  async loadFeature(projectPath: string, featureId: string): Promise<Feature | null> {
    const featureDir = getFeatureDir(projectPath, featureId);
    const featurePath = path.join(featureDir, 'feature.json');

    try {
      const data = (await secureFs.readFile(featurePath, 'utf-8')) as string;
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  /**
   * Load a feature using recovery-enabled read for corrupted file handling.
   */
  async loadFeatureWithRecovery(projectPath: string, featureId: string): Promise<Feature | null> {
    const featureDir = getFeatureDir(projectPath, featureId);
    const featurePath = path.join(featureDir, 'feature.json');

    const result = await readJsonWithRecovery<Feature | null>(featurePath, null, {
      maxBackups: DEFAULT_BACKUP_COUNT,
      autoRestore: true,
    });

    logRecoveryWarning(result, `Feature ${featureId}`, logger);
    return result.data;
  }

  /**
   * Save a feature to disk using atomic write with backup.
   */
  async saveFeature(projectPath: string, featureId: string, feature: Feature): Promise<void> {
    const featureDir = getFeatureDir(projectPath, featureId);
    const featurePath = path.join(featureDir, 'feature.json');
    await atomicWriteJson(featurePath, feature, { backupCount: DEFAULT_BACKUP_COUNT });
  }

  /**
   * Update the status of a feature on disk.
   * Returns the updated feature, or null if not found.
   */
  async updateFeatureStatus(
    projectPath: string,
    featureId: string,
    status: string
  ): Promise<Feature | null> {
    try {
      const feature = await this.loadFeatureWithRecovery(projectPath, featureId);
      if (!feature) {
        logger.warn(`Feature ${featureId} not found or could not be recovered`);
        return null;
      }

      feature.status = status;
      feature.updatedAt = new Date().toISOString();

      if (status === 'waiting_approval') {
        feature.justFinishedAt = new Date().toISOString();
      } else {
        feature.justFinishedAt = undefined;
      }

      await this.saveFeature(projectPath, featureId, feature);
      return feature;
    } catch (error) {
      logger.error(`Failed to update feature status for ${featureId}:`, error);
      return null;
    }
  }

  /**
   * Update the planSpec of a feature.
   */
  async updateFeaturePlanSpec(
    projectPath: string,
    featureId: string,
    updates: Partial<PlanSpec>
  ): Promise<void> {
    const featureDir = getFeatureDir(projectPath, featureId);
    const featurePath = path.join(featureDir, 'feature.json');

    try {
      const result = await readJsonWithRecovery<Feature | null>(featurePath, null, {
        maxBackups: DEFAULT_BACKUP_COUNT,
        autoRestore: true,
      });

      logRecoveryWarning(result, `Feature ${featureId}`, logger);

      const feature = result.data;
      if (!feature) {
        logger.warn(`Feature ${featureId} not found or could not be recovered`);
        return;
      }

      if (!feature.planSpec) {
        feature.planSpec = {
          status: 'pending',
          version: 1,
          reviewedByUser: false,
        };
      }

      Object.assign(feature.planSpec, updates);

      if (updates.content && updates.content !== feature.planSpec.content) {
        feature.planSpec.version = (feature.planSpec.version || 0) + 1;
      }

      feature.updatedAt = new Date().toISOString();

      await atomicWriteJson(featurePath, feature, { backupCount: DEFAULT_BACKUP_COUNT });
    } catch (error) {
      logger.error(`Failed to update planSpec for ${featureId}:`, error);
    }
  }

  /**
   * Check if a feature is considered finished.
   */
  isFeatureFinished(feature: Feature): boolean {
    const isCompleted = feature.status === 'completed' || feature.status === 'verified';

    if (feature.planSpec?.status === 'approved') {
      const tasksCompleted = feature.planSpec.tasksCompleted ?? 0;
      const tasksTotal = feature.planSpec.tasksTotal ?? 0;
      if (tasksCompleted < tasksTotal) {
        return false;
      }
    }

    return isCompleted;
  }

  /**
   * Extract a title from feature description (first line or truncated).
   */
  extractTitleFromDescription(description: string): string {
    if (!description || !description.trim()) {
      return 'Untitled Feature';
    }

    const firstLine = description.split('\n')[0].trim();
    if (firstLine.length <= 60) {
      return firstLine;
    }

    return firstLine.substring(0, 57) + '...';
  }
}
