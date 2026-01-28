import { Page, Locator } from '@playwright/test';
import { getByTestId } from '../core/elements';
import { waitForElement } from '../core/waiting';

/**
 * Wait for setup view to be visible
 */
export async function waitForSetupView(page: Page): Promise<Locator> {
  return waitForElement(page, 'setup-view', { timeout: 10000 });
}

/**
 * Click "Get Started" button on setup welcome step
 */
export async function clickSetupGetStarted(page: Page): Promise<void> {
  const button = await getByTestId(page, 'setup-start-button');
  await button.click();
}

/**
 * Click continue on Claude setup step
 */
export async function clickClaudeContinue(page: Page): Promise<void> {
  const button = await getByTestId(page, 'claude-next-button');
  await button.click();
}

/**
 * Click finish on setup complete step
 */
export async function clickSetupFinish(page: Page): Promise<void> {
  const button = await getByTestId(page, 'setup-finish-button');
  await button.click();
}

/**
 * Enter Anthropic API key in setup
 */
export async function enterAnthropicApiKey(page: Page, apiKey: string): Promise<void> {
  // Click "Use Anthropic API Key Instead" button
  const useApiKeyButton = await getByTestId(page, 'use-api-key-button');
  await useApiKeyButton.click();

  // Enter the API key
  const input = await getByTestId(page, 'anthropic-api-key-input');
  await input.fill(apiKey);

  // Click save button
  const saveButton = await getByTestId(page, 'save-anthropic-key-button');
  await saveButton.click();
}

/**
 * Enter OpenAI API key in setup
 */
export async function enterOpenAIApiKey(page: Page, apiKey: string): Promise<void> {
  // Click "Enter OpenAI API Key" button
  const useApiKeyButton = await getByTestId(page, 'use-openai-key-button');
  await useApiKeyButton.click();

  // Enter the API key
  const input = await getByTestId(page, 'openai-api-key-input');
  await input.fill(apiKey);

  // Click save button
  const saveButton = await getByTestId(page, 'save-openai-key-button');
  await saveButton.click();
}

// ============================================================================
// Provider Selection Step Utilities
// ============================================================================

/**
 * Wait for provider selection step dialog to be visible
 */
export async function waitForProviderSelectionStep(page: Page): Promise<Locator> {
  return waitForElement(page, 'provider-selection-step', { timeout: 10000 });
}

/**
 * Select a provider in the provider selection step
 * @param providerId One of: 'anthropic', 'glm', 'minimax', 'openrouter'
 */
export async function selectProvider(
  page: Page,
  providerId: 'anthropic' | 'glm' | 'minimax' | 'openrouter'
): Promise<void> {
  const providerCard = await getByTestId(page, `provider-card-${providerId}`);
  await providerCard.click();
}

/**
 * Enter API key in provider configuration step
 */
export async function enterProviderApiKey(page: Page, apiKey: string): Promise<void> {
  const input = await getByTestId(page, 'provider-api-key-input');
  await input.fill(apiKey);
}

/**
 * Click test connection button in provider configuration
 */
export async function clickProviderTestConnection(page: Page): Promise<void> {
  const button = await getByTestId(page, 'provider-test-connection-button');
  await button.click();
}

/**
 * Wait for provider test connection result
 * @param success Whether to wait for success or error result
 */
export async function waitForProviderTestResult(page: Page, success: boolean): Promise<Locator> {
  const testId = success ? 'provider-test-result-success' : 'provider-test-result-error';
  return waitForElement(page, testId, { timeout: 10000 });
}

/**
 * Click continue button in provider configuration step
 */
export async function clickProviderContinue(page: Page): Promise<void> {
  const button = await getByTestId(page, 'provider-continue-button');
  await button.click();
}

/**
 * Click back button in provider configuration step
 */
export async function clickProviderBack(page: Page): Promise<void> {
  const button = await getByTestId(page, 'provider-back-button');
  await button.click();
}

/**
 * Click skip button in provider selection step
 */
export async function clickProviderSkip(page: Page): Promise<void> {
  const button = await getByTestId(page, 'provider-skip-button');
  await button.click();
}

// ============================================================================
// Provider Switcher Utilities
// ============================================================================

/**
 * Click provider switcher dropdown trigger
 */
export async function clickProviderSwitcher(page: Page): Promise<void> {
  const trigger = await getByTestId(page, 'provider-switcher-trigger');
  await trigger.click();
}

/**
 * Select a provider from the provider switcher dropdown
 */
export async function selectProviderFromSwitcher(page: Page, providerId: string): Promise<void> {
  const item = await getByTestId(page, `provider-switcher-item-${providerId}`);
  await item.click();
}

/**
 * Click "Add Provider" in provider switcher dropdown
 */
export async function clickAddProviderFromSwitcher(page: Page): Promise<void> {
  const item = await getByTestId(page, 'provider-switcher-add-provider');
  await item.click();
}

/**
 * Click "Provider Settings" in provider switcher dropdown
 */
export async function clickProviderSettingsFromSwitcher(page: Page): Promise<void> {
  const item = await getByTestId(page, 'provider-switcher-settings');
  await item.click();
}

// ============================================================================
// Grouped Model Dropdown Utilities
// ============================================================================

/**
 * Click a provider group in the grouped model dropdown to expand/collapse it
 */
export async function toggleProviderGroup(page: Page, providerId: string): Promise<void> {
  const group = await getByTestId(page, `grouped-model-provider-${providerId}`);
  await group.click();
}

/**
 * Select a model from the grouped model dropdown
 */
export async function selectModelFromGroupedDropdown(page: Page, modelId: string): Promise<void> {
  const model = await getByTestId(page, `grouped-model-${modelId}`);
  await model.click();
}
