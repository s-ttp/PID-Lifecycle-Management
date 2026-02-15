import { useState, useRef, useEffect } from 'react';
import {
    Box,
    Paper,
    IconButton,
    TextField,
    Typography,
    Fab,
    Slide,
    Avatar,
    CircularProgress,
    Chip,
    useTheme,
    alpha
} from '@mui/material';
import {
    Chat as ChatIcon,
    Close as CloseIcon,
    Send as SendIcon,
    SmartToy as BotIcon,
    Person as PersonIcon,
    CheckCircle as ActionIcon,
} from '@mui/icons-material';
import { api } from '../api';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    actions?: Array<{
        function: string;
        args: Record<string, unknown>;
        result: Record<string, unknown>;
    }>;
}

interface ChatWindowProps {
    pidId?: number;
    onPidCreated?: (pidId: number) => void;
    onPidUpdated?: () => void;
}

export default function ChatWindow({ pidId, onPidCreated, onPidUpdated }: ChatWindowProps) {
    const theme = useTheme();
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: pidId
                ? "Hi! I can help you update this PID. What would you like to change?"
                : "Hi! I can help you create or update PIDs. What would you like to do?",
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [currentPidId, setCurrentPidId] = useState<number | undefined>(pidId);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Reset chat if moving to a different PID context
        // But don't reset if we just created this PID (handled by handleSend logic)
        if (pidId !== currentPidId) {
            setMessages([
                {
                    role: 'assistant',
                    content: pidId
                        ? "Hi! I can help you update this PID. What would you like to change?"
                        : "Hi! I can help you create or update PIDs. What would you like to do?",
                },
            ]);
            setCurrentPidId(pidId);
        }
    }, [pidId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || loading) return;

        const userMessage = input.trim();
        setInput('');
        setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
        setLoading(true);

        try {
            // Build conversation history for context
            const conversationHistory = messages.map((m) => ({
                role: m.role,
                content: m.content,
            }));

            const response = await api.chat(userMessage, currentPidId, conversationHistory);

            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: response.response,
                    actions: response.actions,
                },
            ]);

            // Update PID ID if a new one was created
            if (response.pid_id && response.pid_id !== currentPidId) {
                setCurrentPidId(response.pid_id);
                if (onPidCreated) {
                    onPidCreated(response.pid_id);
                }
            }

            // Notify parent if PID was updated
            if (response.actions && response.actions.length > 0 && onPidUpdated) {
                onPidUpdated();
            }
        } catch (error) {
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: 'Sorry, I encountered an error. Please try again.',
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const formatActionName = (name: string) => {
        return name
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
    };

    return (
        <>
            {/* Floating action button */}
            <Fab
                color="primary"
                onClick={() => setOpen(true)}
                sx={{
                    position: 'fixed',
                    bottom: 24,
                    right: 24,
                    background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                    boxShadow: `0 8px 24px ${alpha(theme.palette.primary.main, 0.4)}`,
                    display: open ? 'none' : 'flex',
                    zIndex: 1000,
                    transition: 'transform 0.2s',
                    '&:hover': {
                        transform: 'scale(1.05)',
                    }
                }}
            >
                <ChatIcon />
            </Fab>

            {/* Chat window */}
            <Slide direction="up" in={open} mountOnEnter unmountOnExit>
                <Paper
                    elevation={12}
                    sx={{
                        position: 'fixed',
                        bottom: 24,
                        right: 24,
                        width: 400,
                        height: 'min(600px, calc(100vh - 48px))',
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: 3,
                        overflow: 'hidden',
                        zIndex: 1250,
                        bgcolor: 'background.paper',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        backdropFilter: 'blur(20px)',
                        boxShadow: `0 20px 40px -5px ${alpha('#000000', 0.4)}`,
                    }}
                >
                    {/* Header */}
                    <Box
                        sx={{
                            p: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)} 0%, ${alpha(theme.palette.secondary.main, 0.05)} 100%)`,
                            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Avatar
                                sx={{
                                    width: 36,
                                    height: 36,
                                    background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                                    boxShadow: `0 4px 8px ${alpha(theme.palette.primary.main, 0.3)}`,
                                }}
                            >
                                <BotIcon sx={{ fontSize: 20 }} />
                            </Avatar>
                            <Box>
                                <Typography variant="subtitle2" fontWeight={700}>
                                    PID Assistant
                                </Typography>
                                {currentPidId && (
                                    <Typography variant="caption" sx={{ color: 'primary.light', fontWeight: 500 }}>
                                        Working on PID #{currentPidId}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                        <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: 'text.secondary', '&:hover': { color: 'text.primary', bgcolor: 'rgba(255,255,255,0.05)' } }}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Box>

                    {/* Messages */}
                    <Box
                        sx={{
                            flex: 1,
                            overflow: 'auto',
                            p: 2.5,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 2.5,
                        }}
                    >
                        {messages.map((message, index) => (
                            <Box
                                key={index}
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: message.role === 'user' ? 'flex-end' : 'flex-start',
                                }}
                            >
                                <Box
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'flex-end',
                                        gap: 1.5,
                                        maxWidth: '85%',
                                        flexDirection: message.role === 'user' ? 'row-reverse' : 'row',
                                    }}
                                >
                                    <Avatar
                                        sx={{
                                            width: 30,
                                            height: 30,
                                            // Ensure user avatar stands out
                                            bgcolor: message.role === 'user' ? alpha(theme.palette.info.main, 0.9) : alpha(theme.palette.background.paper, 0.8),
                                            border: '1px solid rgba(255,255,255,0.1)',
                                        }}
                                    >
                                        {message.role === 'user' ? (
                                            <PersonIcon sx={{ fontSize: 16 }} />
                                        ) : (
                                            <BotIcon sx={{ fontSize: 16, color: theme.palette.primary.light }} />
                                        )}
                                    </Avatar>
                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: 1.5,
                                            px: 2,
                                            borderRadius: 2.5,
                                            background:
                                                message.role === 'user'
                                                    ? `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`
                                                    : 'rgba(255, 255, 255, 0.05)',
                                            border:
                                                message.role === 'assistant'
                                                    ? '1px solid rgba(255, 255, 255, 0.08)'
                                                    : 'none',
                                            boxShadow: message.role === 'user'
                                                ? `0 4px 12px ${alpha(theme.palette.primary.main, 0.2)}`
                                                : 'none',
                                            borderBottomRightRadius: message.role === 'user' ? 4 : 20,
                                            borderBottomLeftRadius: message.role === 'user' ? 20 : 4,
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                                            {message.content}
                                        </Typography>
                                    </Paper>
                                </Box>

                                {/* Show actions taken */}
                                {message.actions && message.actions.length > 0 && (
                                    <Box
                                        sx={{
                                            mt: 1.5,
                                            ml: 6.5,
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            gap: 0.8,
                                        }}
                                    >
                                        {message.actions.map((action, i) => (
                                            <Chip
                                                key={i}
                                                icon={<ActionIcon sx={{ fontSize: 14 }} />}
                                                label={formatActionName(action.function)}
                                                size="small"
                                                sx={{
                                                    backgroundColor: alpha(theme.palette.success.main, 0.1),
                                                    color: theme.palette.success.light,
                                                    border: `1px solid ${alpha(theme.palette.success.main, 0.2)}`,
                                                    fontSize: '0.75rem',
                                                    height: 26,
                                                }}
                                            />
                                        ))}
                                    </Box>
                                )}
                            </Box>
                        ))}

                        {loading && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ml: 1 }}>
                                <Avatar
                                    sx={{
                                        width: 30,
                                        height: 30,
                                        bgcolor: alpha(theme.palette.background.paper, 0.8),
                                        border: '1px solid rgba(255,255,255,0.1)',
                                    }}
                                >
                                    <BotIcon sx={{ fontSize: 16, color: theme.palette.primary.light }} />
                                </Avatar>
                                <CircularProgress size={16} sx={{ color: theme.palette.text.secondary }} />
                            </Box>
                        )}

                        <div ref={messagesEndRef} />
                    </Box>

                    {/* Input */}
                    <Box
                        sx={{
                            p: 2,
                            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                            display: 'flex',
                            gap: 1.5,
                            bgcolor: alpha(theme.palette.background.default, 0.5),
                        }}
                    >
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Ask me something..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={handleKeyPress}
                            disabled={loading}
                            multiline
                            maxRows={3}
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    borderRadius: 2.5,
                                    bgcolor: 'rgba(255,255,255,0.03)',
                                    '& fieldset': { borderColor: 'transparent' },
                                    '&:hover fieldset': { borderColor: alpha(theme.palette.primary.main, 0.2) },
                                    '&.Mui-focused fieldset': { borderColor: alpha(theme.palette.primary.main, 0.5) },
                                },
                            }}
                        />
                        <IconButton
                            color="primary"
                            onClick={handleSend}
                            disabled={loading || !input.trim()}
                            sx={{
                                width: 44,
                                height: 44,
                                borderRadius: 2.5,
                                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                                '&:hover': {
                                    background: `linear-gradient(135deg, ${theme.palette.primary.light} 0%, ${theme.palette.primary.main} 100%)`,
                                    boxShadow: `0 0 15px ${alpha(theme.palette.primary.main, 0.5)}`,
                                    transform: 'scale(1.05)',
                                },
                                '&:disabled': {
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    color: 'rgba(255,255,255,0.2)'
                                },
                                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                            }}
                        >
                            <SendIcon fontSize="small" />
                        </IconButton>
                    </Box>
                </Paper>
            </Slide>
        </>
    );
}
