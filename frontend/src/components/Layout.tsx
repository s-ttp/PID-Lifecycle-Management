import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Box,
    Drawer,
    AppBar,
    Toolbar,
    Typography,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    IconButton,
    Avatar,
    Menu,
    MenuItem,
    Divider,
    Chip,
    useTheme,
    alpha
} from '@mui/material';
import {
    Dashboard as DashboardIcon,
    Description as DescriptionIcon,
    Assessment as AssessmentIcon,
    Logout as LogoutIcon,
    Person as PersonIcon,
} from '@mui/icons-material';
import { useAuth } from '../AuthContext';
import { ROLE_NAMES } from '../types';
import ChatWindow from './ChatWindow';
import { useRefresh } from '../RefreshContext';

const DRAWER_WIDTH = 260;

interface LayoutProps {
    children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
    const { user, logout } = useAuth();
    const { triggerRefresh } = useRefresh();
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

    // Extract PID ID from URL if on workspace page
    const pidMatch = location.pathname.match(/\/pids\/(\d+)/);
    const currentPidId = pidMatch ? parseInt(pidMatch[1]) : undefined;

    const menuItems = [
        { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
        { text: 'PIDs', icon: <DescriptionIcon />, path: '/pids' },
        { text: 'Reports', icon: <AssessmentIcon />, path: '/reports', disabled: true },
    ];

    const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        handleMenuClose();
        logout();
        navigate('/login');
    };

    const handlePidCreated = (pidId: number) => {
        navigate(`/pids/${pidId}`);
    };

    const handlePidUpdated = () => {
        triggerRefresh();
    };

    return (
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
            {/* Sidebar */}
            <Drawer
                variant="permanent"
                sx={{
                    width: DRAWER_WIDTH,
                    flexShrink: 0,
                    '& .MuiDrawer-paper': {
                        width: DRAWER_WIDTH,
                        boxSizing: 'border-box',
                        bgcolor: 'rgba(15, 23, 42, 0.95)', // Deep slate nearly opaque
                        borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                        backdropFilter: 'blur(10px)',
                    },
                }}
            >
                <Toolbar sx={{ px: 3, py: 3, mb: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box
                            sx={{
                                width: 44,
                                height: 44,
                                borderRadius: 3,
                                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: `0 8px 16px ${alpha(theme.palette.primary.main, 0.3)}`,
                            }}
                        >
                            <Typography variant="h5" sx={{ color: 'white', fontWeight: 800 }}>
                                P
                            </Typography>
                        </Box>
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.01em' }}>
                                PID Manager
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                                Lifecycle Management
                            </Typography>
                        </Box>
                    </Box>
                </Toolbar>

                <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.05)', mx: 2 }} />

                <List sx={{ px: 2, py: 2 }}>
                    {menuItems.map((item) => (
                        <ListItem key={item.text} disablePadding sx={{ mb: 1 }}>
                            <ListItemButton
                                selected={location.pathname === item.path}
                                disabled={item.disabled}
                                onClick={() => navigate(item.path)}
                                sx={{
                                    borderRadius: 3,
                                    py: 1.5,
                                    transition: 'all 0.2s',
                                    '&.Mui-selected': {
                                        background: `linear-gradient(90deg, ${alpha(theme.palette.primary.main, 0.15)} 0%, transparent 100%)`,
                                        borderLeft: `3px solid ${theme.palette.primary.main}`,
                                        '&:hover': {
                                            background: `linear-gradient(90deg, ${alpha(theme.palette.primary.main, 0.2)} 0%, transparent 100%)`,
                                        },
                                        '& .MuiListItemIcon-root': {
                                            color: 'primary.main',
                                        },
                                        '& .MuiListItemText-primary': {
                                            color: 'primary.light',
                                            fontWeight: 600,
                                        },
                                    },
                                    '&:not(.Mui-selected):hover': {
                                        background: 'rgba(255, 255, 255, 0.03)',
                                        transform: 'translateX(4px)',
                                    }
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 40, color: 'text.secondary', transition: 'color 0.2s' }}>
                                    {item.icon}
                                </ListItemIcon>
                                <ListItemText
                                    primary={item.text}
                                    primaryTypographyProps={{
                                        fontWeight: 500,
                                        fontSize: '0.95rem'
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>
                    ))}
                </List>
            </Drawer>

            {/* Main content */}
            <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
                {/* Top bar */}
                <AppBar
                    position="sticky"
                    elevation={0}
                    sx={{
                        background: 'rgba(15, 23, 42, 0.8)',
                        backdropFilter: 'blur(12px)',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                        top: 0,
                        zIndex: 1100,
                    }}
                >
                    <Toolbar sx={{ justifyContent: 'flex-end', minHeight: '70px !important' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Chip
                                label={ROLE_NAMES[user?.role || 'initiator']}
                                size="small"
                                sx={{
                                    background: `linear-gradient(135deg, ${alpha(theme.palette.secondary.main, 0.15)} 0%, ${alpha(theme.palette.secondary.main, 0.05)} 100%)`,
                                    borderColor: alpha(theme.palette.secondary.main, 0.3),
                                    color: theme.palette.secondary.light,
                                    border: '1px solid',
                                    fontWeight: 600,
                                }}
                            />
                            <IconButton onClick={handleMenuOpen} sx={{ p: 0.5, border: '1px solid rgba(255,255,255,0.1)' }}>
                                <Avatar
                                    sx={{
                                        width: 32,
                                        height: 32,
                                        background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
                                    }}
                                >
                                    <PersonIcon sx={{ fontSize: 18 }} />
                                </Avatar>
                            </IconButton>
                        </Box>
                        <Menu
                            anchorEl={anchorEl}
                            open={Boolean(anchorEl)}
                            onClose={handleMenuClose}
                            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                            PaperProps={{
                                sx: {
                                    mt: 1.5,
                                    background: 'rgba(30, 41, 59, 0.95)',
                                    backdropFilter: 'blur(12px)',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    minWidth: 200,
                                }
                            }}
                        >
                            <MenuItem disabled sx={{ opacity: '1 !important', py: 1.5 }}>
                                <Box>
                                    <Typography variant="body2" fontWeight={600} sx={{ color: 'text.primary' }}>
                                        {user?.name}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {user?.email}
                                    </Typography>
                                </Box>
                            </MenuItem>
                            <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.1)' }} />
                            <MenuItem onClick={handleLogout} sx={{ py: 1.5 }}>
                                <ListItemIcon>
                                    <LogoutIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                                </ListItemIcon>
                                Logout
                            </MenuItem>
                        </Menu>
                    </Toolbar>
                </AppBar>

                {/* Page content */}
                <Box
                    sx={{
                        flexGrow: 1,
                        p: 4,
                        overflow: 'auto',
                        background: `radial-gradient(circle at 50% 0%, ${alpha(theme.palette.primary.main, 0.08)} 0%, transparent 60%)`
                    }}
                >
                    {children}
                </Box>
            </Box>

            {/* Chat Window */}
            <ChatWindow
                pidId={currentPidId}
                onPidCreated={handlePidCreated}
                onPidUpdated={handlePidUpdated}
            />
        </Box>
    );
}
