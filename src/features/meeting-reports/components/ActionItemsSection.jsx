import React from 'react';
import { CheckSquare, UserCheck } from 'lucide-react';

function getPersonInitials(name = '') {
    const clean = String(name).trim();
    if (!clean) return 'RI';
    const parts = clean.split(/[\s/&,+]+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Section 4: Key Action Items & Ownership Container
 * Adheres strictly to design.md: Emerald background (#f0fdf4) with border-left: 4px solid #10b981.
 */
export function ActionItemsSection({ actionItems = [] }) {
    if (!actionItems || actionItems.length === 0) return null;

    const isOddCount = actionItems.length > 1 && actionItems.length % 2 === 1;

    return (
        <section className="flex flex-col gap-3.5" aria-labelledby="section-actions-title">
            <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center flex-shrink-0">
                        <CheckSquare className="w-3.5 h-3.5 text-theme-action" />
                    </span>
                    <h3 id="section-actions-title" className="text-xs sm:text-sm font-bold text-slate-900 tracking-wide uppercase truncate">
                        4. Key Action Items &amp; Ownership
                    </h3>
                </div>
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0 tabular-nums">
                    {actionItems.length} {actionItems.length === 1 ? 'Action Item' : 'Action Items'}
                </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {actionItems.map((act, idx) => {
                    const spanFull = isOddCount && idx === actionItems.length - 1;
                    const initials = getPersonInitials(act.person);

                    return (
                        <div
                            key={idx}
                            className={`p-3.5 sm:p-4 rounded-2xl bg-emerald-50/55 border border-emerald-200/75 border-l-[4px] border-l-theme-action shadow-2xs flex flex-col gap-2 group min-w-0 break-words ${
                                spanFull ? 'sm:col-span-2' : ''
                            }`}
                        >
                            <div className="flex items-center gap-2.5 font-bold text-xs sm:text-[13px] text-emerald-950 min-w-0">
                                <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200/80 flex items-center justify-center text-[10px] font-extrabold flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
                                    {initials || <UserCheck className="w-3.5 h-3.5 text-emerald-800" />}
                                </span>
                                <span className="break-words leading-snug">{act.person}</span>
                            </div>
                            <p className="text-xs sm:text-[12.5px] text-slate-800 leading-relaxed pl-9 break-words">
                                {act.task}
                            </p>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export default ActionItemsSection;
