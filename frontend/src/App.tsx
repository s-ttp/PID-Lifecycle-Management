import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from './AuthContext';
import { RefreshProvider } from './RefreshContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import PIDList from './pages/PIDList';
import PIDWorkspace from './pages/PIDWorkspace';
import Layout from './components/Layout';

function PrivateRoute({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <Layout>{children}</Layout>;
}

export default function App() {
    return (
        <RefreshProvider>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route
                    path="/"
                    element={
                        <PrivateRoute>
                            <Dashboard />
                        </PrivateRoute>
                    }
                />
                <Route
                    path="/pids"
                    element={
                        <PrivateRoute>
                            <PIDList />
                        </PrivateRoute>
                    }
                />
                <Route
                    path="/pids/:id"
                    element={
                        <PrivateRoute>
                            <PIDWorkspace />
                        </PrivateRoute>
                    }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </RefreshProvider>
    );
}
