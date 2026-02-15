import { createContext, useContext, useState, ReactNode } from 'react';

interface RefreshContextType {
    refreshCount: number;
    triggerRefresh: () => void;
}

const RefreshContext = createContext<RefreshContextType | undefined>(undefined);

export function RefreshProvider({ children }: { children: ReactNode }) {
    const [refreshCount, setRefreshCount] = useState(0);

    const triggerRefresh = () => {
        setRefreshCount(prev => prev + 1);
    };

    return (
        <RefreshContext.Provider value={{ refreshCount, triggerRefresh }}>
            {children}
        </RefreshContext.Provider>
    );
}

export function useRefresh() {
    const context = useContext(RefreshContext);
    if (context === undefined) {
        throw new Error('useRefresh must be used within a RefreshProvider');
    }
    return context;
}
