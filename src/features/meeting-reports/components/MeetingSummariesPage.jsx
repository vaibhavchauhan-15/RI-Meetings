import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { ChevronUp } from 'lucide-react';
import { useMeetingData } from '../hooks/useMeetingData.js';
import { useMeetingUrlSync } from '../hooks/useMeetingUrlSync.js';
import { useTextHighlighter } from '../hooks/useTextHighlighter.js';
import { searchMeetings, getChronologicalNavigation } from '../utils/searchEngine.js';
import MeetingHeaderBar from './MeetingHeaderBar.jsx';
import MonthFilterBar from './MonthFilterBar.jsx';
import MeetingList from './MeetingList.jsx';
import MeetingDetailDocument from './MeetingDetailDocument.jsx';
import TextHighlightPopup from './TextHighlightPopup.jsx';
import { MeetingDocumentSkeleton } from '../../../components/ui/Skeleton.jsx';
import { ErrorBoundary, InlineError, PermissionDenied, useToast } from '../../../components/feedback/index.js';
import { authEvents } from '../../../lib/events/authEvents.js';
import PresentationOverlay from '../../../components/shared/PresentationOverlay.jsx';
import HolidayCalendar from '../../holidays/components/HolidayCalendar.jsx';

/**
 * Reach International Operations - Meeting Summaries & Holiday Calendar Dashboard
 * Clean, lightweight layout optimized for both Web and Mobile/Native apps:
 * - Short header + integrated search bar
 * - Clean month pill selector without redundant filter rows
 * - Responsive 1/2/3-column meeting card grid and operational detail document
 */
export default function MeetingSummariesPage({
    searchQuery = '',
    setSearchQuery,
    selectedMeeting: controlledSelectedMeeting,
    setSelectedMeeting: controlledSetSelectedMeeting,
    activeDashboardTab: controlledActiveTab,
    setActiveDashboardTab: controlledSetActiveTab,
    resetTrigger
}) {
    const toast = useToast();

    const handleRemoteMeetingChange = useCallback((payload) => {
        const displayTitle = payload?.new?.title || payload?.new?.date || 'Daily report';
        toast.info(`Meeting report synced automatically (${displayTitle}).`, 'Live Update');
    }, [toast]);

    const {
        yearsData,
        selectedYear,
        setSelectedYear,
        selectedMonth,
        setSelectedMonth,
        monthData,
        searchIndex,
        selectedMeetingMeta: hookSelectedMeetingMeta,
        setSelectedMeetingMeta: hookSetSelectedMeetingMeta,
        fullMeetingDetail,
        setFullMeetingDetail,
        isLoadingInitial,
        isLoadingMonth,
        isLoadingMeeting,
        error,
        clearError,
        refreshData
    } = useMeetingData({ onRemoteMeetingChange: handleRemoteMeetingChange });

    const selectedMeetingMeta = controlledSelectedMeeting !== undefined ? controlledSelectedMeeting : hookSelectedMeetingMeta;
    const setSelectedMeetingMeta = controlledSetSelectedMeeting || hookSetSelectedMeetingMeta;

    const [localSearchQuery, setLocalSearchQuery] = useState('');
    const currentSearchQuery = setSearchQuery ? searchQuery : localSearchQuery;
    const updateSearchQuery = setSearchQuery || setLocalSearchQuery;

    const [localDashboardTab, setLocalDashboardTab] = useState('meetings');
    const activeDashboardTab = controlledActiveTab !== undefined ? controlledActiveTab : localDashboardTab;
    const setActiveDashboardTab = controlledSetActiveTab || setLocalDashboardTab;

    const [calendarSelectedDate, setCalendarSelectedDate] = useState(null);
    const [isPresentationMode, setIsPresentationMode] = useState(false);
    const [showScrollTop, setShowScrollTop] = useState(false);
    const [forbiddenResource, setForbiddenResource] = useState(null);

    useEffect(() => {
        const unsubscribe = authEvents.on('permission_denied', (payload) => {
            setForbiddenResource(payload?.context || 'Operational Meeting Data');
        });
        return () => unsubscribe();
    }, []);

    // DOM Refs
    const pageContainerRef = useRef(null);
    const documentCardRef = useRef(null);
    const cardsContainerRef = useRef(null);
    const documentContainerRef = useRef(null);
    const calendarContainerRef = useRef(null);

    // Text selection highlighter
    const meetingKey = selectedMeetingMeta?.id || selectedMeetingMeta?.date || 'default';
    const {
        highlights,
        selectionPopup,
        setSelectionPopup,
        applyTextHighlight,
        undoHighlight,
        clearHighlights,
        canUndoHighlight
    } = useTextHighlighter({
        containerRef: documentCardRef,
        meetingKey
    });

    // Bi-directional URL Parameter Synchronization
    useMeetingUrlSync({
        searchQuery: currentSearchQuery,
        setSearchQuery: updateSearchQuery,
        selectedMeetingMeta,
        setSelectedMeetingMeta,
        activeDashboardTab,
        setActiveDashboardTab,
        searchIndex
    });

    // Search & Active Meetings
    const isSearching = Boolean(currentSearchQuery && currentSearchQuery.trim().length > 0);

    const searchResults = useMemo(() => {
        if (!isSearching) return [];
        return searchMeetings(currentSearchQuery, searchIndex);
    }, [isSearching, currentSearchQuery, searchIndex]);

    const displayMeetings = useMemo(() => {
        if (isSearching) return searchResults;
        return monthData?.meetings || [];
    }, [isSearching, searchResults, monthData]);

    const { prevMeeting, nextMeeting } = useMemo(() => {
        if (!selectedMeetingMeta || !yearsData?.chronologicalSequence) {
            return { prevMeeting: null, nextMeeting: null };
        }
        return getChronologicalNavigation(selectedMeetingMeta.date, yearsData.chronologicalSequence);
    }, [selectedMeetingMeta, yearsData]);

    const activeMeetingDoc = fullMeetingDetail || selectedMeetingMeta;

    // Reset Trigger (Logo click)
    useEffect(() => {
        if (resetTrigger) {
            setSelectedMeetingMeta(null);
            setFullMeetingDetail(null);
            updateSearchQuery('');
            setIsPresentationMode(false);
            setSelectionPopup(null);
            setActiveDashboardTab('meetings');
            setCalendarSelectedDate(null);
            cardsContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            pageContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            documentContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [resetTrigger]);

    // When user types a search while on Calendar tab, automatically bring them to Reports search results
    useEffect(() => {
        if (isSearching && activeDashboardTab === 'calendar') {
            setActiveDashboardTab('meetings');
        }
    }, [isSearching, activeDashboardTab, setActiveDashboardTab]);

    // Clear deep-linked calendar date when returning to Reports so fresh Calendar visits default to today
    useEffect(() => {
        if (activeDashboardTab === 'meetings') {
            setCalendarSelectedDate(null);
        }
    }, [activeDashboardTab]);

    // Reset presentation mode & selection popup when changing meetings
    useEffect(() => {
        setIsPresentationMode(false);
        setSelectionPopup(null);
    }, [selectedMeetingMeta]);

    // Scroll tracking for Scroll-to-Top button
    useEffect(() => {
        const handleScroll = () => {
            const docScroll = documentContainerRef.current?.scrollTop || 0;
            const pageScroll = pageContainerRef.current?.scrollTop || 0;
            const cardsScroll = cardsContainerRef.current?.scrollTop || 0;
            const calScroll = calendarContainerRef.current?.scrollTop || 0;
            const winScroll = typeof window !== 'undefined' ? (window.scrollY || document.documentElement?.scrollTop || 0) : 0;
            const maxScroll = Math.max(docScroll, pageScroll, cardsScroll, calScroll, winScroll);
            setShowScrollTop(maxScroll > 160);
        };

        const docEl = documentContainerRef.current;
        const pageEl = pageContainerRef.current;
        const cardsEl = cardsContainerRef.current;
        const calEl = calendarContainerRef.current;

        docEl?.addEventListener('scroll', handleScroll, { passive: true });
        pageEl?.addEventListener('scroll', handleScroll, { passive: true });
        cardsEl?.addEventListener('scroll', handleScroll, { passive: true });
        calEl?.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('scroll', handleScroll, { passive: true });

        handleScroll();

        return () => {
            docEl?.removeEventListener('scroll', handleScroll);
            pageEl?.removeEventListener('scroll', handleScroll);
            cardsEl?.removeEventListener('scroll', handleScroll);
            calEl?.removeEventListener('scroll', handleScroll);
            window.removeEventListener('scroll', handleScroll);
        };
    }, [selectedMeetingMeta, isLoadingMeeting, activeDashboardTab]);

    const scrollToTop = useCallback(() => {
        documentContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        pageContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        cardsContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        calendarContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, []);

    const handleSelectMeeting = useCallback((meta) => {
        setSelectedMeetingMeta(meta);
        setActiveDashboardTab('meetings');
        documentContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        pageContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, [setSelectedMeetingMeta, setActiveDashboardTab]);

    const handleBackToStream = useCallback(() => {
        setSelectedMeetingMeta(null);
        setFullMeetingDetail(null);
    }, [setSelectedMeetingMeta, setFullMeetingDetail]);

    const handleOpenCalendarForDate = useCallback((isoDate) => {
        if (isoDate) {
            setCalendarSelectedDate(isoDate);
            setActiveDashboardTab('calendar');
        }
    }, [setActiveDashboardTab]);

    const handleHeaderSearchChange = useCallback((value) => {
        updateSearchQuery(value);
        if (value && value.trim().length > 0) {
            if (selectedMeetingMeta) {
                setSelectedMeetingMeta(null);
                setFullMeetingDetail(null);
            }
            if (activeDashboardTab === 'calendar') {
                setActiveDashboardTab('meetings');
            }
        }
    }, [updateSearchQuery, selectedMeetingMeta, setSelectedMeetingMeta, setFullMeetingDetail, activeDashboardTab, setActiveDashboardTab]);

    if (forbiddenResource) {
        return (
            <div className="flex-1 w-full h-full min-h-0 bg-canvas-bg flex items-center justify-center p-4 sm:p-6">
                <PermissionDenied
                    resource={forbiddenResource}
                    requiredRole="Operations Manager / Supervisor"
                    onReturnHome={() => setForbiddenResource(null)}
                />
            </div>
        );
    }

    const scrollTopOffsetClass = process.env.NODE_ENV === 'development'
        ? 'bottom-20 right-5 sm:bottom-6 sm:right-[76px]'
        : 'bottom-5 right-5 sm:bottom-6 sm:right-6';

    return (
        <div
            ref={pageContainerRef}
            className="flex-1 w-full h-full min-h-0 bg-canvas-bg flex flex-col overflow-y-auto overflow-x-hidden relative p-3 sm:p-4 lg:p-6"
        >
            <div className="max-w-[1520px] w-full mx-auto flex-1 flex flex-col gap-3 sm:gap-4 min-h-0">
                {/* 1. Sub-Header Bar: Short Title/Back + Search Pill */}
                <MeetingHeaderBar
                    selectedMeeting={selectedMeetingMeta}
                    onBackToStream={handleBackToStream}
                    activeDashboardTab={activeDashboardTab}
                    searchQuery={currentSearchQuery}
                    onSearchChange={handleHeaderSearchChange}
                />

                {/* Database / Network Error Banner */}
                {error && (
                    <InlineError
                        error={error}
                        variant="card"
                        onRetry={refreshData}
                        onDismiss={clearError}
                    />
                )}

                {/* 2. Active Workspace: Calendar View OR Reports View */}
                {activeDashboardTab === 'calendar' ? (
                    <div
                        ref={calendarContainerRef}
                        className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar pb-24 overscroll-contain"
                    >
                        <ErrorBoundary
                            title="Calendar view unavailable"
                            message="An unexpected error occurred while rendering the holiday calendar."
                            onReset={() => setActiveDashboardTab('meetings')}
                        >
                            <HolidayCalendar
                                initialDate={calendarSelectedDate}
                            />
                        </ErrorBoundary>
                    </div>
                ) : (
                    <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-3 overflow-hidden">
                        {/* Clean Month Switcher Strip (in Stream View) */}
                        {!selectedMeetingMeta && (
                            <MonthFilterBar
                                yearsData={yearsData}
                                selectedYear={selectedYear}
                                onSelectYear={setSelectedYear}
                                selectedMonth={selectedMonth}
                                onSelectMonth={setSelectedMonth}
                                isSearching={isSearching}
                                searchQuery={currentSearchQuery}
                                onClearSearch={() => updateSearchQuery('')}
                            />
                        )}

                        {/* Document View vs Stream Grid View */}
                        {selectedMeetingMeta ? (
                            <div
                                ref={documentContainerRef}
                                className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden sm:pr-0.5 custom-scrollbar pb-24 overscroll-contain"
                            >
                                {isLoadingMeeting ? (
                                    <MeetingDocumentSkeleton />
                                ) : (
                                    <ErrorBoundary
                                        title="Unable to load meeting document"
                                        message="An error occurred while loading this meeting report. You can return to the meeting list or retry."
                                        onReset={handleBackToStream}
                                    >
                                        <MeetingDetailDocument
                                            meeting={activeMeetingDoc}
                                            prevMeeting={prevMeeting}
                                            nextMeeting={nextMeeting}
                                            onSelectMeeting={handleSelectMeeting}
                                            onOpenPresentation={() => setIsPresentationMode(true)}
                                            onOpenCalendar={handleOpenCalendarForDate}
                                            contentRef={documentCardRef}
                                        />
                                    </ErrorBoundary>
                                )}
                            </div>
                        ) : (
                            <MeetingList
                                meetings={displayMeetings}
                                selectedMeetingId={selectedMeetingMeta?.id}
                                onSelectMeeting={handleSelectMeeting}
                                onOpenCalendar={handleOpenCalendarForDate}
                                isLoading={isLoadingInitial || isLoadingMonth}
                                isSearching={isSearching}
                                searchQuery={currentSearchQuery}
                                onClearSearch={() => updateSearchQuery('')}
                                isSidebarOpen={false}
                                containerRef={cardsContainerRef}
                            />
                        )}
                    </div>
                )}
            </div>

            {/* Floating Scroll-to-Top Button */}
            {showScrollTop && (
                <button
                    type="button"
                    onClick={scrollToTop}
                    className={`fixed ${scrollTopOffsetClass} z-50 w-11 h-11 rounded-full bg-slate-900/95 hover:bg-slate-900 text-white shadow-xl hover:shadow-2xl border border-slate-700/50 backdrop-blur-sm transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-90 animate-fade-in group`}
                    title="Scroll to top"
                    aria-label="Scroll to top"
                >
                    <ChevronUp className="w-5 h-5 transition-transform duration-200 group-hover:-translate-y-0.5" />
                </button>
            )}

            {/* Text Selection Quick Highlighter Popup */}
            {!isPresentationMode && (
                <TextHighlightPopup
                    selectionPopup={selectionPopup}
                    onApplyHighlight={applyTextHighlight}
                    onClose={() => setSelectionPopup(null)}
                />
            )}

            {/* PowerPoint-style Presentation Mode Overlay */}
            {isPresentationMode && activeMeetingDoc && (
                <PresentationOverlay
                    containerRef={pageContainerRef}
                    contentRef={documentCardRef}
                    meetingTitle={activeMeetingDoc.title || activeMeetingDoc.dateFormatted || 'Daily Operational Meeting'}
                    onClose={() => setIsPresentationMode(false)}
                    highlights={highlights}
                    onApplyHighlight={applyTextHighlight}
                    onUndoHighlight={undoHighlight}
                    onClearHighlights={clearHighlights}
                    canUndoHighlight={canUndoHighlight}
                />
            )}
        </div>
    );
}
