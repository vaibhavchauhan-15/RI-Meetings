import React, { useState, useMemo } from 'react';
import { CalendarX, ChevronRight, Building2 } from 'lucide-react';
import {
    MONTH_SHORT_NAMES,
    RELIGION_FILTER_TABS,
    getRelativeHolidayStatus
} from '../utils/holidayDateUtils.js';
import {
    COMPANY_HOLIDAYS_2026,
    ALL_INDIAN_CALENDAR_EVENTS_2026
} from '../data/companyHolidays2026.js';
import { CategoryTabIcon, HolidayEventIcon } from './HolidayIcon.jsx';

/**
 * UpcomingHolidays Component — Phase 2 Clean Calendar Polish
 * - Single-row horizontally scrollable category chips with smooth auto-centering
 * - Clean past-vs-upcoming status labels (Today / Upcoming / Holiday / Sunday Off / 2026)
 * - Balanced list height matching the left Calendar card without vertical overflow clutter
 */
export default function UpcomingHolidays({
    selectedDate,
    onSelectDate
}) {
    const [activeFilter, setActiveFilter] = useState('company');
    const [showAllDates, setShowAllDates] = useState(false);

    const todayISO = useMemo(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    }, []);

    const filteredMasterList = useMemo(() => {
        if (activeFilter === 'company') {
            return COMPANY_HOLIDAYS_2026;
        }
        if (activeFilter === 'all') {
            return ALL_INDIAN_CALENDAR_EVENTS_2026;
        }
        return ALL_INDIAN_CALENDAR_EVENTS_2026.filter(
            ev => ev.category === activeFilter || ev.religion === activeFilter
        );
    }, [activeFilter]);

    const upcomingList = useMemo(() => {
        return filteredMasterList.filter(ev => ev.date >= todayISO);
    }, [filteredMasterList, todayISO]);

    const displayedList = useMemo(() => {
        if (showAllDates) {
            return filteredMasterList;
        }
        return upcomingList.length > 0 ? upcomingList.slice(0, 4) : filteredMasterList.slice(0, 4);
    }, [showAllDates, filteredMasterList, upcomingList]);

    const sectionTitle = useMemo(() => {
        if (activeFilter === 'company') return 'Company Holidays';
        if (activeFilter === 'all') return 'Upcoming Events';
        return `${activeFilter} Events`;
    }, [activeFilter]);

    return (
        <div className="flex flex-col gap-3 select-none">
            {/* Header: Title + Segmented Pill Toggle */}
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                    {sectionTitle}
                </h3>

                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200/80 text-[11px] font-semibold flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => setShowAllDates(false)}
                        className={`px-2.5 py-1 rounded-full transition-colors duration-150 cursor-pointer ${
                            !showAllDates
                                ? 'bg-white text-slate-900 shadow-pill font-bold'
                                : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title="Show upcoming events"
                    >
                        Upcoming
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowAllDates(true)}
                        className={`px-2.5 py-1 rounded-full transition-colors duration-150 cursor-pointer ${
                            showAllDates
                                ? 'bg-white text-slate-900 shadow-pill font-bold'
                                : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title={`View all ${filteredMasterList.length} events`}
                    >
                        View all
                    </button>
                </div>
            </div>

            {/* Category Filter Chips — Single-row horizontal scroll with smooth centering */}
            <div
                className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x py-0.5 min-w-0"
                role="tablist"
                aria-label="Filter events by category"
            >
                {RELIGION_FILTER_TABS.map(tab => {
                    const isActive = activeFilter === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={(e) => {
                                setActiveFilter(tab.id);
                                setShowAllDates(false);
                                e.currentTarget.scrollIntoView({
                                    behavior: 'smooth',
                                    inline: 'center',
                                    block: 'nearest'
                                });
                            }}
                            className={`flex-shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer border ${
                                isActive
                                    ? tab.id === 'company'
                                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                        : 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                                    : 'bg-white text-slate-600 hover:text-slate-900 border-slate-200/90 hover:bg-slate-50'
                            }`}
                        >
                            <CategoryTabIcon
                                tabId={tab.id}
                                className={`w-3 h-3 flex-shrink-0 ${
                                    isActive
                                        ? 'text-white'
                                        : tab.id === 'company'
                                            ? 'text-emerald-600'
                                            : tab.id === 'Islamic'
                                                ? 'text-emerald-600'
                                                : tab.id === 'Hindu' || tab.id === 'Sikh'
                                                    ? 'text-amber-500'
                                                    : 'text-slate-500'
                                }`}
                            />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Event Cards List */}
            {displayedList.length === 0 ? (
                <div className="p-4 text-center bg-slate-50/80 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2">
                    <CalendarX className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <p className="text-xs text-slate-500 font-medium">
                        No events found for this category.
                    </p>
                </div>
            ) : (
                <div
                    className={`flex flex-col gap-2 ${
                        showAllDates
                            ? 'max-h-[300px] sm:max-h-[340px] overflow-y-auto sm:pr-1 custom-scrollbar'
                            : ''
                    }`}
                >
                    {displayedList.map((item, idx) => {
                        const isSelected = selectedDate === item.date;
                        const status = getRelativeHolidayStatus(item.date, todayISO);
                        const monthShort = MONTH_SHORT_NAMES[item.month - 1];
                        const dayPadded = String(item.day).padStart(2, '0');
                        const isCompany = item.isCompanyHoliday;
                        const isFeatured = idx === 0 && !showAllDates && (status === 'Today' || status === 'Upcoming');

                        let statusText = '2026';
                        let dotColor = 'bg-slate-400';
                        if (status === 'Today') {
                            statusText = 'Today';
                            dotColor = 'bg-blue-500';
                        } else if (status === 'Upcoming') {
                            statusText = 'Upcoming';
                            dotColor = isCompany ? 'bg-emerald-500' : 'bg-amber-500';
                        } else if (isCompany) {
                            statusText = 'Holiday';
                            dotColor = 'bg-emerald-500';
                        } else if (item.dayOfWeek === 'Sunday') {
                            statusText = 'Sunday Off';
                            dotColor = 'bg-rose-500';
                        }

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onSelectDate(item.date)}
                                className={`group w-full flex items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-2xl text-left transition-all duration-150 cursor-pointer border ${
                                    isSelected
                                        ? 'bg-blue-50/75 border-[#0066cc] ring-1 ring-[#0066cc]/30 shadow-2xs'
                                        : isFeatured
                                            ? isCompany
                                                ? 'bg-emerald-50/70 hover:bg-emerald-50 border-emerald-200/90 shadow-2xs'
                                                : 'bg-amber-50/75 hover:bg-amber-50 border-amber-200/90 shadow-2xs'
                                            : 'bg-white hover:bg-slate-50/80 border-slate-200/80 hover:border-slate-300 shadow-2xs'
                                }`}
                                title={`Select ${item.name} (${item.date})`}
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div
                                        className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center flex-shrink-0 text-center border tabular-nums ${
                                            isSelected
                                                ? 'bg-[#0066cc] text-white border-[#0066cc]'
                                                : isCompany
                                                    ? 'bg-emerald-100/90 text-emerald-900 border-emerald-200/80'
                                                    : 'bg-slate-100 text-slate-800 border-slate-200/80'
                                        }`}
                                    >
                                        <span className="text-[13px] leading-none font-bold">{dayPadded}</span>
                                        <span
                                            className={`text-[9px] uppercase leading-none font-bold mt-0.5 ${
                                                isSelected ? 'text-blue-100' : isCompany ? 'text-emerald-700' : 'text-slate-500'
                                            }`}
                                        >
                                            {monthShort}
                                        </span>
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            {isCompany ? (
                                                <Building2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                                            ) : (
                                                <HolidayEventIcon item={item} className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                                            )}
                                            <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 truncate" title={item.name}>
                                                {item.name}
                                            </h4>
                                        </div>

                                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                            <span className="text-[10px] font-medium text-slate-500 truncate max-w-[160px]">
                                                {item.subLabel || item.dayOfWeek || item.religion || item.category}
                                            </span>
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-200/80 text-[10px] font-semibold text-slate-700 flex-shrink-0">
                                                <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                                                <span>{statusText}</span>
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
