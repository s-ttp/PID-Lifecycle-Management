import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    Grid,
    Divider,
    Alert,
    CircularProgress,
    useTheme,
    alpha,
    InputAdornment,
    IconButton
} from '@mui/material';
import {
    Visibility,
    VisibilityOff,
    Email as EmailIcon,
    Lock as LockIcon,
    RocketLaunch as RocketIcon
} from '@mui/icons-material';
import { useAuth } from '../AuthContext';
import { ROLE_NAMES, Role } from '../types';

const DEMO_ROLES: Role[] = ['initiator', 'pm', 'dept_manager', 'hr', 'finance', 'epmo', 'qmc'];

export default function Login() {
    const { login, demoLogin } = useAuth();
    const navigate = useNavigate();
    const theme = useTheme();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [demoLoading, setDemoLoading] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
            navigate('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const handleDemoLogin = async (role: Role) => {
        setError('');
        setDemoLoading(role);
        try {
            await demoLogin(role);
            navigate('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Demo login failed');
        } finally {
            setDemoLoading(null);
        }
    };

    const GlassInput = (props: any) => (
        <TextField
            {...props}
            size="medium"
            sx={{
                '& .MuiOutlinedInput-root': {
                    bgcolor: alpha(theme.palette.background.paper, 0.4),
                    borderRadius: 2,
                    transition: 'all 0.2s',
                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.1)' },
                    '&:hover fieldset': { borderColor: alpha(theme.palette.primary.main, 0.5) },
                    '&.Mui-focused': {
                        bgcolor: alpha(theme.palette.background.paper, 0.8),
                        boxShadow: `0 4px 12px ${alpha(theme.palette.primary.main, 0.2)}`,
                        '& fieldset': { borderColor: theme.palette.primary.main }
                    }
                }
            }}
        />
    );

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
                background: `linear-gradient(135deg, ${theme.palette.background.default} 0%, #020617 100%)`,
                p: 2,
            }}
        >
            {/* Animated Background Elements */}
            <Box sx={{
                position: 'absolute',
                top: '-20%',
                left: '-10%',
                width: '60%',
                height: '60%',
                background: `radial-gradient(circle, ${alpha(theme.palette.primary.main, 0.15)} 0%, transparent 70%)`,
                borderRadius: '50%',
                animation: 'pulse-glow 15s infinite alternate'
            }} />
            <Box sx={{
                position: 'absolute',
                bottom: '-20%',
                right: '-10%',
                width: '60%',
                height: '60%',
                background: `radial-gradient(circle, ${alpha(theme.palette.secondary.main, 0.1)} 0%, transparent 70%)`,
                borderRadius: '50%',
                animation: 'pulse-glow 10s infinite alternate-reverse'
            }} />

            <Card
                className="animate-in"
                sx={{
                    maxWidth: 480,
                    width: '100%',
                    background: alpha(theme.palette.background.paper, 0.6),
                    backdropFilter: 'blur(40px)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
                    position: 'relative',
                    zIndex: 1,
                    borderRadius: 4
                }}
            >
                <CardContent sx={{ p: 5 }}>
                    {/* Logo */}
                    <Box sx={{ textAlign: 'center', mb: 5 }}>
                        <Box
                            sx={{
                                width: 72,
                                height: 72,
                                borderRadius: 3,
                                background: `linear-gradient(135deg, ${theme.palette.primary.light} 0%, ${theme.palette.primary.main} 100%)`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                mx: 'auto',
                                mb: 3,
                                boxShadow: `0 12px 24px ${alpha(theme.palette.primary.main, 0.4)}`,
                                transform: 'rotate(-5deg)',
                                transition: 'transform 0.3s',
                                '&:hover': { transform: 'rotate(0deg) scale(1.05)' }
                            }}
                        >
                            <RocketIcon sx={{ fontSize: 40, color: 'white' }} />
                        </Box>
                        <Typography variant="h4" fontWeight={800} gutterBottom sx={{
                            background: `linear-gradient(135deg, ${theme.palette.primary.light} 0%, ${theme.palette.secondary.light} 100%)`,
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            mb: 1
                        }}>
                            PID Manager
                        </Typography>
                        <Typography variant="body1" color="text.secondary">
                            Project Initiation Document Lifecycle
                        </Typography>
                    </Box>

                    {error && (
                        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} className="animate-in">
                            {error}
                        </Alert>
                    )}

                    {/* Login form */}
                    <Box component="form" onSubmit={handleLogin} sx={{ mb: 4 }}>
                        <GlassInput
                            fullWidth
                            placeholder="Email Address"
                            type="email"
                            value={email}
                            onChange={(e: any) => setEmail(e.target.value)}
                            sx={{ mb: 2 }}
                            InputProps={{
                                startAdornment: <InputAdornment position="start"><EmailIcon color="action" /></InputAdornment>,
                            }}
                        />
                        <GlassInput
                            fullWidth
                            placeholder="Password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e: any) => setPassword(e.target.value)}
                            sx={{ mb: 3 }}
                            InputProps={{
                                startAdornment: <InputAdornment position="start"><LockIcon color="action" /></InputAdornment>,
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                                            {showPassword ? <VisibilityOff /> : <Visibility />}
                                        </IconButton>
                                    </InputAdornment>
                                )
                            }}
                        />
                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            size="large"
                            disabled={loading}
                            sx={{
                                py: 1.8,
                                fontSize: '1.05rem',
                                borderRadius: 2,
                                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                                boxShadow: `0 8px 16px ${alpha(theme.palette.primary.main, 0.3)}`,
                                '&:hover': {
                                    background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
                                    boxShadow: `0 12px 20px ${alpha(theme.palette.primary.main, 0.4)}`,
                                },
                            }}
                        >
                            {loading ? <CircularProgress size={24} color="inherit" /> : 'Log In'}
                        </Button>
                    </Box>

                    <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.1)' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ color: 'text.secondary', px: 1 }}>
                            QUICK DEMO ACCESS
                        </Typography>
                    </Divider>

                    {/* Demo login buttons */}
                    <Grid container spacing={1.5}>
                        {DEMO_ROLES.map((role) => (
                            <Grid item xs={6} sm={4} key={role}>
                                <Button
                                    fullWidth
                                    variant="outlined"
                                    size="small"
                                    disabled={demoLoading !== null}
                                    onClick={() => handleDemoLogin(role)}
                                    sx={{
                                        py: 1,
                                        borderColor: 'rgba(255, 255, 255, 0.1)',
                                        background: 'rgba(255, 255, 255, 0.02)',
                                        color: 'text.secondary',
                                        '&:hover': {
                                            borderColor: theme.palette.primary.main,
                                            background: alpha(theme.palette.primary.main, 0.1),
                                            color: theme.palette.primary.light
                                        },
                                    }}
                                >
                                    {demoLoading === role ? (
                                        <CircularProgress size={16} />
                                    ) : (
                                        <Typography variant="caption" noWrap fontWeight={500}>
                                            {ROLE_NAMES[role]}
                                        </Typography>
                                    )}
                                </Button>
                            </Grid>
                        ))}
                    </Grid>

                    <Box sx={{ textAlign: 'center', mt: 4, pt: 3, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        <Typography variant="caption" color="text.secondary">
                            Protected by <strong style={{ color: theme.palette.success.main }}>Enterprise Guard™</strong>
                        </Typography>
                    </Box>
                </CardContent>
            </Card>
        </Box>
    );
}
