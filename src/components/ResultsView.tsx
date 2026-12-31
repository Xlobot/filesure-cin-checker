import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { buildTsvSummary, downloadCsv } from '../lib/exportUtils';
import {
  fetchLiveCompany,
  getExternalVerifyLinks,
  type LiveLookupResult,
} from '../lib/liveLookup';
import type { FilterKey, ParsedIdentifier, ValidationStatus } from '../lib/types';
import { AnatomyStrip } from './AnatomyStrip';

interface ResultsViewProps {
  items: ParsedIdentifier[];
  activeFilter: FilterKey;
  batchResetKey: number;
  onResetFilter: () => void;
  onApplyFix: (lineNumber: number, replacement: string) => void;
}

type SortKey = 'line' | 'status' | 'year-desc' | 'year-asc' | 'state';

const PAGE_SIZE = 50;

function matchesFilter(item: ParsedIdentifier, filter: FilterKey): boolean {
  switch (filter) {
    case 'valid':
      return item.status === 'valid';
    case 'warning':
      return item.status === 'warning';
    case 'invalid':
      return item.status === 'invalid';
    case 'company':
      return item.entityType === 'Company';
    case 'llp':
      return item.entityType === 'LLP';
    case 'listed':
      return item.listingStatus === 'Listed';
    case 'unlisted':
      return item.listingStatus === 'Unlisted';
    case 'duplicate':
      return item.duplicateOfLine !== null;
    default:
      return true;
  }
}

function StatusLabel({ status }: { status: ValidationStatus }) {
  if (status === 'valid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#047857]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
        Valid
      </span>
    );
  }
  if (status === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B45309]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
        Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B91C1C]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
      Invalid
    </span>
  );
}

function ExpandedDetails({
  item,
  onApplyFix,
  onCopyText,
  copiedId,
}: {
  item: ParsedIdentifier;
  onApplyFix: (lineNumber: number, replacement: string) => void;
  onCopyText: (key: string, text: string) => void;
  copiedId: string | null;
}) {
  const errorAndWarningIssues = item.issues.filter((i) => i.severity !== 'info');
  const infoIssues = item.issues.filter((i) => i.severity === 'info');
  const [liveState, setLiveState] = useState<'idle' | 'loading' | LiveLookupResult>('idle');
  const canFetchLive = item.kind === 'CIN' && item.status !== 'invalid';
  const verifyLinks = getExternalVerifyLinks();

  const handleFetchLive = async () => {
    if (!canFetchLive) return;
    setLiveState('loading');
    const result = await fetchLiveCompany(item.normalized);
    setLiveState(result);
  };

  return (
    <div className="space-y-5">
      {/* Segment breakdown + actions */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6E6D66]">
            Segment breakdown
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
            {item.suggestedFix && (
              <button
                type="button"
                onClick={() => onApplyFix(item.lineNumber, item.suggestedFix!)}
                className="font-medium text-[#0B3D91] underline decoration-[#0B3D91]/40 underline-offset-4 hover:decoration-[#0B3D91] cursor-pointer"
              >
                Use suggested fix: <span className="font-mono-tabular">{item.suggestedFix}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onCopyText(item.id, item.normalized)}
              className="inline-flex items-center gap-1 font-medium text-[#4A4A44] hover:text-[#141413] cursor-pointer"
            >
              {copiedId === item.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#047857]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#6E6D66]" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>
        </div>
        <AnatomyStrip segments={item.segments} />
      </div>

      {/* Decoded metadata */}
      {item.kind === 'CIN' && (item.companyTypeDescription || item.industryLabel || item.rocOffice) && (
        <dl className="grid gap-4 border-t border-[#E4E3DC] pt-4 text-[13px] sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
              ROC office
            </dt>
            <dd className="mt-1 font-medium text-[#141413]">
              {item.stateName ? `${item.stateName} (${item.stateCode})` : '—'}
            </dd>
            {item.rocOffice && <dd className="mt-0.5 text-[12.5px] text-[#6E6D66]">{item.rocOffice}</dd>}
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
              Industry (NIC)
            </dt>
            <dd className="mt-1 font-medium text-[#141413]">
              {item.industryCode ? `${item.industryCode} — ${item.industryLabel ?? 'Numeric'}` : '—'}
            </dd>
            {item.industryNote && <dd className="mt-0.5 text-[12.5px] text-[#6E6D66]">{item.industryNote}</dd>}
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
              Legal class
            </dt>
            <dd className="mt-1 font-medium text-[#141413]">
              {item.companyTypeLabel ?? '—'}
            </dd>
            {item.companyTypeDescription && (
              <dd className="mt-0.5 text-[12.5px] text-[#6E6D66]">{item.companyTypeDescription}</dd>
            )}
          </div>
        </dl>
      )}

      {/* Diagnostics */}
      {(errorAndWarningIssues.length > 0 ||
        infoIssues.length > 0 ||
        item.wasNormalized ||
        item.duplicateOfLine !== null) && (
        <ul className="space-y-2 border-t border-[#E4E3DC] pt-4 text-[13px] leading-relaxed">
          {errorAndWarningIssues.map((issue, i) => (
            <li
              key={`${issue.code}-${i}`}
              className={`border-l-2 pl-3 ${
                issue.severity === 'error'
                  ? 'border-[#B91C1C] text-[#7F1D1D]'
                  : 'border-[#B45309] text-[#78350F]'
              }`}
            >
              <strong className="font-semibold">
                {issue.field}
                {issue.position ? ` (pos ${issue.position})` : ''}:
              </strong>{' '}
              {issue.message}
              {issue.suggestion && <span className="ml-1 font-medium">{issue.suggestion}</span>}
            </li>
          ))}
          {item.duplicateOfLine !== null && (
            <li className="border-l-2 border-[#C9C7BD] pl-3 text-[12.5px] text-[#4A4A44]">
              Duplicate of line <span className="font-mono-tabular font-medium">#{item.duplicateOfLine}</span> ({item.duplicateCount} occurrences total).
            </li>
          )}
          {item.wasNormalized && (
            <li className="border-l-2 border-[#C9C7BD] pl-3 text-[12.5px] text-[#4A4A44]">
              Cleaned automatically ({item.normalizationNotes.join(', ').toLowerCase()}) from{' '}
              <code className="font-mono-tabular text-[12px] text-[#141413]">{item.rawInput}</code>.
            </li>
          )}
          {infoIssues.map((issue, i) => (
            <li key={`${issue.code}-${i}`} className="border-l-2 border-[#C9C7BD] pl-3 text-[12.5px] text-[#4A4A44]">
              {issue.message}
            </li>
          ))}
        </ul>
      )}

      {/* Optional live registry lookup (via /api/company server proxy) + direct official verify links */}
      {item.status !== 'invalid' && (item.kind === 'CIN' || item.kind === 'LLPIN') && (
        <div className="space-y-3 border-t border-[#E4E3DC] pt-4 text-[12.5px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              {canFetchLive && (
                <button
                  type="button"
                  onClick={() => void handleFetchLive()}
                  disabled={liveState === 'loading'}
                  className="inline-flex items-center gap-1.5 font-medium text-[#0B3D91] underline decoration-[#0B3D91]/40 underline-offset-4 hover:decoration-[#0B3D91] disabled:opacity-60 cursor-pointer"
                >
                  {liveState === 'loading' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {liveState === 'loading'
                      ? 'Fetching live record…'
                      : liveState !== 'idle'
                        ? 'Refresh live record'
                        : 'Fetch live MCA record'}
                  </span>
                </button>
              )}
              <a
                href={verifyLinks.filesure}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-[#4A4A44] hover:text-[#141413]"
              >
                FileSure
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={verifyLinks.mca}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-[#4A4A44] hover:text-[#141413]"
              >
                MCA Portal
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {typeof liveState === 'object' && liveState.state === 'found' && (
            <dl className="grid gap-3 border-l-2 border-[#047857] bg-white px-3.5 py-3 text-[12.5px] sm:grid-cols-3">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
                  Company name
                </dt>
                <dd className="mt-0.5 font-semibold text-[#141413]">
                  {liveState.record.name ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
                  Registry status
                </dt>
                <dd className="mt-0.5 font-medium text-[#141413]">
                  {liveState.record.status ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
                  Incorporated
                </dt>
                <dd className="mt-0.5 font-mono-tabular text-[#141413]">
                  {liveState.record.incorporationDate ?? '—'}
                </dd>
              </div>
              {(liveState.record.authorizedCapital || liveState.record.paidUpCapital) && (
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
                    Capital (Auth / Paid-up)
                  </dt>
                  <dd className="mt-0.5 font-mono-tabular text-[#141413]">
                    {liveState.record.authorizedCapital ?? '—'} / {liveState.record.paidUpCapital ?? '—'}
                  </dd>
                </div>
              )}
              {liveState.record.registeredAddress && (
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#6E6D66]">
                    Registered address
                  </dt>
                  <dd className="mt-0.5 text-[#4A4A44]">{liveState.record.registeredAddress}</dd>
                </div>
              )}
            </dl>
          )}

          {typeof liveState === 'object' && liveState.state !== 'found' && (
            <p className="border-l-2 border-[#C9C7BD] pl-3 text-[12.5px] text-[#4A4A44]">
              {liveState.message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const FILTER_LABELS: Record<FilterKey, string> = {
  all: 'All',
  valid: 'Valid',
  warning: 'Review',
  invalid: 'Invalid',
  company: 'Companies',
  llp: 'LLPs',
  listed: 'Listed',
  unlisted: 'Unlisted',
  duplicate: 'Duplicates',
};

export function ResultsView({
  items,
  activeFilter,
  batchResetKey,
  onResetFilter,
  onApplyFix,
}: ResultsViewProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('line');
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedTable, setCopiedTable] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const tableTopRef = useRef<HTMLDivElement>(null);
  const prevItemsRef = useRef<ParsedIdentifier[]>([]);

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    tableTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  };

  // Reset stale search/sort/page when user explicitly loads a new sample preset or uploads a file.
  useEffect(() => {
    setSearch('');
    setPage(1);
    setShowAll(false);
  }, [batchResetKey]);

  // Preserve manually expanded rows across single-line edits/fixes, while resetting
  // if line numbers shift (e.g., blank line inserted above) or a different batch is pasted.
  useEffect(() => {
    const prev = prevItemsRef.current;
    prevItemsRef.current = items;

    const isSingleLineEdit =
      prev.length > 0 &&
      prev.length === items.length &&
      items.every((item, idx) => item.id === prev[idx]?.id) &&
      items.reduce(
        (diff, item, idx) => diff + (item.normalized !== prev[idx]?.normalized ? 1 : 0),
        0,
      ) <= 1;

    if (isSingleLineEdit) {
      return;
    }

    if (items.length <= 25) {
      const firstInvalid = items.find((i) => i.status === 'invalid');
      setExpandedIds(firstInvalid ? new Set([firstInvalid.id]) : new Set());
    } else {
      setExpandedIds(new Set());
    }
  }, [items]);

  useEffect(() => {
    setPage(1);
    setShowAll(false);
  }, [activeFilter, search, sortBy]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (!matchesFilter(item, activeFilter)) return false;
      if (!q) return true;
      return (
        item.normalized.toLowerCase().includes(q) ||
        item.rawInput.toLowerCase().includes(q) ||
        (item.stateName?.toLowerCase().includes(q) ?? false) ||
        (item.stateCode?.toLowerCase().includes(q) ?? false) ||
        (item.companyTypeLabel?.toLowerCase().includes(q) ?? false) ||
        (item.companyTypeCode?.toLowerCase().includes(q) ?? false) ||
        (item.incorporationYear !== null && String(item.incorporationYear).includes(q)) ||
        item.issues.some((i) => i.message.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'status') {
        const rank: Record<ValidationStatus, number> = { invalid: 0, warning: 1, valid: 2 };
        return rank[a.status] - rank[b.status] || a.lineNumber - b.lineNumber;
      }
      if (sortBy === 'year-desc') {
        return (b.incorporationYear ?? -1) - (a.incorporationYear ?? -1) || a.lineNumber - b.lineNumber;
      }
      if (sortBy === 'year-asc') {
        return (a.incorporationYear ?? 9999) - (b.incorporationYear ?? 9999) || a.lineNumber - b.lineNumber;
      }
      if (sortBy === 'state') {
        const aMissing = a.stateName === null ? 1 : 0;
        const bMissing = b.stateName === null ? 1 : 0;
        if (aMissing !== bMissing) return aMissing - bMissing;
        return (a.stateName ?? '').localeCompare(b.stateName ?? '') || a.lineNumber - b.lineNumber;
      }
      return a.lineNumber - b.lineNumber;
    });
    return sorted;
  }, [items, activeFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleItems = showAll
    ? filteredAndSorted.slice(0, 500)
    : filteredAndSorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleExpand = (id: string, ignoreIfSelecting = false) => {
    if (ignoreIfSelecting && window.getSelection()?.toString()) {
      return;
    }
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopyText = (key: string, text: string) => {
    setCopyError(null);
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedId(key);
        window.setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1500);
      })
      .catch(() => {
        setCopyError('Clipboard access blocked — select the text manually or use Export CSV.');
      });
  };

  const handleCopyTable = () => {
    setCopyError(null);
    void navigator.clipboard
      .writeText(buildTsvSummary(filteredAndSorted))
      .then(() => {
        setCopiedTable(true);
        window.setTimeout(() => setCopiedTable(false), 1800);
      })
      .catch(() => {
        setCopyError('Clipboard access blocked — use Export CSV instead.');
      });
  };

  return (
    <div ref={tableTopRef} className="scroll-mt-6 space-y-3">
      {/* Clean toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6D66]" />
            <input
              id="results-search"
              name="search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ID, state, year, error…"
              className="w-full border-b border-[#C9C7BD] bg-transparent py-1.5 pl-5 pr-2 text-[13px] text-[#141413] placeholder:text-[#9B998F] focus:border-[#0B3D91] focus:outline-none"
            />
          </div>

          {activeFilter !== 'all' && (
            <button
              type="button"
              onClick={onResetFilter}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#0B3D91] hover:underline underline-offset-4 cursor-pointer"
            >
              <span>Showing: {FILTER_LABELS[activeFilter]}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[12.5px]">
          <label className="sr-only" htmlFor="sort-select">
            Sort results
          </label>
          <select
            id="sort-select"
            name="sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="border-b border-[#C9C7BD] bg-transparent py-1 text-[12.5px] font-medium text-[#4A4A44] focus:border-[#0B3D91] focus:outline-none cursor-pointer"
          >
            <option value="line">Input order</option>
            <option value="status">Invalid first</option>
            <option value="year-desc">Newest first</option>
            <option value="year-asc">Oldest first</option>
            <option value="state">State A–Z</option>
          </select>

          <button
            type="button"
            onClick={handleCopyTable}
            disabled={filteredAndSorted.length === 0}
            className="inline-flex items-center gap-1.5 font-medium text-[#4A4A44] transition-colors hover:text-[#141413] disabled:opacity-40 cursor-pointer"
          >
            {copiedTable ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#047857]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#6E6D66]" />
                <span>Copy TSV</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => downloadCsv(filteredAndSorted)}
            disabled={filteredAndSorted.length === 0}
            className="inline-flex items-center gap-1.5 font-medium text-[#141413] transition-colors hover:text-[#0B3D91] disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#0B3D91]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {copyError && (
        <p role="alert" className="text-[12.5px] text-[#92400E]">
          {copyError}
        </p>
      )}

      {/* Results body */}
      {filteredAndSorted.length === 0 ? (
        <div className="border-t border-[#E4E3DC] py-12 text-center">
          <p className="text-[14px] font-medium text-[#141413]">No matching identifiers</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onResetFilter();
            }}
            className="mt-2 text-[13px] font-medium text-[#0B3D91] underline underline-offset-4 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop ledger table */}
          <div className="hidden md:block overflow-x-auto thin-scrollbar">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-y border-[#E4E3DC] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6E6D66]">
                  <th className="w-10 py-2.5 pr-3 font-medium">#</th>
                  <th className="py-2.5 px-3 font-medium">Identifier</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium">Entity</th>
                  <th className="py-2.5 px-3 font-medium">Listing</th>
                  <th className="py-2.5 px-3 font-medium">State</th>
                  <th className="py-2.5 px-3 font-medium">Year</th>
                  <th className="py-2.5 px-3 font-medium">Type</th>
                  <th className="w-8 py-2.5 pl-2 text-right">
                    <span className="sr-only">Toggle</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEBE5]">
                {visibleItems.map((item) => {
                  const isOpen = expandedIds.has(item.id);
                  const primaryIssue =
                    item.issues.find((i) => i.severity === 'error') ??
                    item.issues.find((i) => i.severity === 'warning');

                  return (
                    <Fragment key={item.id}>
                      <tr
                        onClick={() => toggleExpand(item.id, true)}
                        className={`cursor-pointer transition-colors ${
                          isOpen ? 'bg-[#FAF9F5]' : 'hover:bg-[#FAF9F5]/80'
                        }`}
                      >
                        <td className="py-3.5 pr-3 font-mono-tabular text-[12px] text-[#9B998F] align-top">
                          {item.lineNumber}
                        </td>
                        <td className="py-3.5 px-3 align-top">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span
                              className="max-w-[260px] break-all font-mono-tabular text-[13.5px] font-medium text-[#141413]"
                              title={item.normalized}
                            >
                              {item.normalized.length > 48
                                ? `${item.normalized.slice(0, 48)}…`
                                : item.normalized}
                            </span>
                            {item.duplicateOfLine !== null && (
                              <span className="text-[11px] text-[#6E6D66]">
                                dup #{item.duplicateOfLine}
                              </span>
                            )}
                          </div>
                          {primaryIssue && !isOpen && (
                            <p
                              className={`mt-0.5 max-w-[300px] truncate text-[12px] ${
                                primaryIssue.severity === 'error' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                              }`}
                              title={primaryIssue.message}
                            >
                              {primaryIssue.message}
                              {(() => {
                                const extra =
                                  item.issues.filter((i) => i.severity === primaryIssue.severity).length - 1;
                                return extra > 0 ? ` (+${extra} more)` : '';
                              })()}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          <StatusLabel status={item.status} />
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap text-[#4A4A44]">
                          {item.entityType === 'Foreign Entity'
                            ? 'Foreign ID'
                            : (item.entityType ?? <span className="text-[#9B998F]">—</span>)}
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap text-[#4A4A44]">
                          {item.listingStatus ?? <span className="text-[#9B998F]">—</span>}
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          {item.stateName ? (
                            <span className="text-[#141413]">
                              {item.stateName}
                              <span className="ml-1.5 font-mono-tabular text-[11.5px] text-[#6E6D66]">
                                {item.stateCode}
                              </span>
                              {item.stateIsLegacy && (
                                <span
                                  className="ml-1 text-[10.5px] text-[#9B998F]"
                                  title="Legacy MCA state code retained on older CINs"
                                >
                                  (legacy)
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-[#9B998F]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 align-top font-mono-tabular text-[#141413] whitespace-nowrap">
                          {item.incorporationYear ?? <span className="text-[#9B998F]">—</span>}
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          {item.companyTypeShort ? (
                            <span className="text-[#141413]">
                              {item.companyTypeShort}
                              <span className="ml-1.5 font-mono-tabular text-[11.5px] text-[#6E6D66]">
                                {item.companyTypeCode}
                              </span>
                            </span>
                          ) : item.kind === 'LLPIN' ? (
                            <span className="text-[#4A4A44]">Partnership</span>
                          ) : (
                            <span className="text-[#9B998F]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-2 text-right align-top text-[#6E6D66]">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(item.id);
                            }}
                            aria-expanded={isOpen}
                            aria-label={isOpen ? 'Collapse row' : 'Expand row'}
                            className="inline-flex h-6 w-6 items-center justify-center hover:text-[#141413] cursor-pointer"
                          >
                            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-[#FAF9F5]">
                          <td colSpan={9} className="px-4 py-5 sm:pl-[52px]">
                            <ExpandedDetails
                              item={item}
                              onApplyFix={onApplyFix}
                              onCopyText={handleCopyText}
                              copiedId={copiedId}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile clean hairline rows */}
          <div className="divide-y divide-[#ECEBE5] border-y border-[#E4E3DC] md:hidden">
            {visibleItems.map((item) => {
              const isOpen = expandedIds.has(item.id);
              const primaryIssue =
                item.issues.find((i) => i.severity === 'error') ??
                item.issues.find((i) => i.severity === 'warning');

              return (
                <div key={item.id} className={isOpen ? 'bg-[#FAF9F5]' : 'bg-white'}>
                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    aria-expanded={isOpen}
                    className="w-full py-3.5 text-left"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="break-all font-mono-tabular text-[13.5px] font-medium text-[#141413]">
                          {item.normalized.length > 48
                            ? `${item.normalized.slice(0, 48)}…`
                            : item.normalized}
                        </span>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12.5px]">
                          <StatusLabel status={item.status} />
                          {item.entityType && <span className="text-[#4A4A44]">{item.entityType}</span>}
                          {item.listingStatus && (
                            <span className="text-[#6E6D66]">{item.listingStatus}</span>
                          )}
                          {item.duplicateOfLine !== null && (
                            <span className="text-[11.5px] text-[#6E6D66]">dup #{item.duplicateOfLine}</span>
                          )}
                        </div>
                      </div>
                      <span className="mt-0.5 text-[#6E6D66]">
                        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </span>
                    </div>

                    {(item.stateName || item.incorporationYear || item.companyTypeShort) && (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[#4A4A44]">
                        {item.stateName && <span>{item.stateName}</span>}
                        {item.incorporationYear && (
                          <span className="font-mono-tabular">{item.incorporationYear}</span>
                        )}
                        {item.companyTypeShort && <span>{item.companyTypeShort}</span>}
                      </div>
                    )}

                    {primaryIssue && !isOpen && (
                      <p
                        className={`mt-1.5 text-[12px] leading-snug ${
                          primaryIssue.severity === 'error' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                        }`}
                      >
                        {primaryIssue.message}
                        {(() => {
                          const extra =
                            item.issues.filter((i) => i.severity === primaryIssue.severity).length - 1;
                          return extra > 0 ? ` (+${extra} more)` : '';
                        })()}
                      </p>
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-2 pb-4 pt-1">
                      <ExpandedDetails
                        item={item}
                        onApplyFix={onApplyFix}
                        onCopyText={handleCopyText}
                        copiedId={copiedId}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {filteredAndSorted.length > PAGE_SIZE && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-[12.5px] text-[#6E6D66]">
              <span>
                {showAll
                  ? `1–${visibleItems.length}`
                  : `${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filteredAndSorted.length)}`}{' '}
                of <span className="font-mono-tabular text-[#141413]">{filteredAndSorted.length.toLocaleString()}</span>
                {showAll && filteredAndSorted.length > 500 && ' (view capped at 500 — use Export CSV for all)'}
              </span>

              <div className="flex items-center gap-3">
                {!showAll && (
                  <>
                    <button
                      type="button"
                      onClick={() => goToPage(Math.max(1, safePage - 1))}
                      disabled={safePage === 1}
                      className="inline-flex items-center gap-1 font-medium text-[#141413] disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <span className="font-mono-tabular">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToPage(Math.min(totalPages, safePage + 1))}
                      disabled={safePage === totalPages}
                      className="inline-flex items-center gap-1 font-medium text-[#141413] disabled:opacity-35 cursor-pointer"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                {filteredAndSorted.length <= 500 && (
                  <button
                    type="button"
                    onClick={() => setShowAll((s) => !s)}
                    className="font-medium text-[#0B3D91] underline underline-offset-4 cursor-pointer"
                  >
                    {showAll ? 'Paginate' : 'Show all'}
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
