import { createTheme } from '@mui/material/styles';
import { BRAND_TOKENS } from './tokens';

export const muiTheme = createTheme({
  palette: {
    primary: {
      main: BRAND_TOKENS.colors.primary,
      dark: BRAND_TOKENS.colors.primaryDark,
      light: BRAND_TOKENS.colors.secondary,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: BRAND_TOKENS.colors.secondary,
      contrastText: '#FFFFFF',
    },
    background: {
      default: BRAND_TOKENS.colors.background,
      paper: BRAND_TOKENS.colors.background,
    },
    text: {
      primary: BRAND_TOKENS.colors.textPrimary,
      secondary: BRAND_TOKENS.colors.textSecondary,
    },
    divider: BRAND_TOKENS.colors.border,
    error: {
      main: BRAND_TOKENS.colors.danger,
    },
    warning: {
      main: BRAND_TOKENS.colors.warning,
    },
    success: {
      main: BRAND_TOKENS.colors.success,
    },
    info: {
      main: BRAND_TOKENS.colors.info,
    },
  },
  typography: {
    fontFamily: BRAND_TOKENS.fontFamily,
    button: {
      textTransform: 'none',
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: BRAND_TOKENS.radii.control,
  },
  components: {
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderColor: BRAND_TOKENS.colors.border,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: BRAND_TOKENS.radii.card,
          border: `1px solid ${BRAND_TOKENS.colors.border}`,
          boxShadow: '0 8px 28px rgba(85, 0, 0, 0.08)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderColor: BRAND_TOKENS.colors.border,
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          backgroundColor: BRAND_TOKENS.colors.primary,
          height: 3,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          minHeight: 44,
          '&.Mui-selected': {
            color: BRAND_TOKENS.colors.primary,
            fontWeight: 600,
          },
        },
      },
    },
  },
});
