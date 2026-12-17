import React, { useState, useRef } from 'react';
import {
    Copy,
    Check,
    FileSpreadsheet,
    Loader2,
    Presentation,
    PartyPopper,
    Sun,
    ArrowUpRight,
    WifiOff,
    CalendarMinus,
    CalendarX,
    CheckCircle2,
    Target,
    Wrench,
    Package,
    ShieldAlert,
    CheckSquare
} from 'lucide-react';
import { formatDateDDMMYYYY, parseAnyDateToParts } from '../utils/meetingDateUtils.js';
import { classifyMeetingDay, DAY_TYPES } from '../utils/meetingDayClassifier.js';
import { formatMeetingSummary, copyTextToClipboard } from '../utils/meetingFormatters.js';
import BreakdownSection from './BreakdownSection.jsx';
import PartsSection from './PartsSection.jsx';
import DirectivesSection from './DirectivesSection.jsx';
import ActionItemsSection from './ActionItemsSection.jsx';
import ChronologicalNav from './ChronologicalNav.jsx';
import MeetingShareMenu from '../../../components/shared/MeetingShareMenu.jsx';
import Tooltip from '../../../components/shared/Tooltip.jsx';
import { exportMeetingBreakdownsToExcel } from '../services/excelExportService.js';
import { useToast } from '../../../components/feedback/ToastProvider.jsx';
import { STATE_MESSAGES } from '../../../lib/constants/messages.js';
import { getUserErrorMessage } from '../../../lib/errors/AppError.js';

/**
 * Full Operational Meeting Document Component — Phase 1 Bento Redesign
 * Orchestrates crisp white document canvas, unified pill action bar,
 * quick-jump section summary strip, 4 discrete operational sections,
 * and smart status banners for non-operational days.
 */
export function MeetingDetailDocument({
    meeting,
    prevMeeting,
    nextMeeting,
    onSelectMeeting,
    onOpenPresentation,
    onOpenCalendar,
    contentRef
}) {
    if (!meeting) return null;

    const [copySuccess, setCopySuccess] = useState(false);
    const [isExportingExcel, setIsExportingExcel] = useState(false);
    const copyTimeoutRef = useRef(null);
    const toast = useToast();

    const displayDate = formatDateDDMMYYYY(
        meeting.date || meeting.dateDisplay || meeting.dateFormatted || meeting.title
    );
    const dateParts = parseAnyDateToParts(
        meeting.date || meeting.dateDisplay || meeting.dateFormatted || meeting.title
    );
    const classified = classifyMeetingDay(meeting);
    const {
        dayType,
        holidayName,
        isSunday,
        weekday,
        observances,
        hasZeroBreakdowns,
        isNonOperationalDay,
        companyHolidayObj
    } = classified;

    const breakdownCount = Array.isArray(meeting.breakdowns) ? meeting.breakdowns.length : 0;
    const partsCount = Array.isArray(meeting.parts) ? meeting.parts.length : 0;
    const directivesCount = Array.isArray(meeting.directives) ? meeting.directives.length : 0;
    const actionItemsCount = Array.isArray(meeting.actionItems) ? meeting.actionItems.length : 0;

    const scrollToSection = (sectionId) => {
        if (typeof document === 'undefined') return;
        const el = document.getElementById(sectionId);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleCopy = async () => {
        const text = formatMeetingSummary(meeting);
        const success = await copyTextToClipboard(text);
        if (success) {
            setCopySuccess(true);
            toast.success(STATE_MESSAGES.success.copiedToClipboard, 'Copied');
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
            copyTimeoutRef.current = setTimeout(() => setCopySuccess(false), 2500);
        }
    };

    const handleExportExcel = async () => {
        setIsExportingExcel(true);
        try {
            await exportMeetingBreakdownsToExcel(meeting);
            toast.success(`Meeting breakdown for ${displayDate} exported to Excel.`, 'Excel Export');
        } catch (err) {
            console.error('Failed to export to Excel:', err);
            toast.error(getUserErrorMessage(err, 'Failed to export meeting report.'), 'Export Error');
        } finally {
            setIsExportingExcel(false);
        }
    };

    return (
        <article
            ref={contentRef}
            data-annotation-root="true"
            className="bg-white border border-slate-200/80 rounded-[22px] shadow-bento p-4 sm:p-6 lg:p-8 flex flex-col gap-6 select-text transition-all relative w-full max-w-full min-w-0 overflow-hidden"
            aria-label={`Operational Meeting Document for ${displayDate}`}
        >
            {/* Document Header */}
            <header className="flex flex-col gap-4 pb-5 border-b border-slate-100">
                <div className="flex items-start justify-between gap-3.5 flex-wrap sm:flex-nowrap">
                    {/* Left: Date Tile + Date Title + Contextual Pills */}
                    <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                        <div
                            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center flex-shrink-0 border tabular-nums ${
                                dayType === DAY_TYPES.SUNDAY_HOLIDAY
                                    ? 'bg-hatch-rose border-rose-200/80 text-rose-700'
                                    : dayType === DAY_TYPES.COMPANY_HOLIDAY
                                        ? 'bg-amber-50 border-amber-200/80 text-amber-900'
                                        : isNonOperationalDay
                                            ? 'bg-slate-100 border-slate-200 text-slate-600'
                                            : 'bg-blue-50/90 border-blue-200/80 text-[#0066cc]'
                            }`}
                        >
                            <span className="text-lg sm:text-xl font-bold leading-none">
                                {dateParts?.dayPadded || displayDate.slice(0, 2)}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wide mt-0.5 leading-none opacity-80">
                                {dateParts?.monthShort || ''}
                            </span>
                        </div>

                        <div className="min-w-0">
                            {/* Contextual Status Pills */}
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                                {dayType === DAY_TYPES.SUNDAY_HOLIDAY && (
                                    <span className="text-[11px] font-semibold text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/90 inline-flex items-center gap-1">
                                        <Sun className="w-3 h-3 text-rose-600" />
                                        <span>Sunday Holiday</span>
                                    </span>
                                )}
                                {dayType === DAY_TYPES.COMPANY_HOLIDAY && (
                                    <>
                                        <span className="text-[11px] font-semibold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/90 inline-flex items-center gap-1">
                                            <PartyPopper className="w-3 h-3 text-amber-700" />
                                            <span>{holidayName || 'Official Holiday'}</span>
                                        </span>
                                        {isSunday && (
                                            <span className="text-[11px] font-semibold text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/90 inline-flex items-center gap-1">
                                                <Sun className="w-3 h-3 text-rose-600" />
                                                <span>Sunday Weekly Off</span>
                                            </span>
                                        )}
                                    </>
                                )}
                                {dayType === DAY_TYPES.NO_MEETING_RECORDED && (
                                    <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 inline-flex items-center gap-1">
                                        <CalendarMinus className="w-3 h-3 text-slate-500" />
                                        <span>No Meeting Recorded</span>
                                    </span>
                                )}
                                {dayType === DAY_TYPES.RECORDING_UNAVAILABLE && (
                                    <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 inline-flex items-center gap-1">
                                        <WifiOff className="w-3 h-3 text-slate-500" />
                                        <span>Recording Unavailable</span>
                                    </span>
                                )}
                                {dayType === DAY_TYPES.NO_MEETING_HELD && (
                                    <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 inline-flex items-center gap-1">
                                        <CalendarX className="w-3 h-3 text-slate-500" />
                                        <span>No Meeting Held</span>
                                    </span>
                                )}
                                {dayType === DAY_TYPES.MEETING && isSunday && (
                                    <span className="text-[11px] font-semibold text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 inline-flex items-center gap-1">
                                        <Sun className="w-3 h-3 text-rose-600" />
                                        <span>Sunday Operational Session</span>
                                    </span>
                                )}
                                {dayType === DAY_TYPES.MEETING && !isSunday && companyHolidayObj && (
                                    <span className="text-[11px] font-semibold text-amber-900 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 inline-flex items-center gap-1">
                                        <PartyPopper className="w-3 h-3 text-amber-700" />
                                        <span>{companyHolidayObj.name} Session</span>
                                    </span>
                                )}
                            </div>

                            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-baseline gap-2 flex-wrap tracking-tight tabular-nums">
                                <span>{displayDate}</span>
                                {weekday && (
                                    <span className="text-sm sm:text-base font-medium text-slate-400">
                                        {weekday}
                                    </span>
                                )}
                            </h2>
                        </div>
                    </div>

                    {/* Right: Unified Pill Action Bar */}
                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap select-none">
                        <Tooltip
                            content={copySuccess ? 'Copied summary!' : 'Copy summary'}
                            position="bottom"
                        >
                            <button
                                type="button"
                                onClick={handleCopy}
                                className={`h-9 px-3 rounded-full border transition-all cursor-pointer active:scale-95 inline-flex items-center gap-1.5 text-xs font-semibold flex-shrink-0 group ${
                                    copySuccess
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-2xs'
                                        : 'bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-950 border-slate-200/90 shadow-2xs'
                                }`}
                                aria-label={copySuccess ? 'Copied summary' : 'Copy summary'}
                            >
                                {copySuccess ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600 animate-scale-check" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5 text-slate-600 transition-transform duration-200 group-hover:scale-110" />
                                )}
                                <span className="hidden sm:inline">{copySuccess ? 'Copied' : 'Copy'}</span>
                            </button>
                        </Tooltip>

                        {!isNonOperationalDay && (
                            <Tooltip
                                content={isExportingExcel ? 'Generating Excel report...' : 'Export breakdowns to Excel (.xlsx)'}
                                position="bottom"
                            >
                                <button
                                    type="button"
                                    onClick={handleExportExcel}
                                    disabled={isExportingExcel}
                                    className="h-9 px-3 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-emerald-700 hover:text-emerald-800 shadow-2xs transition-all cursor-pointer active:scale-95 disabled:opacity-50 inline-flex items-center gap-1.5 text-xs font-semibold flex-shrink-0 group"
                                    aria-label="Export breakdowns to formatted Excel"
                                >
                                    {isExportingExcel ? (
                                        <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                                    ) : (
                                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 transition-transform duration-200 group-hover:scale-110" />
                                    )}
                                    <span className="hidden sm:inline">{isExportingExcel ? 'Exporting' : 'Excel'}</span>
                                </button>
                            </Tooltip>
                        )}

                        {onOpenPresentation && !isNonOperationalDay && (
                            <Tooltip
                                content="Presentation Mode (Laser & annotations)"
                                shortcut="P"
                                position="bottom"
                            >
                                <button
                                    type="button"
                                    onClick={onOpenPresentation}
                                    className="h-9 inline-flex items-center gap-1.5 text-xs font-bold px-3.5 rounded-full bg-gradient-to-r from-[#00a8cc] to-[#0b84a5] hover:from-[#0096b8] hover:to-[#097390] text-white shadow-primary-btn transition-all cursor-pointer active:scale-95 group"
                                    aria-label="Open Presentation Mode"
                                >
                                    <Presentation className="w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200 group-hover:scale-110" />
                                    <span>Present</span>
                                </button>
                            </Tooltip>
                        )}

                        <MeetingShareMenu meeting={meeting} />
                    </div>
                </div>

                {/* Focus Banner */}
                {meeting.focus && (
                    <div className="text-xs sm:text-[13px] text-slate-700 leading-relaxed bg-slate-50/90 p-3.5 rounded-2xl border border-slate-200/70 flex items-start gap-2.5">
                        <Target className="w-4 h-4 text-[#0066cc] flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 break-words">
                            <strong className="text-slate-900 font-bold">Agenda &amp; Focus: </strong>
                            <span>{meeting.focus}</span>
                        </div>
                    </div>
                )}

                {/* Quick Jump Section Pills (Operational Meetings only) */}
                {!isNonOperationalDay && (breakdownCount > 0 || partsCount > 0 || directivesCount > 0 || actionItemsCount > 0) && (
                    <div className="flex items-center gap-2 flex-wrap select-none">
                        {breakdownCount > 0 && (
                            <button
                                type="button"
                                onClick={() => scrollToSection('section-breakdowns-title')}
                                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50/80 hover:bg-blue-100/80 text-[#0066cc] border border-blue-200/70 transition-colors cursor-pointer tabular-nums"
                            >
                                <Wrench className="w-3 h-3" />
                                <span>{breakdownCount} {breakdownCount === 1 ? 'Breakdown' : 'Breakdowns'}</span>
                            </button>
                        )}
                        {partsCount > 0 && (
                            <button
                                type="button"
                                onClick={() => scrollToSection('section-parts-title')}
                                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-teal-50/80 hover:bg-teal-100/80 text-theme-parts border border-teal-200/70 transition-colors cursor-pointer tabular-nums"
                            >
                                <Package className="w-3 h-3" />
                                <span>{partsCount} {partsCount === 1 ? 'Part' : 'Parts'}</span>
                            </button>
                        )}
                        {directivesCount > 0 && (
                            <button
                                type="button"
                                onClick={() => scrollToSection('section-directives-title')}
                                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50/80 hover:bg-amber-100/80 text-amber-800 border border-amber-200/70 transition-colors cursor-pointer tabular-nums"
                            >
                                <ShieldAlert className="w-3 h-3" />
                                <span>{directivesCount} {directivesCount === 1 ? 'Directive' : 'Directives'}</span>
                            </button>
                        )}
                        {actionItemsCount > 0 && (
                            <button
                                type="button"
                                onClick={() => scrollToSection('section-actions-title')}
                                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50/80 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-200/70 transition-colors cursor-pointer tabular-nums"
                            >
                                <CheckSquare className="w-3 h-3" />
                                <span>{actionItemsCount} {actionItemsCount === 1 ? 'Action Item' : 'Action Items'}</span>
                            </button>
                        )}
                    </div>
                )}
            </header>

            {/* Special State Banners */}
            {dayType === DAY_TYPES.SUNDAY_HOLIDAY && (
                <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/70 border border-rose-200/80 border-l-[4px] border-l-rose-500 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h4 className="text-xs sm:text-sm font-bold text-rose-950 flex items-center gap-2">
                            <Sun className="w-4 h-4 text-rose-600 flex-shrink-0" />
                            <span>Sunday Holiday (Weekly Off)</span>
                        </h4>
                        {onOpenCalendar && (
                            <button
                                type="button"
                                onClick={() => onOpenCalendar(meeting.date)}
                                className="text-xs font-semibold text-rose-900 bg-white hover:bg-rose-100 px-3 py-1.5 rounded-full border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1 group shadow-2xs"
                            >
                                <span>View in Holiday Calendar</span>
                                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </button>
                        )}
                    </div>
                    <p className="text-xs sm:text-[13px] text-rose-900/90 leading-relaxed">
                        Sunday weekly off. Corporate offices, central workshop maintenance, and routine site operations remained closed with no daily breakdown coordination meeting conducted.
                    </p>
                    {observances && observances.length > 0 && (
                        <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-rose-900 border border-rose-200">
                                Also Observed: {observances.join(' · ')}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {dayType === DAY_TYPES.COMPANY_HOLIDAY && (
                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/80 border border-amber-200/80 border-l-[4px] border-l-amber-500 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h4 className="text-xs sm:text-sm font-bold text-amber-950 flex items-center gap-2">
                            <PartyPopper className="w-4 h-4 text-amber-700 flex-shrink-0" />
                            <span>Official Company Holiday: {holidayName || 'Holiday'}</span>
                        </h4>
                        {onOpenCalendar && (
                            <button
                                type="button"
                                onClick={() => onOpenCalendar(meeting.date)}
                                className="text-xs font-semibold text-amber-950 bg-white hover:bg-amber-100 px-3 py-1.5 rounded-full border border-amber-200 transition-colors cursor-pointer inline-flex items-center gap-1 group shadow-2xs"
                            >
                                <span>View in Holiday Calendar</span>
                                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </button>
                        )}
                    </div>
                    <p className="text-xs sm:text-[13px] text-amber-900/90 leading-relaxed">
                        Offices, central workshop maintenance, and site operations were closed in observance of {holidayName || 'the holiday'}. No daily operations breakdown or coordination meeting was conducted.
                    </p>
                </div>
            )}

            {dayType === DAY_TYPES.RECORDING_UNAVAILABLE && (
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-100/80 border border-slate-200 border-l-[4px] border-l-slate-500 flex flex-col gap-1.5">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
                        <WifiOff className="w-4 h-4 text-slate-600 flex-shrink-0" />
                        <span>Operations Status: Meeting Not Recorded (Network Connectivity Issue)</span>
                    </h4>
                    <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                        The daily operational review was conducted, but meeting recording and transcripts are unavailable due to site internet connectivity issues.
                    </p>
                </div>
            )}

            {dayType === DAY_TYPES.NO_MEETING_HELD && (
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 border-l-[4px] border-l-slate-400 flex flex-col gap-1.5">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
                        <CalendarX className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        <span>Operations Status: Office Open • No Meeting Held</span>
                    </h4>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        Corporate offices and site fleet operations were fully active; no daily breakdown coordination meeting was conducted on this day.
                    </p>
                </div>
            )}

            {dayType === DAY_TYPES.NO_MEETING_RECORDED && (
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 border-l-[4px] border-l-slate-400 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
                            <CalendarMinus className="w-4 h-4 text-slate-500 flex-shrink-0" />
                            <span>Operations Status: No Meeting Recorded</span>
                        </h4>
                        {onOpenCalendar && (
                            <button
                                type="button"
                                onClick={() => onOpenCalendar(meeting.date)}
                                className="text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200 transition-colors cursor-pointer inline-flex items-center gap-1 group shadow-2xs"
                            >
                                <span>View in Calendar</span>
                                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </button>
                        )}
                    </div>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {meeting.isTodayDate
                            ? 'No operational meeting recording or breakdown summary has been logged yet for today.'
                            : 'No operational meeting recording or breakdown summary was logged in the archive for this date.'}
                    </p>
                    {observances && observances.length > 0 && (
                        <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                                Calendar Observance (Working Day): {observances.join(' · ')}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {dayType === DAY_TYPES.MEETING && hasZeroBreakdowns && (
                <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 border-l-[4px] border-l-emerald-500 flex flex-col gap-1.5">
                    <h4 className="text-xs sm:text-sm font-bold text-emerald-950 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>Zero Equipment Breakdowns Reported</span>
                    </h4>
                    <p className="text-xs sm:text-[13px] text-emerald-900/85 leading-relaxed">
                        No machine breakdowns were logged during this operational review; spare parts, policy directives, and assigned action items are listed below.
                    </p>
                </div>
            )}

            {/* Section 1: Breakdowns Grid */}
            <BreakdownSection breakdowns={meeting.breakdowns} />

            {/* Section 2: Spare Parts Table */}
            <PartsSection parts={meeting.parts} />

            {/* Section 3: Policy & Process Directives */}
            <DirectivesSection directives={meeting.directives} />

            {/* Section 4: Action Items & Ownership */}
            <ActionItemsSection actionItems={meeting.actionItems} />

            {/* Chronological Navigation Footer */}
            <ChronologicalNav
                prevMeeting={prevMeeting}
                nextMeeting={nextMeeting}
                onSelectMeeting={onSelectMeeting}
            />
        </article>
    );
}

export default MeetingDetailDocument;
