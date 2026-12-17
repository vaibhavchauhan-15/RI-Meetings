import React, { useRef } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';

/**
 * Top Sub-Header Bar for Meeting Summaries & Calendar Workspace
 * - Short crisp title or Back pill on the left (no subtitles or extra badges)
 * - Clean full-width mobile / pill desktop Search Box on the right
 */
export function MeetingHeaderBar({
    selectedMeeting,
    onBackToStream,
    activeDashboardTab,
    searchQuery = '',
    onSearchChange
}) {
    const isCalendar = activeDashboardTab === 'calendar';
    const inputRef = useRef(null);

    return (
        <div className="flex flex-row items-center justify-between gap-2.5 sm:gap-4 py-0.5 flex-shrink-0 select-none">
            {/* Left: Short Contextual Heading or Back Pill */}
            <div className="flex items-center min-w-0 flex-shrink-0">
                {selectedMeeting && !isCalendar ? (
                    <button
                        type="button"
                        onClick={onBackToStream}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-slate-700 hover:text-slate-950 py-1.5 px-3 sm:px-3.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 transition-all cursor-pointer shadow-2xs active:scale-95 group min-h-[40px] whitespace-nowrap"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 group-hover:text-theme-breakdown transition-transform duration-200 group-hover:-translate-x-0.5 flex-shrink-0" />
                        <span className="min-[390px]:hidden">Back</span>
                        <span className="hidden min-[390px]:inline">Back to Meetings</span>
                    </button>
                ) : (
                    <h1 className="text-base sm:text-xl font-bold text-slate-900 tracking-tight leading-tight whitespace-nowrap">
                        {isCalendar ? '2026 Calendar' : 'Daily Meetings'}
                    </h1>
                )}
            </div>

            {/* Right: Search Pill Input (Reports tab only, single-row aligned) */}
            {!isCalendar && onSearchChange && (
                <div className="flex-1 min-w-0 sm:flex-none sm:w-[320px] lg:w-[350px] ml-auto">
                    <div className="relative flex items-center w-full group">
                        <Search className="absolute left-3 sm:left-3.5 text-slate-400 pointer-events-none w-4 h-4 flex-shrink-0 transition-colors duration-200 group-focus-within:text-theme-breakdown" />
                        <input
                            id="global-meeting-search"
                            ref={inputRef}
                            type="text"
                            className="w-full h-10 pl-9 sm:pl-10 pr-8 text-xs sm:text-[13px] bg-white hover:bg-slate-50/60 focus:bg-white border border-slate-200/90 rounded-full focus:border-theme-breakdown focus:ring-2 focus:ring-blue-100/80 outline-none transition-all text-slate-900 placeholder:text-slate-400 font-medium shadow-2xs"
                            placeholder="Search dates, sites..."
                            value={searchQuery}
                            onChange={(e) => onSearchChange(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                    onSearchChange('');
                                    if (inputRef.current) inputRef.current.blur();
                                }
                            }}
                            aria-label="Search meetings across archive"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                className="absolute right-1.5 w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all active:scale-90 cursor-pointer"
                                onClick={() => {
                                    onSearchChange('');
                                    if (inputRef.current) inputRef.current.focus();
                                }}
                                title="Clear search"
                                aria-label="Clear search query"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default MeetingHeaderBar;
