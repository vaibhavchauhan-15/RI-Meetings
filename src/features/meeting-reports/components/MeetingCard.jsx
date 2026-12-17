import React from 'react';
import {
    Calendar,
    Sun,
    PartyPopper,
    ArrowRight,
    WifiOff,
    CalendarX,
    CalendarMinus,
    Package,
    Pin,
    UserCheck,
    Wrench,
    CheckCircle2
} from 'lucide-react';
import { formatDateDDMMYYYY } from '../utils/meetingDateUtils.js';
import { classifyMeetingDay, DAY_TYPES } from '../utils/meetingDayClassifier.js';

/**
 * MeetingCard Component
 * Displays a single day card in the meeting stream:
 * - Operational Meeting (with breakdown count or 0-breakdown badge + parts/directives/actions)
 * - Sunday Holiday (auto-calculated or DB-backed weekly off)
 * - Official Company Holiday (festival / national holiday)
 * - No Meeting Recorded (auto-calculated unrecorded non-Sunday day)
 * - No Meeting Held (explicit DB status)
 * - Recording Unavailable (explicit DB network connectivity issue)
 */
export function MeetingCard({
    meeting,
    isSelected = false,
    onSelect,
    onOpenCalendar
}) {
    if (!meeting) return null;

    const displayDate = formatDateDDMMYYYY(
        meeting.date || meeting.dateDisplay || meeting.dateFormatted || meeting.title
    );
    const classified = classifyMeetingDay(meeting);
    const {
        dayType,
        weekdayShort,
        holidayName,
        isSunday,
        observances,
        hasZeroBreakdowns,
        companyHolidayObj
    } = classified;

    const breakdownCount = meeting.breakdownCount ?? (Array.isArray(meeting.breakdowns) ? meeting.breakdowns.length : 0);
    const partsCount = meeting.partsCount ?? (Array.isArray(meeting.parts) ? meeting.parts.length : 0);
    const directivesCount = meeting.directivesCount ?? (Array.isArray(meeting.directives) ? meeting.directives.length : 0);
    const actionItemsCount = meeting.actionItemsCount ?? (Array.isArray(meeting.actionItems) ? meeting.actionItems.length : 0);

    // Case 1: Sunday Holiday Card
    if (dayType === DAY_TYPES.SUNDAY_HOLIDAY) {
        const subtitleText = observances && observances.length > 0
            ? `Weekly off • ${observances.join(', ')}`
            : 'Sunday weekly off — office and site fleet operations closed.';

        return (
            <div
                onClick={() => onSelect(meeting)}
                className={`p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer select-none flex items-center justify-between gap-2 group ${
                    isSelected
                        ? 'bg-rose-50/90 border-rose-400 shadow-card'
                        : 'bg-rose-50/45 hover:bg-rose-50/80 border-rose-200/80 shadow-2xs hover:shadow-xs'
                }`}
            >
                <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-[13px] font-bold text-rose-950 inline-flex items-center gap-1.5">
                            <Sun className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
                            <span>{displayDate}</span>
                            {weekdayShort && (
                                <span className="text-[10px] font-semibold text-rose-700/80">
                                    {weekdayShort}
                                </span>
                            )}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-300/80">
                            Sunday Holiday
                        </span>
                    </div>
                    <p className="text-xs text-rose-900/80 truncate">
                        {subtitleText}
                    </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                    {onOpenCalendar && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpenCalendar(meeting.date);
                            }}
                            className="text-[10px] font-bold px-2.5 py-1.5 rounded-md bg-rose-100 text-rose-900 border border-rose-300/80 hover:bg-rose-200/80 transition-colors flex items-center gap-1 cursor-pointer active:scale-95 group/btn min-h-[44px] sm:min-h-[30px]"
                            title="View in Company Holiday Calendar"
                        >
                            <span>Calendar</span>
                            <ArrowRight className="w-2.5 h-2.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // Case 2: Official Company Holiday Card (Festival / National Holiday)
    if (dayType === DAY_TYPES.COMPANY_HOLIDAY) {
        return (
            <div
                onClick={() => onSelect(meeting)}
                className={`p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer select-none flex items-center justify-between gap-2 group ${
                    isSelected
                        ? 'bg-amber-50/90 border-amber-400 shadow-card'
                        : 'bg-amber-50/45 hover:bg-amber-50/80 border-amber-200/80 shadow-2xs hover:shadow-xs'
                }`}
            >
                <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-[13px] font-bold text-amber-950 inline-flex items-center gap-1.5">
                            <PartyPopper className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                            <span>{displayDate}</span>
                            {weekdayShort && (
                                <span className="text-[10px] font-semibold text-amber-800/75">
                                    {weekdayShort}
                                </span>
                            )}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300/80">
                            {holidayName || 'Official Holiday'}
                        </span>
                        {isSunday && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200/80">
                                Sunday
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-amber-900/80 truncate">
                        Office and site fleet operations closed.
                    </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                    {onOpenCalendar && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpenCalendar(meeting.date);
                            }}
                            className="text-[10px] font-bold px-2.5 py-1.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300/80 hover:bg-amber-200/80 transition-colors flex items-center gap-1 cursor-pointer active:scale-95 group/btn min-h-[44px] sm:min-h-[30px]"
                            title="View in Company Holiday Calendar"
                        >
                            <span>Calendar</span>
                            <ArrowRight className="w-2.5 h-2.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // Case 3: Recording Unavailable (Explicit Network Connectivity Issue)
    if (dayType === DAY_TYPES.RECORDING_UNAVAILABLE) {
        return (
            <div
                onClick={() => onSelect(meeting)}
                className={`p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col gap-1 group ${
                    isSelected
                        ? 'bg-slate-100/90 border-slate-400 shadow-card'
                        : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200 shadow-2xs'
                }`}
            >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs sm:text-[13px] font-bold text-slate-800 inline-flex items-center gap-1.5">
                        <WifiOff className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                        <span>{displayDate}</span>
                        {weekdayShort && (
                            <span className="text-[10px] font-semibold text-slate-400">
                                {weekdayShort}
                            </span>
                        )}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">
                        Recording Unavailable
                    </span>
                </div>
                <p className="text-xs text-slate-600 truncate">
                    Operations meeting held; recording unavailable due to network issue.
                </p>
            </div>
        );
    }

    // Case 4: Office Open / No Meeting Held Card (Explicit DB Flag)
    if (dayType === DAY_TYPES.NO_MEETING_HELD) {
        return (
            <div
                onClick={() => onSelect(meeting)}
                className={`p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col gap-1 group ${
                    isSelected
                        ? 'bg-slate-100/90 border-slate-400 shadow-card'
                        : 'bg-white hover:bg-slate-50 border-border-light shadow-2xs'
                }`}
            >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs sm:text-[13px] font-bold text-slate-800 inline-flex items-center gap-1.5">
                        <CalendarX className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>{displayDate}</span>
                        {weekdayShort && (
                            <span className="text-[10px] font-semibold text-slate-400">
                                {weekdayShort}
                            </span>
                        )}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        No Meeting Held
                    </span>
                </div>
                <p className="text-xs text-slate-500 truncate">
                    Workshops &amp; offices operational; no formal coordination meeting.
                </p>
            </div>
        );
    }

    // Case 5: Auto-Calculated No Meeting Recorded Card (Non-Sunday day without DB meeting)
    if (dayType === DAY_TYPES.NO_MEETING_RECORDED) {
        const defaultMsg = meeting.isTodayDate
            ? 'No operational meeting recorded yet for today.'
            : 'No operational meeting was recorded for this date.';
        const subtitle = observances && observances.length > 0
            ? `${defaultMsg} (${observances[0]})`
            : defaultMsg;

        return (
            <div
                onClick={() => onSelect(meeting)}
                className={`p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col gap-1 group ${
                    isSelected
                        ? 'bg-slate-100/90 border-slate-400 border-solid shadow-card'
                        : 'bg-slate-50/65 hover:bg-slate-100/80 border-slate-200/90 border-dashed shadow-2xs'
                }`}
            >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs sm:text-[13px] font-bold text-slate-700 inline-flex items-center gap-1.5">
                        <CalendarMinus className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>{displayDate}</span>
                        {weekdayShort && (
                            <span className="text-[10px] font-semibold text-slate-400">
                                {weekdayShort}
                            </span>
                        )}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-300/80">
                        No Meeting Recorded
                    </span>
                </div>
                <p className="text-xs text-slate-500 truncate">
                    {subtitle}
                </p>
            </div>
        );
    }

    // Case 6: Standard Operational Meeting Card (including meetings with 0 breakdowns & parts/actions)
    return (
        <div
            onClick={() => onSelect(meeting)}
            className={`p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col gap-2 group ${
                isSelected
                    ? 'bg-blue-50/30 border-theme-breakdown shadow-card ring-1 ring-theme-breakdown/20'
                    : 'bg-white hover:bg-slate-50/70 border-border-light shadow-2xs hover:shadow-xs'
            }`}
        >
            {/* Header: Date, Weekday, Session tag & Breakdown Badge */}
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-theme-breakdown transition-colors">
                        {displayDate}
                    </span>
                    {weekdayShort && (
                        <span className="text-[10px] font-semibold text-slate-400">
                            {weekdayShort}
                        </span>
                    )}
                    {isSunday && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200/80">
                            Sunday Session
                        </span>
                    )}
                    {!isSunday && companyHolidayObj && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200/80">
                            {companyHolidayObj.name} Session
                        </span>
                    )}
                </div>

                {breakdownCount > 0 ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-theme-breakdown border border-blue-200/60 flex-shrink-0 inline-flex items-center gap-1">
                        <Wrench className="w-2.5 h-2.5" />
                        <span>{breakdownCount} {breakdownCount === 1 ? 'Breakdown' : 'Breakdowns'}</span>
                    </span>
                ) : hasZeroBreakdowns ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200/70 flex-shrink-0 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>0 Breakdowns</span>
                    </span>
                ) : null}
            </div>

            {/* Agenda Focus Line */}
            {meeting.focus && (
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {meeting.focus}
                </p>
            )}

            {/* Bottom Meta Stats Strip */}
            {(partsCount > 0 || directivesCount > 0 || actionItemsCount > 0) && (
                <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 text-[10px] text-slate-500 flex-wrap">
                    {partsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium inline-flex items-center gap-1">
                            <Package className="w-3 h-3 text-slate-500" />
                            <span>{partsCount} {partsCount === 1 ? 'Part' : 'Parts'}</span>
                        </span>
                    )}
                    {directivesCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-medium border border-amber-200/50 inline-flex items-center gap-1">
                            <Pin className="w-2.5 h-2.5 text-amber-700" />
                            <span>{directivesCount}</span>
                        </span>
                    )}
                    {actionItemsCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-medium border border-emerald-200/50 inline-flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-emerald-700" />
                            <span>{actionItemsCount}</span>
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}

export default MeetingCard;
