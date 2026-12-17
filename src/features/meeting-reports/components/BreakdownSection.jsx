import React from 'react';
import { Wrench } from 'lucide-react';
import BreakdownCard from './BreakdownCard.jsx';

/**
 * Section 1: Machine Breakdowns & Site Updates Container
 * Renders balanced 2-column desktop grid (odd trailing card spans full row) & 1-column mobile stack.
 */
export function BreakdownSection({ breakdowns = [] }) {
    if (!breakdowns || breakdowns.length === 0) return null;

    const isOddCount = breakdowns.length > 1 && breakdowns.length % 2 === 1;

    return (
        <section className="flex flex-col gap-3.5" aria-labelledby="section-breakdowns-title">
            <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-xl bg-blue-50 border border-blue-200/70 flex items-center justify-center flex-shrink-0">
                        <Wrench className="w-3.5 h-3.5 text-[#0066cc]" />
                    </span>
                    <h3 id="section-breakdowns-title" className="text-xs sm:text-sm font-bold text-slate-900 tracking-wide uppercase truncate">
                        1. Machine Breakdowns &amp; Site Updates
                    </h3>
                </div>
                <span className="text-[11px] font-bold text-[#0066cc] bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0 tabular-nums">
                    {breakdowns.length} {breakdowns.length === 1 ? 'Machine' : 'Machines'}
                </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
                {breakdowns.map((machine, idx) => {
                    const spanFull = isOddCount && idx === breakdowns.length - 1;
                    return (
                        <BreakdownCard
                            key={machine.id || `${machine.site}-${machine.serialNumber || idx}-${idx}`}
                            machine={machine}
                            index={idx}
                            className={spanFull ? 'lg:col-span-2' : ''}
                        />
                    );
                })}
            </div>
        </section>
    );
}

export default BreakdownSection;
