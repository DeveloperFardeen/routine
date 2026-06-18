// Theme tokens + the preset palettes users can choose from.

export interface Theme {
  dark: boolean;
  bg: string; // app background
  surface: string; // cards
  surfaceAlt: string; // subtle raised / inputs
  border: string;
  text: string;
  textMuted: string;
  accent: string; // user-chosen accent
  onAccent: string; // text on accent
  danger: string;
}

function build(dark: boolean, accent: string): Theme {
  return dark
    ? {
        dark: true,
        bg: '#0f1115',
        surface: '#1a1d24',
        surfaceAlt: '#242832',
        border: '#2c313c',
        text: '#f2f4f8',
        textMuted: '#8b93a3',
        accent,
        onAccent: '#ffffff',
        danger: '#ef4444',
      }
    : {
        dark: false,
        bg: '#f5f6f8',
        surface: '#ffffff',
        surfaceAlt: '#eef0f4',
        border: '#e3e6ec',
        text: '#15171c',
        textMuted: '#6b7280',
        accent,
        onAccent: '#ffffff',
        danger: '#dc2626',
      };
}

export function makeTheme(dark: boolean, accent: string): Theme {
  return build(dark, accent);
}

// Accent presets shown in Settings.
export const ACCENT_PRESETS = [
  '#6366f1', // indigo
  '#3b82f6', // blue
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#f59e0b', // amber
  '#f97316', // orange
  '#ef4444', // red
  '#ec4899', // pink
  '#8b5cf6', // violet
  '#14b8a6', // teal
];

// Color choices for activities.
export const ACTIVITY_COLORS = [
  '#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#22c55e',
  '#84cc16', '#eab308', '#f59e0b', '#f97316', '#ef4444',
  '#ec4899', '#d946ef', '#8b5cf6', '#14b8a6', '#64748b',
];

// Ionicons glyphs offered when creating/editing an activity.
export const ACTIVITY_ICONS = [
  'briefcase', 'book', 'barbell', 'code-slash', 'brush',
  'musical-notes', 'walk', 'bicycle', 'cafe', 'restaurant',
  'bed', 'game-controller', 'desktop', 'school', 'language',
  'heart', 'leaf', 'cart', 'call', 'mail',
  'pencil', 'camera', 'film', 'headset', 'home',
  'people', 'medkit', 'wallet', 'time', 'star',
];
