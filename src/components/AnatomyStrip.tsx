import type { IdentifierSegment } from '../lib/types';

interface AnatomyStripProps {
  segments: IdentifierSegment[];
}

/**
 * Restrained architectural breakdown: top-ruled monospace segments instead of rainbow pills.
 * Color is reserved strictly for errors (crimson) and review warnings (amber).
 */
export function AnatomyStrip({ segments }: AnatomyStripProps) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-4 sm:gap-x-5">
      {segments.map((seg, idx) => {
        const borderTone = !seg.isValid
          ? 'border-[#B91C1C]'
          : seg.hasWarning
            ? 'border-[#B45309]'
            : 'border-[#141413]';
        const valueTone = !seg.isValid
          ? 'text-[#B91C1C] bg-[#FEF2F2] px-1 -mx-1 rounded-[2px]'
          : seg.hasWarning
            ? 'text-[#92400E] bg-[#FFFBEB] px-1 -mx-1 rounded-[2px]'
            : 'text-[#141413]';
        const labelTone = !seg.isValid
          ? 'text-[#B91C1C]'
          : seg.hasWarning
            ? 'text-[#92400E]'
            : 'text-[#6E6D66]';

        return (
          <div
            key={`${seg.key}-${idx}`}
            className={`flex max-w-full min-w-0 flex-col border-t-2 pt-2 ${borderTone}`}
          >
            <span
              className={`break-all font-mono-tabular text-[15px] font-semibold tracking-[0.04em] sm:text-[16px] ${valueTone}`}
            >
              {seg.value}
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className={`text-[11px] font-medium ${labelTone}`}>{seg.label}</span>
              <span className="font-mono-tabular text-[10px] text-[#9B998F]">
                [{seg.positionLabel}]
              </span>
            </div>
            <span
              className="mt-0.5 max-w-[180px] text-[12px] leading-snug text-[#4A4A44]"
              title={seg.decoded}
            >
              {seg.decoded}
            </span>
          </div>
        );
      })}
    </div>
  );
}
