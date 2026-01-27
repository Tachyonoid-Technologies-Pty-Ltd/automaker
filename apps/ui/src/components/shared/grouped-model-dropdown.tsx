import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { AnthropicIcon, GlmIcon, MiniMaxIcon, OpenRouterIcon } from '@/components/ui/provider-icon';
import type { ClaudeCompatibleProvider, ClaudeModelAlias } from '@automaker/types';

// Tier display configuration
const TIER_CONFIG: Record<ClaudeModelAlias, { label: string; colorClass: string; badge: string }> =
  {
    haiku: {
      label: 'Haiku',
      colorClass: 'bg-sky-500/20 text-sky-600 dark:text-sky-400 border-sky-500/30',
      badge: 'Speed',
    },
    sonnet: {
      label: 'Sonnet',
      colorClass: 'bg-violet-500/20 text-violet-600 dark:text-violet-400 border-violet-500/30',
      badge: 'Balanced',
    },
    opus: {
      label: 'Opus',
      colorClass: 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30',
      badge: 'Premium',
    },
  };

// Provider type to icon mapping
function getProviderIconComponent(providerType: string) {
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
}

// Provider type color classes
const PROVIDER_COLOR_CLASSES: Record<string, string> = {
  anthropic: 'bg-brand-500/20 text-brand-500',
  glm: 'bg-emerald-500/20 text-emerald-500',
  minimax: 'bg-purple-500/20 text-purple-500',
  openrouter: 'bg-amber-500/20 text-amber-500',
  custom: 'bg-zinc-500/20 text-zinc-400',
};

interface GroupedModelDropdownProps {
  selectedModel: string;
  onModelSelect: (modelId: string) => void;
  providers: ClaudeCompatibleProvider[];
  testIdPrefix?: string;
}

export function GroupedModelDropdown({
  selectedModel,
  onModelSelect,
  providers,
  testIdPrefix = 'grouped-model',
}: GroupedModelDropdownProps) {
  // State for collapsible provider groups
  const [collapsedProviders, setCollapsedProviders] = useState<Set<string>>(new Set());

  const toggleProviderCollapse = (providerId: string) => {
    setCollapsedProviders((prev) => {
      const next = new Set(prev);
      if (next.has(providerId)) {
        next.delete(providerId);
      } else {
        next.add(providerId);
      }
      return next;
    });
  };

  // Filter enabled providers and group their models
  const enabledProviders = providers.filter((p) => p.enabled !== false);
  const providersWithModels = enabledProviders.filter((p) => p.models && p.models.length > 0);

  if (providersWithModels.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground border border-dashed border-border/50 rounded-lg">
        <p className="text-sm">No provider models available</p>
        <p className="text-xs mt-1">Add providers in Settings</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {providersWithModels.map((provider) => {
        const isCollapsed = collapsedProviders.has(provider.id);
        const ProviderIcon = getProviderIconComponent(provider.providerType);
        const providerColorClass =
          PROVIDER_COLOR_CLASSES[provider.providerType] || PROVIDER_COLOR_CLASSES.custom;

        // Group models by tier for display
        const modelsByTier: Record<ClaudeModelAlias, typeof provider.models> = {
          haiku: [],
          sonnet: [],
          opus: [],
        };

        (provider.models || []).forEach((model) => {
          if (model.mapsToClaudeModel && modelsByTier[model.mapsToClaudeModel]) {
            modelsByTier[model.mapsToClaudeModel].push(model);
          } else {
            // Models without tier mapping go to sonnet by default
            modelsByTier.sonnet.push(model);
          }
        });

        // Flatten models in tier order: Haiku -> Sonnet -> Opus
        const orderedModels: Array<{ model: (typeof provider.models)[0]; tier: ClaudeModelAlias }> =
          [];
        (['haiku', 'sonnet', 'opus'] as ClaudeModelAlias[]).forEach((tier) => {
          modelsByTier[tier].forEach((model) => {
            orderedModels.push({ model, tier });
          });
        });

        // Add any models without tier mapping at the end
        (provider.models || [])
          .filter((m) => !m.mapsToClaudeModel)
          .forEach((model) => {
            orderedModels.push({ model, tier: 'sonnet' });
          });

        return (
          <div key={provider.id} className="space-y-3">
            {/* Provider Group Header */}
            <button
              type="button"
              onClick={() => toggleProviderCollapse(provider.id)}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-border/50 bg-card/50 hover:bg-card/70 transition-colors"
              data-testid={`${testIdPrefix}-provider-${provider.id}`}
            >
              <div className="flex items-center gap-3">
                {/* Provider Icon */}
                <div
                  className={cn(
                    'flex items-center justify-center w-8 h-8 rounded-lg shrink-0',
                    providerColorClass
                  )}
                >
                  <ProviderIcon className="w-4 h-4" />
                </div>

                {/* Provider Name */}
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{provider.name}</span>
                    <Badge variant="outline" className={cn('text-xs', providerColorClass)}>
                      {provider.models?.length || 0}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Collapse Toggle */}
              <div className={cn('transition-transform', isCollapsed ? 'rotate-0' : 'rotate-90')}>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </button>

            {/* Models Grid (Collapsible) */}
            {!isCollapsed && (
              <div className="pl-4 space-y-2">
                {orderedModels.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-2">
                    No models configured for this provider
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {orderedModels.map(({ model, tier }) => {
                      const isSelected = selectedModel === model.id;
                      const tierConfig = TIER_CONFIG[tier];

                      return (
                        <button
                          key={`${model.id}-${tier}`}
                          type="button"
                          onClick={() => onModelSelect(model.id)}
                          title={model.displayName || model.id}
                          className={cn(
                            'group relative px-3 py-2 rounded-md border text-sm font-medium transition-colors',
                            'flex items-center gap-2 min-w-[140px]',
                            isSelected
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-background hover:bg-accent border-border'
                          )}
                          data-testid={`${testIdPrefix}-${model.id}`}
                        >
                          {/* Model Name */}
                          <span className="truncate">{model.displayName || model.id}</span>

                          {/* Tier Badge */}
                          {tierConfig && (
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-xs shrink-0',
                                tierConfig.colorClass,
                                isSelected
                                  ? 'border-primary-foreground/50 text-primary-foreground'
                                  : ''
                              )}
                            >
                              {tierConfig.label}
                            </Badge>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Enhanced model selector that integrates grouped provider models with existing model selector
 */
interface EnhancedModelSelectorProps {
  selectedModel: string;
  onModelSelect: (modelId: string) => void;
  claudeProviders: ClaudeCompatibleProvider[];
  testIdPrefix?: string;
}

export function EnhancedModelSelector({
  selectedModel,
  onModelSelect,
  claudeProviders,
  testIdPrefix = 'enhanced-model',
}: EnhancedModelSelectorProps) {
  const [showGroupedView, setShowGroupedView] = useState(true);

  // Check if any Claude-compatible providers are configured
  const hasProviderModels = claudeProviders.some(
    (p) => p.enabled !== false && p.models && p.models.length > 0
  );

  return (
    <div className="space-y-4">
      {/* View Toggle (if providers exist) */}
      {hasProviderModels && (
        <div className="flex items-center justify-between">
          <Label>AI Model Selection</Label>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Group by Provider</span>
            <button
              type="button"
              onClick={() => setShowGroupedView(!showGroupedView)}
              className={cn(
                'relative w-11 h-6 rounded-full transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                'focus-visible:ring-offset-2',
                showGroupedView ? 'bg-primary' : 'bg-input'
              )}
            >
              <span
                className={cn(
                  'inline-block w-5 h-5 rounded-full bg-background shadow transition-transform',
                  'translate-x-0.5',
                  showGroupedView ? 'translate-x-5' : 'translate-x-0.5'
                )}
              />
            </button>
          </div>
        </div>
      )}

      {/* Grouped Provider View */}
      {showGroupedView && hasProviderModels ? (
        <GroupedModelDropdown
          selectedModel={selectedModel}
          onModelSelect={onModelSelect}
          providers={claudeProviders}
          testIdPrefix={testIdPrefix}
        />
      ) : (
        <div className="text-sm text-muted-foreground p-3 border border-dashed border-border/50 rounded-lg text-center">
          {hasProviderModels
            ? 'Switch to grouped view to see provider models'
            : 'No provider models configured. Add providers in Settings.'}
        </div>
      )}
    </div>
  );
}
