/**
 * PromptBuilderService - Constructs agent prompts from feature data and context.
 *
 * Extracted from AutoModeService (ARCH-001, Step 4).
 * Handles building feature implementation prompts and planning prompt prefixes.
 */

import type { Feature } from '@automaker/types';
import { getPromptCustomization } from '../../lib/settings-helpers.js';
import type { SettingsService } from '../settings-service.js';
import { FeatureDataService } from './feature-data-service.js';

export class PromptBuilderService {
  private settingsService: SettingsService | null;
  private featureDataService: FeatureDataService;

  constructor(settingsService: SettingsService | null, featureDataService: FeatureDataService) {
    this.settingsService = settingsService;
    this.featureDataService = featureDataService;
  }

  /**
   * Get the planning prompt prefix based on feature's planning mode.
   */
  async getPlanningPromptPrefix(feature: Feature): Promise<string> {
    const mode = feature.planningMode || 'skip';

    if (mode === 'skip') {
      return '';
    }

    const prompts = await getPromptCustomization(this.settingsService, '[AutoMode]');
    const planningPrompts: Record<string, string> = {
      lite: prompts.autoMode.planningLite,
      lite_with_approval: prompts.autoMode.planningLiteWithApproval,
      spec: prompts.autoMode.planningSpec,
      full: prompts.autoMode.planningFull,
    };

    let promptKey: string = mode;
    if (mode === 'lite' && feature.requirePlanApproval === true) {
      promptKey = 'lite_with_approval';
    }

    const planningPrompt = planningPrompts[promptKey];
    if (!planningPrompt) {
      return '';
    }

    return planningPrompt + '\n\n---\n\n## Feature Request\n\n';
  }

  /**
   * Build the feature implementation prompt.
   */
  buildFeaturePrompt(
    feature: Feature,
    taskExecutionPrompts: {
      implementationInstructions: string;
      playwrightVerificationInstructions: string;
    }
  ): string {
    const title = this.featureDataService.extractTitleFromDescription(feature.description);

    let prompt = `## Feature Implementation Task

**Feature ID:** ${feature.id}
**Title:** ${title}
**Description:** ${feature.description}
`;

    if (feature.spec) {
      prompt += `
**Specification:**
${feature.spec}
`;
    }

    if (feature.imagePaths && feature.imagePaths.length > 0) {
      const imagesList = feature.imagePaths
        .map((img, idx) => {
          const path = typeof img === 'string' ? img : img.path;
          const filename =
            typeof img === 'string' ? path.split('/').pop() : img.filename || path.split('/').pop();
          const mimeType = typeof img === 'string' ? 'image/*' : img.mimeType || 'image/*';
          return `   ${idx + 1}. ${filename} (${mimeType})\n      Path: ${path}`;
        })
        .join('\n');

      prompt += `
**📎 Context Images Attached:**
The user has attached ${feature.imagePaths.length} image(s) for context. These images are provided both visually (in the initial message) and as files you can read:

${imagesList}

You can use the Read tool to view these images at any time during implementation. Review them carefully before implementing.
`;
    }

    if (feature.skipTests) {
      prompt += `\n${taskExecutionPrompts.implementationInstructions}`;
    } else {
      prompt += `\n${taskExecutionPrompts.implementationInstructions}\n\n${taskExecutionPrompts.playwrightVerificationInstructions}`;
    }

    return prompt;
  }
}
