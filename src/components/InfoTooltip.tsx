import React, { useState, useRef, useEffect } from 'react';
import { HelpCircle, Info, X } from 'lucide-react';

interface InfoTooltipProps {
  title: string;
  content: string | React.ReactNode;
  formula?: string;
  takeaway?: string;
  variant?: 'info' | 'purple' | 'amber' | 'emerald' | 'rose';
  size?: 'sm' | 'md';
  className?: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  title,
  content,
  formula,
  takeaway,
  variant = 'purple',
  size = 'sm',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Color schemes for badge & icon
  const colorMap = {
    info: 'text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border-blue-200',
    purple: 'text-purple-600 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 border-purple-200',
    amber: 'text-amber-600 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-200',
    emerald: 'text-emerald-600 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200',
    rose: 'text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border-rose-200',
  };

  return (
    <div className={`relative inline-flex items-center ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onMouseEnter={() => setIsOpen(true)}
        className={`inline-flex items-center justify-center rounded-full border p-0.5 transition-colors cursor-pointer ${colorMap[variant]} ${
          size === 'sm' ? 'h-4 w-4 text-[10px]' : 'h-5 w-5 text-xs'
        }`}
        aria-label={`Economic Concept: ${title}`}
      >
        <Info className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
      </button>

      {isOpen && (
        <div
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 sm:w-80 rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-3.5 shadow-xl text-left text-xs animate-in fade-in zoom-in-95 duration-150"
          role="tooltip"
          onMouseLeave={() => setIsOpen(false)}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-slate-800">
            <span className="font-bold text-white text-xs leading-snug flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
              {title}
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white p-0.5"
              aria-label="Close tooltip"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          {/* Body Content */}
          <div className="mt-2 text-slate-300 text-[11px] leading-relaxed">
            {content}
          </div>

          {/* Optional Formula */}
          {formula && (
            <div className="mt-2 rounded-md bg-slate-950/80 px-2 py-1 font-mono text-[10px] text-purple-300 border border-slate-800">
              {formula}
            </div>
          )}

          {/* Key Strategic Takeaway */}
          {takeaway && (
            <div className="mt-2 text-[10px] text-emerald-300 bg-emerald-950/50 rounded-md p-1.5 border border-emerald-800/60 leading-tight">
              <span className="font-bold uppercase tracking-wider text-[9px] text-emerald-400 block mb-0.5">
                Strategic Takeaway:
              </span>
              {takeaway}
            </div>
          )}

          {/* Pointer Triangle */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900" />
        </div>
      )}
    </div>
  );
};
