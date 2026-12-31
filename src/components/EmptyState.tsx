import { AnatomyStrip } from './AnatomyStrip';
import type { IdentifierSegment } from '../lib/types';

interface EmptyStateProps {
  hasBlankInputOnly: boolean;
}

const EXAMPLE_CIN_SEGMENTS: IdentifierSegment[] = [
  { key: 'listing', label: 'Listing', positionLabel: '1', value: 'L', decoded: 'Listed', isValid: true },
  { key: 'industry', label: 'NIC code', positionLabel: '2–6', value: '17110', decoded: 'Textiles (NIC-04)', isValid: true },
  { key: 'state', label: 'State', positionLabel: '7–8', value: 'MH', decoded: 'Maharashtra', isValid: true },
  { key: 'year', label: 'Year', positionLabel: '9–12', value: '1973', decoded: '1973', isValid: true },
  { key: 'companyType', label: 'Type', positionLabel: '13–15', value: 'PLC', decoded: 'Public Limited', isValid: true },
  { key: 'serial', label: 'Serial', positionLabel: '16–21', value: '019786', decoded: 'Reg. #019786', isValid: true },
];

const EXAMPLE_LLPIN_SEGMENTS: IdentifierSegment[] = [
  { key: 'llpPrefix', label: 'Series', positionLabel: '1–3', value: 'AAA', decoded: 'Alpha series', isValid: true },
  { key: 'llpSeparator', label: 'Dash', positionLabel: '4', value: '-', decoded: 'Required', isValid: true },
  { key: 'llpSerial', label: 'Serial', positionLabel: '5–8', value: '1234', decoded: 'Seq. #1234', isValid: true },
];

export function EmptyState({ hasBlankInputOnly }: EmptyStateProps) {
  return (
    <div className="space-y-6">
      {hasBlankInputOnly && (
        <p className="border-l-2 border-[#B45309] bg-[#FFFBEB] px-3.5 py-2 text-[13px] text-[#92400E]">
          Only blank lines were found. Paste at least one CIN or LLPIN above to decode it.
        </p>
      )}

      <div className="border-t border-[#E4E3DC] pt-6">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-start">
          <div>
            <p className="mb-3 text-[12px] font-medium text-[#6E6D66]">
              Example CIN <span className="text-[#C9C7BD] mx-1.5">·</span>{' '}
              <span className="font-mono-tabular text-[#141413]">21 characters</span>
            </p>
            <AnatomyStrip segments={EXAMPLE_CIN_SEGMENTS} />
          </div>

          <div className="lg:border-l lg:border-[#E4E3DC] lg:pl-8">
            <p className="mb-3 text-[12px] font-medium text-[#6E6D66]">
              Example LLPIN <span className="text-[#C9C7BD] mx-1.5">·</span>{' '}
              <span className="font-mono-tabular text-[#141413]">8 characters</span>
            </p>
            <AnatomyStrip segments={EXAMPLE_LLPIN_SEGMENTS} />
          </div>
        </div>
      </div>
    </div>
  );
}
