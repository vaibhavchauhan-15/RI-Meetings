import React, { useState, useEffect } from 'react';
import { ExpandableNote } from './ExpandableNote';
import { Calendar, Building2, ChevronDown, ChevronUp, Sun, Briefcase } from 'lucide-react';
import { formatShortHolidayDate, isSundayDate } from '../utils/holidayDateUtils.js';
import {
    HOLIDAYS_BY_DATE_2026,
    EVENTS_BY_DATE_2026
} from '../data/companyHolidays2026.js';
import { HolidayEventIcon } from './HolidayIcon.jsx';

/**
 * HolidayDetails Component — Phase 2 Clean Bento Card
 * Dedicated spotlight card displaying the selected day's holiday, festival, or operational status
 * with zero duplicate labels and clean expandable context.
 */
export default function HolidayDetails({ selectedDate }) {
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        setIsExpanded(false);
    }, [selectedDate]);

    if (!selectedDate) {
        return (
            <div className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-200/80 shadow-bento text-center flex items-center justify-center gap-2.5 select-none">
                <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <p className="text-xs text-slate-500 font-medium">
                    Select any date on the calendar to view details.
                </p>
            </div>
        );
    }

    const companyHoliday = HOLIDAYS_BY_DATE_2026[selectedDate] || null;
    const allEventsOnDate = EVENTS_BY_DATE_2026[selectedDate] || [];
    const formattedShortDate = formatShortHolidayDate(selectedDate);
    const isHoliday = Boolean(companyHoliday);
    const isSunday = isSundayDate(selectedDate);

    const additionalEvents = allEventsOnDate.filter(ev =>
        !companyHoliday || (ev.id !== companyHoliday.id && ev.name.toLowerCase() !== companyHoliday.name.toLowerCase())
    );

    return (
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-[22px] shadow-bento p-3.5 sm:p-5 flex flex-col gap-3 select-none transition-all duration-200">
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100/90">
                <span className="text-xs sm:text-[13px] font-bold text-slate-900 tracking-tight">
                    Selected day
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-600 bg-slate-50/90 px-2.5 py-0.5 rounded-full border border-slate-200/80 tabular-nums whitespace-nowrap">
                    {formattedShortDate}
                </span>
            </div>

            {/* Case 1: Official Company Holiday */}
            {isHoliday && (
                <div className="flex flex-col gap-2.5">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center flex-shrink-0">
                            <Building2 className="w-4 h-4 text-emerald-700" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-900 leading-snug">
                                {companyHoliday.name}
                            </h3>
                            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                                {companyHoliday.subLabel || 'Gazetted Holiday'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/90">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Operations Closed
                        </span>
                        {isSunday && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap bg-rose-50 text-rose-800 border border-rose-200/90">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
                                Sunday · Weekly Off
                            </span>
                        )}
                    </div>

                    {companyHoliday.notes && (
                        <ExpandableNote
                            text={companyHoliday.notes}
                            resetKey={`${selectedDate}-${companyHoliday.id || companyHoliday.name}`}
                        />
                    )}

                    {additionalEvents.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Also Observed
                            </span>
                            {additionalEvents.map(ev => (
                                <div key={ev.id} className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-semibold text-slate-800 truncate">{ev.name}</span>
                                    <span className="text-[10px] font-medium text-slate-500 flex-shrink-0">
                                        {ev.religion || ev.category}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Case 2: Indian Festival / Observance */}
            {!isHoliday && allEventsOnDate.length > 0 && (
                <div className="flex flex-col gap-2.5">
                    {allEventsOnDate.map(ev => (
                        <div key={ev.id} className="flex flex-col gap-2.5">
                            <div className="flex items-start gap-3">
                                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center flex-shrink-0">
                                    <HolidayEventIcon item={ev} className="w-4 h-4 text-amber-700" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                                        {ev.name}
                                    </h3>
                                    <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                                        {ev.religion || ev.category}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                {isSunday ? (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap bg-rose-50 text-rose-800 border border-rose-200/90">
                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
                                        Sunday · Weekly Off
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap bg-amber-50 text-amber-900 border border-amber-200/90">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                                        Festival · Working Day
                                    </span>
                                )}
                            </div>

                            {ev.notes && (
                                <ExpandableNote
                                    text={ev.notes}
                                    resetKey={`${selectedDate}-${ev.id || ev.name}`}
                                />
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Case 3: Regular Sunday */}
            {!isHoliday && allEventsOnDate.length === 0 && isSunday && (
                <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 flex items-center justify-center flex-shrink-0">
                        <Sun className="w-4 h-4 text-rose-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap bg-rose-50 text-rose-800 border border-rose-200/90">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0" />
                                Sunday · Weekly Off
                            </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed mt-2">
                            Central workshop, site repairs, and fleet movements remain inactive.
                        </p>
                    </div>
                </div>
            )}

            {/* Case 4: Standard Working Day */}
            {!isHoliday && allEventsOnDate.length === 0 && !isSunday && (
                <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/90 flex items-center justify-center flex-shrink-0">
                        <Briefcase className="w-4 h-4 text-slate-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold leading-none whitespace-nowrap bg-slate-50 text-slate-800 border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0066cc] flex-shrink-0" />
                            Standard Working Day
                        </span>
                        <p className="text-[11.5px] text-slate-600 leading-relaxed mt-2">
                            Central workshop, plant repairs, and site fleet are active.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
