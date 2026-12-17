import React, { useRef, useMemo, useCallback } from 'react';
import {
    WEEKDAY_LABELS,
    getDaysInMonth,
    getFirstDayOfWeek,
    formatFullHolidayDate,
    isSundayDate
} from '../utils/holidayDateUtils.js';
import {
    HOLIDAYS_BY_DATE_2026,
    EVENTS_BY_DATE_2026
} from '../data/companyHolidays2026.js';

/**
 * CalendarGrid Component — Phase 2 Clean Calendar Polish
 * Clean, geometric, zero-ellipsis calendar tiles across mobile, tablet, and desktop:
 * - No truncated micro-text inside grid boxes; full context appears cleanly in Selected Day & tooltips
 * - Rose-hatched Sunday Weekly Off tiles with rose indicator dot matching legend 1-for-1
 * - Emerald Company Holiday tiles & warm amber Festival tiles with crisp indicator dots
 * - Touch swipe navigation + full W3C APG grid keyboard navigation
 */
export default function CalendarGrid({
    currentMonth,
    currentYear = 2026,
    selectedDate,
    onSelectDate,
    onNavigateMonth,
    onPrevMonth,
    onNextMonth
}) {
    const touchStartX = useRef(null);
    const touchStartY = useRef(null);

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchEnd = (e) => {
        if (touchStartX.current === null || touchStartY.current === null) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX.current;
        const deltaY = e.changedTouches[0].clientY - touchStartY.current;

        if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
            if (deltaX < 0 && onNextMonth) {
                onNextMonth();
            } else if (deltaX > 0 && onPrevMonth) {
                onPrevMonth();
            }
        }
        touchStartX.current = null;
        touchStartY.current = null;
    };

    const todayISO = useMemo(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    }, []);

    const { allCells, daysInCurrentMonth } = useMemo(() => {
        const daysInMonth = getDaysInMonth(currentYear, currentMonth);
        const startDayOfWeek = getFirstDayOfWeek(currentYear, currentMonth);

        const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
        const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
        const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth);

        const trailing = [];
        for (let i = startDayOfWeek - 1; i >= 0; i--) {
            const day = daysInPrevMonth - i;
            const monthStr = String(prevMonth).padStart(2, '0');
            const dayStr = String(day).padStart(2, '0');
            const isoDate = `${prevYear}-${monthStr}-${dayStr}`;
            trailing.push({
                day,
                month: prevMonth,
                year: prevYear,
                isoDate,
                isCurrentMonth: false,
                holiday: HOLIDAYS_BY_DATE_2026[isoDate] || null,
                events: EVENTS_BY_DATE_2026[isoDate] || []
            });
        }

        const current = [];
        for (let day = 1; day <= daysInMonth; day++) {
            const monthStr = String(currentMonth).padStart(2, '0');
            const dayStr = String(day).padStart(2, '0');
            const isoDate = `${currentYear}-${monthStr}-${dayStr}`;
            current.push({
                day,
                month: currentMonth,
                year: currentYear,
                isoDate,
                isCurrentMonth: true,
                holiday: HOLIDAYS_BY_DATE_2026[isoDate] || null,
                events: EVENTS_BY_DATE_2026[isoDate] || []
            });
        }

        const totalSoFar = trailing.length + current.length;
        const remainder = totalSoFar % 7;
        const daysNeeded = remainder === 0 ? 0 : 7 - remainder;

        const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
        const nextYear = currentMonth === 12 ? currentYear + 1 : currentYear;
        const leading = [];
        for (let day = 1; day <= daysNeeded; day++) {
            const monthStr = String(nextMonth).padStart(2, '0');
            const dayStr = String(day).padStart(2, '0');
            const isoDate = `${nextYear}-${monthStr}-${dayStr}`;
            leading.push({
                day,
                month: nextMonth,
                year: nextYear,
                isoDate,
                isCurrentMonth: false,
                holiday: HOLIDAYS_BY_DATE_2026[isoDate] || null,
                events: EVENTS_BY_DATE_2026[isoDate] || []
            });
        }

        return {
            allCells: [...trailing, ...current, ...leading],
            daysInCurrentMonth: daysInMonth
        };
    }, [currentMonth, currentYear]);

    const handleKeyDown = useCallback((e) => {
        if (!selectedDate) return;
        const [y, m, d] = selectedDate.split('-').map(Number);
        if (!y || !m || !d) return;

        let targetDate = new Date(y, m - 1, d);
        let handled = false;

        switch (e.key) {
            case 'ArrowLeft':
                targetDate.setDate(targetDate.getDate() - 1);
                handled = true;
                break;
            case 'ArrowRight':
                targetDate.setDate(targetDate.getDate() + 1);
                handled = true;
                break;
            case 'ArrowUp':
                targetDate.setDate(targetDate.getDate() - 7);
                handled = true;
                break;
            case 'ArrowDown':
                targetDate.setDate(targetDate.getDate() + 7);
                handled = true;
                break;
            case 'Home':
                targetDate = new Date(currentYear, currentMonth - 1, 1);
                handled = true;
                break;
            case 'End':
                targetDate = new Date(currentYear, currentMonth - 1, daysInCurrentMonth);
                handled = true;
                break;
            case 'PageUp':
                if (onPrevMonth) onPrevMonth();
                handled = true;
                return;
            case 'PageDown':
                if (onNextMonth) onNextMonth();
                handled = true;
                return;
            default:
                break;
        }

        if (handled) {
            e.preventDefault();
            const ny = targetDate.getFullYear();
            const nm = targetDate.getMonth() + 1;
            const nd = targetDate.getDate();
            const newIso = `${ny}-${String(nm).padStart(2, '0')}-${String(nd).padStart(2, '0')}`;

            if (nm !== currentMonth && onNavigateMonth) {
                onNavigateMonth(nm, newIso);
            }
            onSelectDate(newIso);

            setTimeout(() => {
                const el = document.querySelector(`button[data-isodate="${newIso}"]`);
                if (el) el.focus();
            }, 10);
        }
    }, [selectedDate, currentMonth, currentYear, daysInCurrentMonth, onNavigateMonth, onPrevMonth, onNextMonth, onSelectDate]);

    return (
        <div
            className="w-full flex flex-col gap-2.5 select-none"
            role="region"
            aria-label="Month Calendar Grid"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onKeyDown={handleKeyDown}
        >
            {/* Weekday Column Headers */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center py-1" role="row">
                {WEEKDAY_LABELS.map((w, idx) => (
                    <div
                        key={w.full}
                        className={`text-[11px] font-semibold tracking-wide ${
                            idx === 0 ? 'text-rose-500' : 'text-slate-400'
                        }`}
                        title={idx === 0 ? `${w.full} (Sunday Weekly Off)` : w.full}
                        role="columnheader"
                        aria-label={idx === 0 ? `${w.full} (Sunday Weekly Off)` : w.full}
                    >
                        <span className="sm:hidden">{w.letter}</span>
                        <span className="hidden sm:inline">{w.short}</span>
                    </div>
                ))}
            </div>

            {/* 7-Column Clean Geometric Grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="grid">
                {allCells.map((cell) => {
                    const isSunday = isSundayDate(cell.isoDate);
                    const isSelected = selectedDate === cell.isoDate;
                    const isCompanyHoliday = Boolean(cell.holiday);
                    const hasFestivals = cell.events.length > 0 && !isCompanyHoliday;
                    const hasMultipleEvents = cell.events.length > 1;
                    const isToday = cell.isoDate === todayISO;

                    let ariaLabel = cell.isCurrentMonth
                        ? formatFullHolidayDate(cell.isoDate)
                        : `${cell.day} ${cell.month}/${cell.year}`;

                    let titleText = undefined;
                    if (isCompanyHoliday) {
                        ariaLabel += ` - ${cell.holiday.name} (Official Company Holiday - Operations Closed)`;
                        titleText = `Company Holiday: ${cell.holiday.name} (Operations Closed)`;
                    } else if (hasFestivals) {
                        const eventNames = cell.events.map(e => e.name).join(' · ');
                        if (isSunday) {
                            ariaLabel += ` - ${eventNames} (Sunday Weekly Off)`;
                            titleText = `${eventNames} (Sunday Weekly Off)`;
                        } else {
                            ariaLabel += ` - ${eventNames} (Festival Observance - Regular Working Day)`;
                            titleText = `${eventNames} (Regular Working Day)`;
                        }
                    } else if (isSunday) {
                        ariaLabel += ` - Sunday Weekly Off (Operations Closed)`;
                        titleText = `Sunday Weekly Off (Operations Closed)`;
                    }

                    let surfaceClass = '';
                    if (!cell.isCurrentMonth) {
                        surfaceClass = 'text-slate-300 font-normal hover:text-slate-400 hover:bg-slate-50/70';
                    } else if (isSelected) {
                        surfaceClass = 'bg-[#0066cc] text-white font-bold shadow-pill-active ring-2 ring-blue-200/90';
                    } else if (isCompanyHoliday) {
                        surfaceClass = 'bg-emerald-50/95 text-emerald-950 font-bold border border-emerald-200/90 hover:bg-emerald-100/80 active:scale-95';
                        if (isToday) surfaceClass += ' ring-2 ring-[#0066cc] ring-offset-1';
                    } else if (hasFestivals) {
                        surfaceClass = `bg-amber-50/85 border border-amber-200/80 font-semibold hover:bg-amber-100/75 active:scale-95 ${
                            isSunday ? 'text-rose-600' : 'text-slate-900'
                        }`;
                        if (isToday) surfaceClass += ' ring-2 ring-[#0066cc] ring-offset-1';
                    } else if (isSunday) {
                        surfaceClass = 'bg-hatch-rose text-rose-600 font-semibold border border-rose-200/60 hover:border-rose-300 active:scale-95';
                        if (isToday) surfaceClass += ' ring-2 ring-[#0066cc] ring-offset-1';
                    } else {
                        surfaceClass = 'bg-white text-slate-800 font-semibold border border-slate-100 hover:bg-slate-50 hover:border-slate-200 active:scale-95';
                        if (isToday) surfaceClass += ' ring-2 ring-[#0066cc] ring-offset-1 text-[#0066cc] font-bold bg-blue-50/40';
                    }

                    return (
                        <button
                            key={cell.isoDate}
                            data-isodate={cell.isoDate}
                            type="button"
                            onClick={() => {
                                onSelectDate(cell.isoDate);
                                if (!cell.isCurrentMonth && onNavigateMonth) {
                                    onNavigateMonth(cell.month, cell.isoDate);
                                }
                            }}
                            className={`relative w-full h-11 sm:h-[52px] lg:h-[56px] flex items-center justify-center rounded-xl sm:rounded-2xl text-[13px] sm:text-sm transition-all duration-150 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 tabular-nums ${surfaceClass}`}
                            role="gridcell"
                            tabIndex={isSelected ? 0 : -1}
                            aria-selected={isSelected}
                            aria-current={isToday ? 'date' : undefined}
                            aria-label={ariaLabel}
                            title={titleText}
                        >
                            <span className="leading-none">{cell.day}</span>
                        </button>
                    );
                })}
            </div>

            {/* Clean Dot-Free Legend Matching Tile Treatments */}
            <div className="flex items-center justify-center gap-x-4 sm:gap-x-5 gap-y-2 pt-3.5 mt-1 border-t border-slate-100 text-[11px] sm:text-[11.5px] text-slate-500 select-none flex-wrap">
                <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-3 h-3 rounded-[4px] bg-emerald-100 border border-emerald-300" />
                    <span>Company Holiday</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-3 h-3 rounded-[4px] bg-amber-100 border border-amber-300" />
                    <span>Festival</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-3 h-3 rounded-[4px] bg-rose-100 border border-rose-300 calendar-sunday-hatch" />
                    <span>Weekly off</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-3 h-3 rounded-[4px] bg-blue-50/70 ring-[1.5px] ring-[#0066cc]" />
                    <span>Today</span>
                </span>
            </div>
        </div>
    );
}
