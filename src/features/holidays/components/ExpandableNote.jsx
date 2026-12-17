import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Renders clamped note text with a dynamic "More info" / "Less info" toggle
 * that only appears when content actually overflows at the current viewport width.
 */
export function ExpandableNote({ text, resetKey }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isOverflowing, setIsOverflowing] = useState(false);
    const textRef = useRef(null);

    useEffect(() => {
        setIsExpanded(false);
    }, [resetKey, text]);

    useEffect(() => {
        if (isExpanded) return undefined;

        const measure = () => {
            const el = textRef.current;
            if (!el) return;
            setIsOverflowing(el.scrollHeight > el.clientHeight + 2);
        };

        const rafId = typeof requestAnimationFrame !== 'undefined'
            ? requestAnimationFrame(measure)
            : setTimeout(measure, 0);

        let observer;
        if (typeof ResizeObserver !== 'undefined' && textRef.current) {
            observer = new ResizeObserver(measure);
            observer.observe(textRef.current);
        }

        window.addEventListener('resize', measure);

        return () => {
            if (typeof cancelAnimationFrame !== 'undefined') {
                cancelAnimationFrame(rafId);
            } else {
                clearTimeout(rafId);
            }
            if (observer) observer.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [text, isExpanded]);

    if (!text) return null;

    const showToggle = isExpanded || isOverflowing;

    return (
        <div className="pt-2.5 border-t border-slate-100">
            <p
                ref={textRef}
                className={`text-xs text-slate-600 leading-relaxed select-text ${isExpanded ? '' : 'line-clamp-2'}`}
            >
                {text}
            </p>
            {showToggle && (
                <button
                    type="button"
                    onClick={() => setIsExpanded(prev => !prev)}
                    aria-expanded={isExpanded}
                    className="inline-flex items-center gap-1 mt-1.5 py-1 pr-2 -ml-0.5 text-xs font-semibold text-[#0066cc] hover:text-[#004c99] rounded-md transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                    <span>{isExpanded ? 'Less info' : 'More info'}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
            )}
        </div>
    );
}
