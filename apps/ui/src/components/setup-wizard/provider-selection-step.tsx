import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Eye, EyeOff, ExternalLink, Check, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnthropicIcon, GlmIcon, MiniMaxIcon, OpenRouterIcon } from '@/components/ui/provider-icon';
import type {
  ClaudeCompatibleProvider,
  ClaudeCompatibleProviderType,
  ApiKeySource,
} from '@automaker/types';
import { CLAUDE_PROVIDER_TEMPLATES } from '@automaker/types';

// Generate unique ID for providers
function generateProviderId(): string {
  return `provider-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

// Provider templates displayed in setup wizard
const SETUP_PROVIDER_TEMPLATES = [
  {
    id: 'anthropic',
    name: 'Anthropic',
    providerType: 'anthropic' as ClaudeCompatibleProviderType,
    description: 'Official Anthropic API',
    benefit: 'Recommended',
    baseUrl: 'https://api.anthropic.com',
    apiKeyUrl: 'https://console.anthropic.com/settings/keys',
    colorClass: 'bg-brand-500/20 text-brand-500 border-brand-500/20',
    models: [
      { id: 'claude-haiku-4-5-20251101', displayName: 'Claude Haiku 4.5', tier: 'haiku' },
      { id: 'claude-sonnet-4-5-20250929', displayName: 'Claude Sonnet 4.5', tier: 'sonnet' },
      { id: 'claude-opus-4-5-20251101', displayName: 'Claude Opus 4.5', tier: 'opus' },
    ],
  },
  {
    id: 'glm',
    name: 'z.ai GLM',
    providerType: 'glm' as ClaudeCompatibleProviderType,
    description: 'Cost-effective alternative',
    benefit: 'Save up to 80%',
    baseUrl: 'https://api.z.ai/api/anthropic',
    apiKeyUrl: 'https://platform.z.ai/',
    colorClass: 'bg-emerald-500/20 text-emerald-500 border-emerald-500/20',
    models: [
      { id: 'glm-4.5-air', displayName: 'GLM 4.5 Air', tier: 'haiku' },
      { id: 'glm-4.7', displayName: 'GLM 4.7', tier: 'sonnet' },
      { id: 'glm-4.7', displayName: 'GLM 4.7', tier: 'opus' },
    ],
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    providerType: 'minimax' as ClaudeCompatibleProviderType,
    description: 'China region optimized',
    benefit: 'Low latency in Asia',
    baseUrl: 'https://api.minimax.chat/v1',
    apiKeyUrl: 'https://www.minimaxi.com/user-center/basic-information/interface-key',
    colorClass: 'bg-purple-500/20 text-purple-500 border-purple-500/20',
    models: [{ id: 'MiniMax-M2.1', displayName: 'MiniMax M2.1', tier: 'sonnet' }],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    providerType: 'openrouter' as ClaudeCompatibleProviderType,
    description: 'Access to 300+ models',
    benefit: 'Maximum flexibility',
    baseUrl: 'https://openrouter.ai/api/v1',
    apiKeyUrl: 'https://openrouter.ai/keys',
    colorClass: 'bg-amber-500/20 text-amber-500 border-amber-500/20',
    models: [],
  },
];

interface ProviderSelectionStepProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNext: (provider: ClaudeCompatibleProvider) => void;
  onBack: () => void;
  onSkip: () => void;
}

export function ProviderSelectionStep({
  open,
  onOpenChange,
  onNext,
  onBack,
  onSkip,
}: ProviderSelectionStepProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message?: string } | null>(null);
  const [currentStep, setCurrentStep] = useState<'selection' | 'configuration'>('selection');

  const selectedTemplate = SETUP_PROVIDER_TEMPLATES.find((t) => t.id === selectedTemplateId);

  const isFormValid = selectedTemplate && apiKey.length > 0;

  const handleProviderSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    setCurrentStep('configuration');
    setTestResult(null);
  };

  const handleBack = () => {
    if (currentStep === 'configuration') {
      setCurrentStep('selection');
      setSelectedTemplateId(null);
      setApiKey('');
      setTestResult(null);
    } else {
      onBack();
    }
  };

  const handleTestConnection = async () => {
    if (!selectedTemplate || !apiKey) return;

    setIsTesting(true);
    setTestResult(null);

    // Simulate test connection - in real implementation, call backend API
    setTimeout(() => {
      // Mock success for now
      setTestResult({
        success: true,
        message: `Connected! Found ${selectedTemplate.models.length} available model(s).`,
      });
      setIsTesting(false);
    }, 1500);
  };

  const handleContinue = () => {
    if (!selectedTemplate || !apiKey) return;

    const provider: ClaudeCompatibleProvider = {
      id: generateProviderId(),
      name: selectedTemplate.name,
      providerType: selectedTemplate.providerType,
      enabled: true,
      baseUrl: selectedTemplate.baseUrl,
      apiKeySource: 'inline' as ApiKeySource,
      apiKey,
      useAuthToken:
        selectedTemplate.providerType === 'glm' || selectedTemplate.providerType === 'minimax',
      disableNonessentialTraffic:
        selectedTemplate.providerType === 'glm' || selectedTemplate.providerType === 'minimax',
      models: selectedTemplate.models.map((m) => ({
        id: m.id,
        displayName: m.displayName,
        mapsToClaudeModel: m.tier,
      })),
    };

    onNext(provider);
  };

  const getProviderIcon = (providerType: ClaudeCompatibleProviderType) => {
    switch (providerType) {
      case 'anthropic':
        return AnthropicIcon;
      case 'glm':
        return GlmIcon;
      case 'minimax':
        return MiniMaxIcon;
      case 'openrouter':
        return OpenRouterIcon;
      default:
        return AnthropicIcon;
    }
  };

  const ProviderIcon = selectedTemplate
    ? getProviderIcon(selectedTemplate.providerType)
    : AnthropicIcon;

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        // Only allow closing through explicit buttons, not backdrop click or Escape
        if (!open) return;
        onOpenChange(open);
      }}
    >
      <DialogContent
        className="max-w-3xl max-h-[90vh] overflow-y-auto bg-popover/95 backdrop-blur-xl"
        showCloseButton={false}
        data-testid="provider-selection-step"
      >
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {currentStep === 'selection'
              ? 'Choose Your AI Provider'
              : `Configure ${selectedTemplate?.name}`}
          </DialogTitle>
          <DialogDescription>
            {currentStep === 'selection'
              ? 'Select a provider to use with Automaker. You can add more providers later in Settings.'
              : `Enter your API key to configure ${selectedTemplate?.name}.`}
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Provider Selection */}
        {currentStep === 'selection' && (
          <div className="space-y-6 py-6">
            {/* Provider Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SETUP_PROVIDER_TEMPLATES.map((template) => {
                const TemplateIcon = getProviderIcon(template.providerType);
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleProviderSelect(template.id)}
                    data-testid={`provider-card-${template.id}`}
                    className={cn(
                      'relative p-6 rounded-xl border text-left transition-all',
                      'hover:border-border hover:bg-accent/50',
                      'group',
                      selectedTemplateId === template.id
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                        : 'border-border'
                    )}
                  >
                    {/* Selection Indicator */}
                    {selectedTemplateId === template.id && (
                      <div className="absolute top-4 right-4 flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground">
                        <Check className="w-4 h-4" />
                      </div>
                    )}

                    {/* Provider Icon */}
                    <div
                      className={cn(
                        'flex items-center justify-center w-12 h-12 rounded-lg mb-4',
                        template.colorClass
                      )}
                    >
                      <TemplateIcon className="w-6 h-6" />
                    </div>

                    {/* Provider Name */}
                    <h3 className="text-lg font-semibold text-foreground mb-1">{template.name}</h3>

                    {/* Description */}
                    <p className="text-sm text-muted-foreground mb-3">{template.description}</p>

                    {/* Benefit Badge */}
                    <Badge variant="secondary" className={cn('text-xs', template.colorClass)}>
                      {template.benefit}
                    </Badge>
                  </button>
                );
              })}
            </div>

            {/* Info Box */}
            <div className="rounded-xl bg-muted/30 border border-border/50 p-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Tip:</strong> You can always add more providers
                or change your provider later in Settings.
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Configuration */}
        {currentStep === 'configuration' && selectedTemplate && (
          <div className="space-y-6 py-6">
            {/* Provider Branding Header */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/30 border border-border/50">
              <div
                className={cn(
                  'flex items-center justify-center w-12 h-12 rounded-lg',
                  selectedTemplate.colorClass
                )}
              >
                <ProviderIcon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold text-foreground">{selectedTemplate.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
              </div>
              <Badge
                variant="secondary"
                className={cn('text-xs shrink-0', selectedTemplate.colorClass)}
              >
                {selectedTemplate.benefit}
              </Badge>
            </div>

            {/* API Endpoint (Read-only for template providers) */}
            <div className="space-y-2">
              <Label>API Endpoint</Label>
              <Input
                value={selectedTemplate.baseUrl}
                readOnly
                className="bg-muted/50 text-muted-foreground cursor-not-allowed"
              />
            </div>

            {/* API Key Input */}
            <div className="space-y-2">
              <Label htmlFor="setup-api-key">API Key</Label>
              <div className="relative">
                <Input
                  id="setup-api-key"
                  data-testid="provider-api-key-input"
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key"
                  className="pr-24"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && isFormValid && !isTesting) {
                      handleTestConnection();
                    }
                  }}
                />
                <div className="absolute right-0 top-0 h-full flex items-center gap-1 px-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-full w-8 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              {/* Get API Key Link */}
              {selectedTemplate.apiKeyUrl && (
                <a
                  href={selectedTemplate.apiKeyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-brand-500 hover:text-brand-400"
                >
                  Get API Key from {selectedTemplate.name} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Model Mappings Display */}
            {selectedTemplate.models.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Model Mappings (Pre-configured)</Label>
                  <Badge variant="outline" className="text-xs">
                    {selectedTemplate.models.length} tier(s)
                  </Badge>
                </div>
                <div className="rounded-lg bg-muted/30 border border-border/50 p-3 space-y-1">
                  {selectedTemplate.models.map((model, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{model.tier}</span>
                      <span className="font-medium text-foreground">{model.displayName}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  These models will be available throughout Automaker.
                </p>
              </div>
            )}

            {/* Test Connection */}
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestConnection}
                disabled={!apiKey || isTesting}
                className="w-full"
                data-testid="provider-test-connection-button"
              >
                {isTesting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Testing connection...
                  </>
                ) : (
                  <>
                    {testResult?.success ? (
                      <>
                        <Check className="w-4 h-4 mr-2 text-green-600 dark:text-green-400" />
                        Connected!
                      </>
                    ) : (
                      'Test Connection'
                    )}
                  </>
                )}
              </Button>

              {/* Test Result Message */}
              {testResult && (
                <div
                  data-testid={`provider-test-result-${testResult.success ? 'success' : 'error'}`}
                  className={cn(
                    'flex items-start gap-2 p-3 rounded-lg text-sm',
                    testResult.success
                      ? 'bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400'
                      : 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
                  )}
                >
                  {testResult.success ? (
                    <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <X className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          {/* Back Button */}
          {currentStep === 'configuration' && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleBack}
              data-testid="provider-back-button"
            >
              Back
            </Button>
          )}

          {/* Skip Button (only on selection step) */}
          {currentStep === 'selection' && (
            <Button
              type="button"
              variant="ghost"
              onClick={onSkip}
              className="text-muted-foreground hover:text-foreground"
              data-testid="provider-skip-button"
            >
              Skip for now
            </Button>
          )}

          {/* Continue Button */}
          {currentStep === 'configuration' && (
            <Button
              type="button"
              onClick={handleContinue}
              disabled={!isFormValid || isTesting}
              data-testid="provider-continue-button"
            >
              Continue
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
