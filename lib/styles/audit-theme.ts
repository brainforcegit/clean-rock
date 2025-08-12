// Audit UI Theme Configuration
// Clean, professional color palette using gray/black/blue tones

export const auditTheme = {
  colors: {
    // Primary blue shades
    primary: {
      50: '#EFF6FF',   // Lightest blue for backgrounds
      100: '#DBEAFE',  // Light blue for hover states
      200: '#BFDBFE',  // Soft blue for borders
      500: '#3B82F6',  // Main blue for primary actions
      600: '#2563EB',  // Darker blue for hover
      700: '#1D4ED8',  // Dark blue for active states
    },
    // Neutral grays
    neutral: {
      50: '#FAFAFA',   // Off-white backgrounds
      100: '#F5F5F5',  // Light gray backgrounds
      200: '#E5E5E5',  // Borders and dividers
      300: '#D4D4D4',  // Disabled states
      400: '#A3A3A3',  // Muted text
      500: '#737373',  // Secondary text
      600: '#525252',  // Primary text
      700: '#404040',  // Headings
      800: '#262626',  // Dark text
      900: '#171717',  // Black text
    },
    // Status colors (minimal, muted versions)
    status: {
      success: '#059669',   // Muted green
      warning: '#D97706',   // Muted amber
      error: '#DC2626',     // Muted red
      info: '#2563EB',      // Blue (same as primary)
    },
    // Background colors
    background: {
      primary: '#FFFFFF',
      secondary: '#FAFAFA',
      tertiary: '#F5F5F5',
      accent: '#EFF6FF',    // Light blue accent
    },
  },
  // Consistent spacing
  spacing: {
    xs: '0.5rem',   // 8px
    sm: '0.75rem',  // 12px
    md: '1rem',     // 16px
    lg: '1.5rem',   // 24px
    xl: '2rem',     // 32px
  },
  // Typography
  typography: {
    // Headings
    h1: 'text-2xl font-semibold text-neutral-900',
    h2: 'text-xl font-semibold text-neutral-800',
    h3: 'text-lg font-medium text-neutral-800',
    h4: 'text-base font-medium text-neutral-700',
    // Body text
    body: 'text-sm text-neutral-600',
    bodySmall: 'text-xs text-neutral-500',
    // Labels
    label: 'text-sm font-medium text-neutral-700',
    caption: 'text-xs text-neutral-500',
  },
  // Component styles
  components: {
    card: 'bg-white border border-neutral-200 rounded-lg shadow-sm',
    cardHover: 'hover:shadow-md transition-shadow duration-200',
    button: {
      primary: 'bg-primary-500 text-white hover:bg-primary-600 px-4 py-2 rounded-md font-medium text-sm transition-colors',
      secondary: 'bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-50 px-4 py-2 rounded-md font-medium text-sm transition-colors',
      ghost: 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 px-3 py-2 rounded-md text-sm transition-colors',
    },
    badge: {
      default: 'bg-neutral-100 text-neutral-700 px-2 py-1 rounded text-xs font-medium',
      primary: 'bg-primary-50 text-primary-700 px-2 py-1 rounded text-xs font-medium',
      success: 'bg-green-50 text-green-700 px-2 py-1 rounded text-xs font-medium',
      warning: 'bg-amber-50 text-amber-700 px-2 py-1 rounded text-xs font-medium',
      error: 'bg-red-50 text-red-700 px-2 py-1 rounded text-xs font-medium',
    },
    input: 'bg-white border border-neutral-200 rounded-md px-3 py-2 text-sm text-neutral-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
    section: 'bg-white rounded-lg border border-neutral-200 p-4',
  },
  // Print-specific styles
  print: {
    hideOnPrint: 'print:hidden',
    showOnPrint: 'hidden print:block',
    pageBreak: 'print:break-inside-avoid',
    noBorder: 'print:border-0',
    noShadow: 'print:shadow-none',
    fullWidth: 'print:w-full',
    compactSpacing: 'print:p-2',
  },
};

// Utility function to get status color based on severity
export const getStatusColor = (severity: 'high' | 'medium' | 'low' | 'success') => {
  switch (severity) {
    case 'high':
      return auditTheme.colors.status.error;
    case 'medium':
      return auditTheme.colors.status.warning;
    case 'low':
      return auditTheme.colors.primary[500];
    case 'success':
      return auditTheme.colors.status.success;
    default:
      return auditTheme.colors.neutral[500];
  }
};

// Utility function to get status background color
export const getStatusBgColor = (severity: 'high' | 'medium' | 'low' | 'success') => {
  switch (severity) {
    case 'high':
      return 'bg-red-50';
    case 'medium':
      return 'bg-amber-50';
    case 'low':
      return 'bg-primary-50';
    case 'success':
      return 'bg-green-50';
    default:
      return 'bg-neutral-50';
  }
};