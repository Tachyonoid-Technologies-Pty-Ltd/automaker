/**
 * POST /commit endpoint - Commit changes in a worktree
 *
 * Note: Git repository validation (isGitRepo) is handled by
 * the requireGitRepoOnly middleware in index.ts
 */

import type { Request, Response } from 'express';
import { getErrorMessage, logError, execGitCommand } from '../common.js';

export function createCommitHandler() {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const { worktreePath, message } = req.body as {
        worktreePath: string;
        message: string;
      };

      if (!worktreePath || !message) {
        res.status(400).json({
          success: false,
          error: 'worktreePath and message required',
        });
        return;
      }

      // Check for uncommitted changes
      const status = await execGitCommand(['status', '--porcelain'], worktreePath);

      if (!status.trim()) {
        res.json({
          success: true,
          result: {
            committed: false,
            message: 'No changes to commit',
          },
        });
        return;
      }

      // Stage all changes
      await execGitCommand(['add', '-A'], worktreePath);

      // Create commit - using -m flag with message as separate argument prevents injection
      await execGitCommand(['commit', '-m', message], worktreePath);

      // Get commit hash
      const hashOutput = await execGitCommand(['rev-parse', 'HEAD'], worktreePath);
      const commitHash = hashOutput.trim().substring(0, 8);

      // Get branch name
      const branchOutput = await execGitCommand(
        ['rev-parse', '--abbrev-ref', 'HEAD'],
        worktreePath
      );
      const branchName = branchOutput.trim();

      res.json({
        success: true,
        result: {
          committed: true,
          commitHash,
          branch: branchName,
          message,
        },
      });
    } catch (error) {
      logError(error, 'Commit worktree failed');
      res.status(500).json({ success: false, error: getErrorMessage(error) });
    }
  };
}
