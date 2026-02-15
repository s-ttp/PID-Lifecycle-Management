import { Box, Typography, Avatar, Paper, Chip, useTheme, alpha } from '@mui/material';
import {
    CheckCircle as ApprovedIcon,
    Cancel as RejectedIcon,
    Edit as ChangesIcon,
    Send as SubmittedIcon,
    Add as CreatedIcon,
    Refresh as ResubmittedIcon,
    AccessTime as TimeIcon
} from '@mui/icons-material';
import { HistoryEntry, STATUS_NAMES } from '../types';

interface ApprovalPanelProps {
    history: HistoryEntry[];
}

const getDecisionConfig = (theme: any) => ({
    created: { icon: CreatedIcon, color: theme.palette.text.secondary, label: 'Created', bg: theme.palette.action.hover },
    submitted: { icon: SubmittedIcon, color: theme.palette.info.main, label: 'Submitted', bg: alpha(theme.palette.info.main, 0.1) },
    approved: { icon: ApprovedIcon, color: theme.palette.success.main, label: 'Approved', bg: alpha(theme.palette.success.main, 0.1) },
    rejected: { icon: RejectedIcon, color: theme.palette.error.main, label: 'Rejected', bg: alpha(theme.palette.error.main, 0.1) },
    changes_requested: { icon: ChangesIcon, color: theme.palette.warning.main, label: 'Changes Requested', bg: alpha(theme.palette.warning.main, 0.1) },
    resubmitted: { icon: ResubmittedIcon, color: theme.palette.primary.main, label: 'Resubmitted', bg: alpha(theme.palette.primary.main, 0.1) },
    updated: { icon: ChangesIcon, color: theme.palette.text.secondary, label: 'Updated', bg: theme.palette.action.hover },
});

export default function ApprovalPanel({ history }: ApprovalPanelProps) {
    const theme = useTheme();
    const DECISION_CONFIG = getDecisionConfig(theme);

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    // Sort history by date, most recent first
    const sortedHistory = [...history].reverse();

    if (sortedHistory.length === 0) {
        return (
            <Box sx={{ textAlign: 'center', py: 6, opacity: 0.6 }}>
                <TimeIcon sx={{ fontSize: 40, mb: 1, color: 'text.secondary' }} />
                <Typography color="text.secondary">
                    No approval history yet
                </Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {sortedHistory.map((entry, index) => {
                const config = DECISION_CONFIG[entry.decision as keyof typeof DECISION_CONFIG] || DECISION_CONFIG.updated;
                const Icon = config.icon;

                return (
                    <Paper
                        key={index}
                        elevation={0}
                        sx={{
                            p: 2.5,
                            background: alpha(theme.palette.background.default, 0.4),
                            border: '1px solid rgba(255, 255, 255, 0.05)',
                            display: 'flex',
                            gap: 2.5,
                            borderRadius: 2,
                            transition: 'all 0.2s',
                            '&:hover': {
                                background: alpha(theme.palette.background.default, 0.6),
                                borderColor: alpha(config.color, 0.3),
                            }
                        }}
                    >
                        <Box sx={{ position: 'relative' }}>
                            <Avatar
                                sx={{
                                    width: 44,
                                    height: 44,
                                    bgcolor: config.bg,
                                    border: `1px solid ${alpha(config.color, 0.2)}`,
                                    boxShadow: `0 4px 12px ${alpha(config.color, 0.1)}`
                                }}
                            >
                                <Icon sx={{ color: config.color, fontSize: 22 }} />
                            </Avatar>
                            {index !== sortedHistory.length - 1 && (
                                <Box sx={{
                                    position: 'absolute',
                                    left: '50%',
                                    bottom: -36,
                                    transform: 'translateX(-50%)',
                                    width: 2,
                                    height: 32,
                                    bgcolor: 'rgba(255,255,255,0.05)'
                                }} />
                            )}
                        </Box>

                        <Box sx={{ flexGrow: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5, flexWrap: 'wrap' }}>
                                <Typography variant="subtitle2" fontWeight={700} sx={{ color: 'text.primary' }}>
                                    {entry.by_name || `User #${entry.by}`}
                                </Typography>
                                <Chip
                                    label={config.label}
                                    size="small"
                                    sx={{
                                        backgroundColor: config.bg,
                                        color: config.color,
                                        fontWeight: 600,
                                        fontSize: '0.7rem',
                                        height: 22,
                                        border: `1px solid ${alpha(config.color, 0.2)}`
                                    }}
                                />
                                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                                    {formatDate(entry.at)}
                                </Typography>
                            </Box>

                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                Stage: <Box component="span" sx={{ color: 'text.primary', fontWeight: 500 }}>{STATUS_NAMES[entry.stage as keyof typeof STATUS_NAMES] || entry.stage}</Box>
                            </Typography>

                            {entry.comment && (
                                <Box
                                    sx={{
                                        mt: 1.5,
                                        p: 1.5,
                                        borderRadius: 1.5,
                                        backgroundColor: alpha(theme.palette.background.paper, 0.5),
                                        borderLeft: `3px solid ${config.color}`,
                                    }}
                                >
                                    <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>
                                        "{entry.comment}"
                                    </Typography>
                                </Box>
                            )}
                        </Box>
                    </Paper>
                );
            })}
        </Box>
    );
}
