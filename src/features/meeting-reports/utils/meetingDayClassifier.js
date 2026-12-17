/**
 * Reach International Operations - Smart Day Classification & Calendar Auto-Calculation
 *
 * Automatically computes missing calendar days in active archive months:
 * - Sundays without a recorded operational meeting -> Sunday Holiday
 * - Official 2026 Company Holidays without a recorded meeting -> Official Company Holiday
 * - Non-Sunday working days without a recorded meeting -> No Meeting Recorded
 * - Real DB records (including meetings on Sundays/holidays, meetings with 0 breakdowns,
 *   explicit No Meeting Held, and Recording Unavailable) always take precedence and are
 *   classified cleanly without false labels.
 */

import {
    MONTH_NAMES,
    formatDateDDMMYYYY,
    normalizeDateToYYYYMMDD,
    generateAllDateVariations
} from './meetingDateUtils.js';
import {
    WEEKDAY_LABELS,
    getDaysInMonth,
    isSundayDate
} from '../../holidays/utils/holidayDateUtils.js';
import {
    getHolidayForDate,
    getEventsForDate
} from '../../holidays/services/holidayService.js';

export const DAY_TYPES = Object.freeze({
    MEETING: 'meeting',
    SUNDAY_HOLIDAY: 'sunday_holiday',
    COMPANY_HOLIDAY: 'company_holiday',
    NO_MEETING_RECORDED: 'no_meeting_recorded',
    NO_MEETING_HELD: 'no_meeting_held',
    RECORDING_UNAVAILABLE: 'recording_unavailable'
});

/**
 * Returns today's date in IST (Asia/Kolkata) as 'YYYY-MM-DD'.
 * Falls back safely to local system date if Intl timeZone is unavailable.
 */
export function getTodayIST() {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).formatToParts(new Date());

        const y = parts.find(p => p.type === 'year')?.value;
        const m = parts.find(p => p.type === 'month')?.value;
        const d = parts.find(p => p.type === 'day')?.value;
        if (y && m && d) {
            return `${y}-${m}-${d}`;
        }
    } catch {
        // Fallback to local clock below
    }

    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * Returns weekday metadata ({ index, full, short }) for a date string without UTC shift.
 */
export function getWeekdayInfo(dateStr) {
    const iso = normalizeDateToYYYYMMDD(dateStr);
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        return { index: -1, full: '', short: '' };
    }
    const [y, m, d] = iso.split('-').map(Number);
    const dayIdx = new Date(y, m - 1, d).getDay();
    const label = WEEKDAY_LABELS[dayIdx] || { full: '', short: '' };
    return {
        index: dayIdx,
        full: label.full,
        short: label.short
    };
}

/**
 * Detects whether a stored holidayName represents a generic Sunday Weekly Off
 * rather than a named festival/national holiday.
 */
export function isGenericSundayHolidayName(name) {
    if (!name || typeof name !== 'string') return false;
    const clean = name.trim().toLowerCase();
    return (
        clean === 'sunday' ||
        clean === 'sunday holiday' ||
        clean === 'sunday (weekly off)' ||
        clean === 'sunday weekly off' ||
        clean === 'weekly off' ||
        clean === 'weekly holiday' ||
        clean === 'weekly official holiday (sunday)' ||
        /^sunday\b[\s\-–•()/]*(weekly\s*off|holiday)?$/i.test(clean)
    );
}

/**
 * Classifies any meeting or calendar day object into a canonical dayType & metadata flags.
 * Preserves existing fields while fixing edge cases (e.g., meetings with 0 breakdowns).
 */
export function classifyMeetingDay(meeting) {
    if (!meeting) return null;

    const isoDate = normalizeDateToYYYYMMDD(
        meeting.date || meeting.dateDisplay || meeting.dateFormatted || meeting.title || ''
    );
    const weekdayInfo = getWeekdayInfo(isoDate);
    const isSunday = isSundayDate(isoDate);
    const companyHolidayObj = getHolidayForDate(isoDate);
    const allEvents = getEventsForDate(isoDate);
    const observances = allEvents
        .filter(ev => !ev.isCompanyHoliday)
        .map(ev => ev.name);

    const breakdownCount = Array.isArray(meeting.breakdowns)
        ? meeting.breakdowns.length
        : (Number(meeting.breakdownCount ?? meeting.breakdowns_count) || 0);
    const partsCount = Array.isArray(meeting.parts)
        ? meeting.parts.length
        : (Number(meeting.partsCount ?? meeting.parts_count) || 0);
    const directivesCount = Array.isArray(meeting.directives)
        ? meeting.directives.length
        : (Number(meeting.directivesCount ?? meeting.directives_count) || 0);
    const actionItemsCount = Array.isArray(meeting.actionItems)
        ? meeting.actionItems.length
        : (Number(meeting.actionItemsCount ?? meeting.action_items_count) || 0);

    const hasContent = breakdownCount > 0 || partsCount > 0 || directivesCount > 0 || actionItemsCount > 0;
    const rawHolidayName = String(meeting.holidayName ?? meeting.holiday_name ?? '').trim();
    const rawIsHoliday = Boolean(meeting.isHoliday ?? meeting.is_holiday);
    const rawNoMeetingHeld = Boolean(meeting.noMeetingHeld ?? meeting.no_meeting_held);
    const rawNotRecorded = Boolean(meeting.notRecorded ?? meeting.not_recorded);
    const rawNoMeetingRecorded = Boolean(meeting.noMeetingRecorded ?? meeting.no_meeting_recorded);

    let dayType = DAY_TYPES.MEETING;
    let dayTypeLabel = 'Operational Meeting';
    let isHoliday = false;
    let isSundayHoliday = false;
    let isCompanyHolidayFlag = false;
    let noMeetingHeld = false;
    let notRecorded = false;
    let noMeetingRecorded = false;
    let resolvedHolidayName = '';

    if (hasContent) {
        dayType = DAY_TYPES.MEETING;
        dayTypeLabel = isSunday
            ? 'Sunday Session'
            : (companyHolidayObj ? `${companyHolidayObj.name} Session` : 'Operational Meeting');
    } else if (rawIsHoliday) {
        isHoliday = true;
        const hasNamedFestival = Boolean(rawHolidayName) && !isGenericSundayHolidayName(rawHolidayName);
        if (hasNamedFestival) {
            dayType = DAY_TYPES.COMPANY_HOLIDAY;
            isCompanyHolidayFlag = true;
            resolvedHolidayName = rawHolidayName;
            dayTypeLabel = resolvedHolidayName;
        } else if (companyHolidayObj && !isGenericSundayHolidayName(companyHolidayObj.name)) {
            dayType = DAY_TYPES.COMPANY_HOLIDAY;
            isCompanyHolidayFlag = true;
            resolvedHolidayName = companyHolidayObj.name;
            dayTypeLabel = resolvedHolidayName;
        } else if (isSunday || isGenericSundayHolidayName(rawHolidayName)) {
            dayType = DAY_TYPES.SUNDAY_HOLIDAY;
            isSundayHoliday = true;
            resolvedHolidayName = 'Sunday Holiday';
            dayTypeLabel = 'Sunday Holiday';
        } else {
            dayType = DAY_TYPES.COMPANY_HOLIDAY;
            isCompanyHolidayFlag = true;
            resolvedHolidayName = rawHolidayName || 'Official Holiday';
            dayTypeLabel = resolvedHolidayName;
        }
    } else if (rawNotRecorded && !rawNoMeetingRecorded) {
        dayType = DAY_TYPES.RECORDING_UNAVAILABLE;
        notRecorded = true;
        dayTypeLabel = 'Recording Unavailable';
    } else if (rawNoMeetingHeld) {
        dayType = DAY_TYPES.NO_MEETING_HELD;
        noMeetingHeld = true;
        dayTypeLabel = 'No Meeting Held';
    } else if (rawNoMeetingRecorded) {
        dayType = DAY_TYPES.NO_MEETING_RECORDED;
        noMeetingRecorded = true;
        dayTypeLabel = 'No Meeting Recorded';
    } else if (companyHolidayObj) {
        dayType = DAY_TYPES.COMPANY_HOLIDAY;
        isHoliday = true;
        isCompanyHolidayFlag = true;
        resolvedHolidayName = companyHolidayObj.name;
        dayTypeLabel = resolvedHolidayName;
    } else if (isSunday) {
        dayType = DAY_TYPES.SUNDAY_HOLIDAY;
        isHoliday = true;
        isSundayHoliday = true;
        resolvedHolidayName = 'Sunday Holiday';
        dayTypeLabel = 'Sunday Holiday';
    } else {
        dayType = DAY_TYPES.NO_MEETING_RECORDED;
        noMeetingRecorded = true;
        dayTypeLabel = 'No Meeting Recorded';
    }

    const filterCategory = dayType === DAY_TYPES.MEETING
        ? 'meetings'
        : (dayType === DAY_TYPES.SUNDAY_HOLIDAY || dayType === DAY_TYPES.COMPANY_HOLIDAY)
            ? 'holidays'
            : 'no_meeting';

    return {
        dayType,
        dayTypeLabel,
        filterCategory,
        isHoliday,
        isSundayHoliday,
        isCompanyHoliday: isCompanyHolidayFlag,
        isSunday,
        weekday: weekdayInfo.full,
        weekdayShort: weekdayInfo.short,
        holidayName: resolvedHolidayName,
        noMeetingHeld,
        notRecorded,
        noMeetingRecorded,
        hasContent,
        hasZeroBreakdowns: dayType === DAY_TYPES.MEETING && breakdownCount === 0,
        isNonOperationalDay: dayType !== DAY_TYPES.MEETING,
        companyHolidayObj,
        observances
    };
}

/**
 * Generates an auto-calculated synthetic day card/document for a date missing from Supabase.
 */
export function buildSyntheticDayRecord(dateStr, { todayIST = getTodayIST() } = {}) {
    const isoDate = normalizeDateToYYYYMMDD(dateStr);
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;

    const displayDate = formatDateDDMMYYYY(isoDate);
    const weekdayInfo = getWeekdayInfo(isoDate);
    const isSunday = isSundayDate(isoDate);
    const companyHoliday = getHolidayForDate(isoDate);
    const allEvents = getEventsForDate(isoDate);
    const observances = allEvents.filter(ev => !ev.isCompanyHoliday).map(ev => ev.name);

    let base;

    if (companyHoliday) {
        base = {
            id: `meet-${isoDate}`,
            date: isoDate,
            dateDisplay: displayDate,
            dateFormatted: displayDate,
            title: displayDate,
            focus: isSunday
                ? `Official Company Holiday & Sunday Weekly Off – ${companyHoliday.name}`
                : `Official Company Holiday – ${companyHoliday.name} – Corporate Offices & Fleet Operations Closed`,
            isHoliday: true,
            holidayName: companyHoliday.name,
            noMeetingHeld: false,
            notRecorded: false,
            noMeetingRecorded: false
        };
    } else if (isSunday) {
        base = {
            id: `meet-${isoDate}`,
            date: isoDate,
            dateDisplay: displayDate,
            dateFormatted: displayDate,
            title: displayDate,
            focus: 'Sunday Holiday – Weekly Off • Corporate Offices & Fleet Operations Closed',
            isHoliday: true,
            holidayName: 'Sunday Holiday',
            noMeetingHeld: false,
            notRecorded: false,
            noMeetingRecorded: false
        };
    } else {
        const isToday = isoDate === todayIST;
        base = {
            id: `meet-${isoDate}`,
            date: isoDate,
            dateDisplay: displayDate,
            dateFormatted: displayDate,
            title: displayDate,
            focus: isToday
                ? 'No operational meeting recorded yet for today.'
                : 'No operational meeting was recorded for this date.',
            isHoliday: false,
            holidayName: '',
            noMeetingHeld: false,
            notRecorded: false,
            noMeetingRecorded: true
        };
    }

    const classification = classifyMeetingDay(base);

    return {
        ...base,
        ...classification,
        isAutoGenerated: true,
        isTodayDate: isoDate === todayIST,
        breakdownCount: 0,
        partsCount: 0,
        directivesCount: 0,
        actionItemsCount: 0,
        breakdowns: [],
        parts: [],
        directives: [],
        actionItems: [],
        observances,
        weekday: weekdayInfo.full,
        weekdayShort: weekdayInfo.short
    };
}

/**
 * Builds a complete search index entry from any normalized meeting/synthetic day object.
 */
export function buildSearchIndexEntry(item) {
    const classification = classifyMeetingDay(item);
    const displayDate = item.dateDisplay || formatDateDDMMYYYY(item.date);
    const dateVars = Array.isArray(item.dateVariations) && item.dateVariations.length > 0
        ? item.dateVariations
        : generateAllDateVariations(item.date);

    const extraKeywords = [
        item.focus,
        classification.holidayName,
        classification.dayTypeLabel,
        classification.weekday,
        ...(classification.observances || []),
        ...(item.sites || []),
        ...(item.people || []),
        ...(item.parts || [])
    ].filter(Boolean);

    if (classification.isSundayHoliday) {
        extraKeywords.push('Sunday Holiday', 'Sunday', 'Weekly Off', 'Holiday');
    } else if (classification.isCompanyHoliday) {
        extraKeywords.push('Official Company Holiday', 'Holiday', 'Closed');
        if (classification.isSunday) extraKeywords.push('Sunday');
    } else if (classification.noMeetingRecorded) {
        extraKeywords.push('No Meeting Recorded', 'Not Recorded', 'No Meeting');
    } else if (classification.noMeetingHeld) {
        extraKeywords.push('No Meeting Held', 'No Meeting');
    } else if (classification.notRecorded) {
        extraKeywords.push('Recording Unavailable', 'Not Recorded', 'Network Issue');
    }

    return {
        ...item,
        ...classification,
        dateDisplay: displayDate,
        dateFormatted: displayDate,
        title: item.title || displayDate,
        keywords: extraKeywords.join(' '),
        sites: item.sites || [],
        people: item.people || [],
        parts: item.parts || [],
        dateVariations: dateVars
    };
}

/**
 * Merges real database meeting items with auto-calculated Sunday Holiday, Company Holiday,
 * and No Meeting Recorded entries across all active archive months.
 *
 * Rules:
 * - Preserves archive start bound (`earliestDate`, e.g. 2026-08-25 -> August starts at 25th).
 * - Fills up to `min(monthEnd, max(latestDate, todayIST))` so future days never appear prematurely,
 *   while missed Sundays/holidays/unrecorded days up to today are automatically generated.
 * - Real DB entries always override auto-calculated entries for the same date.
 */
export function buildCalendarAugmentedArchive(normalizedDbItems = [], { todayIST = getTodayIST() } = {}) {
    if (!Array.isArray(normalizedDbItems) || normalizedDbItems.length === 0) {
        return {
            years: [],
            totalMeetings: 0,
            latestYear: todayIST.slice(0, 4),
            latestMonth: todayIST.slice(5, 7),
            latestMeetingId: null,
            chronologicalSequence: [],
            monthMap: new Map(),
            byDateMap: new Map(),
            earliestDate: null,
            latestDate: null,
            globalEndDate: todayIST,
            todayIST
        };
    }

    const dbByDate = new Map();
    const activeMonthKeys = new Set();

    for (const item of normalizedDbItems) {
        if (!item?.date) continue;
        const isoDate = normalizeDateToYYYYMMDD(item.date);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) continue;
        const classified = { ...item, ...classifyMeetingDay(item), isAutoGenerated: false };
        dbByDate.set(isoDate, classified);
        activeMonthKeys.add(isoDate.slice(0, 7));
    }

    const sortedDbDates = Array.from(dbByDate.keys()).sort();
    const earliestDate = sortedDbDates[0];
    const latestDbDate = sortedDbDates[sortedDbDates.length - 1];
    const globalEndDate = todayIST > latestDbDate ? todayIST : latestDbDate;

    const sortedMonthKeys = Array.from(activeMonthKeys).sort();
    const chronologicalSequence = [];
    const byDateMap = new Map();
    const monthMap = new Map(); // 'YYYY-MM' -> descending list for UI stream
    const yearMap = new Map();

    for (const monthKey of sortedMonthKeys) {
        const [yearStr, monthStr] = monthKey.split('-');
        const yearInt = parseInt(yearStr, 10);
        const monthInt = parseInt(monthStr, 10);
        const daysInMonth = getDaysInMonth(yearInt, monthInt);

        const monthStart = `${monthKey}-01`;
        const monthEnd = `${monthKey}-${String(daysInMonth).padStart(2, '0')}`;

        const effectiveStart = monthStart < earliestDate ? earliestDate : monthStart;
        const effectiveEnd = monthEnd > globalEndDate ? globalEndDate : monthEnd;

        if (effectiveStart > effectiveEnd) continue;

        const startDay = parseInt(effectiveStart.slice(8, 10), 10);
        const endDay = parseInt(effectiveEnd.slice(8, 10), 10);
        const monthItemsAsc = [];

        for (let day = startDay; day <= endDay; day++) {
            const isoDate = `${monthKey}-${String(day).padStart(2, '0')}`;
            const entry = dbByDate.has(isoDate)
                ? dbByDate.get(isoDate)
                : buildSyntheticDayRecord(isoDate, { todayIST });

            if (entry) {
                chronologicalSequence.push(entry);
                monthItemsAsc.push(entry);
                byDateMap.set(isoDate, entry);
            }
        }

        if (monthItemsAsc.length === 0) continue;

        const monthItemsDesc = [...monthItemsAsc].reverse();
        monthMap.set(monthKey, monthItemsDesc);

        if (!yearMap.has(yearStr)) {
            yearMap.set(yearStr, new Map());
        }
        yearMap.get(yearStr).set(monthStr, {
            month: monthStr,
            name: MONTH_NAMES[monthInt - 1] || 'Unknown',
            meetingCount: monthItemsDesc.length,
            latestMeetingDate: monthItemsDesc[0].date
        });
    }

    const years = Array.from(yearMap.entries())
        .map(([year, mMap]) => {
            const months = Array.from(mMap.values()).sort((a, b) => b.month.localeCompare(a.month));
            const totalYearMeetings = months.reduce((acc, m) => acc + m.meetingCount, 0);
            return {
                year,
                meetingCount: totalYearMeetings,
                months
            };
        })
        .sort((a, b) => b.year.localeCompare(a.year));

    const latestEntry = chronologicalSequence[chronologicalSequence.length - 1];
    const latestParts = latestEntry?.date ? latestEntry.date.split('-') : [todayIST.slice(0, 4), todayIST.slice(5, 7)];

    return {
        years,
        totalMeetings: chronologicalSequence.length,
        latestYear: latestParts[0],
        latestMonth: latestParts[1],
        latestMeetingId: latestEntry?.id || null,
        chronologicalSequence,
        monthMap,
        byDateMap,
        earliestDate,
        latestDate: latestDbDate,
        globalEndDate,
        todayIST
    };
}
