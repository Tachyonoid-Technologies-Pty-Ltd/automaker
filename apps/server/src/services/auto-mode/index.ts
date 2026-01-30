export { ExecutionStateService } from './execution-state-service.js';
export type { ExecutionState } from './execution-state-service.js';
export { DEFAULT_EXECUTION_STATE } from './execution-state-service.js';
export { LearningExtractionService } from './learning-extraction-service.js';
export { FeatureDataService } from './feature-data-service.js';
export type { PlanSpec } from './feature-data-service.js';
export { PromptBuilderService } from './prompt-builder-service.js';
export {
  FailureTrackerService,
  CONSECUTIVE_FAILURE_THRESHOLD,
  FAILURE_WINDOW_MS,
} from './failure-tracker-service.js';
export { RunningFeaturesRegistry } from './running-features-registry.js';
export type { RunningFeature } from './running-features-registry.js';
export { AutoLoopService, getWorktreeAutoLoopKey } from './auto-loop-service.js';
export type {
  AutoModeConfig,
  ProjectAutoLoopState,
  ExecuteFeatureFn,
  LoadPendingFeaturesFn,
} from './auto-loop-service.js';
export { PipelineExecutionService } from './pipeline-execution-service.js';
export type {
  PipelineStatusInfo,
  RunAgentFn,
  UpdateFeatureStatusFn,
  EmitAutoModeEventFn,
} from './pipeline-execution-service.js';
export { AgentRunnerService, parseTasksFromSpec } from './agent-runner-service.js';
export type {
  ParsedTask,
  PendingApproval,
  RunAgentOptions,
  EmitAutoModeEventFn as AgentEmitAutoModeEventFn,
  UpdateFeaturePlanSpecFn,
} from './agent-runner-service.js';
export { FeatureExecutionService } from './feature-execution-service.js';
export type { FeatureExecutionDeps } from './feature-execution-service.js';
