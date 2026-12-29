import { Platform } from 'react-native';

export const colors = {
  // Page backgrounds
  bg:          '#f8f9fb',   // cool off-white — not green-tinted
  surface:     '#ffffff',

  // Text
  ink:         '#0f172a',   // slate-900 — sharp, not muddy
  muted:       '#64748b',   // slate-500

  // Borders / dividers
  line:        '#e2e8f0',   // slate-200

  // Brand — deep emerald
  brand:       '#166534',   // green-800
  brandDark:   '#14532d',   // green-900
  brandSoft:   '#dcfce7',   // green-100

  // Accent — kept from KAI logo
  accent:      '#c8362b',

  // Sidebar — rich slate-navy (not dark-green)
  sidebar:     '#0f172a',   // slate-900
  sidebarInk:  '#94a3b8',   // slate-400
  sidebarActive:'#1e293b',  // slate-800

  // Status
  warn:        '#92400e',
  warnSoft:    '#fef3c7',
  bad:         '#b91c1c',
  badSoft:     '#fee2e2',
  good:        '#15803d',   // green-700
  white:       '#ffffff',
};

export const font = Platform.select({
  web: '"Inter","Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif',
  default: undefined,
});

export const radius = { sm: 6, md: 10, lg: 14 };

// Breakpoints
export const BP = { sm: 480, md: 768, lg: 920, xl: 1180 };

export const shadow = Platform.select({
  web: { boxShadow: '0 1px 3px rgba(15,23,42,0.08), 0 4px 16px rgba(15,23,42,0.06)' },
  default: { elevation: 2 },
});
