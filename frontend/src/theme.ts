import { createTheme, alpha } from '@mui/material/styles';

// --- Color Palette: "Crimson Ember" ---
const colors = {
    primary: {
        main: '#6366f1', // Indigo-500
        light: '#818cf8', // Indigo-400
        dark: '#4338ca',  // Indigo-700
        contrastText: '#ffffff',
    },
    secondary: {
        main: '#06b6d4', // Cyan-500
        light: '#22d3ee', // Cyan-400
        dark: '#0891b2',  // Cyan-600
        contrastText: '#ffffff',
    },
    background: {
        default: '#0f172a', // Slate-900 (Deep background)
        paper: '#1e293b',   // Slate-800
        subtle: '#020617',  // Slate-950
    },
    text: {
        primary: '#f8fafc', // Slate-50
        secondary: '#94a3b8', // Slate-400
    },
    success: { main: '#22c55e' },
    info: { main: '#3b82f6' },
    warning: { main: '#f97316' }, // Orange
    error: { main: '#ef4444' },   // Red
};

export const theme = createTheme({
    palette: {
        mode: 'dark',
        primary: colors.primary,
        secondary: colors.secondary,
        background: colors.background,
        text: colors.text,
        error: colors.error,
        warning: colors.warning,
        info: colors.info,
        success: colors.success,
    },
    typography: {
        fontFamily: '"Outfit", "Inter", "Roboto", sans-serif',
        h1: { fontWeight: 800, letterSpacing: '-0.025em' },
        h2: { fontWeight: 700, letterSpacing: '-0.025em' },
        h3: { fontWeight: 700, letterSpacing: '-0.025em' },
        h4: { fontWeight: 600, letterSpacing: '-0.01em' },
        h5: { fontWeight: 600 },
        h6: { fontWeight: 600 },
        button: { fontWeight: 600, letterSpacing: '0.025em' },
    },
    shape: {
        borderRadius: 12,
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    scrollbarColor: '#334155 #0f172a',
                    '&::-webkit-scrollbar, & *::-webkit-scrollbar': {
                        width: '8px',
                        height: '8px',
                    },
                    '&::-webkit-scrollbar-thumb, & *::-webkit-scrollbar-thumb': {
                        borderRadius: 8,
                        backgroundColor: '#334155',
                        minHeight: 24,
                    },
                    '&::-webkit-scrollbar-track, & *::-webkit-scrollbar-track': {
                        backgroundColor: 'transparent',
                    },
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 8,
                    textTransform: 'none',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                },
                containedPrimary: {
                    background: `linear-gradient(135deg, ${colors.primary.main} 0%, ${colors.primary.dark} 100%)`,
                    boxShadow: `0 4px 12px ${alpha(colors.primary.main, 0.4)}`,
                    '&:hover': {
                        background: `linear-gradient(135deg, ${colors.primary.light} 0%, ${colors.primary.main} 100%)`,
                        boxShadow: `0 8px 16px ${alpha(colors.primary.main, 0.5)}`,
                        transform: 'translateY(-1px)',
                    },
                },
                containedSecondary: {
                    background: `linear-gradient(135deg, ${colors.secondary.main} 0%, ${colors.secondary.dark} 100%)`,
                    boxShadow: `0 4px 12px ${alpha(colors.secondary.main, 0.4)}`,
                    '&:hover': {
                        background: `linear-gradient(135deg, ${colors.secondary.light} 0%, ${colors.secondary.main} 100%)`,
                        boxShadow: `0 8px 16px ${alpha(colors.secondary.main, 0.5)}`,
                        transform: 'translateY(-1px)',
                    },
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none',
                    backgroundColor: alpha(colors.background.paper, 0.6),
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out, border-color 0.2s',
                    '&:hover': {
                        borderColor: alpha(colors.primary.main, 0.3),
                        boxShadow: `0 12px 24px -10px ${alpha('#000000', 0.5)}`,
                    },
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none',
                },
            },
        },
        MuiTextField: {
            styleOverrides: {
                root: {
                    '& .MuiOutlinedInput-root': {
                        transition: 'all 0.2s',
                        '& fieldset': {
                            borderColor: alpha(colors.text.primary, 0.2),
                        },
                        '&:hover fieldset': {
                            borderColor: alpha(colors.primary.main, 0.5),
                        },
                        '&.Mui-focused': {
                            boxShadow: `0 0 0 4px ${alpha(colors.primary.main, 0.15)}`,
                            '& fieldset': {
                                borderWidth: '1px',
                            },
                        },
                    },
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    fontWeight: 500,
                    border: '1px solid transparent',
                },
                filled: {
                    '&.MuiChip-colorPrimary': {
                        background: alpha(colors.primary.main, 0.15),
                        color: colors.primary.light,
                        border: `1px solid ${alpha(colors.primary.main, 0.2)}`,
                    },
                    '&.MuiChip-colorSuccess': {
                        background: alpha(colors.success.main, 0.15),
                        color: '#4ade80',
                        border: `1px solid ${alpha(colors.success.main, 0.2)}`,
                    },
                    '&.MuiChip-colorWarning': {
                        background: alpha(colors.warning.main, 0.15),
                        color: '#fbbf24',
                        border: `1px solid ${alpha(colors.warning.main, 0.2)}`,
                    },
                },
            },
        },
    },
});
