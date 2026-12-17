import React from 'react';

/**
 * Reach International Operations - Animated Skeleton Loaders
 * Layout-matching animated skeleton frames matching the Phase 1 Bento design.
 */

export function Skeleton({ className = '', rounded = 'rounded-lg', ...props }) {
    return (
        <div
            className={`animate-pulse bg-slate-200/75 ${rounded} ${className}`}
            {...props}
        />
    );
}

/**
 * Skeleton loader matching a Bento Meeting Card in the grid
 */
export function MeetingCardSkeleton() {
    return (
        <div className="bg-white border border-slate-200/80 rounded-[20px] p-4 flex flex-col justify-between gap-3 animate-pulse shadow-2xs h-full min-h-[146px]">
            <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <Skeleton className="w-11 h-11" rounded="rounded-2xl" />
                    <div className="flex flex-col gap-1.5">
                        <Skeleton className="w-24 h-4" rounded="rounded-md" />
                        <Skeleton className="w-16 h-3" rounded="rounded-md" />
                    </div>
                </div>
                <Skeleton className="w-24 h-6" rounded="rounded-full" />
            </div>
            <div className="flex flex-col gap-1.5">
                <Skeleton className="w-full h-3.5" rounded="rounded-md" />
                <Skeleton className="w-4/5 h-3.5" rounded="rounded-md" />
            </div>
            <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100">
                <Skeleton className="w-16 h-5" rounded="rounded-full" />
                <Skeleton className="w-20 h-5" rounded="rounded-full" />
                <Skeleton className="w-18 h-5" rounded="rounded-full" />
            </div>
        </div>
    );
}

/**
 * Skeleton loader matching the full Operational Document view
 */
export function MeetingDocumentSkeleton() {
    return (
        <div className="bg-white border border-slate-200/80 rounded-[22px] shadow-bento p-5 sm:p-6 lg:p-8 flex flex-col gap-6 animate-pulse">
            <div className="flex flex-col gap-3.5 pb-6 border-b border-slate-100">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                        <Skeleton className="w-12 h-12" rounded="rounded-2xl" />
                        <div className="flex flex-col gap-2">
                            <Skeleton className="w-40 h-7" rounded="rounded-lg" />
                            <Skeleton className="w-24 h-4" rounded="rounded-full" />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Skeleton className="w-20 h-9" rounded="rounded-full" />
                        <Skeleton className="w-20 h-9" rounded="rounded-full" />
                        <Skeleton className="w-24 h-9" rounded="rounded-full" />
                    </div>
                </div>
                <Skeleton className="w-full h-12" rounded="rounded-2xl" />
            </div>

            <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                    <Skeleton className="w-56 h-5" rounded="rounded-md" />
                    <Skeleton className="w-24 h-6" rounded="rounded-full" />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex flex-col gap-2.5">
                        <Skeleton className="w-1/2 h-4" rounded="rounded-md" />
                        <Skeleton className="w-full h-10" rounded="rounded-xl" />
                        <Skeleton className="w-3/4 h-8" rounded="rounded-xl" />
                    </div>
                    <div className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex flex-col gap-2.5">
                        <Skeleton className="w-1/2 h-4" rounded="rounded-md" />
                        <Skeleton className="w-full h-10" rounded="rounded-xl" />
                        <Skeleton className="w-3/4 h-8" rounded="rounded-xl" />
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-3">
                <Skeleton className="w-44 h-5" rounded="rounded-md" />
                <div className="rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-2.5">
                    <Skeleton className="w-full h-8" rounded="rounded-lg" />
                    <Skeleton className="w-full h-6" rounded="rounded-md" />
                    <Skeleton className="w-full h-6" rounded="rounded-md" />
                </div>
            </div>
        </div>
    );
}

/**
 * Skeleton loader matching the Phase 1 Bento Calendar Grid
 */
export function CalendarSkeleton() {
    return (
        <div className="bg-white border border-slate-200/80 rounded-[22px] shadow-bento p-4 sm:p-5 flex flex-col gap-4 animate-pulse">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <Skeleton className="w-36 h-7" rounded="rounded-full" />
                <div className="flex gap-1.5">
                    <Skeleton className="w-8 h-8" rounded="rounded-full" />
                    <Skeleton className="w-8 h-8" rounded="rounded-full" />
                    <Skeleton className="w-16 h-8" rounded="rounded-full" />
                </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 7 }).map((_, i) => (
                    <Skeleton key={i} className="w-full h-4" rounded="rounded-full" />
                ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 35 }).map((_, i) => (
                    <Skeleton key={i} className="w-full h-10 sm:h-11" rounded="rounded-xl" />
                ))}
            </div>
        </div>
    );
}

/**
 * Skeleton loader matching a clean responsive table
 */
export function TableSkeleton({ rows = 4, cols = 3 }) {
    return (
        <div className="w-full rounded-2xl border border-slate-200/80 overflow-hidden bg-white animate-pulse">
            <div className="bg-slate-50 border-b border-slate-100 p-3.5 flex gap-3">
                {Array.from({ length: cols }).map((_, i) => (
                    <Skeleton key={i} className="flex-1 h-4" rounded="rounded-md" />
                ))}
            </div>
            <div className="divide-y divide-slate-100">
                {Array.from({ length: rows }).map((_, r) => (
                    <div key={r} className="p-3.5 flex gap-3">
                        {Array.from({ length: cols }).map((_, c) => (
                            <Skeleton key={c} className="flex-1 h-4" rounded="rounded-md" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Skeleton;
