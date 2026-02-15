import React from 'react';
import { Box, Typography, Chip, Paper, useTheme, alpha } from '@mui/material';
import {
    CheckCircle as CheckCircleIcon,
    Cancel as CancelIcon,
    RadioButtonUnchecked as PendingIcon,
    Edit as EditIcon,
} from '@mui/icons-material';
import { HistoryEntry, STATUS_NAMES } from '../types';

interface TimelineProps {
    history: HistoryEntry[];
    currentStage: string;
}

const STAGE_ORDER = [
    'draft',
    'submitted',
    'pm_review',
    'dept_manager_review',
    'hr_review',
    'finance_review',
    'epmo_review',
    'qmc_review',
    'approved',
];

export default function Timeline({ history, currentStage }: TimelineProps) {
    const theme = useTheme();

    const getStageStatus = (stage: string) => {
        // Find if stage was approved
        const approved = history.find(
            (h) => h.stage === stage && h.decision === 'approved'
        );
        if (approved) return 'completed';

        // Find if stage was rejected
        const rejected = history.find(
            (h) => h.stage === stage && h.decision === 'rejected'
        );
        if (rejected) return 'rejected';

        // Check if current
        if (currentStage === stage) return 'current';

        // Check if pending
        const currentIndex = STAGE_ORDER.indexOf(currentStage);
        const stageIndex = STAGE_ORDER.indexOf(stage);
        if (stageIndex < currentIndex) return 'completed'; // Assumes linear progress unless rejected

        return 'pending';
    };

    const getStageIcon = (status: string) => {
        switch (status) {
            case 'completed':
                return <CheckCircleIcon sx={{ color: theme.palette.success.main, fontSize: 32, filter: `drop-shadow(0 0 4px ${theme.palette.success.main})` }} />;
            case 'rejected':
                return <CancelIcon sx={{ color: theme.palette.error.main, fontSize: 32, filter: `drop-shadow(0 0 4px ${theme.palette.error.main})` }} />;
            case 'current':
                return (
                    <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyItems: 'center' }}>
                        <Box sx={{
                            position: 'absolute', width: '100%', height: '100%', borderRadius: '50%',
                            animation: 'pulse-glow 2s infinite',
                            boxShadow: `0 0 10px ${theme.palette.primary.main}`
                        }} />
                        <PendingIcon sx={{ color: theme.palette.primary.main, fontSize: 32, bgcolor: theme.palette.background.paper, borderRadius: '50%', zIndex: 1 }} />
                    </Box>
                );
            default:
                return (
                    <Box
                        sx={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            border: '2px solid',
                            borderColor: alpha(theme.palette.text.disabled, 0.3),
                            bgcolor: alpha(theme.palette.background.paper, 0.5)
                        }}
                    />
                );
        }
    };

    const getStageColor = (status: string) => {
        switch (status) {
            case 'completed':
                return theme.palette.success.light;
            case 'rejected':
                return theme.palette.error.light;
            case 'current':
                return theme.palette.primary.light;
            default:
                return theme.palette.text.disabled;
        }
    };

    // Filter out internal stages for display if needed, but keeping generally relevant ones
    const displayStages = STAGE_ORDER.filter((s) => s !== 'submitted');

    return (
        <Paper
            elevation={0}
            sx={{
                p: 4,
                background: alpha(theme.palette.background.default, 0.3),
                border: '1px solid rgba(255, 255, 255, 0.05)',
                borderRadius: 3,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto', pb: 2, minWidth: '100%' }}>
                {displayStages.map((stage, index) => {
                    const status = getStageStatus(stage);
                    const isLast = index === displayStages.length - 1;

                    return (
                        <React.Fragment key={stage}>
                            <Box
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    minWidth: 120,
                                    position: 'relative',
                                    zIndex: 2
                                }}
                            >
                                {getStageIcon(status)}
                                <Typography
                                    variant="caption"
                                    sx={{
                                        mt: 1.5,
                                        textAlign: 'center',
                                        color: getStageColor(status),
                                        fontWeight: status === 'current' ? 700 : 500,
                                        transition: 'color 0.2s',
                                        px: 1
                                    }}
                                >
                                    {STATUS_NAMES[stage as keyof typeof STATUS_NAMES]?.replace(' Review', '') || stage}
                                </Typography>
                                {status === 'current' && (
                                    <Chip
                                        label="Current"
                                        size="small"
                                        sx={{
                                            mt: 0.8,
                                            fontSize: '0.65rem',
                                            height: 20,
                                            bgcolor: alpha(theme.palette.primary.main, 0.2),
                                            color: theme.palette.primary.light,
                                            fontWeight: 700,
                                            border: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`
                                        }}
                                    />
                                )}
                            </Box>

                            {!isLast && (
                                <Box
                                    sx={{
                                        flexGrow: 1,
                                        height: 2,
                                        mt: '16px',
                                        mx: -2,
                                        zIndex: 1,
                                        background: status === 'completed'
                                            ? `linear-gradient(90deg, ${theme.palette.success.main} 0%, ${theme.palette.success.main} 100%)`
                                            : `linear-gradient(90deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)`,
                                        opacity: 0.6,
                                        minWidth: 60
                                    }}
                                />
                            )}
                        </React.Fragment>
                    );
                })}
            </Box>

            {/* Changes Requested indicator */}
            {currentStage === 'changes_requested' && (
                <Box
                    sx={{
                        mt: 3,
                        p: 2,
                        borderRadius: 2,
                        background: alpha(theme.palette.warning.main, 0.1),
                        border: `1px solid ${alpha(theme.palette.warning.main, 0.3)}`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                    }}
                >
                    <EditIcon color="warning" />
                    <Box>
                        <Typography variant="subtitle2" color="warning.light" fontWeight={700}>
                            Changes Requested
                        </Typography>
                        <Typography variant="body2" color="warning.main">
                            This PID has been returned for updates. Please review findings and resubmit.
                        </Typography>
                    </Box>
                </Box>
            )}
        </Paper>
    );
}
