import React, { useState, useCallback } from 'react';
import { Agentation } from "agentation";
import Navbar from "./components/layout/Navbar";
import MeetingSummariesPage from "./features/meeting-reports/components/MeetingSummariesPage";
import {
    ToastProvider,
    OfflineBanner,
    SlowNetworkBanner,
    SessionExpiredModal,
    ErrorBoundary
} from "./components/feedback";

function App() {
    const [resetTrigger, setResetTrigger] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeDashboardTab, setActiveDashboardTab] = useState('meetings'); // 'meetings' | 'calendar'

    const handleLogoClick = useCallback(() => {
        if (typeof window !== 'undefined') {
            if (window.location.search) {
                window.history.pushState({}, '', window.location.pathname);
                window.dispatchEvent(new PopStateEvent('popstate'));
            }
        }
        setSearchQuery('');
        setActiveDashboardTab('meetings');
        setResetTrigger(prev => prev + 1);
    }, []);

    const handleSelectTab = useCallback((tab) => {
        setActiveDashboardTab(tab);
        if (tab === 'meetings' && typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            if (url.searchParams.has('tab')) {
                url.searchParams.delete('tab');
                window.history.replaceState({}, '', url.pathname + (url.search || ''));
            }
        }
    }, []);

    return (
        <ToastProvider>
            <div className="flex flex-col h-full w-full bg-canvas-bg overflow-hidden relative">
                {/* State 4: Global Offline Banner */}
                <OfflineBanner />

                <Navbar
                    onLogoClick={handleLogoClick}
                    activeDashboardTab={activeDashboardTab}
                    onSelectTab={handleSelectTab}
                />

                <main className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
                    <ErrorBoundary title="Operational Dashboard Encountered an Error">
                        <MeetingSummariesPage
                            resetTrigger={resetTrigger}
                            searchQuery={searchQuery}
                            setSearchQuery={setSearchQuery}
                            activeDashboardTab={activeDashboardTab}
                            setActiveDashboardTab={handleSelectTab}
                        />
                    </ErrorBoundary>
                </main>

                {/* State 5: Slow Network Floating Banner */}
                <SlowNetworkBanner />

                {/* State 8: Session Expired Modal (HTTP 401) */}
                <SessionExpiredModal />

                {process.env.NODE_ENV === "development" && <Agentation />}
            </div>
        </ToastProvider>
    );
}

export default App;
