import React from 'react';
import { ShieldAlert, Pin } from 'lucide-react';

/**
 * Section 3: Policy & Process Directives Container
 * Adheres strictly to design.md: Amber background (#fffbeb) with border-left: 4px solid #f59e0b.
 */
export function DirectivesSection({ directives = [] }) {
    if (!directives || directives.length === 0) return null;

    const isMulti = directives.length > 1;
    const isOddCount = isMulti && directives.length % 2 === 1;

    return (
        <section className="flex flex-col gap-3.5" aria-labelledby="section-directives-title">
            <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center flex-shrink-0">
                        <ShieldAlert className="w-3.5 h-3.5 text-theme-directive" />
                    </span>
                    <h3 id="section-directives-title" className="text-xs sm:text-sm font-bold text-slate-900 tracking-wide uppercase truncate">
                        3. Policy &amp; Process Directives
                    </h3>
                </div>
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0 tabular-nums">
                    {directives.length} {directives.length === 1 ? 'Directive' : 'Directives'}
                </span>
            </div>

            <div className={`grid grid-cols-1 ${isMulti ? 'xl:grid-cols-2' : ''} gap-3 sm:gap-3.5`}>
                {directives.map((dir, idx) => {
                    const spanFull = isOddCount && idx === directives.length - 1;
                    return (
                        <div
                            key={idx}
                            className={`p-4 rounded-2xl bg-amber-50/65 border border-amber-200/75 border-l-[4px] border-l-theme-directive shadow-2xs flex flex-col gap-2.5 group min-w-0 break-words ${
                                spanFull ? 'xl:col-span-2' : ''
                            }`}
                        >
                            <h4 className="text-xs sm:text-[13px] font-bold text-amber-950 flex items-center gap-2 min-w-0">
                                <span className="w-6 h-6 rounded-lg bg-amber-100/90 text-amber-700 flex items-center justify-center flex-shrink-0">
                                    <Pin className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-12" />
                                </span>
                                <span className="break-words">{dir.title}</span>
                            </h4>
                            {dir.points && dir.points.length > 0 && (
                                <ul className="flex flex-col gap-2 pl-1 text-xs sm:text-[12.5px] text-slate-800 leading-relaxed min-w-0 break-words">
                                    {dir.points.map((pt, pIdx) => (
                                        <li key={pIdx} className="flex items-start gap-2.5 break-words">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 flex-shrink-0" />
                                            <span className="min-w-0 break-words">{pt}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export default DirectivesSection;
