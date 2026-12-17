import React from 'react';
import { Package, MoveHorizontal } from 'lucide-react';

/**
 * Section 2: Parts, Procurement & Inventory Table
 * Adheres strictly to design.md clean-table-responsive guidelines with desktop full-width adaptation
 * and clear mobile horizontal scroll cues.
 */
export function PartsSection({ parts = [] }) {
    if (!parts || parts.length === 0) return null;

    return (
        <section className="flex flex-col gap-3.5" aria-labelledby="section-parts-title">
            <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-xl bg-teal-50 border border-teal-200/70 flex items-center justify-center flex-shrink-0">
                        <Package className="w-3.5 h-3.5 text-theme-parts" />
                    </span>
                    <h3 id="section-parts-title" className="text-xs sm:text-sm font-bold text-slate-900 tracking-wide uppercase truncate">
                        2. Parts, Procurement &amp; Inventory
                    </h3>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="lg:hidden inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                        <MoveHorizontal className="w-3 h-3" />
                        <span>Swipe</span>
                    </span>
                    <span className="text-[11px] font-bold text-theme-parts bg-teal-50 border border-teal-200/80 px-2.5 py-1 rounded-full whitespace-nowrap flex-shrink-0 tabular-nums">
                        {parts.length} {parts.length === 1 ? 'Part' : 'Parts'}
                    </span>
                </div>
            </div>

            <div className="clean-table-responsive w-full overflow-x-auto lg:overflow-x-visible rounded-2xl border border-slate-200/80 bg-white shadow-2xs custom-scrollbar">
                <table className="w-full text-left border-collapse min-w-[560px] lg:min-w-full lg:table-fixed">
                    <thead>
                        <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                            <th className="py-3 px-3 sm:px-4 w-12 text-center">#</th>
                            <th className="py-3 px-3 sm:px-4 w-[28%] sm:w-[26%]">Part / Component</th>
                            <th className="py-3 px-3 sm:px-4 w-[24%] sm:w-[24%]">Equipment / Site Context</th>
                            <th className="py-3 px-3 sm:px-4">Status &amp; Next Steps</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-[13px] text-slate-800">
                        {parts.map((p, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-3 sm:px-4 text-center">
                                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-500 font-bold text-[11px] tabular-nums">
                                        {idx + 1}
                                    </span>
                                </td>
                                <td className="py-3 px-3 sm:px-4 font-semibold text-slate-900 break-words">
                                    {p.part || p.part_name || 'Component'}
                                </td>
                                <td className="py-3 px-3 sm:px-4 text-slate-600 font-medium break-words">
                                    {p.context || p.equipment_context || '—'}
                                </td>
                                <td className="py-3 px-3 sm:px-4 text-slate-700 break-words leading-relaxed">
                                    {p.statusNextSteps || p.status_next_steps || '—'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

export default PartsSection;
