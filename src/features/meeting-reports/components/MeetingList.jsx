import React from 'react';
import { CalendarX2 } from 'lucide-react';
import MeetingCard from './MeetingCard.jsx';
import { MeetingCardSkeleton } from '../../../components/ui/Skeleton.jsx';
import { EmptyState, NoSearchResults } from '../../../components/feedback/index.js';
import { Button } from '../../../components/ui/Button.jsx';
import { STATE_MESSAGES } from '../../../lib/constants/messages.js';

/**
 * MeetingList Component — Phase 1 Bento Grid
 * Renders responsive 1/2/3-column card grid depending on whether the Calendar side panel is open.
 */
export function MeetingList({
    meetings = [],
    selectedMeetingId,
    onSelectMeeting,
    onOpenCalendar,
    isLoading = false,
    isSearching = false,
    searchQuery = '',
    onClearSearch,
    isFiltered = false,
    onResetFilter,
    isSidebarOpen = false,
    containerRef
}) {
    const gridColsClass = isSidebarOpen
        ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

    if (isLoading) {
        return (
            <div className={`grid ${gridColsClass} gap-3 sm:gap-3.5 overflow-y-auto sm:pr-1 custom-scrollbar pb-20`}>
                <MeetingCardSkeleton />
                <MeetingCardSkeleton />
                <MeetingCardSkeleton />
                <MeetingCardSkeleton />
                <MeetingCardSkeleton />
                <MeetingCardSkeleton />
            </div>
        );
    }

    if (isSearching && meetings.length === 0) {
        return (
            <div className="p-4 sm:p-6 bg-white rounded-[22px] border border-slate-200/80 shadow-bento">
                <NoSearchResults
                    query={searchQuery}
                    onClear={onClearSearch}
                    onClearSearch={onClearSearch}
                    suggestions={[
                        'Check for typos in machine models or site names',
                        'Search by date format: "26-10-2026" or "2026-10-26"',
                        'Search by stakeholder (e.g. "Raj Kishore", "Pradeep", "Dheeraj")',
                        'Search by component (e.g. "cylinder", "battery", "pipe", "cable")'
                    ]}
                />
            </div>
        );
    }

    if (!isSearching && meetings.length === 0) {
        return (
            <div className="p-4 sm:p-6 bg-white rounded-[22px] border border-slate-200/80 shadow-bento">
                <EmptyState
                    icon={CalendarX2}
                    title={isFiltered ? 'No Matching Days in This Filter' : STATE_MESSAGES.empty.meetingsTitle}
                    description={isFiltered ? 'No records match the selected day category for this month.' : STATE_MESSAGES.empty.meetingsDescription}
                    action={isFiltered && onResetFilter ? (
                        <Button variant="outline" size="sm" shape="pill" onClick={onResetFilter}>
                            Show All Days
                        </Button>
                    ) : undefined}
                />
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className="flex-1 min-h-0 overflow-y-auto sm:pr-1 custom-scrollbar pb-20"
        >
            <div className={`grid ${gridColsClass} gap-3 sm:gap-3.5 auto-rows-fr`}>
                {meetings.map((meeting) => {
                    const meetingId = meeting.id || `meet-${meeting.date}`;
                    const isSelected = selectedMeetingId === meetingId || selectedMeetingId === meeting.date;

                    return (
                        <MeetingCard
                            key={meetingId}
                            meeting={meeting}
                            isSelected={isSelected}
                            onSelect={onSelectMeeting}
                            onOpenCalendar={onOpenCalendar}
                        />
                    );
                })}
            </div>
        </div>
    );
}

export default MeetingList;
