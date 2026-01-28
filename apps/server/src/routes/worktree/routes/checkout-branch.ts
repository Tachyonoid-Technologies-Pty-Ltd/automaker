/**
 * POST /checkout-branch endpoint - Create and checkout a new branch
 *
 * Note: Git repository validation (isGitRepo, hasCommits) is handled by
 * the requireValidWorktree middleware in index.ts
 */

import type { Request, Response } from 'express';
import { getErrorMessage, logError, execGitCommand, isValidBranchName } from '../common.js';

export function createCheckoutBranchHandler() {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const { worktreePath, branchName } = req.body as {
        worktreePath: string;
        branchName: string;
      };

      if (!worktreePath) {
        res.status(400).json({
          success: false,
          error: 'worktreePath required',
        });
        return;
      }

      if (!branchName) {
        res.status(400).json({
          success: false,
          error: 'branchName required',
        });
        return;
      }

      // Validate branch name to prevent command injection
      if (!isValidBranchName(branchName)) {
        res.status(400).json({
          success: false,
          error: 'Branch name contains invalid characters',
        });
        return;
      }

      // Get current branch for reference
      const currentBranchOutput = await execGitCommand(
        ['rev-parse', '--abbrev-ref', 'HEAD'],
        worktreePath
      );
      const currentBranch = currentBranchOutput.trim();

      // Check if branch already exists
      try {
        await execGitCommand(['rev-parse', '--verify', branchName], worktreePath);
        // Branch exists
        res.status(400).json({
          success: false,
          error: `Branch '${branchName}' already exists`,
        });
        return;
      } catch {
        // Branch doesn't exist, good to create
      }

      // Create and checkout the new branch
      await execGitCommand(['checkout', '-b', branchName], worktreePath);

      res.json({
        success: true,
        result: {
          previousBranch: currentBranch,
          newBranch: branchName,
          message: `Created and checked out branch '${branchName}'`,
        },
      });
    } catch (error) {
      logError(error, 'Checkout branch failed');
      res.status(500).json({ success: false, error: getErrorMessage(error) });
    }
  };
}
