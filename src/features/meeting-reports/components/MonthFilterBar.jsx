import React from 'react';
import { Search, X } from 'lucide-react';

/**
 * MonthFilterBar Component
 * Unified, lightweight pill switcher for months & years optimized for both Web and Mobile/Native views.
 */
export function MonthFilterBar({
    yearsData,
    selectedYear,
    onSelectYear,
    selectedMonth,
    onSelectMonth,
    isSearching = false,
    searchQuery = '',
    onClearSearch,
    className = ''
}) {
    if (isSearching) {
        return (
            <div className={`flex items-center justify-between py-2 px-3 bg-blue-50/75 border border-blue-200/80 rounded-2xl text-xs flex-shrink-0 gap-2 ${className}`}>
                <span className="text-slate-700 font-medium inline-flex items-center gap-2 min-w-0">
                    <Search className="w-3.5 h-3.5 text-theme-breakdown flex-shrink-0" />
                    <span className="truncate">
                        Searching for: <strong className="text-theme-breakdown font-bold">"{searchQuery}"</strong>
                    </span>
                </span>
                <button
                    type="button"
                    onClick={onClearSearch}
                    className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-full bg-white border border-blue-200/80 hover:bg-blue-50 transition-colors cursor-pointer inline-flex items-center gap-1 group flex-shrink-0 min-h-[30px]"
                >
                    <span>Clear</span>
                    <X className="w-3 h-3 transition-transform duration-200 group-hover:rotate-90" />
                </button>
            </div>
        );
    }

    if (!yearsData || !yearsData.years || yearsData.years.length === 0) {
        return null;
    }

    const currentYearObj = yearsData.years.find(y => y.year === selectedYear) || yearsData.years[0];
    const availableMonths = currentYearObj?.months || [];

    return (
        <div className={`flex items-center gap-1.5 overflow-x-auto scrollbar-none touch-pan-x pr-4 lg:pr-0 scroll-fade-x lg:[mask-image:none] lg:[-webkit-mask-image:none] flex-shrink-0 select-none ${className}`}>
            {/* Year Switcher (if multiple years exist) */}
            {yearsData.years.length > 1 && (
                <div className="flex items-center gap-1 bg-slate-100/90 p-0.5 rounded-full border border-slate-200/70 mr-1 flex-shrink-0">
                    {yearsData.years.map(y => (
                        <button
                            key={y.year}
                            type="button"
                            onClick={() => onSelectYear(y.year)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                                selectedYear === y.year
                                    ? 'bg-white text-slate-900 shadow-pill'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {y.year}
                        </button>
                    ))}
                </div>
            )}

            {/* Compact Segmented Month Pills */}
            <div className="inline-flex items-center bg-white p-1 rounded-full border border-slate-200/85 shadow-2xs gap-0.5">
                {availableMonths.map(m => {
                    const isSelected = selectedMonth === m.month;
                    return (
                        <button
                            key={m.month}
                            type="button"
                            onClick={() => onSelectMonth(m.month)}
                            className={`month-pill-btn text-xs font-semibold px-3.5 py-1.5 rounded-full transition-all duration-150 cursor-pointer inline-flex items-center gap-1.5 flex-shrink-0 min-h-[34px] active:scale-95 ${
                                isSelected
                                    ? 'bg-[#0066cc] text-white shadow-pill-active'
                                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/80'
                            }`}
                        >
                            <span>{m.name}</span>
                            {m.meetingCount > 0 && (
                                <span
                                    className={`text-[10px] font-bold tabular-nums ${
                                        isSelected ? 'text-blue-100' : 'text-slate-400'
                                    }`}
                                >
                                    {m.meetingCount}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default MonthFilterBar;
