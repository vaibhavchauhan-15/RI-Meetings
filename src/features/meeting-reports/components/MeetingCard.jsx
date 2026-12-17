import React from 'react';
import {
    Sun,
    PartyPopper,
    ArrowUpRight,
    WifiOff,
    CalendarX,
    CalendarMinus,
    Package,
    Pin,
    UserCheck,
    Wrench,
    CheckCircle2,
    Calendar
} from 'lucide-react';
import { formatDateDDMMYYYY, parseAnyDateToParts } from '../utils/meetingDateUtils.js';
import { classifyMeetingDay, DAY_TYPES } from '../utils/meetingDayClassifier.js';

/**
 * MeetingCard Component — Phase 1 Bento Redesign
 * Matches the clean white card aesthetic, crisp day tile, floating status micro-pill,
 * and consistent labeled metadata pills across all 6 day types.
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
    const dateParts = parseAnyDateToParts(
        meeting.date || meeting.dateDisplay || meeting.dateFormatted || meeting.title
    );
    const classified = classifyMeetingDay(meeting);
    const {
        dayType,
        weekday,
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

    const dayNum = dateParts?.dayPadded || displayDate.slice(0, 2);
    const monthShort = dateParts?.monthShort || '';

    // Case 1: Sunday Holiday Card
    if (dayType === DAY_TYPES.SUNDAY_HOLIDAY) {
        const subtitleText = observances && observances.length > 0
            ? observances.join(', ')
            : 'Offices and site fleet remained closed.';

        return (
            <div
                onClick={() => onSelect(meeting)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(meeting);
                    }
                }}
                className={`p-4 rounded-[20px] border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between gap-3 group h-full hover:-translate-y-0.5 ${
                    isSelected
                        ? 'bg-rose-50/70 border-rose-300 shadow-bento-hover ring-1 ring-rose-300/60'
                        : 'bg-white hover:bg-rose-50/25 border-slate-200/80 hover:border-rose-200 shadow-2xs hover:shadow-bento'
                }`}
            >
                <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-hatch-rose border border-rose-200/70 flex flex-col items-center justify-center flex-shrink-0 tabular-nums">
                            <span className="text-sm font-bold text-rose-700 leading-none">{dayNum}</span>
                            <span className="text-[9px] font-bold uppercase text-rose-500 mt-0.5 leading-none">
                                {weekdayShort || 'SUN'}
                            </span>
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate tabular-nums">
                                {displayDate}
                            </div>
                            <div className="text-[11px] font-medium text-rose-600 truncate">
                                {weekday || 'Sunday'}
                            </div>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 text-[11px] font-semibold flex-shrink-0 whitespace-nowrap">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>Sunday Holiday</span>
                    </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {subtitleText}
                </p>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <Sun className="w-3.5 h-3.5 text-rose-500" />
                        <span>Weekly Off</span>
                    </span>

                    {onOpenCalendar && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpenCalendar(meeting.date);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200/80 transition-colors cursor-pointer active:scale-95 min-h-[36px] sm:min-h-[30px]"
                            title="View in Company Holiday Calendar"
                        >
                            <Calendar className="w-3 h-3" />
                            <span>Calendar</span>
                            <ArrowUpRight className="w-3 h-3" />
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // Case 2: Official Company Holiday Card
    if (dayType === DAY_TYPES.COMPANY_HOLIDAY) {
        return (
            <div
                onClick={() => onSelect(meeting)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(meeting);
                    }
                }}
                className={`p-4 rounded-[20px] border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between gap-3 group h-full hover:-translate-y-0.5 ${
                    isSelected
                        ? 'bg-amber-50/70 border-amber-300 shadow-bento-hover ring-1 ring-amber-300/60'
                        : 'bg-amber-50/35 hover:bg-amber-50/55 border-amber-200/80 hover:border-amber-300 shadow-2xs hover:shadow-bento'
                }`}
            >
                <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-amber-100/80 border border-amber-200/80 flex flex-col items-center justify-center flex-shrink-0 tabular-nums">
                            <span className="text-sm font-bold text-amber-950 leading-none">{dayNum}</span>
                            <span className="text-[9px] font-bold uppercase text-amber-700 mt-0.5 leading-none">
                                {monthShort || weekdayShort}
                            </span>
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate tabular-nums">
                                {displayDate}
                            </div>
                            <div className="text-[11px] font-medium text-amber-800 truncate">
                                {weekday}{isSunday ? ' · Sunday' : ''}
                            </div>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-amber-900 border border-amber-200/90 text-[11px] font-semibold flex-shrink-0 max-w-[165px] shadow-2xs">
                        <PartyPopper className="w-3 h-3 text-amber-600 flex-shrink-0" />
                        <span className="truncate">{holidayName || 'Official Holiday'}</span>
                    </span>
                </div>

                <p className="text-xs text-amber-950/80 line-clamp-2 leading-relaxed">
                    Corporate offices, workshop &amp; site fleet closed.
                </p>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-amber-200/50">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Company Holiday</span>
                    </span>

                    {onOpenCalendar && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpenCalendar(meeting.date);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-white hover:bg-amber-100/80 text-amber-900 border border-amber-200/90 transition-colors cursor-pointer active:scale-95 min-h-[36px] sm:min-h-[30px] shadow-2xs"
                            title="View in Company Holiday Calendar"
                        >
                            <Calendar className="w-3 h-3" />
                            <span>Calendar</span>
                            <ArrowUpRight className="w-3 h-3" />
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // Case 3: Recording Unavailable
    if (dayType === DAY_TYPES.RECORDING_UNAVAILABLE) {
        return (
            <div
                onClick={() => onSelect(meeting)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(meeting);
                    }
                }}
                className={`p-4 rounded-[20px] border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between gap-3 group h-full hover:-translate-y-0.5 ${
                    isSelected
                        ? 'bg-slate-100 border-slate-400 shadow-bento-hover'
                        : 'bg-slate-50/80 hover:bg-white border-slate-200/80 hover:border-slate-300 shadow-2xs hover:shadow-bento'
                }`}
            >
                <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-slate-200/70 border border-slate-200 flex flex-col items-center justify-center flex-shrink-0 tabular-nums">
                            <span className="text-sm font-bold text-slate-700 leading-none">{dayNum}</span>
                            <span className="text-[9px] font-bold uppercase text-slate-500 mt-0.5 leading-none">
                                {weekdayShort}
                            </span>
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-800 truncate tabular-nums">{displayDate}</div>
                            <div className="text-[11px] font-medium text-slate-500 truncate">{weekday}</div>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-slate-700 border border-slate-200 text-[11px] font-semibold flex-shrink-0 whitespace-nowrap">
                        <WifiOff className="w-3 h-3 text-slate-500" />
                        <span>Recording Unavailable</span>
                    </span>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    Meeting held; audio missing due to connectivity issue.
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/60 text-[11px] text-slate-500 font-medium">
                    <span>Site Log</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
            </div>
        );
    }

    // Case 4: Office Open / No Meeting Held
    if (dayType === DAY_TYPES.NO_MEETING_HELD) {
        return (
            <div
                onClick={() => onSelect(meeting)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(meeting);
                    }
                }}
                className={`p-4 rounded-[20px] border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between gap-3 group h-full hover:-translate-y-0.5 ${
                    isSelected
                        ? 'bg-slate-100 border-slate-400 shadow-bento-hover'
                        : 'bg-white hover:bg-slate-50/70 border-slate-200/80 hover:border-slate-300 shadow-2xs hover:shadow-bento'
                }`}
            >
                <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200/80 flex flex-col items-center justify-center flex-shrink-0 tabular-nums">
                            <span className="text-sm font-bold text-slate-700 leading-none">{dayNum}</span>
                            <span className="text-[9px] font-bold uppercase text-slate-500 mt-0.5 leading-none">
                                {weekdayShort}
                            </span>
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-800 truncate tabular-nums">{displayDate}</div>
                            <div className="text-[11px] font-medium text-slate-500 truncate">{weekday}</div>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold flex-shrink-0 whitespace-nowrap">
                        <CalendarX className="w-3 h-3 text-slate-500" />
                        <span>No Meeting Held</span>
                    </span>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    Workshops &amp; site fleet operated normally.
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 font-medium">
                    <span>Working Day</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
            </div>
        );
    }

    // Case 5: Auto-Calculated No Meeting Recorded
    if (dayType === DAY_TYPES.NO_MEETING_RECORDED) {
        const defaultMsg = meeting.isTodayDate
            ? "Summary pending for today's shift."
            : 'No summary logged for this date.';
        const subtitle = observances && observances.length > 0
            ? `${defaultMsg} (${observances[0]})`
            : defaultMsg;

        return (
            <div
                onClick={() => onSelect(meeting)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(meeting);
                    }
                }}
                className={`p-4 rounded-[20px] border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between gap-3 group h-full hover:-translate-y-0.5 ${
                    isSelected
                        ? 'bg-slate-100 border-slate-400 shadow-bento-hover'
                        : 'bg-slate-50/70 hover:bg-white border-slate-200/80 hover:border-slate-300 shadow-2xs hover:shadow-bento'
                }`}
            >
                <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-hatch-subtle border border-slate-200/80 flex flex-col items-center justify-center flex-shrink-0 tabular-nums">
                            <span className="text-sm font-bold text-slate-600 leading-none">{dayNum}</span>
                            <span className="text-[9px] font-bold uppercase text-slate-400 mt-0.5 leading-none">
                                {weekdayShort}
                            </span>
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-700 truncate tabular-nums">{displayDate}</div>
                            <div className="text-[11px] font-medium text-slate-400 truncate">{weekday}</div>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-slate-600 border border-slate-200/90 text-[11px] font-semibold flex-shrink-0 whitespace-nowrap">
                        <CalendarMinus className="w-3 h-3 text-slate-400" />
                        <span>No Meeting</span>
                    </span>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {subtitle}
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/60 text-[11px] text-slate-400 font-medium">
                    <span>{meeting.isTodayDate ? 'Today' : 'Working Day'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
            </div>
        );
    }

    // Case 6: Standard Operational Meeting Card
    return (
        <div
            onClick={() => onSelect(meeting)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(meeting);
                }
            }}
            className={`p-4 rounded-[20px] border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between gap-3 group h-full hover:-translate-y-0.5 ${
                isSelected
                    ? 'bg-blue-50/35 border-[#0066cc] shadow-bento-hover ring-1 ring-[#0066cc]/20'
                    : 'bg-white border-slate-200/80 hover:border-blue-300/80 shadow-2xs hover:shadow-bento'
            }`}
        >
            {/* Top Row: Day Tile + Date & Floating Status Micro-Pill */}
            <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                    <div
                        className={`w-11 h-11 rounded-2xl flex flex-col items-center justify-center flex-shrink-0 tabular-nums border transition-colors ${
                            isSelected
                                ? 'bg-[#0066cc] text-white border-[#0066cc]'
                                : 'bg-blue-50/80 text-[#0066cc] border-blue-200/70 group-hover:bg-[#0066cc] group-hover:text-white group-hover:border-[#0066cc]'
                        }`}
                    >
                        <span className="text-sm font-bold leading-none">{dayNum}</span>
                        <span
                            className={`text-[9px] font-bold uppercase mt-0.5 leading-none ${
                                isSelected ? 'text-blue-100' : 'text-blue-500 group-hover:text-blue-100'
                            }`}
                        >
                            {monthShort || weekdayShort}
                        </span>
                    </div>

                    <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 group-hover:text-[#0066cc] transition-colors truncate tabular-nums">
                            {displayDate}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-medium text-slate-500">{weekday}</span>
                            {isSunday && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80">
                                    Sunday Session
                                </span>
                            )}
                            {!isSunday && companyHolidayObj && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
                                    {companyHolidayObj.name} Session
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {breakdownCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50/90 text-[#0066cc] border border-blue-200/80 text-[11px] font-semibold flex-shrink-0 whitespace-nowrap tabular-nums">
                        <Wrench className="w-3 h-3" />
                        <span>{breakdownCount} {breakdownCount === 1 ? 'Breakdown' : 'Breakdowns'}</span>
                    </span>
                ) : hasZeroBreakdowns ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-semibold flex-shrink-0 whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>0 Breakdowns</span>
                    </span>
                ) : null}
            </div>

            {/* Middle: Agenda Focus Summary */}
            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed min-h-[2.4em]">
                {meeting.focus || 'Daily fleet coordination and technical operations summary.'}
            </p>

            {/* Bottom Footer: Consistent Labeled Metadata Pills */}
            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                    {partsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100/90 text-slate-700 border border-slate-200/70 font-medium inline-flex items-center gap-1 tabular-nums">
                            <Package className="w-3 h-3 text-theme-parts" />
                            <span>{partsCount} {partsCount === 1 ? 'Part' : 'Parts'}</span>
                        </span>
                    )}
                    {directivesCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50/90 text-amber-800 border border-amber-200/70 font-medium inline-flex items-center gap-1 tabular-nums">
                            <Pin className="w-3 h-3 text-amber-600" />
                            <span>{directivesCount} {directivesCount === 1 ? 'Directive' : 'Directives'}</span>
                        </span>
                    )}
                    {actionItemsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50/90 text-emerald-800 border border-emerald-200/70 font-medium inline-flex items-center gap-1 tabular-nums">
                            <UserCheck className="w-3 h-3 text-emerald-600" />
                            <span>{actionItemsCount} {actionItemsCount === 1 ? 'Action' : 'Actions'}</span>
                        </span>
                    )}
                    {partsCount === 0 && directivesCount === 0 && actionItemsCount === 0 && (
                        <span className="text-slate-400 font-medium">View report</span>
                    )}
                </div>

                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0066cc] flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
        </div>
    );
}

export default MeetingCard;
