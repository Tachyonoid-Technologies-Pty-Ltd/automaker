/**
 * AgentRunnerService - Executes AI agents for individual features
 *
 * Extracted from AutoModeService as part of ARCH-001 god class decomposition (Step 9).
 *
 * Responsibilities:
 * - Mock mode execution for CI/CD testing
 * - SDK options building and provider resolution
 * - Stream processing with debounced file writing
 * - Plan approval workflow (spec detection, approval loop, revision)
 * - Multi-agent task execution (per-task focused agent calls)
 * - Task prompt building
 */

import path from 'path';
import { ProviderFactory } from '../../providers/provider-factory.js';
import type {
  ExecuteOptions,
  ThinkingLevel,
  PlanningMode,
  ClaudeCompatibleProvider,
} from '@automaker/types';
import { stripProviderPrefix } from '@automaker/types';
import { buildPromptWithImages, createLogger } from '@automaker/utils';
import { getFeatureDir } from '@automaker/platform';
import * as secureFs from '../../lib/secure-fs.js';
import { createAutoModeOptions } from '../../lib/sdk-options.js';
import {
  getAutoLoadClaudeMdSetting,
  getMCPServersFromSettings,
  getPromptCustomization,
  getProviderByModelId,
} from '../../lib/settings-helpers.js';
import type { EventEmitter } from '../../lib/events.js';
import type { FeatureDataService } from './feature-data-service.js';
import type { SettingsService } from '../settings-service.js';

const logger = createLogger('AgentRunner');

// ============================================================================
// Types
// ============================================================================

export interface ParsedTask {
  id: string; // e.g., "T001"
  description: string; // e.g., "Create user model"
  filePath?: string; // e.g., "src/models/user.ts"
  phase?: string; // e.g., "Phase 1: Foundation" (for full mode)
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
}

export interface PendingApproval {
  resolve: (result: { approved: boolean; editedPlan?: string; feedback?: string }) => void;
  reject: (error: Error) => void;
  featureId: string;
  projectPath: string;
}

/** Callback to emit auto-mode events */
export type EmitAutoModeEventFn = (eventType: string, data: Record<string, unknown>) => void;

/** Callback to update feature plan spec */
export type UpdateFeaturePlanSpecFn = (
  projectPath: string,
  featureId: string,
  updates: Record<string, unknown>
) => Promise<void>;

/** Options passed to runAgent */
export interface RunAgentOptions {
  projectPath?: string;
  planningMode?: PlanningMode;
  requirePlanApproval?: boolean;
  previousContent?: string;
  systemPrompt?: string;
  autoLoadClaudeMd?: boolean;
  thinkingLevel?: ThinkingLevel;
  branchName?: string | null;
}

// ============================================================================
// Pure functions (module-level, no class dependency)
// ============================================================================

/**
 * Parse tasks from generated spec content.
 * Looks for the ```tasks code block and extracts task lines.
 * Format: - [ ] T###: Description | File: path/to/file
 */
export function parseTasksFromSpec(specContent: string): ParsedTask[] {
  const tasks: ParsedTask[] = [];

  // Extract content within ```tasks ... ``` block
  const tasksBlockMatch = specContent.match(/```tasks\s*([\s\S]*?)```/);
  if (!tasksBlockMatch) {
    // Try fallback: look for task lines anywhere in content
    const taskLines = specContent.match(/- \[ \] T\d{3}:.*$/gm);
    if (!taskLines) {
      return tasks;
    }
    // Parse fallback task lines
    let currentPhase: string | undefined;
    for (const line of taskLines) {
      const parsed = parseTaskLine(line, currentPhase);
      if (parsed) {
        tasks.push(parsed);
      }
    }
    return tasks;
  }

  const tasksContent = tasksBlockMatch[1];
  const lines = tasksContent.split('\n');

  let currentPhase: string | undefined;

  for (const line of lines) {
    const trimmedLine = line.trim();

    // Check for phase header (e.g., "## Phase 1: Foundation")
    const phaseMatch = trimmedLine.match(/^##\s*(.+)$/);
    if (phaseMatch) {
      currentPhase = phaseMatch[1].trim();
      continue;
    }

    // Check for task line
    if (trimmedLine.startsWith('- [ ]')) {
      const parsed = parseTaskLine(trimmedLine, currentPhase);
      if (parsed) {
        tasks.push(parsed);
      }
    }
  }

  return tasks;
}

/**
 * Parse a single task line.
 * Format: - [ ] T###: Description | File: path/to/file
 */
function parseTaskLine(line: string, currentPhase?: string): ParsedTask | null {
  // Match pattern: - [ ] T###: Description | File: path
  const taskMatch = line.match(/- \[ \] (T\d{3}):\s*([^|]+)(?:\|\s*File:\s*(.+))?$/);
  if (!taskMatch) {
    // Try simpler pattern without file
    const simpleMatch = line.match(/- \[ \] (T\d{3}):\s*(.+)$/);
    if (simpleMatch) {
      return {
        id: simpleMatch[1],
        description: simpleMatch[2].trim(),
        phase: currentPhase,
        status: 'pending',
      };
    }
    return null;
  }

  return {
    id: taskMatch[1],
    description: taskMatch[2].trim(),
    filePath: taskMatch[3]?.trim(),
    phase: currentPhase,
    status: 'pending',
  };
}

// ============================================================================
// AgentRunnerService
// ============================================================================

export class AgentRunnerService {
  private settingsService: SettingsService | null;
  private featureDataService: FeatureDataService;
  private events: EventEmitter;
  private emitAutoModeEvent: EmitAutoModeEventFn;
  private updateFeaturePlanSpec: UpdateFeaturePlanSpecFn;
  private pendingApprovals: Map<string, PendingApproval>;

  constructor(
    settingsService: SettingsService | null,
    featureDataService: FeatureDataService,
    events: EventEmitter,
    emitAutoModeEvent: EmitAutoModeEventFn,
    updateFeaturePlanSpec: UpdateFeaturePlanSpecFn,
    pendingApprovals: Map<string, PendingApproval>
  ) {
    this.settingsService = settingsService;
    this.featureDataService = featureDataService;
    this.events = events;
    this.emitAutoModeEvent = emitAutoModeEvent;
    this.updateFeaturePlanSpec = updateFeaturePlanSpec;
    this.pendingApprovals = pendingApprovals;
  }

  /**
   * Execute an AI agent for a feature.
   * Handles mock mode, SDK setup, streaming, plan approval, and task execution.
   */
  async runAgent(
    workDir: string,
    featureId: string,
    prompt: string,
    abortController: AbortController,
    projectPath: string,
    imagePaths?: string[],
    model?: string,
    options?: RunAgentOptions
  ): Promise<void> {
    const finalProjectPath = options?.projectPath || projectPath;
    const branchName = options?.branchName ?? null;
    const planningMode = options?.planningMode || 'skip';
    const previousContent = options?.previousContent;

    // Validate vision support before processing images
    const effectiveModel = model || 'claude-sonnet-4-20250514';
    if (imagePaths && imagePaths.length > 0) {
      const supportsVision = ProviderFactory.modelSupportsVision(effectiveModel);
      if (!supportsVision) {
        throw new Error(
          `This model (${effectiveModel}) does not support image input. ` +
            `Please switch to a model that supports vision (like Claude models), or remove the images and try again.`
        );
      }
    }

    // Check if this planning mode can generate a spec/plan that needs approval
    const planningModeRequiresApproval =
      planningMode === 'spec' ||
      planningMode === 'full' ||
      (planningMode === 'lite' && options?.requirePlanApproval === true);
    const requiresApproval = planningModeRequiresApproval && options?.requirePlanApproval === true;

    // CI/CD Mock Mode
    if (process.env.AUTOMAKER_MOCK_AGENT === 'true') {
      await this.executeMockAgent(workDir, featureId, projectPath);
      return;
    }

    // Build SDK options and resolve provider
    const {
      provider,
      bareModel,
      executeOptions,
      mcpServers,
      maxTurns,
      allowedTools,
      credentials,
      claudeCompatibleProvider,
    } = await this.buildExecuteOptions(
      workDir,
      featureId,
      prompt,
      abortController,
      finalProjectPath,
      imagePaths,
      model,
      options
    );

    // Execute via provider and process stream
    await this.processAgentStream({
      provider,
      executeOptions,
      featureId,
      projectPath,
      workDir,
      branchName,
      previousContent,
      planningMode,
      planningModeRequiresApproval,
      requiresApproval,
      bareModel,
      maxTurns,
      allowedTools,
      mcpServers,
      credentials,
      claudeCompatibleProvider,
      abortController,
    });
  }

  /**
   * Wait for plan approval from the user.
   * Returns a promise that resolves when the user approves/rejects the plan.
   * Times out after 30 minutes to prevent indefinite memory retention.
   */
  waitForPlanApproval(
    featureId: string,
    projectPath: string
  ): Promise<{ approved: boolean; editedPlan?: string; feedback?: string }> {
    const APPROVAL_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

    logger.info(`Registering pending approval for feature ${featureId}`);
    logger.info(
      `Current pending approvals: ${Array.from(this.pendingApprovals.keys()).join(', ') || 'none'}`
    );
    return new Promise((resolve, reject) => {
      // Set up timeout to prevent indefinite waiting and memory leaks
      const timeoutId = setTimeout(() => {
        const pending = this.pendingApprovals.get(featureId);
        if (pending) {
          logger.warn(`Plan approval for feature ${featureId} timed out after 30 minutes`);
          this.pendingApprovals.delete(featureId);
          reject(
            new Error('Plan approval timed out after 30 minutes - feature execution cancelled')
          );
        }
      }, APPROVAL_TIMEOUT_MS);

      // Wrap resolve/reject to clear timeout when approval is resolved
      const wrappedResolve = (result: {
        approved: boolean;
        editedPlan?: string;
        feedback?: string;
      }) => {
        clearTimeout(timeoutId);
        resolve(result);
      };

      const wrappedReject = (error: Error) => {
        clearTimeout(timeoutId);
        reject(error);
      };

      this.pendingApprovals.set(featureId, {
        resolve: wrappedResolve,
        reject: wrappedReject,
        featureId,
        projectPath,
      });
      logger.info(`Pending approval registered for feature ${featureId} (timeout: 30 minutes)`);
    });
  }

  /**
   * Check if a feature has a pending plan approval.
   */
  hasPendingApproval(featureId: string): boolean {
    return this.pendingApprovals.has(featureId);
  }

  /**
   * Get the pending approval for a feature.
   */
  getPendingApproval(featureId: string): PendingApproval | undefined {
    return this.pendingApprovals.get(featureId);
  }

  /**
   * Delete a pending approval.
   */
  deletePendingApproval(featureId: string): void {
    this.pendingApprovals.delete(featureId);
  }

  /**
   * Get all pending approval keys (for logging/cleanup).
   */
  getPendingApprovalKeys(): string[] {
    return Array.from(this.pendingApprovals.keys());
  }

  /**
   * Build a focused prompt for executing a single task.
   * Each task gets minimal context to keep the agent focused.
   */
  buildTaskPrompt(
    task: ParsedTask,
    allTasks: ParsedTask[],
    taskIndex: number,
    planContent: string,
    taskPromptTemplate: string,
    userFeedback?: string
  ): string {
    const completedTasks = allTasks.slice(0, taskIndex);
    const remainingTasks = allTasks.slice(taskIndex + 1);

    // Build completed tasks string
    const completedTasksStr =
      completedTasks.length > 0
        ? `### Already Completed (${completedTasks.length} tasks)\n${completedTasks.map((t) => `- [x] ${t.id}: ${t.description}`).join('\n')}\n`
        : '';

    // Build remaining tasks string
    const remainingTasksStr =
      remainingTasks.length > 0
        ? `### Coming Up Next (${remainingTasks.length} tasks remaining)\n${remainingTasks
            .slice(0, 3)
            .map((t) => `- [ ] ${t.id}: ${t.description}`)
            .join(
              '\n'
            )}${remainingTasks.length > 3 ? `\n... and ${remainingTasks.length - 3} more tasks` : ''}\n`
        : '';

    // Build user feedback string
    const userFeedbackStr = userFeedback ? `### User Feedback\n${userFeedback}\n` : '';

    // Use centralized template with variable substitution
    let result = taskPromptTemplate;
    result = result.replace(/\{\{taskId\}\}/g, task.id);
    result = result.replace(/\{\{taskDescription\}\}/g, task.description);
    result = result.replace(/\{\{taskFilePath\}\}/g, task.filePath || '');
    result = result.replace(/\{\{taskPhase\}\}/g, task.phase || '');
    result = result.replace(/\{\{completedTasks\}\}/g, completedTasksStr);
    result = result.replace(/\{\{remainingTasks\}\}/g, remainingTasksStr);
    result = result.replace(/\{\{userFeedback\}\}/g, userFeedbackStr);
    result = result.replace(/\{\{planContent\}\}/g, planContent);

    return result;
  }

  // ==========================================================================
  // Private methods
  // ==========================================================================

  /**
   * Execute mock agent for CI/CD testing (AUTOMAKER_MOCK_AGENT=true).
   */
  private async executeMockAgent(
    workDir: string,
    featureId: string,
    projectPath: string
  ): Promise<void> {
    logger.info(`MOCK MODE: Skipping real agent execution for feature ${featureId}`);

    await this.sleep(500);

    this.emitAutoModeEvent('auto_mode_progress', {
      featureId,
      content: 'Mock agent: Analyzing the codebase...',
    });

    await this.sleep(300);

    this.emitAutoModeEvent('auto_mode_progress', {
      featureId,
      content: 'Mock agent: Implementing the feature...',
    });

    await this.sleep(300);

    // Create a mock file with "yellow" content as requested in the test
    const mockFilePath = path.join(workDir, 'yellow.txt');
    await secureFs.writeFile(mockFilePath, 'yellow');

    this.emitAutoModeEvent('auto_mode_progress', {
      featureId,
      content: "Mock agent: Created yellow.txt file with content 'yellow'",
    });

    await this.sleep(200);

    // Save mock agent output
    const featureDirForOutput = getFeatureDir(projectPath, featureId);
    const outputPath = path.join(featureDirForOutput, 'agent-output.md');

    const mockOutput = `# Mock Agent Output

## Summary
This is a mock agent response for CI/CD testing.

## Changes Made
- Created \`yellow.txt\` with content "yellow"

## Notes
This mock response was generated because AUTOMAKER_MOCK_AGENT=true was set.
`;

    await secureFs.mkdir(path.dirname(outputPath), { recursive: true });
    await secureFs.writeFile(outputPath, mockOutput);

    logger.info(`MOCK MODE: Completed mock execution for feature ${featureId}`);
  }

  /**
   * Build SDK options and resolve the provider for the model.
   */
  private async buildExecuteOptions(
    workDir: string,
    featureId: string,
    prompt: string,
    abortController: AbortController,
    finalProjectPath: string,
    imagePaths?: string[],
    model?: string,
    options?: RunAgentOptions
  ): Promise<{
    provider: ReturnType<typeof ProviderFactory.getProviderForModel>;
    bareModel: string;
    executeOptions: ExecuteOptions;
    mcpServers: Record<string, unknown>;
    maxTurns: number | undefined;
    allowedTools: string[] | undefined;
    credentials: unknown;
    claudeCompatibleProvider: ClaudeCompatibleProvider | undefined;
  }> {
    // Load autoLoadClaudeMd setting
    const autoLoadClaudeMd =
      options?.autoLoadClaudeMd !== undefined
        ? options.autoLoadClaudeMd
        : await getAutoLoadClaudeMdSetting(finalProjectPath, this.settingsService, '[AutoMode]');

    // Load MCP servers from settings
    const mcpServers = await getMCPServersFromSettings(this.settingsService, '[AutoMode]');

    // Build SDK options
    const sdkOptions = createAutoModeOptions({
      cwd: workDir,
      model: model,
      abortController,
      autoLoadClaudeMd,
      mcpServers: Object.keys(mcpServers).length > 0 ? mcpServers : undefined,
      thinkingLevel: options?.thinkingLevel,
    });

    const finalModel = sdkOptions.model!;
    const maxTurns = sdkOptions.maxTurns;
    const allowedTools = sdkOptions.allowedTools as string[] | undefined;

    logger.info(
      `runAgent called for feature ${featureId} with model: ${finalModel}, planningMode: ${options?.planningMode || 'skip'}, requiresApproval: ${options?.requirePlanApproval === true}`
    );

    // Get provider for this model
    const provider = ProviderFactory.getProviderForModel(finalModel);
    const bareModel = stripProviderPrefix(finalModel);

    logger.info(
      `Using provider "${provider.getName()}" for model "${finalModel}" (bare: ${bareModel})`
    );

    // Build prompt content with images
    const { content: promptContent } = await buildPromptWithImages(
      prompt,
      imagePaths,
      workDir,
      false
    );

    if (options?.systemPrompt) {
      logger.info(
        `System prompt provided (${options.systemPrompt.length} chars), first 200 chars:\n${options.systemPrompt.substring(0, 200)}...`
      );
    }

    // Get credentials for API calls
    const credentials = await this.settingsService?.getCredentials();

    // Resolve provider for non-Claude models
    let claudeCompatibleProvider: ClaudeCompatibleProvider | undefined;
    let providerResolvedModel: string | undefined;
    if (finalModel && this.settingsService) {
      const providerResult = await getProviderByModelId(
        finalModel,
        this.settingsService,
        '[AutoMode]'
      );
      if (providerResult.provider) {
        claudeCompatibleProvider = providerResult.provider;
        providerResolvedModel = providerResult.resolvedModel;
        logger.info(
          `[AutoMode] Using provider "${providerResult.provider.name}" for model "${finalModel}"` +
            (providerResolvedModel ? ` -> resolved to "${providerResolvedModel}"` : '')
        );
      }
    }

    const effectiveBareModel = providerResolvedModel
      ? stripProviderPrefix(providerResolvedModel)
      : bareModel;

    const executeOptions: ExecuteOptions = {
      prompt: promptContent,
      model: effectiveBareModel,
      maxTurns: maxTurns,
      cwd: workDir,
      allowedTools: allowedTools,
      abortController,
      systemPrompt: sdkOptions.systemPrompt,
      settingSources: sdkOptions.settingSources,
      mcpServers: Object.keys(mcpServers).length > 0 ? mcpServers : undefined,
      thinkingLevel: options?.thinkingLevel,
      credentials,
      claudeCompatibleProvider,
    };

    return {
      provider,
      bareModel,
      executeOptions,
      mcpServers,
      maxTurns,
      allowedTools,
      credentials,
      claudeCompatibleProvider,
    };
  }

  /**
   * Process the agent stream: handles text accumulation, file writing, plan approval, and task execution.
   */
  private async processAgentStream(params: {
    provider: ReturnType<typeof ProviderFactory.getProviderForModel>;
    executeOptions: ExecuteOptions;
    featureId: string;
    projectPath: string;
    workDir: string;
    branchName: string | null;
    previousContent: string | undefined;
    planningMode: string;
    planningModeRequiresApproval: boolean;
    requiresApproval: boolean;
    bareModel: string;
    maxTurns: number | undefined;
    allowedTools: string[] | undefined;
    mcpServers: Record<string, unknown>;
    credentials: unknown;
    claudeCompatibleProvider: ClaudeCompatibleProvider | undefined;
    abortController: AbortController;
  }): Promise<void> {
    const {
      provider,
      executeOptions,
      featureId,
      projectPath,
      workDir,
      branchName,
      previousContent,
      planningMode,
      planningModeRequiresApproval,
      requiresApproval,
      bareModel,
      maxTurns,
      allowedTools,
      mcpServers,
      credentials,
      claudeCompatibleProvider,
      abortController,
    } = params;

    logger.info(`Starting stream for feature ${featureId}...`);
    const stream = provider.executeQuery(executeOptions);
    logger.info(`Stream created, starting to iterate...`);

    // Initialize with previous content if this is a follow-up
    let responseText = previousContent
      ? `${previousContent}\n\n---\n\n## Follow-up Session\n\n`
      : '';
    let specDetected = false;

    // Output paths
    const featureDirForOutput = getFeatureDir(projectPath, featureId);
    const outputPath = path.join(featureDirForOutput, 'agent-output.md');
    const rawOutputPath = path.join(featureDirForOutput, 'raw-output.jsonl');

    // Raw output logging
    const enableRawOutput =
      process.env.AUTOMAKER_DEBUG_RAW_OUTPUT === 'true' ||
      process.env.AUTOMAKER_DEBUG_RAW_OUTPUT === '1';

    // Debounced file writing state
    let writeTimeout: ReturnType<typeof setTimeout> | null = null;
    const WRITE_DEBOUNCE_MS = 500;
    let rawOutputLines: string[] = [];
    let rawWriteTimeout: ReturnType<typeof setTimeout> | null = null;

    const appendRawEvent = (event: unknown): void => {
      if (!enableRawOutput) return;
      try {
        const timestamp = new Date().toISOString();
        const rawLine = JSON.stringify({ timestamp, event }, null, 4);
        rawOutputLines.push(rawLine);
        if (rawWriteTimeout) clearTimeout(rawWriteTimeout);
        rawWriteTimeout = setTimeout(async () => {
          try {
            await secureFs.mkdir(path.dirname(rawOutputPath), { recursive: true });
            await secureFs.appendFile(rawOutputPath, rawOutputLines.join('\n') + '\n');
            rawOutputLines = [];
          } catch (error) {
            logger.error(`Failed to write raw output for ${featureId}:`, error);
          }
        }, WRITE_DEBOUNCE_MS);
      } catch {
        // Ignore serialization errors
      }
    };

    const writeToFile = async (): Promise<void> => {
      try {
        await secureFs.mkdir(path.dirname(outputPath), { recursive: true });
        await secureFs.writeFile(outputPath, responseText);
      } catch (error) {
        logger.error(`Failed to write agent output for ${featureId}:`, error);
      }
    };

    const scheduleWrite = (): void => {
      if (writeTimeout) clearTimeout(writeTimeout);
      writeTimeout = setTimeout(() => {
        writeToFile();
      }, WRITE_DEBOUNCE_MS);
    };

    // Heartbeat logging
    const streamStartTime = Date.now();
    let receivedAnyStreamMessage = false;
    const STREAM_HEARTBEAT_MS = 15_000;
    const streamHeartbeat = setInterval(() => {
      if (receivedAnyStreamMessage) return;
      const elapsedSeconds = Math.round((Date.now() - streamStartTime) / 1000);
      logger.info(
        `Waiting for first model response for feature ${featureId} (${elapsedSeconds}s elapsed)...`
      );
    }, STREAM_HEARTBEAT_MS);

    try {
      streamLoop: for await (const msg of stream) {
        receivedAnyStreamMessage = true;
        appendRawEvent(msg);

        logger.info(`Stream message received:`, msg.type, msg.subtype || '');
        if (msg.type === 'assistant' && msg.message?.content) {
          for (const block of msg.message.content) {
            if (block.type === 'text') {
              const newText = block.text || '';
              if (!newText) continue;

              // Paragraph break logic
              if (responseText.length > 0 && newText.length > 0) {
                const lastChar = responseText.slice(-1);
                const endsWithSentence = /[.!?:]\s*$/.test(responseText);
                const endsWithNewline = /\n\s*$/.test(responseText);
                const startsNewParagraph = /^[\n#\-*>]/.test(newText);

                if (
                  !endsWithNewline &&
                  (endsWithSentence || startsNewParagraph) &&
                  !/[a-zA-Z0-9]/.test(lastChar)
                ) {
                  responseText += '\n\n';
                }
              }
              responseText += newText;

              // Check for authentication errors
              if (
                block.text &&
                (block.text.includes('Invalid API key') ||
                  block.text.includes('authentication_failed') ||
                  block.text.includes('Fix external API key'))
              ) {
                throw new Error(
                  'Authentication failed: Invalid or expired API key. ' +
                    "Please check your ANTHROPIC_API_KEY, or run 'claude login' to re-authenticate."
                );
              }

              scheduleWrite();

              // Check for [SPEC_GENERATED] marker in planning modes
              if (
                planningModeRequiresApproval &&
                !specDetected &&
                responseText.includes('[SPEC_GENERATED]')
              ) {
                specDetected = true;
                await this.handleSpecGenerated({
                  responseText,
                  featureId,
                  projectPath,
                  branchName,
                  planningMode,
                  requiresApproval,
                  provider,
                  bareModel,
                  maxTurns,
                  workDir,
                  allowedTools,
                  mcpServers,
                  credentials,
                  claudeCompatibleProvider,
                  abortController,
                  emitAutoModeEvent: this.emitAutoModeEvent,
                  onResponseTextAppend: (text: string) => {
                    responseText += text;
                  },
                });

                logger.info(`Implementation completed for feature ${featureId}`);
                break streamLoop;
              }

              // Emit progress for non-marker text
              if (!specDetected) {
                logger.info(
                  `Emitting progress event for ${featureId}, content length: ${block.text?.length || 0}`
                );
                this.emitAutoModeEvent('auto_mode_progress', {
                  featureId,
                  branchName,
                  content: block.text,
                });
              }
            } else if (block.type === 'tool_use') {
              this.emitAutoModeEvent('auto_mode_tool', {
                featureId,
                branchName,
                tool: block.name,
                input: block.input,
              });

              if (responseText.length > 0 && !responseText.endsWith('\n')) {
                responseText += '\n';
              }
              responseText += `\n🔧 Tool: ${block.name}\n`;
              if (block.input) {
                responseText += `Input: ${JSON.stringify(block.input, null, 2)}\n`;
              }
              scheduleWrite();
            }
          }
        } else if (msg.type === 'error') {
          throw new Error(msg.error || 'Unknown error');
        } else if (msg.type === 'result' && msg.subtype === 'success') {
          scheduleWrite();
        }
      }

      // Final write
      await writeToFile();

      // Flush remaining raw output
      if (enableRawOutput && rawOutputLines.length > 0) {
        try {
          await secureFs.mkdir(path.dirname(rawOutputPath), { recursive: true });
          await secureFs.appendFile(rawOutputPath, rawOutputLines.join('\n') + '\n');
        } catch (error) {
          logger.error(`Failed to write final raw output for ${featureId}:`, error);
        }
      }
    } finally {
      clearInterval(streamHeartbeat);
      if (writeTimeout) {
        clearTimeout(writeTimeout);
        writeTimeout = null;
      }
      if (rawWriteTimeout) {
        clearTimeout(rawWriteTimeout);
        rawWriteTimeout = null;
      }
    }
  }

  /**
   * Handle [SPEC_GENERATED] marker detection: plan approval loop and task execution.
   */
  private async handleSpecGenerated(params: {
    responseText: string;
    featureId: string;
    projectPath: string;
    branchName: string | null;
    planningMode: string;
    requiresApproval: boolean;
    provider: ReturnType<typeof ProviderFactory.getProviderForModel>;
    bareModel: string;
    maxTurns: number | undefined;
    workDir: string;
    allowedTools: string[] | undefined;
    mcpServers: Record<string, unknown>;
    credentials: unknown;
    claudeCompatibleProvider: ClaudeCompatibleProvider | undefined;
    abortController: AbortController;
    emitAutoModeEvent: EmitAutoModeEventFn;
    onResponseTextAppend: (text: string) => void;
  }): Promise<void> {
    const {
      responseText,
      featureId,
      projectPath,
      branchName,
      planningMode,
      requiresApproval,
      provider,
      bareModel,
      maxTurns,
      workDir,
      allowedTools,
      mcpServers,
      credentials,
      claudeCompatibleProvider,
      abortController,
      onResponseTextAppend,
    } = params;

    // Extract plan content
    const markerIndex = responseText.indexOf('[SPEC_GENERATED]');
    const planContent = responseText.substring(0, markerIndex).trim();

    let parsedTasks = parseTasksFromSpec(planContent);
    const tasksTotal = parsedTasks.length;

    logger.info(`Parsed ${tasksTotal} tasks from spec for feature ${featureId}`);
    if (parsedTasks.length > 0) {
      logger.info(`Tasks: ${parsedTasks.map((t) => t.id).join(', ')}`);
    }

    // Update planSpec
    await this.updateFeaturePlanSpec(projectPath, featureId, {
      status: 'generated',
      content: planContent,
      version: 1,
      generatedAt: new Date().toISOString(),
      reviewedByUser: false,
      tasks: parsedTasks,
      tasksTotal,
      tasksCompleted: 0,
    });

    let approvedPlanContent = planContent;
    let userFeedback: string | undefined;
    let currentPlanContent = planContent;
    let planVersion = 1;

    // Plan approval loop
    if (requiresApproval) {
      const result = await this.runPlanApprovalLoop({
        featureId,
        projectPath,
        branchName,
        planningMode,
        currentPlanContent,
        planVersion,
        provider,
        bareModel,
        maxTurns,
        workDir,
        allowedTools,
        mcpServers,
        credentials,
        claudeCompatibleProvider,
        abortController,
        parsedTasks,
        onResponseTextAppend,
      });
      approvedPlanContent = result.approvedPlanContent;
      userFeedback = result.userFeedback;
      parsedTasks = result.parsedTasks;
      planVersion = result.planVersion;
    } else {
      logger.info(
        `Spec generated for feature ${featureId}, auto-approving (requirePlanApproval=false)`
      );
      this.emitAutoModeEvent('plan_auto_approved', {
        featureId,
        projectPath,
        branchName,
        planContent,
        planningMode,
      });
    }

    // Update planSpec to approved
    await this.updateFeaturePlanSpec(projectPath, featureId, {
      status: 'approved',
      approvedAt: new Date().toISOString(),
      reviewedByUser: requiresApproval,
    });

    // Execute tasks or fallback to single-agent
    logger.info(`Making continuation call after plan approval for feature ${featureId}`);

    if (parsedTasks.length > 0) {
      await this.executeTasksMultiAgent({
        parsedTasks,
        featureId,
        projectPath,
        branchName,
        approvedPlanContent,
        userFeedback,
        provider,
        bareModel,
        maxTurns,
        workDir,
        allowedTools,
        mcpServers,
        credentials,
        claudeCompatibleProvider,
        abortController,
        onResponseTextAppend,
      });
    } else {
      await this.executeSingleAgentContinuation({
        featureId,
        branchName,
        approvedPlanContent,
        userFeedback,
        provider,
        bareModel,
        maxTurns,
        workDir,
        allowedTools,
        mcpServers,
        credentials,
        claudeCompatibleProvider,
        abortController,
        onResponseTextAppend,
      });
    }
  }

  /**
   * Plan revision loop: keeps regenerating plan until user approves.
   */
  private async runPlanApprovalLoop(params: {
    featureId: string;
    projectPath: string;
    branchName: string | null;
    planningMode: string;
    currentPlanContent: string;
    planVersion: number;
    provider: ReturnType<typeof ProviderFactory.getProviderForModel>;
    bareModel: string;
    maxTurns: number | undefined;
    workDir: string;
    allowedTools: string[] | undefined;
    mcpServers: Record<string, unknown>;
    credentials: unknown;
    claudeCompatibleProvider: ClaudeCompatibleProvider | undefined;
    abortController: AbortController;
    parsedTasks: ParsedTask[];
    onResponseTextAppend: (text: string) => void;
  }): Promise<{
    approvedPlanContent: string;
    userFeedback: string | undefined;
    parsedTasks: ParsedTask[];
    planVersion: number;
  }> {
    let {
      featureId,
      projectPath,
      branchName,
      planningMode,
      currentPlanContent,
      planVersion,
      provider,
      bareModel,
      maxTurns,
      workDir,
      allowedTools,
      mcpServers,
      credentials,
      claudeCompatibleProvider,
      abortController,
      parsedTasks,
      onResponseTextAppend,
    } = params;

    let approvedPlanContent = currentPlanContent;
    let userFeedback: string | undefined;
    let planApproved = false;

    while (!planApproved) {
      logger.info(`Spec v${planVersion} generated for feature ${featureId}, waiting for approval`);

      const approvalPromise = this.waitForPlanApproval(featureId, projectPath);

      this.emitAutoModeEvent('plan_approval_required', {
        featureId,
        projectPath,
        branchName,
        planContent: currentPlanContent,
        planningMode,
        planVersion,
      });

      try {
        const approvalResult = await approvalPromise;

        if (approvalResult.approved) {
          logger.info(`Plan v${planVersion} approved for feature ${featureId}`);
          planApproved = true;

          if (approvalResult.editedPlan) {
            approvedPlanContent = approvalResult.editedPlan;
            await this.updateFeaturePlanSpec(projectPath, featureId, {
              content: approvalResult.editedPlan,
            });
          } else {
            approvedPlanContent = currentPlanContent;
          }

          userFeedback = approvalResult.feedback;

          this.emitAutoModeEvent('plan_approved', {
            featureId,
            projectPath,
            branchName,
            hasEdits: !!approvalResult.editedPlan,
            planVersion,
          });
        } else {
          const hasFeedback = approvalResult.feedback && approvalResult.feedback.trim().length > 0;
          const hasEdits = approvalResult.editedPlan && approvalResult.editedPlan.trim().length > 0;

          if (!hasFeedback && !hasEdits) {
            logger.info(`Plan rejected without feedback for feature ${featureId}, cancelling`);
            throw new Error('Plan cancelled by user');
          }

          logger.info(
            `Plan v${planVersion} rejected with feedback for feature ${featureId}, regenerating...`
          );
          planVersion++;

          this.emitAutoModeEvent('plan_revision_requested', {
            featureId,
            projectPath,
            branchName,
            feedback: approvalResult.feedback,
            hasEdits: !!hasEdits,
            planVersion,
          });

          // Build revision prompt
          let revisionPrompt = `The user has requested revisions to the plan/specification.

## Previous Plan (v${planVersion - 1})
${hasEdits ? approvalResult.editedPlan : currentPlanContent}

## User Feedback
${approvalResult.feedback || 'Please revise the plan based on the edits above.'}

## Instructions
Please regenerate the specification incorporating the user's feedback.
Keep the same format with the \`\`\`tasks block for task definitions.
After generating the revised spec, output:
"[SPEC_GENERATED] Please review the revised specification above."
`;

          await this.updateFeaturePlanSpec(projectPath, featureId, {
            status: 'generating',
            version: planVersion,
          });

          // Make revision call
          const revisionStream = provider.executeQuery({
            prompt: revisionPrompt,
            model: bareModel,
            maxTurns: maxTurns || 100,
            cwd: workDir,
            allowedTools: allowedTools,
            abortController,
            mcpServers: Object.keys(mcpServers).length > 0 ? mcpServers : undefined,
            credentials,
            claudeCompatibleProvider,
          });

          let revisionText = '';
          for await (const msg of revisionStream) {
            if (msg.type === 'assistant' && msg.message?.content) {
              for (const block of msg.message.content) {
                if (block.type === 'text') {
                  revisionText += block.text || '';
                  this.emitAutoModeEvent('auto_mode_progress', {
                    featureId,
                    content: block.text,
                  });
                }
              }
            } else if (msg.type === 'error') {
              throw new Error(msg.error || 'Error during plan revision');
            } else if (msg.type === 'result' && msg.subtype === 'success') {
              revisionText += msg.result || '';
            }
          }

          // Extract new plan content
          const markerIndex = revisionText.indexOf('[SPEC_GENERATED]');
          if (markerIndex > 0) {
            currentPlanContent = revisionText.substring(0, markerIndex).trim();
          } else {
            currentPlanContent = revisionText.trim();
          }

          const revisedTasks = parseTasksFromSpec(currentPlanContent);
          logger.info(`Revised plan has ${revisedTasks.length} tasks`);

          await this.updateFeaturePlanSpec(projectPath, featureId, {
            status: 'generated',
            content: currentPlanContent,
            version: planVersion,
            tasks: revisedTasks,
            tasksTotal: revisedTasks.length,
            tasksCompleted: 0,
          });

          parsedTasks = revisedTasks;
          onResponseTextAppend(revisionText);
        }
      } catch (error) {
        if ((error as Error).message.includes('cancelled')) {
          throw error;
        }
        throw new Error(`Plan approval failed: ${(error as Error).message}`);
      }
    }

    return { approvedPlanContent, userFeedback, parsedTasks, planVersion };
  }

  /**
   * Execute tasks using multi-agent approach (one agent call per task).
   */
  private async executeTasksMultiAgent(params: {
    parsedTasks: ParsedTask[];
    featureId: string;
    projectPath: string;
    branchName: string | null;
    approvedPlanContent: string;
    userFeedback: string | undefined;
    provider: ReturnType<typeof ProviderFactory.getProviderForModel>;
    bareModel: string;
    maxTurns: number | undefined;
    workDir: string;
    allowedTools: string[] | undefined;
    mcpServers: Record<string, unknown>;
    credentials: unknown;
    claudeCompatibleProvider: ClaudeCompatibleProvider | undefined;
    abortController: AbortController;
    onResponseTextAppend: (text: string) => void;
  }): Promise<void> {
    const {
      parsedTasks,
      featureId,
      projectPath,
      branchName,
      approvedPlanContent,
      userFeedback,
      provider,
      bareModel,
      maxTurns,
      workDir,
      allowedTools,
      mcpServers,
      credentials,
      claudeCompatibleProvider,
      abortController,
      onResponseTextAppend,
    } = params;

    logger.info(
      `Starting multi-agent execution: ${parsedTasks.length} tasks for feature ${featureId}`
    );

    const taskPrompts = await getPromptCustomization(this.settingsService, '[AutoMode]');

    for (let taskIndex = 0; taskIndex < parsedTasks.length; taskIndex++) {
      const task = parsedTasks[taskIndex];

      if (abortController.signal.aborted) {
        throw new Error('Feature execution aborted');
      }

      logger.info(`Starting task ${task.id}: ${task.description}`);
      this.emitAutoModeEvent('auto_mode_task_started', {
        featureId,
        projectPath,
        branchName,
        taskId: task.id,
        taskDescription: task.description,
        taskIndex,
        tasksTotal: parsedTasks.length,
      });

      await this.updateFeaturePlanSpec(projectPath, featureId, {
        currentTaskId: task.id,
      });

      const taskPrompt = this.buildTaskPrompt(
        task,
        parsedTasks,
        taskIndex,
        approvedPlanContent,
        taskPrompts.taskExecution.taskPromptTemplate,
        userFeedback
      );

      const taskStream = provider.executeQuery({
        prompt: taskPrompt,
        model: bareModel,
        maxTurns: Math.min(maxTurns || 100, 50),
        cwd: workDir,
        allowedTools: allowedTools,
        abortController,
        mcpServers: Object.keys(mcpServers).length > 0 ? mcpServers : undefined,
        credentials,
        claudeCompatibleProvider,
      });

      let taskOutput = '';

      for await (const msg of taskStream) {
        if (msg.type === 'assistant' && msg.message?.content) {
          for (const block of msg.message.content) {
            if (block.type === 'text') {
              taskOutput += block.text || '';
              onResponseTextAppend(block.text || '');
              this.emitAutoModeEvent('auto_mode_progress', {
                featureId,
                branchName,
                content: block.text,
              });
            } else if (block.type === 'tool_use') {
              this.emitAutoModeEvent('auto_mode_tool', {
                featureId,
                branchName,
                tool: block.name,
                input: block.input,
              });
            }
          }
        } else if (msg.type === 'error') {
          throw new Error(msg.error || `Error during task ${task.id}`);
        } else if (msg.type === 'result' && msg.subtype === 'success') {
          taskOutput += msg.result || '';
          onResponseTextAppend(msg.result || '');
        }
      }

      logger.info(`Task ${task.id} completed for feature ${featureId}`);
      this.emitAutoModeEvent('auto_mode_task_complete', {
        featureId,
        projectPath,
        branchName,
        taskId: task.id,
        tasksCompleted: taskIndex + 1,
        tasksTotal: parsedTasks.length,
      });

      await this.updateFeaturePlanSpec(projectPath, featureId, {
        tasksCompleted: taskIndex + 1,
      });

      // Check for phase completion
      if (task.phase) {
        const nextTask = parsedTasks[taskIndex + 1];
        if (!nextTask || nextTask.phase !== task.phase) {
          const phaseMatch = task.phase.match(/Phase\s*(\d+)/i);
          if (phaseMatch) {
            this.emitAutoModeEvent('auto_mode_phase_complete', {
              featureId,
              projectPath,
              branchName,
              phaseNumber: parseInt(phaseMatch[1], 10),
            });
          }
        }
      }
    }

    logger.info(`All ${parsedTasks.length} tasks completed for feature ${featureId}`);
  }

  /**
   * Fallback single-agent continuation when no tasks are parsed from spec.
   */
  private async executeSingleAgentContinuation(params: {
    featureId: string;
    branchName: string | null;
    approvedPlanContent: string;
    userFeedback: string | undefined;
    provider: ReturnType<typeof ProviderFactory.getProviderForModel>;
    bareModel: string;
    maxTurns: number | undefined;
    workDir: string;
    allowedTools: string[] | undefined;
    mcpServers: Record<string, unknown>;
    credentials: unknown;
    claudeCompatibleProvider: ClaudeCompatibleProvider | undefined;
    abortController: AbortController;
    onResponseTextAppend: (text: string) => void;
  }): Promise<void> {
    const {
      featureId,
      branchName,
      approvedPlanContent,
      userFeedback,
      provider,
      bareModel,
      maxTurns,
      workDir,
      allowedTools,
      mcpServers,
      credentials,
      claudeCompatibleProvider,
      abortController,
      onResponseTextAppend,
    } = params;

    logger.info(`No parsed tasks, using single-agent execution for feature ${featureId}`);

    const taskPrompts = await getPromptCustomization(this.settingsService, '[AutoMode]');
    let continuationPrompt = taskPrompts.taskExecution.continuationAfterApprovalTemplate;
    continuationPrompt = continuationPrompt.replace(/\{\{userFeedback\}\}/g, userFeedback || '');
    continuationPrompt = continuationPrompt.replace(/\{\{approvedPlan\}\}/g, approvedPlanContent);

    const continuationStream = provider.executeQuery({
      prompt: continuationPrompt,
      model: bareModel,
      maxTurns: maxTurns,
      cwd: workDir,
      allowedTools: allowedTools,
      abortController,
      mcpServers: Object.keys(mcpServers).length > 0 ? mcpServers : undefined,
      credentials,
      claudeCompatibleProvider,
    });

    for await (const msg of continuationStream) {
      if (msg.type === 'assistant' && msg.message?.content) {
        for (const block of msg.message.content) {
          if (block.type === 'text') {
            onResponseTextAppend(block.text || '');
            this.emitAutoModeEvent('auto_mode_progress', {
              featureId,
              branchName,
              content: block.text,
            });
          } else if (block.type === 'tool_use') {
            this.emitAutoModeEvent('auto_mode_tool', {
              featureId,
              branchName,
              tool: block.name,
              input: block.input,
            });
          }
        }
      } else if (msg.type === 'error') {
        throw new Error(msg.error || 'Unknown error during implementation');
      } else if (msg.type === 'result' && msg.subtype === 'success') {
        onResponseTextAppend(msg.result || '');
      }
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
