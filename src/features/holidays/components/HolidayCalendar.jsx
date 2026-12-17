import React from 'react';
import CalendarHeader from './CalendarHeader';
import CalendarGrid from './CalendarGrid';
import HolidayDetails from './HolidayDetails';
import UpcomingHolidays from './UpcomingHolidays';
import { useHolidayCalendar } from '../hooks/useHolidayCalendar.js';

/**
 * HolidayCalendar Component — Phase 2 Balanced Bento Layout
 * - Left Column: Spacious geometric month calendar + legend (fits cleanly above the fold)
 * - Right Column: Dedicated Selected Day spotlight card above Upcoming Holidays & Events
 * - Responsive single-column flow on mobile & tablet; 12-column balanced bento grid on desktop
 */
export default function HolidayCalendar({
    initialMonth,
    initialDate,
    onMonthChange,
    className = ''
}) {
    const {
        currentYear,
        currentMonth,
        selectedDate,
        handlePrevMonth,
        handleNextMonth,
        handleSelectDate,
        handleNavigateMonth,
        handleToday
    } = useHolidayCalendar({
        initialMonth,
        initialDate,
        onMonthChange,
        year: 2026
    });

    return (
        <aside
            className={`grid grid-cols-1 lg:grid-cols-12 gap-4 xl:gap-5 w-full items-start ${className}`}
            aria-label="2026 Reach International Calendar"
        >
            {/* Left Column: Month Calendar Card */}
            <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-[22px] shadow-bento p-4 sm:p-5 lg:p-6 flex flex-col gap-3.5">
                <CalendarHeader
                    currentMonth={currentMonth}
                    currentYear={currentYear}
                    onPrevMonth={handlePrevMonth}
                    onNextMonth={handleNextMonth}
                    onToday={handleToday}
                    onNavigateMonth={handleNavigateMonth}
                />

                <CalendarGrid
                    currentMonth={currentMonth}
                    currentYear={currentYear}
                    selectedDate={selectedDate}
                    onSelectDate={handleSelectDate}
                    onNavigateMonth={handleNavigateMonth}
                    onPrevMonth={handlePrevMonth}
                    onNextMonth={handleNextMonth}
                />
            </div>

            {/* Right Column: Selected Day Card + Upcoming Holidays & Festivals */}
            <div className="lg:col-span-5 flex flex-col gap-4">
                <HolidayDetails selectedDate={selectedDate} />

                <div className="bg-white border border-slate-200/80 rounded-[22px] shadow-bento p-4 sm:p-5">
                    <UpcomingHolidays
                        selectedDate={selectedDate}
                        onSelectDate={handleSelectDate}
                    />
                </div>
            </div>
        </aside>
    );
}
