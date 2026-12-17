import React from 'react';
import { LayoutGrid, CalendarDays } from 'lucide-react';

/**
 * Navbar Component for Reach International
 * Minimal, mobile- & web-optimized top bar:
 * - Pure white surface (#ffffff) with subtle hairline border
 * - Brand logo on left
 * - Segmented Reports | Calendar toggle switch on top right
 */
export const Navbar = React.memo(function Navbar({
    onLogoClick,
    activeDashboardTab = 'meetings',
    onSelectTab
}) {
    const isCalendar = activeDashboardTab === 'calendar';

    return (
        <header
            className="w-full bg-white border-b border-slate-200/80 h-14 sm:h-16 flex items-center justify-between px-3 sm:px-6 z-30 flex-shrink-0 select-none"
            role="banner"
        >
            <div className="max-w-[1520px] w-full mx-auto flex items-center justify-between gap-2.5 sm:gap-4 relative">
                {/* Brand Logo */}
                <button
                    type="button"
                    onClick={onLogoClick}
                    className="inline-flex items-center gap-2.5 group p-1 -ml-1 rounded-xl transition-all duration-200 hover:bg-slate-50 active:scale-[0.98] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-breakdown/30 min-h-[44px] min-w-[44px] flex-shrink-0"
                    aria-label="Reach International — Return to Daily Meeting Report"
                >
                    <img
                        src="/logo.png"
                        alt="Reach International — Reaching All Heights"
                        className="h-8 sm:h-9 w-auto max-w-[140px] sm:max-w-[190px] object-contain transition-opacity duration-200 group-hover:opacity-90"
                        loading="eager"
                        decoding="async"
                    />
                </button>

                {/* Primary Sections Toggle Switch (Reports | Calendar) */}
                {onSelectTab && (
                    <nav
                        role="tablist"
                        aria-label="Primary sections toggle"
                        className="inline-flex items-center bg-slate-200/75 p-1 rounded-full border border-slate-200/90 shadow-inner flex-shrink-0"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={!isCalendar}
                            onClick={() => onSelectTab('meetings')}
                            className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer min-h-[34px] active:scale-95 ${
                                !isCalendar
                                    ? 'bg-white text-slate-900 shadow-pill'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span>Reports</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={isCalendar}
                            onClick={() => onSelectTab('calendar')}
                            className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer min-h-[34px] active:scale-95 ${
                                isCalendar
                                    ? 'bg-white text-slate-900 shadow-pill'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <CalendarDays className="w-3.5 h-3.5" />
                            <span>Calendar</span>
                        </button>
                    </nav>
                )}
            </div>
        </header>
    );
});

export default Navbar;
