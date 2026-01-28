/**
 * POST /push endpoint - Push a worktree branch to remote
 *
 * Note: Git repository validation (isGitRepo, hasCommits) is handled by
 * the requireValidWorktree middleware in index.ts
 */

import type { Request, Response } from 'express';
import {
  getErrorMessage,
  logError,
  execGitCommand,
  isValidBranchName,
  isValidRemoteName,
} from '../common.js';

export function createPushHandler() {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const { worktreePath, force, remote } = req.body as {
        worktreePath: string;
        force?: boolean;
        remote?: string;
      };

      if (!worktreePath) {
        res.status(400).json({
          success: false,
          error: 'worktreePath required',
        });
        return;
      }

      // Get branch name
      const branchOutput = await execGitCommand(
        ['rev-parse', '--abbrev-ref', 'HEAD'],
        worktreePath
      );
      const branchName = branchOutput.trim();

      // Validate branch name (should always be valid from git, but check anyway)
      if (!isValidBranchName(branchName)) {
        res.status(400).json({
          success: false,
          error: 'Invalid branch name detected',
        });
        return;
      }

      // Use specified remote or default to 'origin'
      const targetRemote = remote || 'origin';

      // Validate remote name to prevent injection
      if (!isValidRemoteName(targetRemote)) {
        res.status(400).json({
          success: false,
          error: 'Invalid remote name: contains unsafe characters',
        });
        return;
      }

      // Build push args safely as array
      const pushArgs = ['push', '-u', targetRemote, branchName];
      if (force) {
        pushArgs.push('--force');
      }

      try {
        await execGitCommand(pushArgs, worktreePath);
      } catch {
        // Try setting upstream
        const upstreamArgs = ['push', '--set-upstream', targetRemote, branchName];
        if (force) {
          upstreamArgs.push('--force');
        }
        await execGitCommand(upstreamArgs, worktreePath);
      }

      res.json({
        success: true,
        result: {
          branch: branchName,
          pushed: true,
          message: `Successfully pushed ${branchName} to ${targetRemote}`,
        },
      });
    } catch (error) {
      logError(error, 'Push worktree failed');
      res.status(500).json({ success: false, error: getErrorMessage(error) });
    }
  };
}
