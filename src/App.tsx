import { useMemo, useRef, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { Footer } from './components/Footer';
import { FormatGuide } from './components/FormatGuide';
import { Header } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { ResultsView } from './components/ResultsView';
import { SummaryBar } from './components/SummaryBar';
import { parseIdentifiers } from './lib/identifierParser';
import type { FilterKey } from './lib/types';

export default function App() {
  const [rawInput, setRawInput] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [batchResetKey, setBatchResetKey] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => parseIdentifiers(rawInput), [rawInput]);

  const hasResults = parsed.summary.totalChecked > 0;
  const hasBlankInputOnly = rawInput.length > 0 && !hasResults;

  // Keep active filter valid if fixing/removing rows empties the selected bucket (e.g. last duplicate or warning).
  const effectiveFilter: FilterKey =
    (activeFilter === 'warning' && parsed.summary.warningCount === 0) ||
    (activeFilter === 'duplicate' && parsed.summary.duplicateCount === 0) ||
    (activeFilter === 'invalid' && parsed.summary.invalidCount === 0) ||
    (activeFilter === 'valid' && parsed.summary.validCount === 0) ||
    (activeFilter === 'company' && parsed.summary.companyCount === 0) ||
    (activeFilter === 'llp' && parsed.summary.llpCount === 0) ||
    (activeFilter === 'listed' && parsed.summary.listedCount === 0) ||
    (activeFilter === 'unlisted' && parsed.summary.unlistedCount === 0)
      ? 'all'
      : activeFilter;

  const handleCheckNow = () => {
    if (!hasResults) return;
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleApplyFix = (lineNumber: number, replacement: string) => {
    setRawInput((prev) => {
      const normalizedNewlines = prev.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const lines = normalizedNewlines.split('\n');
      const idx = lineNumber - 1;
      if (idx < 0 || idx >= lines.length) return prev;
      lines[idx] = replacement;
      return lines.join('\n');
    });
  };

  const handleInputChange = (next: string, resetFilters = false) => {
    setRawInput(next);
    if (resetFilters || next.trim() === '') {
      setActiveFilter('all');
      setBatchResetKey((k) => k + 1);
    }
  };

  return (
    <div id="top" className="flex min-h-screen flex-col bg-white text-[#141413]">
      <Header />

      <main className="flex-1">
        {/* Hero + interactive checker */}
        <section className="mx-auto max-w-6xl px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14">
          <div className="max-w-2xl">
            <h1 className="text-[30px] font-semibold tracking-[-0.03em] text-[#141413] sm:text-[40px] leading-[1.12]">
              Check Indian CIN &amp; LLPIN numbers
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4A4A44] sm:text-[16px]">
              Paste a list below to validate each format and decode listing status, state, incorporation year, and company type. Everything runs locally in your browser.
            </p>
          </div>

          <div className="mt-8">
            <InputPanel
              value={rawInput}
              onChange={handleInputChange}
              onCheckNow={handleCheckNow}
              lineCount={parsed.summary.totalLinesRead}
              blankCount={parsed.summary.blankLinesSkipped}
            />
          </div>

          <div ref={resultsRef} className="mt-10 scroll-mt-8 space-y-6">
            {parsed.truncatedLines > 0 && (
              <p
                role="alert"
                className="border-l-2 border-[#B45309] bg-[#FFFBEB] px-3.5 py-2 text-[13px] text-[#92400E]"
              >
                Input capped at the first 25,000 lines for browser responsiveness ({parsed.truncatedLines.toLocaleString()} extra lines were skipped). Split large files into smaller batches to check the rest.
              </p>
            )}
            {hasResults ? (
              <>
                <SummaryBar
                  summary={parsed.summary}
                  durationMs={parsed.durationMs}
                  activeFilter={effectiveFilter}
                  onSelectFilter={setActiveFilter}
                />
                <ResultsView
                  items={parsed.items}
                  activeFilter={effectiveFilter}
                  batchResetKey={batchResetKey}
                  onResetFilter={() => setActiveFilter('all')}
                  onApplyFix={handleApplyFix}
                />
              </>
            ) : (
              <EmptyState hasBlankInputOnly={hasBlankInputOnly} />
            )}
          </div>
        </section>

        {/* Reference band */}
        <FormatGuide />
      </main>

      <Footer />
    </div>
  );
}
