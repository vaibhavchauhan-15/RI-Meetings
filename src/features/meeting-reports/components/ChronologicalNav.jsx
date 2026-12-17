import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateDDMMYYYY } from '../utils/meetingDateUtils.js';

/**
 * Chronological Navigation Bar at bottom of operational document
 * Clean bento card buttons with crisp rounded icons and balanced spacing.
 */
export function ChronologicalNav({
    prevMeeting,
    nextMeeting,
    onSelectMeeting
}) {
    if (!prevMeeting && !nextMeeting) return null;

    const prevDate = prevMeeting ? formatDateDDMMYYYY(prevMeeting.date || prevMeeting.dateDisplay || prevMeeting.title) : '';
    const nextDate = nextMeeting ? formatDateDDMMYYYY(nextMeeting.date || nextMeeting.dateDisplay || nextMeeting.title) : '';

    return (
        <nav
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 pt-5 sm:pt-6 border-t border-slate-100 mt-4"
            aria-label="Chronological Meeting Navigation"
        >
            {/* Previous Meeting Card */}
            {prevMeeting ? (
                <button
                    type="button"
                    onClick={() => onSelectMeeting(prevMeeting)}
                    className="w-full flex items-center gap-3 p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-[#00a8cc] hover:shadow-bento transition-all cursor-pointer group active:scale-[0.98] min-h-[52px] text-left"
                    aria-label={`Previous meeting: ${prevDate}`}
                >
                    <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80 group-hover:bg-[#00a8cc]/10 group-hover:border-[#00a8cc]/30 text-slate-500 group-hover:text-[#00a8cc] flex items-center justify-center flex-shrink-0 transition-colors shadow-2xs">
                        <ChevronLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                    </div>
                    <div className="flex flex-col min-w-0">
                        <span className="text-[10px] text-slate-400 group-hover:text-[#00a8cc] font-bold uppercase tracking-wider truncate transition-colors">
                            Previous Meeting
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-slate-950 truncate tabular-nums">
                            {prevDate}
                        </span>
                    </div>
                </button>
            ) : (
                <div className="flex items-center gap-3 p-3 sm:p-3.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 min-h-[52px] opacity-60 select-none">
                    <div className="w-9 h-9 rounded-full bg-slate-200/60 text-slate-400 flex items-center justify-center flex-shrink-0">
                        <ChevronLeft className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="flex flex-col min-w-0">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider truncate">Oldest Archive</span>
                        <span className="text-xs sm:text-sm font-medium text-slate-400 truncate">First Meeting</span>
                    </div>
                </div>
            )}

            {/* Next Meeting Card */}
            {nextMeeting ? (
                <button
                    type="button"
                    onClick={() => onSelectMeeting(nextMeeting)}
                    className="w-full flex items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-[#00a8cc] hover:shadow-bento transition-all cursor-pointer group active:scale-[0.98] min-h-[52px] text-right"
                    aria-label={`Next meeting: ${nextDate}`}
                >
                    <div className="flex flex-col min-w-0 text-right flex-1">
                        <span className="text-[10px] text-slate-400 group-hover:text-[#00a8cc] font-bold uppercase tracking-wider truncate transition-colors">
                            Next Meeting
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-slate-950 truncate tabular-nums">
                            {nextDate}
                        </span>
                    </div>
                    <div className="w-9 h-9 rounded-full bg-white border border-slate-200/80 group-hover:bg-[#00a8cc]/10 group-hover:border-[#00a8cc]/30 text-slate-500 group-hover:text-[#00a8cc] flex items-center justify-center flex-shrink-0 transition-colors shadow-2xs">
                        <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </div>
                </button>
            ) : (
                <div className="flex items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 min-h-[52px] opacity-60 select-none text-right">
                    <div className="flex flex-col min-w-0 text-right flex-1">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider truncate">Latest Archive</span>
                        <span className="text-xs sm:text-sm font-medium text-slate-400 truncate">Latest Meeting</span>
                    </div>
                    <div className="w-9 h-9 rounded-full bg-slate-200/60 text-slate-400 flex items-center justify-center flex-shrink-0">
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                </div>
            )}
        </nav>
    );
}

export default ChronologicalNav;
