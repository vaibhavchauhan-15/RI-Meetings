import React from 'react';
import {
    MapPin,
    AlertCircle,
    CheckCircle2,
    Truck,
    Info,
    Clock
} from 'lucide-react';

/**
 * Single Machine Fleet Breakdown Card — Phase 1 Bento Redesign
 * - Strictly ONE machine per card (discrete fields)
 * - Blue left border accent (border-left: 4px solid #0066cc) per design.md
 * - Deterministic top-right lifecycle status pill for consistent alignment across all viewports
 */
export function BreakdownCard({ machine, index, className = '' }) {
    if (!machine) return null;

    const site = machine.site || machine.site_location || machine.location || 'General Fleet Site';
    const model = machine.model || machine.machine_model || '';
    const serial = machine.serialNumber || machine.serial_number || machine.serial || '';
    const issue = machine.issue || machine.short_issue || machine.problem || machine.description || '';
    const action = machine.action || machine.short_action || machine.full_action || '';
    const logistics = machine.logistics || machine.short_logistics || '';
    const clarification = machine.clarification || machine.short_clarification || '';
    const pending = machine.pendingIssue || machine.pending_issue || machine.short_pending || '';
    const status = machine.status || machine.short_status || '';

    const hasLogistics = Boolean(logistics && logistics !== 'undefined' && String(logistics).trim());
    const hasClarification = Boolean(clarification && clarification !== 'undefined' && String(clarification).trim());
    const hasPending = Boolean(pending && pending !== 'undefined' && String(pending).trim());
    const hasStatus = Boolean(status && status !== 'undefined' && String(status).trim());

    // Semantic dot & badge tint based on status keywords
    const statusLower = String(status).toLowerCase();
    let statusDotClass = 'bg-slate-400';
    let statusPillClass = 'bg-slate-100 text-slate-700 border-slate-200/90';
    if (/resolved|running|operational|ok|completed|dispatched|repaired|active|working/i.test(statusLower)) {
        statusDotClass = 'bg-emerald-500';
        statusPillClass = 'bg-emerald-50 text-emerald-800 border-emerald-200/90';
    } else if (/breakdown|down|stopped|critical|urgent|fault|grounded/i.test(statusLower)) {
        statusDotClass = 'bg-rose-500';
        statusPillClass = 'bg-rose-50 text-rose-800 border-rose-200/90';
    } else if (/pending|waiting|progress|inspection|scheduled|testing/i.test(statusLower)) {
        statusDotClass = 'bg-amber-500';
        statusPillClass = 'bg-amber-50 text-amber-800 border-amber-200/90';
    }

    const hasDuplicateModel = Boolean(
        model && site && model.trim().toLowerCase() === site.trim().toLowerCase()
    );
    const displayModel = hasDuplicateModel ? '' : model;

    return (
        <article
            className={`bg-white rounded-2xl border border-slate-200/80 border-l-[4px] border-l-theme-breakdown p-4 sm:p-4.5 shadow-2xs hover:shadow-bento transition-all duration-200 flex flex-col justify-between gap-3 group min-w-0 break-words ${className}`}
        >
            <div className="flex flex-col gap-2.5 min-w-0">
                {/* Header: Site + Model/Serial on left, Index + Consistent Status Pill on right */}
                <div className="flex items-start justify-between gap-2.5 min-w-0">
                    <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[11px] font-bold text-[#0066cc] uppercase tracking-wider inline-flex items-center gap-1 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-[#0066cc] flex-shrink-0" />
                            <span className="truncate">{site}</span>
                        </span>
                        {(displayModel || (serial && serial !== 'N/A')) && (
                            <div className="flex items-center gap-2 flex-wrap mt-1">
                                {displayModel && (
                                    <span className="text-[13px] sm:text-sm font-bold text-slate-900 break-words leading-snug">
                                        {displayModel}
                                    </span>
                                )}
                                {serial && serial !== 'N/A' && (
                                    <span className="text-[11px] font-semibold text-slate-500 bg-slate-100/90 px-2 py-0.5 rounded-full border border-slate-200/70 break-all tabular-nums">
                                        S/N: {serial}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                        {hasStatus && (
                            <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border max-w-[175px] truncate ${statusPillClass}`}
                                title={status}
                            >
                                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDotClass}`} />
                                <span className="truncate">{status}</span>
                            </span>
                        )}
                        {typeof index === 'number' && (
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200/80 tabular-nums">
                                #{index + 1}
                            </span>
                        )}
                    </div>
                </div>

                {/* Issue Description */}
                {issue && (
                    <div className="text-xs sm:text-[13px] text-slate-800 leading-relaxed flex items-start gap-2 min-w-0">
                        <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 break-words">
                            <span className="font-semibold text-slate-900">Issue: </span>
                            <span>{issue}</span>
                        </div>
                    </div>
                )}

                {/* Action & Technician */}
                {action && (
                    <div className="text-xs sm:text-[12.5px] text-slate-700 leading-relaxed bg-blue-50/55 p-2.5 sm:p-3 rounded-xl border border-blue-100/80 flex items-start gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[#0066cc] flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 break-words">
                            <span className="font-semibold text-blue-950">Action: </span>
                            <span>{action}</span>
                        </div>
                    </div>
                )}

                {/* Optional Logistics & Clarification rows */}
                {(hasLogistics || hasClarification) && (
                    <div className="flex flex-col gap-1.5 pt-0.5">
                        {hasLogistics && (
                            <div className="text-[11.5px] sm:text-xs text-slate-600 flex items-start gap-2 min-w-0">
                                <Truck className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                                <div className="min-w-0 break-words">
                                    <span className="font-semibold text-slate-700">Logistics: </span>
                                    <span>{logistics}</span>
                                </div>
                            </div>
                        )}
                        {hasClarification && (
                            <div className="text-[11.5px] sm:text-xs text-slate-600 flex items-start gap-2 min-w-0">
                                <Info className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                                <div className="min-w-0 break-words">
                                    <span className="font-semibold text-slate-700">Note: </span>
                                    <span>{clarification}</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Footer: Dedicated Pending Blocker Strip (never wraps status pill awkwardly) */}
            {hasPending && (
                <div className="flex items-start gap-1.5 pt-2.5 border-t border-slate-100 text-[11.5px] text-amber-800 font-medium min-w-0 break-words">
                    <Clock className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0 break-words">
                        <span className="font-bold">Pending: </span>
                        <span>{pending}</span>
                    </div>
                </div>
            )}
        </article>
    );
}

export default BreakdownCard;
