import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Grid,
    Card,
    CardContent,
    Typography,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    Skeleton,
    Alert,
    useTheme,
    alpha,
    IconButton,
    Tooltip
} from '@mui/material';
import {
    Add as AddIcon,
    Assignment as AssignmentIcon,
    TrendingUp as TrendingUpIcon,
    Warning as WarningIcon,
    Schedule as ScheduleIcon,
    ArrowForward as ArrowForwardIcon
} from '@mui/icons-material';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { TaskItem, DashboardStats, PIDListItem, STATUS_NAMES, STATUS_COLORS } from '../types';

export default function Dashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const theme = useTheme();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [myPIDs, setMyPIDs] = useState<PIDListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [statsData, tasksData, pidsData] = await Promise.all([
                api.getDashboardStats(),
                api.getMyTasks(),
                api.getMyPIDs(),
            ]);
            setStats(statsData);
            setTasks(tasksData);
            setMyPIDs(pidsData);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load dashboard');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const getDaysAgo = (dateStr: string) => {
        const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        return `${days} days ago`;
    };

    if (error) {
        return <Alert severity="error">{error}</Alert>;
    }

    const StatCard = ({ title, value, icon, gradient, delay }: any) => (
        <Card
            className="animate-in"
            sx={{
                height: '100%',
                background: `linear-gradient(135deg, ${alpha(gradient[0], 0.1)} 0%, ${alpha(gradient[1], 0.05)} 100%)`,
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                animationDelay: `${delay}ms`,
                transition: 'transform 0.3s, box-shadow 0.3s',
                '&:hover': {
                    transform: 'translateY(-5px)',
                    boxShadow: `0 12px 24px ${alpha(gradient[0], 0.2)}`,
                    border: `1px solid ${alpha(gradient[0], 0.3)}`,
                }
            }}
        >
            <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <Box>
                        <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
                            {title}
                        </Typography>
                        {loading ? (
                            <Skeleton width={60} height={40} />
                        ) : (
                            <Typography variant="h3" fontWeight={800} sx={{
                                background: `linear-gradient(135deg, ${gradient[0]} 0%, ${gradient[1]} 100%)`,
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                            }}>
                                {value}
                            </Typography>
                        )}
                    </Box>
                    <Box
                        sx={{
                            width: 50,
                            height: 50,
                            borderRadius: '16px',
                            background: `linear-gradient(135deg, ${gradient[0]} 0%, ${gradient[1]} 100%)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: `0 8px 16px ${alpha(gradient[0], 0.3)}`,
                        }}
                    >
                        {icon}
                    </Box>
                </Box>
            </CardContent>
        </Card>
    );

    return (
        <Box>
            {/* Header */}
            <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 5,
                animation: 'fadeIn 0.5s ease-out'
            }}>
                <Box>
                    <Typography variant="h4" fontWeight={800} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        Welcome back, <span className="text-gradient-primary">{user?.name?.split(' ')[0]}</span>
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Here's what's happening with your PIDs today.
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => navigate('/pids?create=true')}
                    sx={{
                        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                        boxShadow: `0 8px 16px ${alpha(theme.palette.primary.main, 0.3)}`,
                        px: 3,
                        py: 1.2,
                        borderRadius: 3,
                        fontSize: '1rem',
                        '&:hover': {
                            background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
                            transform: 'translateY(-2px)',
                            boxShadow: `0 12px 20px ${alpha(theme.palette.primary.main, 0.4)}`,
                        },
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                >
                    Create New PID
                </Button>
            </Box>

            {/* Stats Cards */}
            <Grid container spacing={3} sx={{ mb: 5 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Total PIDs"
                        value={stats?.total_pids || 0}
                        icon={<AssignmentIcon sx={{ color: 'white' }} />}
                        gradient={[theme.palette.primary.main, theme.palette.secondary.main]}
                        delay={100}
                    />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="My Tasks"
                        value={tasks.length}
                        icon={<ScheduleIcon sx={{ color: 'white' }} />}
                        gradient={[theme.palette.warning.main, theme.palette.warning.dark]}
                        delay={200}
                    />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Avg. Cycle Time"
                        value={`${stats?.avg_cycle_days || 0}d`}
                        icon={<TrendingUpIcon sx={{ color: 'white' }} />}
                        gradient={[theme.palette.success.main, theme.palette.success.dark]}
                        delay={300}
                    />
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Stuck Items"
                        value={stats?.stuck_count || 0}
                        icon={<WarningIcon sx={{ color: 'white' }} />}
                        gradient={[theme.palette.error.main, theme.palette.error.dark]}
                        delay={400}
                    />
                </Grid>
            </Grid>

            {/* Content Tables */}
            <Grid container spacing={4}>
                {/* My Tasks */}
                <Grid item xs={12} lg={6}>
                    <Card
                        className="animate-in"
                        sx={{
                            height: '100%',
                            animationDelay: '500ms',
                            bgcolor: alpha(theme.palette.background.paper, 0.6),
                            backdropFilter: 'blur(20px)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                        }}
                    >
                        <CardContent sx={{ p: '0 !important' }}>
                            <Box sx={{ p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <Typography variant="h6" fontWeight={700}>
                                    My Tasks
                                </Typography>
                                <Chip
                                    label={`${tasks.length} Pending`}
                                    size="small"
                                    sx={{
                                        bgcolor: alpha(theme.palette.warning.main, 0.1),
                                        color: theme.palette.warning.main,
                                        fontWeight: 600,
                                        border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`
                                    }}
                                />
                            </Box>

                            {loading ? (
                                <Box sx={{ p: 3 }}>
                                    {[1, 2, 3].map((i) => (
                                        <Skeleton key={i} height={60} sx={{ my: 1, borderRadius: 2 }} />
                                    ))}
                                </Box>
                            ) : tasks.length === 0 ? (
                                <Box sx={{ textAlign: 'center', py: 8 }}>
                                    <Box sx={{
                                        width: 64, height: 64, borderRadius: '50%',
                                        bgcolor: alpha(theme.palette.success.main, 0.1),
                                        color: theme.palette.success.main,
                                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', mb: 2
                                    }}>
                                        <ActionIcon sx={{ fontSize: 32 }} />
                                    </Box>
                                    <Typography variant="h6" gutterBottom>All Caught Up</Typography>
                                    <Typography variant="body2" color="text.secondary">No pending tasks requiring your action.</Typography>
                                </Box>
                            ) : (
                                <TableContainer>
                                    <Table>
                                        <TableHead>
                                            <TableRow>
                                                <TableCell sx={{ color: 'text.secondary', fontWeight: 600, pl: 3 }}>PID Name</TableCell>
                                                <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Status</TableCell>
                                                <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Action</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {tasks.slice(0, 5).map((task) => (
                                                <TableRow key={task.pid_id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                                                    <TableCell sx={{ pl: 3 }}>
                                                        <Typography variant="body2" fontWeight={600} sx={{ color: 'text.primary' }}>
                                                            {task.pid_title}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                                                            {task.department} • <Box component="span" sx={{ color: 'warning.main' }}>Waiting {getDaysAgo(task.waiting_since)}</Box>
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={task.current_stage}
                                                            size="small"
                                                            sx={{
                                                                bgcolor: alpha(theme.palette.info.main, 0.1),
                                                                color: theme.palette.info.light,
                                                                fontWeight: 600,
                                                                borderRadius: 1.5
                                                            }}
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Button
                                                            variant="outlined"
                                                            size="small"
                                                            endIcon={<ArrowForwardIcon />}
                                                            onClick={() => navigate(`/pids/${task.pid_id}`)}
                                                            sx={{
                                                                borderRadius: 2,
                                                                borderColor: alpha(theme.palette.primary.main, 0.3),
                                                                color: theme.palette.primary.light,
                                                                '&:hover': {
                                                                    borderColor: theme.palette.primary.main,
                                                                    bgcolor: alpha(theme.palette.primary.main, 0.1)
                                                                }
                                                            }}
                                                        >
                                                            Review
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* My PIDs */}
                <Grid item xs={12} lg={6}>
                    <Card
                        className="animate-in"
                        sx={{
                            height: '100%',
                            animationDelay: '600ms',
                            bgcolor: alpha(theme.palette.background.paper, 0.6),
                            backdropFilter: 'blur(20px)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                        }}
                    >
                        <CardContent sx={{ p: '0 !important' }}>
                            <Box sx={{ p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <Typography variant="h6" fontWeight={700}>
                                    Recent Activity
                                </Typography>
                                <Button
                                    size="small"
                                    onClick={() => navigate('/pids')}
                                    sx={{ color: 'text.secondary', fontWeight: 600 }}
                                >
                                    View All
                                </Button>
                            </Box>

                            {loading ? (
                                <Box sx={{ p: 3 }}>
                                    {[1, 2, 3].map((i) => (
                                        <Skeleton key={i} height={60} sx={{ my: 1, borderRadius: 2 }} />
                                    ))}
                                </Box>
                            ) : myPIDs.length === 0 ? (
                                <Box sx={{ textAlign: 'center', py: 8 }}>
                                    <Typography color="text.secondary" gutterBottom>No PIDs created yet</Typography>
                                    <Button
                                        variant="text"
                                        color="primary"
                                        onClick={() => navigate('/pids?create=true')}
                                    >
                                        Start your first project
                                    </Button>
                                </Box>
                            ) : (
                                <TableContainer>
                                    <Table>
                                        <TableHead>
                                            <TableRow>
                                                <TableCell sx={{ color: 'text.secondary', fontWeight: 600, pl: 3 }}>Project</TableCell>
                                                <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Status</TableCell>
                                                <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }} align="right">Actions</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {myPIDs.slice(0, 5).map((pid) => (
                                                <TableRow key={pid.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                                                    <TableCell sx={{ pl: 3 }}>
                                                        <Typography variant="body2" fontWeight={600} sx={{ color: 'text.primary' }}>
                                                            {pid.title}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            Updated {formatDate(pid.updated_at)}
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={STATUS_NAMES[pid.status]}
                                                            size="small"
                                                            sx={{
                                                                bgcolor: alpha(STATUS_COLORS[pid.status] === 'warning' ? theme.palette.warning.main :
                                                                    STATUS_COLORS[pid.status] === 'success' ? theme.palette.success.main :
                                                                        STATUS_COLORS[pid.status] === 'error' ? theme.palette.error.main :
                                                                            theme.palette.primary.main, 0.15),
                                                                color: STATUS_COLORS[pid.status] === 'warning' ? theme.palette.warning.light :
                                                                    STATUS_COLORS[pid.status] === 'success' ? theme.palette.success.light :
                                                                        STATUS_COLORS[pid.status] === 'error' ? theme.palette.error.light :
                                                                            theme.palette.primary.light,
                                                                fontWeight: 600,
                                                                borderRadius: 1.5,
                                                                border: '1px solid',
                                                                borderColor: alpha(STATUS_COLORS[pid.status] === 'warning' ? theme.palette.warning.main :
                                                                    STATUS_COLORS[pid.status] === 'success' ? theme.palette.success.main :
                                                                        STATUS_COLORS[pid.status] === 'error' ? theme.palette.error.main :
                                                                            theme.palette.primary.main, 0.2),
                                                            }}
                                                        />
                                                    </TableCell>
                                                    <TableCell align="right">
                                                        <Tooltip title="View Details">
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => navigate(`/pids/${pid.id}`)}
                                                                sx={{ color: 'text.secondary', '&:hover': { color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.1) } }}
                                                            >
                                                                <ArrowForwardIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            )}
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    );
}

// Add missing icon
import { CheckCircle as ActionIcon } from '@mui/icons-material';
