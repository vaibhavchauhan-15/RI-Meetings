/**
 * Reach International Operations - useHolidayCalendar Custom Hook
 *
 * Manages calendar view state, month navigation (clean Jan-Dec wrapping),
 * date selection, and external synchronization.
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getHolidaysForMonth, getEventsForMonth } from '../services/holidayService.js';

function resolveDefaultDateForMonth(monthInt, year) {
    const monthHolidays = getHolidaysForMonth(monthInt, year);
    if (monthHolidays.length > 0) return monthHolidays[0].date;
    const monthEvents = getEventsForMonth(monthInt, year);
    if (monthEvents.length > 0) return monthEvents[0].date;
    return `${year}-${String(monthInt).padStart(2, '0')}-01`;
}

export function useHolidayCalendar({
    initialMonth, // optional '01' - '12' or number 1 - 12
    initialDate,  // optional 'YYYY-MM-DD'
    onMonthChange,
    year
} = {}) {
    const getTodayParts = () => {
        const now = new Date();
        const y = now.getFullYear();
        const m = now.getMonth() + 1;
        const d = now.getDate();
        return {
            year: y,
            month: m,
            iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        };
    };

    const resolveMonthDate = useCallback((m, y) => {
        const today = getTodayParts();
        if (y === today.year && m === today.month) {
            return today.iso;
        }
        return resolveDefaultDateForMonth(m, y);
    }, []);

    const { defaultYear, defaultMonth, defaultDate } = useMemo(() => {
        const today = getTodayParts();

        if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) {
            const [yStr, mStr] = initialDate.split('-');
            const parsedY = parseInt(yStr, 10);
            const parsedM = parseInt(mStr, 10);
            if (parsedY >= 1970 && parsedM >= 1 && parsedM <= 12) {
                return {
                    defaultYear: parsedY,
                    defaultMonth: parsedM,
                    defaultDate: initialDate
                };
            }
        }

        const fallbackYear = typeof year === 'number' && !isNaN(year) ? year : today.year;

        if (initialMonth) {
            const parsedM = parseInt(initialMonth, 10);
            if (parsedM >= 1 && parsedM <= 12) {
                return {
                    defaultYear: fallbackYear,
                    defaultMonth: parsedM,
                    defaultDate: fallbackYear === today.year && parsedM === today.month
                        ? today.iso
                        : resolveDefaultDateForMonth(parsedM, fallbackYear)
                };
            }
        }

        return {
            defaultYear: fallbackYear,
            defaultMonth: today.month,
            defaultDate: fallbackYear === today.year ? today.iso : resolveDefaultDateForMonth(today.month, fallbackYear)
        };
    }, [initialDate, initialMonth, year]);

    const [currentYear, setCurrentYear] = useState(defaultYear);
    const [currentMonth, setCurrentMonth] = useState(defaultMonth);
    const [selectedDate, setSelectedDate] = useState(defaultDate);

    const prevInitialMonthRef = useRef(initialMonth);
    const prevInitialDateRef = useRef(initialDate);

    // Sync ONLY when initialMonth prop itself changes externally (never triggered by internal navigation)
    useEffect(() => {
        if (initialMonth && initialMonth !== prevInitialMonthRef.current) {
            prevInitialMonthRef.current = initialMonth;
            const m = parseInt(initialMonth, 10);
            if (m >= 1 && m <= 12) {
                setCurrentMonth(m);
                setSelectedDate(resolveMonthDate(m, currentYear));
            }
        }
    }, [initialMonth, currentYear, resolveMonthDate]);

    // Sync ONLY when initialDate prop itself changes externally (e.g., clicking "Calendar" on a meeting card)
    useEffect(() => {
        if (initialDate !== prevInitialDateRef.current) {
            prevInitialDateRef.current = initialDate;
            if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) {
                const [yStr, mStr] = initialDate.split('-');
                const parsedY = parseInt(yStr, 10);
                const parsedM = parseInt(mStr, 10);
                if (parsedY >= 1970 && parsedM >= 1 && parsedM <= 12) {
                    setCurrentYear(parsedY);
                    setCurrentMonth(parsedM);
                    setSelectedDate(initialDate);
                }
            }
        }
    }, [initialDate]);

    const navigateToMonth = useCallback((monthInt, targetYearOrDate = null) => {
        const m = parseInt(monthInt, 10);
        if (isNaN(m) || m < 1 || m > 12) return;

        let nextYear = currentYear;
        let explicitIso = null;

        if (typeof targetYearOrDate === 'number' && !isNaN(targetYearOrDate)) {
            nextYear = targetYearOrDate;
        } else if (typeof targetYearOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(targetYearOrDate)) {
            const parsedY = parseInt(targetYearOrDate.split('-')[0], 10);
            if (!isNaN(parsedY)) nextYear = parsedY;
            explicitIso = targetYearOrDate;
        }

        setCurrentYear(nextYear);
        setCurrentMonth(m);

        const prefix = `${nextYear}-${String(m).padStart(2, '0')}`;
        if (explicitIso && explicitIso.startsWith(prefix)) {
            setSelectedDate(explicitIso);
        } else {
            setSelectedDate(prevDate => {
                if (prevDate && prevDate.startsWith(prefix)) {
                    return prevDate;
                }
                return resolveMonthDate(m, nextYear);
            });
        }

        if (onMonthChange) {
            onMonthChange(m, nextYear);
        }
    }, [currentYear, onMonthChange, resolveMonthDate]);

    const handlePrevMonth = useCallback(() => {
        const isJan = currentMonth === 1;
        const nextMonth = isJan ? 12 : currentMonth - 1;
        const nextYear = isJan ? currentYear - 1 : currentYear;
        setCurrentYear(nextYear);
        setCurrentMonth(nextMonth);
        setSelectedDate(resolveMonthDate(nextMonth, nextYear));
        if (onMonthChange) {
            onMonthChange(nextMonth, nextYear);
        }
    }, [currentMonth, currentYear, onMonthChange, resolveMonthDate]);

    const handleNextMonth = useCallback(() => {
        const isDec = currentMonth === 12;
        const nextMonth = isDec ? 1 : currentMonth + 1;
        const nextYear = isDec ? currentYear + 1 : currentYear;
        setCurrentYear(nextYear);
        setCurrentMonth(nextMonth);
        setSelectedDate(resolveMonthDate(nextMonth, nextYear));
        if (onMonthChange) {
            onMonthChange(nextMonth, nextYear);
        }
    }, [currentMonth, currentYear, onMonthChange, resolveMonthDate]);

    const handleSelectDate = useCallback((isoDate) => {
        setSelectedDate(isoDate);
        if (isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
            const [yStr, mStr] = isoDate.split('-');
            const y = parseInt(yStr, 10);
            const m = parseInt(mStr, 10);
            if (!isNaN(y) && m >= 1 && m <= 12) {
                const changed = y !== currentYear || m !== currentMonth;
                if (y !== currentYear) setCurrentYear(y);
                if (m !== currentMonth) setCurrentMonth(m);
                if (changed && onMonthChange) {
                    onMonthChange(m, y);
                }
            }
        }
    }, [currentYear, currentMonth, onMonthChange]);

    const handleToday = useCallback(() => {
        const today = getTodayParts();
        setCurrentYear(today.year);
        setCurrentMonth(today.month);
        setSelectedDate(today.iso);
        if (onMonthChange) {
            onMonthChange(today.month, today.year);
        }
    }, [onMonthChange]);

    return {
        currentYear,
        currentMonth,
        setCurrentMonth,
        setCurrentYear,
        selectedDate,
        setSelectedDate,
        handlePrevMonth,
        handleNextMonth,
        handleSelectDate,
        handleNavigateMonth: navigateToMonth,
        handleToday
    };
}
