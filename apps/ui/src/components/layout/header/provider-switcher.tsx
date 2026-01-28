import { useState } from 'react';
import { Settings2, ChevronDown, Check, Plus, Settings } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { AnthropicIcon, GlmIcon, MiniMaxIcon, OpenRouterIcon } from '@/components/ui/provider-icon';
import { useNavigate } from '@tanstack/react-router';
import type { ClaudeCompatibleProvider, ClaudeModelAlias } from '@automaker/types';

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

// Claude model labels for display
const CLAUDE_MODEL_LABELS: Record<ClaudeModelAlias, string> = {
  haiku: 'Haiku',
  sonnet: 'Sonnet',
  opus: 'Opus',
};

interface ProviderSwitcherProps {
  providers: ClaudeCompatibleProvider[];
  currentProviderId: string | null;
  onProviderChange: (providerId: string) => void;
  onOpenSettings: () => void;
  onAddProvider: () => void;
  compact?: boolean;
}

export function ProviderSwitcher({
  providers,
  currentProviderId,
  onProviderChange,
  onOpenSettings,
  onAddProvider,
  compact = false,
}: ProviderSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Filter enabled providers
  const enabledProviders = providers.filter((p) => p.enabled !== false);

  // Get current provider
  const currentProvider = enabledProviders.find((p) => p.id === currentProviderId);

  // If no provider is set, use the first enabled one
  const activeProvider = currentProvider || enabledProviders[0];

  const handleProviderSelect = (providerId: string) => {
    onProviderChange(providerId);
    setIsOpen(false);
  };

  const ProviderIcon = activeProvider
    ? getProviderIconComponent(activeProvider.providerType)
    : AnthropicIcon;

  // If no providers configured, don't show the switcher
  if (enabledProviders.length === 0) {
    return null;
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn('gap-2 hover:bg-accent', compact && 'px-2')}
          data-testid="provider-switcher-trigger"
        >
          <ProviderIcon className="w-4 h-4" />
          {!compact && (
            <span className="text-sm font-medium">{activeProvider?.name || 'Select Provider'}</span>
          )}
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {/* Current AI Provider Label */}
        <div className="px-2 py-1.5">
          <p className="text-xs font-medium text-muted-foreground">Current AI Provider</p>
        </div>

        {/* Provider List */}
        {enabledProviders.map((provider) => {
          const ProviderIconComponent = getProviderIconComponent(provider.providerType);
          const isActive = provider.id === activeProvider?.id;
          const providerColorClass =
            PROVIDER_COLOR_CLASSES[provider.providerType] || PROVIDER_COLOR_CLASSES.custom;

          return (
            <DropdownMenuItem
              key={provider.id}
              onClick={() => handleProviderSelect(provider.id)}
              className={cn('flex items-center gap-3 cursor-pointer', isActive && 'bg-accent')}
              data-testid={`provider-switcher-item-${provider.id}`}
            >
              <div
                className={cn(
                  'flex items-center justify-center w-6 h-6 rounded shrink-0',
                  providerColorClass
                )}
              >
                <ProviderIconComponent className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground truncate">{provider.name}</div>
                <div className="text-xs text-muted-foreground">
                  {provider.models?.length || 0} model(s)
                </div>
              </div>
              {isActive && <Check className="w-4 h-4 text-primary shrink-0" />}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        {/* Add Provider Action */}
        <DropdownMenuItem
          onClick={() => {
            onAddProvider();
            setIsOpen(false);
          }}
          className="cursor-pointer"
          data-testid="provider-switcher-add-provider"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Provider
        </DropdownMenuItem>

        {/* Provider Settings Action */}
        <DropdownMenuItem
          onClick={() => {
            onOpenSettings();
            setIsOpen(false);
          }}
          className="cursor-pointer"
          data-testid="provider-switcher-settings"
        >
          <Settings2 className="w-4 h-4 mr-2" />
          Provider Settings
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
