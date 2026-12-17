import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, Calendar } from 'lucide-react';
import { MONTH_NAMES, MONTH_SHORT_NAMES } from '../utils/holidayDateUtils.js';
import { getHolidaysForMonth } from '../services/holidayService.js';

/**
 * CalendarHeader Component — Phase 2 Clean Calendar Polish
 * Single-row pill header with interactive Month/Year jump picker,
 * subtle month holiday count pill, circular < > buttons, and Today quick-jump.
 */
export default function CalendarHeader({
    currentMonth,
    currentYear = 2026,
    onPrevMonth,
    onNextMonth,
    onToday,
    onNavigateMonth
}) {
    const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
    const monthPickerRef = useRef(null);
    const monthName = MONTH_NAMES[currentMonth - 1] || '';
    const monthHolidaysCount = getHolidaysForMonth(currentMonth, currentYear).length;

    useEffect(() => {
        function handleClickOutside(event) {
            if (monthPickerRef.current && !monthPickerRef.current.contains(event.target)) {
                setIsMonthPickerOpen(false);
            }
        }
        if (isMonthPickerOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('touchstart', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, [isMonthPickerOpen]);

    useEffect(() => {
        function handleKeyDown(e) {
            if (e.key === 'Escape' && isMonthPickerOpen) {
                setIsMonthPickerOpen(false);
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isMonthPickerOpen]);

    return (
        <div className="relative flex items-center justify-between gap-2 pb-3 border-b border-slate-100 select-none">
            {/* Left: Interactive Month/Year Selector Pill + Subtle Month Holiday Pill */}
            <div className="relative flex items-center gap-2 min-w-0" ref={monthPickerRef}>
                <button
                    type="button"
                    onClick={() => setIsMonthPickerOpen(prev => !prev)}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-xs sm:text-sm font-bold text-slate-900 hover:text-[#0066cc] transition-all cursor-pointer group min-w-0 min-h-[38px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shadow-2xs"
                    title="Click to jump directly to any month (Jan - Dec 2026)"
                    aria-expanded={isMonthPickerOpen}
                    aria-label={`Current month: ${monthName} ${currentYear}. Click to pick a month.`}
                >
                    <Calendar className="w-3.5 h-3.5 text-[#0066cc] flex-shrink-0" />
                    <span className="truncate">{monthName} {currentYear}</span>
                    <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 group-hover:text-[#0066cc] transition-transform duration-200 flex-shrink-0 ${
                            isMonthPickerOpen ? 'rotate-180 text-[#0066cc]' : ''
                        }`}
                    />
                </button>

                {monthHolidaysCount > 0 && (
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-semibold flex-shrink-0 tabular-nums">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{monthHolidaysCount} {monthHolidaysCount === 1 ? 'Holiday' : 'Holidays'}</span>
                    </span>
                )}

                {/* Quick Month & Year Jump Popover */}
                {isMonthPickerOpen && (
                    <div
                        className="absolute top-full left-0 mt-2 z-50 w-[268px] sm:w-[292px] bg-white rounded-2xl shadow-popover border border-slate-200/90 p-3 animate-pop-in select-none"
                        role="dialog"
                        aria-label="Select month and year"
                    >
                        <div className="px-1 pb-2.5 mb-2 border-b border-slate-100 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Select Month
                            </span>
                            <div className="inline-flex items-center gap-0.5 bg-slate-100/90 border border-slate-200/70 rounded-lg p-0.5">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (onNavigateMonth) onNavigateMonth(currentMonth, currentYear - 1);
                                    }}
                                    className="w-6 h-6 inline-flex items-center justify-center rounded-md text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                                    aria-label="Previous year"
                                    title="Previous year"
                                >
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="m15 18-6-6 6-6" />
                                    </svg>
                                </button>
                                <span className="px-2 text-xs font-bold text-slate-800 tabular-nums">
                                    {currentYear}
                                </span>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (onNavigateMonth) onNavigateMonth(currentMonth, currentYear + 1);
                                    }}
                                    className="w-6 h-6 inline-flex items-center justify-center rounded-md text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                                    aria-label="Next year"
                                    title="Next year"
                                >
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="m9 18 6-6-6-6" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                            {MONTH_SHORT_NAMES.map((mShort, idx) => {
                                const mNum = idx + 1;
                                const isCurrent = mNum === currentMonth;
                                const holCount = getHolidaysForMonth(mNum, currentYear).length;

                                return (
                                    <button
                                        key={mShort}
                                        type="button"
                                        onClick={() => {
                                            if (onNavigateMonth) onNavigateMonth(mNum, currentYear);
                                            setIsMonthPickerOpen(false);
                                        }}
                                        className={`p-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 active:scale-95 min-h-[46px] ${
                                            isCurrent
                                                ? 'bg-[#0066cc] text-white shadow-pill-active font-bold'
                                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/70 hover:border-slate-300'
                                        }`}
                                    >
                                        <span>{mShort}</span>
                                        {holCount > 0 && (
                                            <span
                                                className={`text-[9px] font-semibold flex items-center gap-1 tabular-nums ${
                                                    isCurrent ? 'text-blue-100' : 'text-emerald-700'
                                                }`}
                                            >
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full ${
                                                        isCurrent ? 'bg-white' : 'bg-emerald-500'
                                                    }`}
                                                />
                                                {holCount} hol
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Right: Navigation Controls (<, >) + Today Pill */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                    type="button"
                    onClick={onPrevMonth}
                    className="w-9 h-9 sm:w-8 sm:h-8 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-slate-950 active:scale-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shadow-2xs"
                    title="Previous month (Page Up)"
                    aria-label="Previous month"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                    type="button"
                    onClick={onNextMonth}
                    className="w-9 h-9 sm:w-8 sm:h-8 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-slate-950 active:scale-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shadow-2xs"
                    title="Next month (Page Down)"
                    aria-label="Next month"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>

                {onToday && (
                    <button
                        type="button"
                        onClick={onToday}
                        className="px-3.5 h-9 sm:h-8 text-xs font-semibold rounded-full border border-slate-200/90 bg-white text-slate-700 hover:text-slate-950 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        title="Jump to today's date"
                        aria-label="Jump to today's date"
                    >
                        Today
                    </button>
                )}
            </div>
        </div>
    );
}
