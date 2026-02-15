import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Box,
    Typography,
    Card,
    CardContent,
    Tabs,
    Tab,
    TextField,
    Button,
    Chip,
    Grid,
    Alert,
    Skeleton,
    Divider,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    Tooltip,
    CircularProgress,
    Paper,
    useTheme,
    alpha,
} from '@mui/material';
import {
    ArrowBack as ArrowBackIcon,
    Save as SaveIcon,
    Send as SendIcon,
    Check as CheckIcon,
    Close as CloseIcon,
    Refresh as RefreshIcon,
    AutoAwesome as AIIcon,
    Edit as EditIcon,
    Description as DescriptionIcon,
    AttachMoney as MoneyIcon,
    Business as BusinessIcon,
    AccountTree as WorkflowIcon
} from '@mui/icons-material';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { PID, STATUS_NAMES, STATUS_COLORS, Role } from '../types';
import Timeline from '../components/Timeline';
import ApprovalPanel from '../components/ApprovalPanel';
import { useRefresh } from '../RefreshContext';

interface TabPanelProps {
    children?: React.ReactNode;
    index: number;
    value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
    return (
        <div hidden={value !== index} style={{ paddingTop: 24, paddingBottom: 24 }}>
            {value === index && children}
        </div>
    );
}

export default function PIDWorkspace() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const theme = useTheme();
    const { user } = useAuth();
    const { refreshCount } = useRefresh();

    const [pid, setPID] = useState<PID | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [tabValue, setTabValue] = useState(0);

    // Section data
    const [identification, setIdentification] = useState<Record<string, unknown>>({});
    const [overview, setOverview] = useState<Record<string, unknown>>({});
    const [financial, setFinancial] = useState<Record<string, unknown>>({});
    const [sourcing, setSourcing] = useState<Record<string, unknown>>({});

    // Permissions
    const [canEdit, setCanEdit] = useState<Record<string, boolean>>({});

    // AI
    const [aiEnabled, setAIEnabled] = useState(false);
    const [aiLoading, setAILoading] = useState(false);
    const [aiResult, setAIResult] = useState<string | null>(null);

    // Action dialog
    const [actionDialog, setActionDialog] = useState<{ type: string; open: boolean }>({ type: '', open: false });
    const [actionComment, setActionComment] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        if (id) {
            loadPID();
            checkAI();
        }
    }, [id, refreshCount]);

    const loadPID = async () => {
        if (!id) return;

        setLoading(true);
        try {
            const data = await api.getPID(parseInt(id));
            setPID(data);

            // Load sections
            setIdentification(data.sections.identification || {});
            setOverview(data.sections.overview || {});
            setFinancial(data.sections.financial || {});
            setSourcing(data.sections.sourcing || {});

            // Check edit permissions
            const sections = ['identification', 'overview', 'financial', 'sourcing'];
            const permissions: Record<string, boolean> = {};
            for (const section of sections) {
                try {
                    const sectionData = await api.getSection(parseInt(id), section);
                    permissions[section] = sectionData.can_edit;
                } catch {
                    permissions[section] = false;
                }
            }
            setCanEdit(permissions);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load PID');
        } finally {
            setLoading(false);
        }
    };

    const checkAI = async () => {
        try {
            const status = await api.getAIStatus();
            setAIEnabled(status.enabled);
        } catch {
            setAIEnabled(false);
        }
    };

    const saveSection = async (section: string, data: Record<string, unknown>) => {
        if (!id) return;

        setSaving(true);
        try {
            await api.updateSection(parseInt(id), section, data);
            setSuccess(`${section.charAt(0).toUpperCase() + section.slice(1)} saved successfully`);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = async () => {
        if (!id || !pid) return;

        setActionLoading(true);
        try {
            await api.submitPID(parseInt(id));
            await loadPID();
            setSuccess('PID submitted successfully');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to submit');
        } finally {
            setActionLoading(false);
        }
    };

    const handleApprove = async () => {
        if (!id) return;

        setActionLoading(true);
        try {
            await api.approvePID(parseInt(id), actionComment);
            setActionDialog({ type: '', open: false });
            setActionComment('');
            await loadPID();
            setSuccess('PID approved');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to approve');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReject = async () => {
        if (!id || !actionComment) return;

        setActionLoading(true);
        try {
            await api.rejectPID(parseInt(id), actionComment);
            setActionDialog({ type: '', open: false });
            setActionComment('');
            await loadPID();
            setSuccess('PID rejected');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to reject');
        } finally {
            setActionLoading(false);
        }
    };

    const handleRequestChanges = async () => {
        if (!id || !actionComment) return;

        setActionLoading(true);
        try {
            await api.requestChanges(parseInt(id), actionComment);
            setActionDialog({ type: '', open: false });
            setActionComment('');
            await loadPID();
            setSuccess('Changes requested');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to request changes');
        } finally {
            setActionLoading(false);
        }
    };

    const handleResubmit = async () => {
        if (!id) return;

        setActionLoading(true);
        try {
            await api.resubmitPID(parseInt(id), actionComment);
            setActionDialog({ type: '', open: false });
            setActionComment('');
            await loadPID();
            setSuccess('PID resubmitted');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to resubmit');
        } finally {
            setActionLoading(false);
        }
    };

    const handleAICheck = async () => {
        if (!pid) return;

        setAILoading(true);
        try {
            const result = await api.aiCheck(pid.sections);
            setAIResult(result.content);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'AI check failed');
        } finally {
            setAILoading(false);
        }
    };

    const handleAISummary = async () => {
        if (!id) return;

        setAILoading(true);
        try {
            const result = await api.aiSummary(parseInt(id));
            setAIResult(result.content);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'AI summary failed');
        } finally {
            setAILoading(false);
        }
    };

    // Check if current user can take workflow actions
    const canTakeAction = () => {
        if (!pid || !user) return false;

        const stageRoleMap: Record<string, Role> = {
            pm_review: 'pm',
            dept_manager_review: 'dept_manager',
            hr_review: 'hr',
            finance_review: 'finance',
            epmo_review: 'epmo',
            qmc_review: 'qmc',
        };

        return stageRoleMap[pid.status] === user.role;
    };

    const canSubmit = pid?.status === 'draft' && (pid?.created_by === user?.id || user?.role === 'pm');
    const canResubmit = pid?.status === 'changes_requested' && (user?.role === 'initiator' || user?.role === 'pm');

    if (loading) {
        return (
            <Box sx={{ p: 3 }}>
                <Skeleton variant="text" width={300} height={40} />
                <Skeleton variant="rectangular" height={400} sx={{ mt: 2, borderRadius: 3 }} />
            </Box>
        );
    }

    if (!pid) {
        return <Alert severity="error">PID not found</Alert>;
    }

    const tabs = [
        { label: 'Identification', key: 'identification', icon: <DescriptionIcon /> },
        { label: 'Overview', key: 'overview', icon: <EditIcon /> },
        { label: 'Financial', key: 'financial', icon: <MoneyIcon /> },
        { label: 'Sourcing', key: 'sourcing', icon: <BusinessIcon /> },
        { label: 'Workflow', key: 'workflow', icon: <WorkflowIcon /> },
    ];

    const GlassInput = (props: any) => (
        <TextField
            {...props}
            sx={{
                '& .MuiOutlinedInput-root': {
                    bgcolor: alpha(theme.palette.background.paper, 0.4),
                    borderRadius: 2,
                    transition: 'all 0.2s',
                    '& fieldset': { borderColor: 'rgba(255, 255, 255, 0.1)' },
                    '&:hover fieldset': { borderColor: alpha(theme.palette.primary.main, 0.3) },
                    '&.Mui-focused': {
                        bgcolor: alpha(theme.palette.background.paper, 0.8),
                        boxShadow: `0 4px 12px ${alpha(theme.palette.primary.main, 0.1)}`,
                        '& fieldset': { borderColor: theme.palette.primary.main }
                    }
                }
            }}
        />
    );

    return (
        <Box className="animate-in">
            {/* Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
                <IconButton
                    onClick={() => navigate('/pids')}
                    sx={{
                        bgcolor: alpha(theme.palette.background.paper, 0.5),
                        border: '1px solid rgba(255,255,255,0.1)',
                        '&:hover': { bgcolor: theme.palette.primary.main, color: 'white' }
                    }}
                >
                    <ArrowBackIcon />
                </IconButton>
                <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h4" fontWeight={800} sx={{ mb: 0.5 }}>
                        {pid.title}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Chip
                            label={pid.department}
                            size="small"
                            sx={{
                                borderRadius: 1.5,
                                bgcolor: 'rgba(255,255,255,0.08)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: 'text.secondary',
                                fontWeight: 500
                            }}
                        />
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
                    </Box>
                </Box>

                {/* Action buttons */}
                <Box sx={{ display: 'flex', gap: 1.5 }}>
                    {aiEnabled && (
                        <Tooltip title="AI Completeness Check">
                            <Button
                                variant="outlined"
                                color="primary"
                                startIcon={aiLoading ? <CircularProgress size={16} color="primary" /> : <AIIcon />}
                                onClick={handleAICheck}
                                disabled={aiLoading}
                                sx={{
                                    borderColor: alpha(theme.palette.primary.main, 0.4),
                                    color: theme.palette.primary.light,
                                    '&:hover': {
                                        borderColor: theme.palette.primary.main,
                                        bgcolor: alpha(theme.palette.primary.main, 0.1)
                                    }
                                }}
                            >
                                AI Check
                            </Button>
                        </Tooltip>
                    )}

                    {canSubmit && (
                        <Button
                            variant="contained"
                            startIcon={actionLoading ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
                            onClick={handleSubmit}
                            disabled={actionLoading}
                            sx={{
                                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                                boxShadow: `0 8px 16px ${alpha(theme.palette.primary.main, 0.3)}`,
                                '&:hover': {
                                    background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
                                    boxShadow: `0 12px 20px ${alpha(theme.palette.primary.main, 0.4)}`
                                }
                            }}
                        >
                            Submit
                        </Button>
                    )}

                    {canResubmit && (
                        <Button
                            variant="contained"
                            startIcon={<RefreshIcon />}
                            onClick={() => setActionDialog({ type: 'resubmit', open: true })}
                            sx={{
                                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                            }}
                        >
                            Resubmit
                        </Button>
                    )}

                    {canTakeAction() && (
                        <>
                            <Button
                                variant="contained"
                                color="success"
                                startIcon={<CheckIcon />}
                                onClick={() => setActionDialog({ type: 'approve', open: true })}
                            >
                                Approve
                            </Button>
                            <Button
                                variant="outlined"
                                color="warning"
                                onClick={() => setActionDialog({ type: 'changes', open: true })}
                            >
                                Request Changes
                            </Button>
                            <Button
                                variant="outlined"
                                color="error"
                                startIcon={<CloseIcon />}
                                onClick={() => setActionDialog({ type: 'reject', open: true })}
                            >
                                Reject
                            </Button>
                        </>
                    )}
                </Box>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setError('')}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

            {/* AI Result */}
            {aiResult && (
                <Paper
                    elevation={0}
                    sx={{
                        mb: 4,
                        p: 0,
                        overflow: 'hidden',
                        borderRadius: 3,
                        background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)} 0%, ${alpha(theme.palette.background.paper, 0.8)} 100%)`,
                        border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`
                    }}
                >
                    <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <AIIcon color="primary" />
                        <Typography variant="subtitle1" fontWeight={700} color="primary.light">AI Analysis</Typography>
                        <IconButton size="small" sx={{ ml: 'auto' }} onClick={() => setAIResult(null)}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>
                    <Box sx={{ p: 3 }}>
                        {(() => {
                            try {
                                // Clean up markdown code blocks if present
                                const cleanResult = aiResult.replace(/```json/g, '').replace(/```/g, '').trim();
                                const parsed = JSON.parse(cleanResult);
                                if (Array.isArray(parsed)) {
                                    return (
                                        <Grid container spacing={2}>
                                            {parsed.map((finding: any, index: number) => (
                                                <Grid item xs={12} key={index}>
                                                    <Paper elevation={0} sx={{
                                                        p: 2.5,
                                                        bgcolor: alpha(theme.palette.background.default, 0.5),
                                                        border: '1px solid rgba(255, 255, 255, 0.05)',
                                                        borderRadius: 2,
                                                        transition: 'transform 0.2s',
                                                        '&:hover': { transform: 'translateX(4px)', borderColor: 'rgba(255,255,255,0.1)' }
                                                    }}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                                                            <Chip
                                                                label={finding.severity.toUpperCase()}
                                                                size="small"
                                                                sx={{
                                                                    height: 22,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 700,
                                                                    bgcolor: alpha(finding.severity === 'high' ? theme.palette.error.main :
                                                                        finding.severity === 'medium' ? theme.palette.warning.main : theme.palette.info.main, 0.2),
                                                                    color: finding.severity === 'high' ? theme.palette.error.light :
                                                                        finding.severity === 'medium' ? theme.palette.warning.light : theme.palette.info.light,
                                                                    border: `1px solid ${alpha(finding.severity === 'high' ? theme.palette.error.main :
                                                                        finding.severity === 'medium' ? theme.palette.warning.main : theme.palette.info.main, 0.3)}`
                                                                }}
                                                            />
                                                            <Typography variant="subtitle2" fontWeight={600} color="text.primary">
                                                                {finding.section}.{finding.field}
                                                            </Typography>
                                                        </Box>
                                                        <Typography variant="body2" sx={{ mb: 1.5, lineHeight: 1.6, color: 'text.secondary' }}>
                                                            {finding.issue}
                                                        </Typography>
                                                        <Box sx={{ p: 1.5, borderRadius: 1.5, bgcolor: alpha(theme.palette.success.main, 0.05), borderLeft: `3px solid ${theme.palette.success.main}` }}>
                                                            <Typography variant="body2" sx={{ display: 'flex', gap: 1 }}>
                                                                <strong style={{ color: theme.palette.success.light }}>Recommendation:</strong> <span style={{ color: theme.palette.text.primary }}>{finding.recommendation}</span>
                                                            </Typography>
                                                        </Box>
                                                    </Paper>
                                                </Grid>
                                            ))}
                                        </Grid>
                                    );
                                }
                            } catch (e) {
                                // Valid JSON parse error, fall through to text render
                            }
                            return (
                                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{aiResult}</Typography>
                            );
                        })()}
                        <Typography variant="caption" sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                            <WarningIcon fontSize="inherit" color="warning" />
                            AI suggestions may be inaccurate—review before applying.
                        </Typography>
                    </Box>
                </Paper>
            )}

            {/* Tabs */}
            <Card sx={{
                background: alpha(theme.palette.background.paper, 0.6),
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: `0 8px 32px rgba(0,0,0,0.2)`,
                overflow: 'hidden'
            }}>
                <Box sx={{ borderBottom: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <Tabs
                        value={tabValue}
                        onChange={(_, v) => setTabValue(v)}
                        sx={{
                            '& .MuiTab-root': {
                                textTransform: 'none',
                                fontWeight: 500,
                                fontSize: '0.95rem',
                                minHeight: 64,
                                color: 'text.secondary',
                                '&.Mui-selected': { color: 'primary.light', fontWeight: 700 }
                            },
                            '& .MuiTabs-indicator': {
                                height: 3,
                                borderRadius: '3px 3px 0 0',
                                background: `linear-gradient(90deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`
                            }
                        }}
                    >
                        {tabs.map((tab) => (
                            <Tab
                                key={tab.key}
                                icon={tab.icon}
                                iconPosition="start"
                                label={tab.label}
                                sx={{ mr: 2 }}
                            />
                        ))}
                    </Tabs>
                </Box>

                <CardContent sx={{ p: 4 }}>
                    {/* Identification Tab */}
                    <TabPanel value={tabValue} index={0}>
                        <Grid container spacing={3}>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    label="Project Name"
                                    value={identification.project_name || ''}
                                    onChange={(e: any) => setIdentification({ ...identification, project_name: e.target.value })}
                                    disabled={!canEdit.identification}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    label="Project Code"
                                    value={identification.project_code || ''}
                                    onChange={(e: any) => setIdentification({ ...identification, project_code: e.target.value })}
                                    disabled={!canEdit.identification}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    label="Sponsor"
                                    value={identification.sponsor || ''}
                                    onChange={(e: any) => setIdentification({ ...identification, sponsor: e.target.value })}
                                    disabled={!canEdit.identification}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    label="Project Owner"
                                    value={identification.project_owner || ''}
                                    onChange={(e: any) => setIdentification({ ...identification, project_owner: e.target.value })}
                                    disabled={!canEdit.identification}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    type="date"
                                    label="Start Date"
                                    InputLabelProps={{ shrink: true }}
                                    value={identification.start_date || ''}
                                    onChange={(e: any) => setIdentification({ ...identification, start_date: e.target.value })}
                                    disabled={!canEdit.identification}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    type="date"
                                    label="End Date"
                                    InputLabelProps={{ shrink: true }}
                                    value={identification.end_date || ''}
                                    onChange={(e: any) => setIdentification({ ...identification, end_date: e.target.value })}
                                    disabled={!canEdit.identification}
                                />
                            </Grid>
                            {canEdit.identification && (
                                <Grid item xs={12}>
                                    <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.05)' }} />
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <Button
                                            variant="contained"
                                            size="large"
                                            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                                            onClick={() => saveSection('identification', identification)}
                                            disabled={saving}
                                            sx={{ borderRadius: 2, px: 4 }}
                                        >
                                            Save Changes
                                        </Button>
                                    </Box>
                                </Grid>
                            )}
                        </Grid>
                    </TabPanel>

                    {/* Overview Tab */}
                    <TabPanel value={tabValue} index={1}>
                        <Grid container spacing={3}>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    multiline
                                    rows={3}
                                    label="Objectives"
                                    value={overview.objectives || ''}
                                    onChange={(e: any) => setOverview({ ...overview, objectives: e.target.value })}
                                    disabled={!canEdit.overview}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    multiline
                                    rows={3}
                                    label="Scope"
                                    value={overview.scope || ''}
                                    onChange={(e: any) => setOverview({ ...overview, scope: e.target.value })}
                                    disabled={!canEdit.overview}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    multiline
                                    rows={2}
                                    label="Benefits"
                                    value={overview.benefits || ''}
                                    onChange={(e: any) => setOverview({ ...overview, benefits: e.target.value })}
                                    disabled={!canEdit.overview}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    multiline
                                    rows={2}
                                    label="Deliverables"
                                    value={overview.deliverables || ''}
                                    onChange={(e: any) => setOverview({ ...overview, deliverables: e.target.value })}
                                    disabled={!canEdit.overview}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <Divider sx={{ my: 2 }}>
                                    <Chip label="Resource Plan (HR)" size="small" sx={{ fontWeight: 600 }} />
                                </Divider>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    label="Resource Plan"
                                    value={overview.resource_plan || ''}
                                    onChange={(e: any) => setOverview({ ...overview, resource_plan: e.target.value })}
                                    disabled={!canEdit.overview && user?.role !== 'hr'}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    type="number"
                                    label="Team Size"
                                    value={overview.team_size || ''}
                                    onChange={(e: any) => setOverview({ ...overview, team_size: parseInt(e.target.value) || 0 })}
                                    disabled={!canEdit.overview && user?.role !== 'hr'}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <Divider sx={{ my: 2 }}>
                                    <Chip label="Governance (EPMO)" size="small" sx={{ fontWeight: 600 }} />
                                </Divider>
                            </Grid>
                            <Grid item xs={12} md={4}>
                                <GlassInput
                                    fullWidth
                                    type="number"
                                    label="Governance Score"
                                    value={overview.governance_score || ''}
                                    onChange={(e: any) => setOverview({ ...overview, governance_score: parseInt(e.target.value) || 0 })}
                                    disabled={!canEdit.overview && user?.role !== 'epmo'}
                                />
                            </Grid>
                            <Grid item xs={12} md={4}>
                                <GlassInput
                                    fullWidth
                                    label="Strategic Alignment"
                                    value={overview.strategic_alignment || ''}
                                    onChange={(e: any) => setOverview({ ...overview, strategic_alignment: e.target.value })}
                                    disabled={!canEdit.overview && user?.role !== 'epmo'}
                                />
                            </Grid>
                            <Grid item xs={12} md={4}>
                                <GlassInput
                                    fullWidth
                                    label="Risk Rating"
                                    value={overview.risk_rating || ''}
                                    onChange={(e: any) => setOverview({ ...overview, risk_rating: e.target.value })}
                                    disabled={!canEdit.overview && user?.role !== 'epmo'}
                                />
                            </Grid>
                            {canEdit.overview && (
                                <Grid item xs={12}>
                                    <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.05)' }} />
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <Button
                                            variant="contained"
                                            size="large"
                                            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                                            onClick={() => saveSection('overview', overview)}
                                            disabled={saving}
                                            sx={{ borderRadius: 2, px: 4 }}
                                        >
                                            Save Changes
                                        </Button>
                                    </Box>
                                </Grid>
                            )}
                        </Grid>
                    </TabPanel>

                    {/* Financial Tab */}
                    <TabPanel value={tabValue} index={2}>
                        <Grid container spacing={3}>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    type="number"
                                    label="Budget"
                                    value={financial.budget || ''}
                                    onChange={(e: any) => setFinancial({ ...financial, budget: parseFloat(e.target.value) || 0 })}
                                    disabled={!canEdit.financial}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <GlassInput
                                    fullWidth
                                    label="Currency"
                                    value={financial.currency || 'USD'}
                                    onChange={(e: any) => setFinancial({ ...financial, currency: e.target.value })}
                                    disabled={!canEdit.financial}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    label="Funding Source"
                                    value={financial.funding_source || ''}
                                    onChange={(e: any) => setFinancial({ ...financial, funding_source: e.target.value })}
                                    disabled={!canEdit.financial}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    label="ROI Estimate"
                                    value={financial.roi_estimate || ''}
                                    onChange={(e: any) => setFinancial({ ...financial, roi_estimate: e.target.value })}
                                    disabled={!canEdit.financial}
                                />
                            </Grid>
                            {canEdit.financial && (
                                <Grid item xs={12}>
                                    <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.05)' }} />
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <Button
                                            variant="contained"
                                            size="large"
                                            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                                            onClick={() => saveSection('financial', financial)}
                                            disabled={saving}
                                            sx={{ borderRadius: 2, px: 4 }}
                                        >
                                            Save Changes
                                        </Button>
                                    </Box>
                                </Grid>
                            )}
                        </Grid>
                    </TabPanel>

                    {/* Sourcing Tab */}
                    <TabPanel value={tabValue} index={3}>
                        <Grid container spacing={3}>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    multiline
                                    rows={2}
                                    label="Sourcing Approach"
                                    value={sourcing.approach || ''}
                                    onChange={(e: any) => setSourcing({ ...sourcing, approach: e.target.value })}
                                    disabled={!canEdit.sourcing}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    multiline
                                    rows={2}
                                    label="Vendor Selection Criteria"
                                    value={sourcing.vendor_criteria || ''}
                                    onChange={(e: any) => setSourcing({ ...sourcing, vendor_criteria: e.target.value })}
                                    disabled={!canEdit.sourcing}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <GlassInput
                                    fullWidth
                                    label="Make vs Buy Decision"
                                    value={sourcing.make_vs_buy || ''}
                                    onChange={(e: any) => setSourcing({ ...sourcing, make_vs_buy: e.target.value })}
                                    disabled={!canEdit.sourcing}
                                />
                            </Grid>
                            {canEdit.sourcing && (
                                <Grid item xs={12}>
                                    <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.05)' }} />
                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                        <Button
                                            variant="contained"
                                            size="large"
                                            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                                            onClick={() => saveSection('sourcing', sourcing)}
                                            disabled={saving}
                                            sx={{ borderRadius: 2, px: 4 }}
                                        >
                                            Save Changes
                                        </Button>
                                    </Box>
                                </Grid>
                            )}
                        </Grid>
                    </TabPanel>

                    {/* Workflow Tab */}
                    <TabPanel value={tabValue} index={4}>
                        <Grid container spacing={3}>
                            <Grid item xs={12}>
                                <Typography variant="h6" gutterBottom fontWeight={700}>Project Journey</Typography>
                                <Timeline history={pid.history} currentStage={pid.current_stage} />
                            </Grid>

                            {aiEnabled && (
                                <Grid item xs={12}>
                                    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                                        <Button
                                            variant="outlined"
                                            startIcon={aiLoading ? <CircularProgress size={16} /> : <AIIcon />}
                                            onClick={handleAISummary}
                                            disabled={aiLoading}
                                            sx={{ borderRadius: 2 }}
                                        >
                                            Generate AI Summary of Progress
                                        </Button>
                                    </Box>
                                </Grid>
                            )}

                            <Grid item xs={12}>
                                <Divider sx={{ my: 4, borderColor: 'rgba(255,255,255,0.08)' }} />
                                <Typography variant="h6" gutterBottom fontWeight={700}>Approval History</Typography>
                                <ApprovalPanel history={pid.history} />
                            </Grid>
                        </Grid>
                    </TabPanel>
                </CardContent>
            </Card>

            {/* Action Dialog */}
            <Dialog
                open={actionDialog.open}
                onClose={() => setActionDialog({ ...actionDialog, open: false })}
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
                <DialogTitle sx={{ fontWeight: 700 }}>
                    {actionDialog.type === 'approve' ? 'Approve PID' :
                        actionDialog.type === 'reject' ? 'Reject PID' :
                            actionDialog.type === 'changes' ? 'Request Changes' : 'Resubmit PID'}
                </DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Comments"
                        fullWidth
                        multiline
                        rows={4}
                        value={actionComment}
                        onChange={(e) => setActionComment(e.target.value)}
                        sx={{
                            mt: 2,
                            '& .MuiOutlinedInput-root': { borderRadius: 2 }
                        }}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 3, pt: 1 }}>
                    <Button onClick={() => setActionDialog({ ...actionDialog, open: false })} sx={{ color: 'text.secondary' }}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={() => {
                            if (actionDialog.type === 'approve') handleApprove();
                            else if (actionDialog.type === 'reject') handleReject();
                            else if (actionDialog.type === 'changes') handleRequestChanges();
                            else handleResubmit();
                        }}
                        color={
                            actionDialog.type === 'approve' ? 'success' :
                                actionDialog.type === 'reject' ? 'error' :
                                    actionDialog.type === 'changes' ? 'warning' : 'primary'
                        }
                        disabled={actionLoading}
                        sx={{ borderRadius: 2, px: 3 }}
                    >
                        {actionLoading ? <CircularProgress size={24} /> : 'Confirm'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

// Add missing icon
import { Warning as WarningIcon } from '@mui/icons-material';
