import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Box,
    Typography,
    Card,
    CardContent,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    Chip,
    Button,
    TextField,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Grid,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Skeleton,
    Alert,
    InputAdornment,
    useTheme,
    alpha,
    IconButton,
    Tooltip
} from '@mui/material';
import {
    Add as AddIcon,
    Search as SearchIcon,
    ArrowForward as ArrowForwardIcon,
    Clear as ClearIcon
} from '@mui/icons-material';
import { api } from '../api';
import { PIDListItem, STATUS_NAMES, STATUS_COLORS } from '../types';

export default function PIDList() {
    const navigate = useNavigate();
    const theme = useTheme();
    const [searchParams] = useSearchParams();
    const [pids, setPIDs] = useState<PIDListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    // Filters
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [departmentFilter, setDepartmentFilter] = useState('');

    // Create dialog
    const [createOpen, setCreateOpen] = useState(searchParams.get('create') === 'true');
    const [newTitle, setNewTitle] = useState('');
    const [newDepartment, setNewDepartment] = useState('');
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        loadPIDs();
    }, [statusFilter, departmentFilter]);

    const loadPIDs = async () => {
        setLoading(true);
        try {
            const data = await api.listPIDs({
                status: statusFilter || undefined,
                department: departmentFilter || undefined,
            });
            setPIDs(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load PIDs');
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        if (!newTitle.trim() || !newDepartment.trim()) return;

        setCreating(true);
        try {
            const pid = await api.createPID(newTitle, newDepartment);
            navigate(`/pids/${pid.id}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to create PID');
        } finally {
            setCreating(false);
        }
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    // Filter PIDs by search
    const filteredPIDs = pids.filter(
        (pid) =>
            pid.title.toLowerCase().includes(search.toLowerCase()) ||
            pid.department.toLowerCase().includes(search.toLowerCase())
    );

    const paginatedPIDs = filteredPIDs.slice(
        page * rowsPerPage,
        page * rowsPerPage + rowsPerPage
    );

    const departments = [...new Set(pids.map((p) => p.department))];

    return (
        <Box className="animate-in">
            {/* Header */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
                <Box>
                    <Typography variant="h4" fontWeight={800} gutterBottom sx={{
                        background: `linear-gradient(135deg, ${theme.palette.primary.light} 0%, ${theme.palette.primary.main} 100%)`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                    }}>
                        Project Initiation Documents
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Manage and track your project lifecycle documents.
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => setCreateOpen(true)}
                    sx={{
                        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                        boxShadow: `0 8px 16px ${alpha(theme.palette.primary.main, 0.3)}`,
                        fontWeight: 600,
                        px: 3,
                        py: 1,
                        borderRadius: 3,
                        '&:hover': {
                            background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
                            boxShadow: `0 12px 20px ${alpha(theme.palette.primary.main, 0.4)}`,
                            transform: 'translateY(-2px)',
                        },
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                >
                    New PID
                </Button>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
                    {error}
                </Alert>
            )}

            {/* Filters */}
            <Card sx={{
                mb: 4,
                background: alpha(theme.palette.background.paper, 0.6),
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: `0 4px 20px rgba(0,0,0,0.1)`
            }}>
                <CardContent sx={{ py: 3 }}>
                    <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} md={4}>
                            <TextField
                                fullWidth
                                size="small"
                                placeholder="Search projects..."
                                value={search}
                                onChange={(e: any) => setSearch(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon sx={{ color: 'text.secondary' }} />
                                        </InputAdornment>
                                    ),
                                    sx: { borderRadius: 2 }
                                }}
                            />
                        </Grid>
                        <Grid item xs={6} md={3}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={statusFilter}
                                    label="Status"
                                    onChange={(e: any) => setStatusFilter(e.target.value)}
                                    sx={{ borderRadius: 2 }}
                                >
                                    <MenuItem value="">All Statuses</MenuItem>
                                    {Object.entries(STATUS_NAMES).map(([key, name]) => (
                                        <MenuItem key={key} value={key}>
                                            {name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={6} md={3}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Department</InputLabel>
                                <Select
                                    value={departmentFilter}
                                    label="Department"
                                    onChange={(e: any) => setDepartmentFilter(e.target.value)}
                                    sx={{ borderRadius: 2 }}
                                >
                                    <MenuItem value="">All Departments</MenuItem>
                                    {departments.map((dept) => (
                                        <MenuItem key={dept} value={dept}>
                                            {dept}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} md={2}>
                            <Button
                                fullWidth
                                variant="outlined"
                                startIcon={<ClearIcon />}
                                onClick={() => {
                                    setStatusFilter('');
                                    setDepartmentFilter('');
                                    setSearch('');
                                }}
                                sx={{
                                    height: 40,
                                    borderRadius: 2,
                                    color: 'text.secondary',
                                    borderColor: 'rgba(255,255,255,0.2)',
                                    '&:hover': {
                                        borderColor: 'text.primary',
                                        color: 'text.primary'
                                    }
                                }}
                            >
                                Clear
                            </Button>
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>

            {/* Table */}
            <Card sx={{
                background: alpha(theme.palette.background.paper, 0.6),
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: `0 4px 20px rgba(0,0,0,0.1)`,
                overflow: 'hidden'
            }}>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: alpha(theme.palette.background.paper, 0.5) }}>
                                <TableCell sx={{ fontWeight: 600, py: 2 }}>Project Details</TableCell>
                                <TableCell sx={{ fontWeight: 600, py: 2 }}>Department</TableCell>
                                <TableCell sx={{ fontWeight: 600, py: 2 }}>Created By</TableCell>
                                <TableCell sx={{ fontWeight: 600, py: 2 }}>Status</TableCell>
                                <TableCell sx={{ fontWeight: 600, py: 2 }}>Timeline</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 600, py: 2 }}>Action</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                [...Array(5)].map((_, i) => (
                                    <TableRow key={i}>
                                        {[...Array(6)].map((_, j) => (
                                            <TableCell key={j}>
                                                <Skeleton height={30} />
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            ) : paginatedPIDs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} sx={{ textAlign: 'center', py: 8 }}>
                                        <Typography variant="h6" color="text.secondary" gutterBottom>No PIDs found</Typography>
                                        <Button variant="text" onClick={() => setCreateOpen(true)}>Create a new PID</Button>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedPIDs.map((pid) => (
                                    <TableRow
                                        key={pid.id}
                                        hover
                                        sx={{
                                            cursor: 'pointer',
                                            transition: 'background-color 0.2s',
                                            '&:hover': {
                                                bgcolor: alpha(theme.palette.primary.main, 0.05)
                                            }
                                        }}
                                        onClick={() => navigate(`/pids/${pid.id}`)}
                                    >
                                        <TableCell>
                                            <Typography variant="body1" fontWeight={600} color="text.primary">
                                                {pid.title}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                ID: {pid.id}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={pid.department}
                                                size="small"
                                                sx={{
                                                    borderRadius: 1,
                                                    bgcolor: 'rgba(255,255,255,0.05)',
                                                    border: '1px solid rgba(255,255,255,0.1)'
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Typography variant="body2">{pid.created_by_name}</Typography>
                                            </Box>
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
                                        <TableCell>
                                            <Box>
                                                <Typography variant="caption" display="block" color="text.secondary">
                                                    Created: {formatDate(pid.created_at)}
                                                </Typography>
                                                <Typography variant="caption" display="block" color="text.primary">
                                                    Updated: {formatDate(pid.updated_at)}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Tooltip title="Open PID">
                                                <IconButton
                                                    size="small"
                                                    sx={{
                                                        color: 'text.secondary',
                                                        '&:hover': { color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.1) }
                                                    }}
                                                >
                                                    <ArrowForwardIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                <TablePagination
                    component="div"
                    count={filteredPIDs.length}
                    page={page}
                    onPageChange={(_, newPage) => setPage(newPage)}
                    rowsPerPage={rowsPerPage}
                    onRowsPerPageChange={(e) => {
                        setRowsPerPage(parseInt(e.target.value, 10));
                        setPage(0);
                    }}
                    sx={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
                />
            </Card>

            {/* Create Dialog */}
            <Dialog
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        background: 'rgba(30, 41, 59, 0.95)',
                        backdropFilter: 'blur(20px)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                    }
                }}
            >
                <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Create New PID</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Start a new project initiation document. This will create a draft that you can fill out later.
                    </Typography>
                    <TextField
                        autoFocus
                        fullWidth
                        label="Project Title"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        sx={{
                            mb: 3,
                            '& .MuiOutlinedInput-root': { borderRadius: 2 }
                        }}
                    />
                    <TextField
                        fullWidth
                        label="Department"
                        value={newDepartment}
                        onChange={(e) => setNewDepartment(e.target.value)}
                        sx={{
                            '& .MuiOutlinedInput-root': { borderRadius: 2 }
                        }}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 3, pt: 1 }}>
                    <Button
                        onClick={() => setCreateOpen(false)}
                        sx={{ color: 'text.secondary', borderRadius: 2 }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleCreate}
                        disabled={creating || !newTitle.trim() || !newDepartment.trim()}
                        sx={{
                            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                            boxShadow: `0 4px 12px ${alpha(theme.palette.primary.main, 0.3)}`,
                            px: 3,
                            borderRadius: 2,
                            '&:hover': {
                                background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
                            }
                        }}
                    >
                        {creating ? 'Creating...' : 'Create Project'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
