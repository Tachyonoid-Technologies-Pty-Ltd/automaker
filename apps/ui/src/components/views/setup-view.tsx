import { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createLogger } from '@automaker/utils/logger';
import { useSetupStore } from '@/store/setup-store';
import { useAppStore } from '@/store/app-store';
import { StepIndicator } from './setup-view/components';
import {
  WelcomeStep,
  ThemeStep,
  CompleteStep,
  ProvidersSetupStep,
  GitHubSetupStep,
} from './setup-view/steps';
import { ProviderSelectionStep } from '@/components/setup-wizard/provider-selection-step';
import { useNavigate } from '@tanstack/react-router';
import type { ClaudeCompatibleProvider } from '@automaker/types';

const logger = createLogger('SetupView');

// Main Setup View
export function SetupView() {
  const { currentStep, setCurrentStep, completeSetup } = useSetupStore();
  const { addClaudeCompatibleProvider } = useAppStore();
  const navigate = useNavigate();

  // Simplified steps: welcome, theme, provider-selection, providers (combined), github, complete
  const steps = [
    'welcome',
    'theme',
    'provider-selection',
    'providers',
    'github',
    'complete',
  ] as const;
  type StepName = (typeof steps)[number];

  const getStepName = (): StepName => {
    // Map old step names to new consolidated steps
    if (currentStep === 'welcome') return 'welcome';
    if (currentStep === 'theme') return 'theme';
    if (currentStep === 'provider-selection') return 'provider-selection';
    if (
      currentStep === 'claude_detect' ||
      currentStep === 'claude_auth' ||
      currentStep === 'cursor' ||
      currentStep === 'codex' ||
      currentStep === 'opencode' ||
      currentStep === 'providers'
    ) {
      return 'providers';
    }
    if (currentStep === 'github') return 'github';
    return 'complete';
  };

  const currentIndex = steps.indexOf(getStepName());

  const handleNext = (from: string) => {
    logger.debug('[Setup Flow] handleNext called from:', from, 'currentStep:', currentStep);
    switch (from) {
      case 'welcome':
        logger.debug('[Setup Flow] Moving to theme step');
        setCurrentStep('theme');
        break;
      case 'theme':
        logger.debug('[Setup Flow] Moving to provider-selection step');
        setCurrentStep('provider-selection');
        break;
      case 'provider-selection':
        logger.debug('[Setup Flow] Moving to providers step');
        setCurrentStep('providers');
        break;
      case 'providers':
        logger.debug('[Setup Flow] Moving to github step');
        setCurrentStep('github');
        break;
      case 'github':
        logger.debug('[Setup Flow] Moving to complete step');
        setCurrentStep('complete');
        break;
    }
  };

  const handleBack = (from: string) => {
    logger.debug('[Setup Flow] handleBack called from:', from);
    switch (from) {
      case 'theme':
        setCurrentStep('welcome');
        break;
      case 'provider-selection':
        setCurrentStep('theme');
        break;
      case 'providers':
        setCurrentStep('provider-selection');
        break;
      case 'github':
        // If a provider was configured, go back to provider-selection
        // Otherwise go back to the old providers step
        if (providerConfigured) {
          setCurrentStep('provider-selection');
        } else {
          setCurrentStep('providers');
        }
        break;
    }
  };

  const handleSkipGithub = () => {
    logger.debug('[Setup Flow] Skipping GitHub setup');
    setCurrentStep('complete');
  };

  const handleFinish = () => {
    logger.debug('[Setup Flow] handleFinish called - completing setup');
    completeSetup();
    logger.debug('[Setup Flow] Setup completed, redirecting to dashboard');
    navigate({ to: '/dashboard' });
  };

  // Provider selection handlers
  const [showProviderSelection, setShowProviderSelection] = useState(false);
  const [providerConfigured, setProviderConfigured] = useState(false);

  // Auto-open provider selection when step is reached
  useEffect(() => {
    if (currentStep === 'provider-selection') {
      setShowProviderSelection(true);
    } else {
      setShowProviderSelection(false);
    }
  }, [currentStep]);

  const handleProviderSelectionNext = (provider: ClaudeCompatibleProvider) => {
    logger.debug('[Setup Flow] Provider selected:', provider.name);
    addClaudeCompatibleProvider(provider);
    setProviderConfigured(true);
    setShowProviderSelection(false);
    // Skip the old providers setup step since we configured a provider
    logger.debug('[Setup Flow] Skipping providers step, going to github');
    setCurrentStep('github');
  };

  const handleProviderSelectionBack = () => {
    logger.debug('[Setup Flow] Provider selection back');
    setShowProviderSelection(false);
    handleBack('provider-selection');
  };

  const handleProviderSelectionSkip = () => {
    logger.debug('[Setup Flow] Provider selection skipped - will show old providers step');
    setProviderConfigured(false);
    setShowProviderSelection(false);
    // Go to the old providers setup step
    setCurrentStep('providers');
  };

  return (
    <div className="h-full flex flex-col content-bg" data-testid="setup-view">
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-glass backdrop-blur-md titlebar-drag-region">
        <div className="px-8 py-4">
          <div className="flex items-center gap-3 titlebar-no-drag">
            <img src="/logo.png" alt="Automaker" className="w-8 h-8" />
            <span className="text-lg font-semibold text-foreground">Automaker Setup</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto min-h-0 flex items-center justify-center">
        <div className="w-full max-w-2xl mx-auto px-8">
          <div className="mb-8">
            <StepIndicator currentStep={currentIndex} totalSteps={steps.length} />
          </div>

          <div>
            {currentStep === 'welcome' && <WelcomeStep onNext={() => handleNext('welcome')} />}

            {currentStep === 'theme' && (
              <ThemeStep onNext={() => handleNext('theme')} onBack={() => handleBack('theme')} />
            )}

            {currentStep === 'provider-selection' && (
              <div className="space-y-6">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-semibold text-foreground mb-2">
                    Choose Your AI Provider
                  </h2>
                  <p className="text-muted-foreground">
                    Select a provider to configure for Automaker
                  </p>
                </div>

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between gap-4">
                  <Button
                    variant="ghost"
                    onClick={() => handleBack('provider-selection')}
                    className="gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </Button>
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      onClick={handleProviderSelectionSkip}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Skip for now
                    </Button>
                    <Button onClick={() => setShowProviderSelection(true)}>
                      Open Provider Selection
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {(currentStep === 'providers' ||
              currentStep === 'claude_detect' ||
              currentStep === 'claude_auth' ||
              currentStep === 'cursor' ||
              currentStep === 'codex' ||
              currentStep === 'opencode') && (
              <ProvidersSetupStep
                onNext={() => handleNext('providers')}
                onBack={() => handleBack('providers')}
              />
            )}

            {currentStep === 'github' && (
              <GitHubSetupStep
                onNext={() => handleNext('github')}
                onBack={() => handleBack('github')}
                onSkip={handleSkipGithub}
              />
            )}

            {currentStep === 'complete' && <CompleteStep onFinish={handleFinish} />}
          </div>
        </div>
      </div>

      {/* Provider Selection Dialog - rendered outside main flow */}
      <ProviderSelectionStep
        open={showProviderSelection}
        onOpenChange={setShowProviderSelection}
        onNext={handleProviderSelectionNext}
        onBack={handleProviderSelectionBack}
        onSkip={handleProviderSelectionSkip}
      />
    </div>
  );
}
