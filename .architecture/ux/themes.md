# Theme System

<!-- KFID ADOPTION: 2026-01-25 -->
<!-- Source: code-analysis (apps/ui/src/store/app-store.ts, styles/) -->
<!-- Status: generated -->

## Overview

Automaker provides **40+ professionally designed themes** covering dark, light, and special color schemes. All themes are built with Tailwind CSS 4 and support consistent typography, spacing, and component styling.

## Theme Categories

### System Theme

| Theme | Description |
|-------|-------------|
| `system` | Follows operating system preference (auto dark/light) |

### Dark Themes (Default)

| Theme | Description | Color Palette |
|-------|-------------|---------------|
| `dark` | Default dark theme | Neutral grays, blue accents |
| `retro` | Vintage terminal aesthetic | Amber/green CRT vibes |
| `dracula` | Popular purple-based dark theme | Purple, pink, cyan |
| `nord` | Arctic, north-bluish theme | Frost blues, aurora greens |
| `monokai` | Classic code editor theme | Purple, yellow, green |
| `tokyonight` | Night Tokyo cityscape | Deep blue, magenta, cyan |
| `solarized` | Precision colors for machines | Blue-gray, orange accents |
| `gruvbox` | Retro groove warm contrast | Warm browns, oranges |
| `catppuccin` | Soothing pastel theme | Soft purples, pinks |
| `onedark` | Atom's One Dark theme | Dark gray, vibrant accents |
| `synthwave` | 80s synthwave aesthetic | Neon pinks, cyans, purples |
| `red` | Red-dominant dark theme | Deep reds, crimson |
| `sunset` | Warm sunset colors | Oranges, reds, yellows |
| `gray` | Monochromatic gray theme | Various grays only |
| `forest` | Nature-inspired greens | Deep greens, earth tones |
| `ocean` | Deep sea blues | Blue-greens, teals |
| `ember` | Warm ember glow | Orange-reds, warm tones |
| `ayu-dark` | Modern dark with contrast | Charcoal, vibrant accents |
| `ayu-mirage` | Mid-tone dark theme | Navy blues, soft accents |
| `matcha` | Green tea inspired | Muted greens, cream |

### Light Themes

| Theme | Description | Color Palette |
|-------|-------------|---------------|
| `light` | Default light theme | Clean whites, gray text |
| `cream` | Warm cream background | Soft yellows, browns |
| `solarizedlight` | Light variant of Solarized | Beige, orange accents |
| `github` | GitHub's light theme | White, blue accents |
| `paper` | Paper-like texture feel | Off-white, subtle grays |
| `rose` | Soft rose tones | Light pinks, rose |
| `mint` | Fresh mint colors | Light greens, mint |
| `lavender` | Gentle lavender hues | Light purples, lavender |
| `sand` | Desert sand aesthetic | Beige, tan, browns |
| `sky` | Clear sky blues | Light blues, white |
| `peach` | Soft peach tones | Light oranges, peach |
| `snow` | Pure white, minimal | Whites, light grays |
| `sepia` | Vintage sepia photo | Browns, aged yellows |
| `gruvboxlight` | Light variant of Gruvbox | Cream, warm accents |
| `nordlight` | Light variant of Nord | Whites, cool blues |
| `blossom` | Cherry blossom pinks | Light pinks, whites |
| `ayu-light` | Clean light with contrast | White, vibrant accents |
| `onelight` | Atom's One Light theme | White, soft accents |
| `bluloco` | Blue-focused light theme | Blues, whites |
| `feather` | Airy, feather-light | Ultra-light grays |

## Theme Configuration

### Changing Theme

**Via Settings UI**:
1. Navigate to Settings (`S`)
2. Select "Appearance" tab
3. Choose theme from dropdown
4. Changes apply immediately (no restart)

**Via Theme Picker**:
- Quick theme switcher in sidebar (optional)
- Preview themes before applying

### Persistence

**Storage**: Themes saved in global settings
**Location**: `{DATA_DIR}/settings.json`
**Sync**: Automatically synced across devices (if using cloud storage)

### Default Theme

**First Launch**: `dark` theme
**System Theme**: If `system` selected, follows OS preference:
- Dark mode enabled → Use dark theme
- Light mode enabled → Use light theme

## Theme Components

### What Themes Customize

**UI Elements**:
- Background colors
- Text colors (primary, secondary, muted)
- Accent colors (links, buttons, badges)
- Border colors
- Shadow effects
- Focus indicators

**Code/Terminal**:
- Syntax highlighting
- Terminal background/foreground
- ANSI color palette

**Board**:
- Column backgrounds
- Card backgrounds
- Drag-and-drop indicators

**Modals & Dialogs**:
- Overlay backgrounds
- Dialog backgrounds
- Button styles

### Theme Anatomy

Each theme defines:

```css
--background: ...;           /* Main background */
--foreground: ...;           /* Main text color */
--primary: ...;              /* Primary accent */
--secondary: ...;            /* Secondary accent */
--accent: ...;               /* Highlight color */
--muted: ...;                /* Muted text */
--border: ...;               /* Border color */
--card: ...;                 /* Card background */
--popover: ...;              /* Popover background */
--destructive: ...;          /* Error/danger color */
--success: ...;              /* Success color */
--warning: ...;              /* Warning color */
--info: ...;                 /* Info color */
```

## Font Configuration

### UI Font (Sans-Serif)

**Purpose**: Main UI text, buttons, labels

**Available Fonts**:
- Inter (default)
- Lato
- Open Sans
- Roboto
- Montserrat
- Poppins
- Raleway
- Work Sans
- Source Sans 3
- System Default

### Mono Font (Code/Terminal)

**Purpose**: Code editor, terminal, feature descriptions

**Available Fonts**:
- JetBrains Mono (default)
- Fira Code (ligatures)
- Source Code Pro
- IBM Plex Mono
- Inconsolata
- Cascadia Code
- Iosevka
- System Monospace

### Font Configuration

**Via Settings**:
1. Settings → Appearance
2. Select UI Font / Mono Font
3. Choose font size (10-24px)
4. Changes apply immediately

## Custom Themes

### Creating Custom Themes

**Not yet supported via UI**

Custom themes require:
1. Define CSS variables in `apps/ui/src/styles/themes/custom.css`
2. Register theme in `app-store.ts`
3. Rebuild application

**Planned Feature**: Custom theme creator UI

## Accessibility

### High Contrast Themes

**Recommended for Vision Impairment**:
- `dark` with increased contrast
- `light` with increased contrast
- Custom contrast adjustments (planned)

### Color Blind Friendly

**Most Compatible**:
- `gray` - Monochromatic, no color reliance
- `nord` - Distinct hues
- `solarized` - Designed for precision

**Avoid if Color Blind**:
- `red` - Red-dominant
- `forest` - Green-dominant
- Themes with red/green as primary differentiators

### WCAG Compliance

**Contrast Ratios**:
- Text: Minimum 4.5:1 (WCAG AA)
- Large Text: Minimum 3:1
- UI Components: Minimum 3:1

Most themes meet WCAG AA standards. High contrast variants meet AAA.

## Theme Recommendations

### By Use Case

| Use Case | Recommended Themes |
|----------|-------------------|
| **Long Sessions** | `nord`, `gruvbox`, `ayu-dark` (low eye strain) |
| **Bright Environment** | Light themes: `github`, `paper`, `snow` |
| **Dark Environment** | Dark themes: `dark`, `tokyonight`, `onedark` |
| **Coding Focus** | `monokai`, `dracula`, `onedark` (syntax clarity) |
| **Terminal Work** | `retro`, `solarized`, `tokyonight` (terminal-optimized) |
| **Accessibility** | `gray`, `nord`, `solarizedlight` (color-blind safe) |
| **Aesthetics** | `synthwave`, `sunset`, `blossom` (visual appeal) |

### By Time of Day

**Morning** (6 AM - 12 PM):
- `light`, `paper`, `sky`, `mint`

**Afternoon** (12 PM - 6 PM):
- `cream`, `sand`, `sepia`, `nordlight`

**Evening** (6 PM - 12 AM):
- `dark`, `tokyonight`, `nord`, `gruvbox`

**Night** (12 AM - 6 AM):
- `ayu-mirage`, `nord`, `gruvbox`, `ember` (warm tones reduce blue light)

## Board Background Customization

**Separate from Theme**: Board can have custom background

**Options**:
- Solid color
- Gradient
- Image upload
- Opacity control

**Configuration**:
1. Settings → Appearance → Board Background
2. Choose background type
3. Adjust opacity (0-100%)
4. Preview in real-time

## Performance

**Theme Switching**:
- Instant (CSS variable swap)
- No page reload required
- Smooth transitions

**Impact**:
- Minimal performance impact
- CSS variables preloaded
- No runtime computation

## Related Documentation

- [Views Overview](views-overview.md) - UI views using themes
- [Accessibility](accessibility.md) - Accessibility features
- [Settings API](../integration/api-contracts/settings-api.md) - Theme persistence

## Sources

- apps/ui/src/store/app-store.ts (ThemeMode type)
- apps/ui/src/styles/themes/
- apps/ui/src/config/ui-font-options.ts
