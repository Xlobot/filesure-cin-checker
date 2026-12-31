import type { ParsedIdentifier } from './types';

/**
 * Guard against CSV formula injection when users open exported files in Excel/Sheets.
 */
function csvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^\s*[=+\-@]|^[\t\r\v\f]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCsv(items: ParsedIdentifier[]): string {
  const headers = [
    'Line',
    'Input',
    'Normalized',
    'Status',
    'Entity Type',
    'Listing Status',
    'State Code',
    'State / UT',
    'Year',
    'Company Type Code',
    'Company Type',
    'NIC Code',
    'Industry (Broad)',
    'Serial Number',
    'Duplicate Of Line',
    'Issues / Notes',
    'Suggested Fix',
  ];

  const rows = items.map((item) => {
    const issueText = item.issues
      .filter((i) => i.severity !== 'info' || i.code === 'LEGACY_STATE_CODE' || i.code === 'STATE_FORMED_LATER')
      .map((i) => `[${i.severity.toUpperCase()}] ${i.message}`)
      .join(' | ');

    const statusLabel =
      item.status === 'valid'
        ? 'Valid'
        : item.status === 'warning'
          ? 'Valid (Review)'
          : 'Invalid';

    return [
      item.lineNumber,
      item.rawInput,
      item.normalized,
      statusLabel,
      item.entityType ?? '',
      item.listingStatus ?? '',
      item.stateCode ?? '',
      item.stateName ?? '',
      item.incorporationYear ?? '',
      item.companyTypeCode ?? '',
      item.companyTypeLabel ?? '',
      item.industryCode ?? '',
      item.industryLabel ?? '',
      item.serialNumber ?? '',
      item.duplicateOfLine ?? '',
      issueText,
      item.suggestedFix ?? '',
    ]
      .map(csvCell)
      .join(',');
  });

  // Prepend UTF-8 BOM so Microsoft Excel preserves em-dashes and accents.
  return `\uFEFF${[headers.map(csvCell).join(','), ...rows].join('\r\n')}`;
}

export function downloadCsv(items: ParsedIdentifier[], filename = 'filesure-cin-check.csv'): void {
  const csv = buildCsv(items);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Defer revocation so Safari and slower mobile browsers finish reading the blob stream (B2-03).
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function tsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const singleLine = str.replace(/[\t\r\n\v\f]+/g, ' ');
  return /^\s*[=+\-@]/.test(singleLine) ? `'${singleLine}` : singleLine;
}

export function buildTsvSummary(items: ParsedIdentifier[]): string {
  const header = ['Identifier', 'Status', 'Entity', 'Listing', 'State', 'Year', 'Type', 'Notes'].join('\t');
  const lines = items.map((item) => {
    const note =
      item.issues.find((i) => i.severity === 'error')?.message ??
      item.issues.find((i) => i.severity === 'warning')?.message ??
      '';
    return [
      item.normalized,
      item.status === 'invalid' ? 'Invalid' : item.status === 'warning' ? 'Review' : 'Valid',
      item.entityType ?? '—',
      item.listingStatus ?? '—',
      item.stateName ? `${item.stateName} (${item.stateCode})` : '—',
      item.incorporationYear ?? '—',
      item.companyTypeShort ?? (item.kind === 'LLPIN' ? 'LLP' : '—'),
      note,
    ]
      .map(tsvCell)
      .join('\t');
  });
  return [header, ...lines].join('\n');
}
