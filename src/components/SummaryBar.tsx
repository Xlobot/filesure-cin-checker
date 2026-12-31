import type { FilterKey, ParseSummary } from '../lib/types';

interface SummaryBarProps {
  summary: ParseSummary;
  durationMs: number;
  activeFilter: FilterKey;
  onSelectFilter: (filter: FilterKey) => void;
}

interface MetricItem {
  key: FilterKey;
  label: string;
  value: number;
  tone: string;
  hideIfZero?: boolean;
}

export function SummaryBar({
  summary,
  durationMs,
  activeFilter,
  onSelectFilter,
}: SummaryBarProps) {
  const allMetrics: MetricItem[] = [
    { key: 'all', label: 'Checked', value: summary.totalChecked, tone: 'text-[#141413]' },
    { key: 'valid', label: 'Valid', value: summary.validCount, tone: 'text-[#047857]' },
    { key: 'warning', label: 'Review', value: summary.warningCount, tone: 'text-[#B45309]', hideIfZero: true },
    { key: 'invalid', label: 'Invalid', value: summary.invalidCount, tone: 'text-[#B91C1C]' },
    {
      key: 'company',
      label: summary.companyCount === 1 ? 'Company' : 'Companies',
      value: summary.companyCount,
      tone: 'text-[#141413]',
    },
    {
      key: 'llp',
      label: summary.llpCount === 1 ? 'LLP' : 'LLPs',
      value: summary.llpCount,
      tone: 'text-[#141413]',
    },
    {
      key: 'duplicate',
      label: summary.duplicateCount === 1 ? 'Duplicate' : 'Duplicates',
      value: summary.duplicateCount,
      tone: 'text-[#6E6D66]',
      hideIfZero: true,
    },
  ];

  const metrics = allMetrics.filter((m) => !m.hideIfZero || m.value > 0);

  return (
    <div className="flex flex-col gap-3 border-b border-[#E4E3DC] pb-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-wrap items-stretch gap-x-6 gap-y-3 sm:gap-x-8">
        {metrics.map((metric) => {
          const isActive = activeFilter === metric.key;
          return (
            <button
              key={metric.key}
              type="button"
              onClick={() => onSelectFilter(isActive && metric.key !== 'all' ? 'all' : metric.key)}
              aria-pressed={isActive}
              className={`group flex flex-col items-start border-b-2 pb-1.5 text-left transition-colors cursor-pointer ${
                isActive ? 'border-[#0B3D91]' : 'border-transparent hover:border-[#C9C7BD]'
              }`}
            >
              <span className={`font-mono-tabular text-[26px] font-semibold leading-none tracking-[-0.02em] ${metric.tone}`}>
                {metric.value.toLocaleString()}
              </span>
              <span className="mt-1.5 text-[12px] font-medium text-[#6E6D66] group-hover:text-[#141413]">
                {metric.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#6E6D66]">
        {(summary.listedCount > 0 || summary.unlistedCount > 0) && (
          <>
            <span>
              <button
                type="button"
                onClick={() => onSelectFilter(activeFilter === 'listed' ? 'all' : 'listed')}
                className={`transition-colors cursor-pointer ${
                  activeFilter === 'listed'
                    ? 'font-semibold text-[#0B3D91] underline underline-offset-4'
                    : 'hover:text-[#141413]'
                }`}
              >
                {summary.listedCount.toLocaleString()} listed
              </button>
              <span className="mx-1.5 text-[#C9C7BD]">·</span>
              <button
                type="button"
                onClick={() => onSelectFilter(activeFilter === 'unlisted' ? 'all' : 'unlisted')}
                className={`transition-colors cursor-pointer ${
                  activeFilter === 'unlisted'
                    ? 'font-semibold text-[#0B3D91] underline underline-offset-4'
                    : 'hover:text-[#141413]'
                }`}
              >
                {summary.unlistedCount.toLocaleString()} unlisted
              </button>
            </span>
            <span className="text-[#C9C7BD]">|</span>
          </>
        )}
        <span className="font-mono-tabular text-[12px]">
          {durationMs < 1 ? '<1' : durationMs.toFixed(1)} ms
        </span>
      </div>
    </div>
  );
}
