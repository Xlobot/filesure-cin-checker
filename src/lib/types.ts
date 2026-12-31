export type IdentifierKind = 'CIN' | 'LLPIN' | 'FOREIGN_ID' | 'UNKNOWN';

export type ValidationStatus = 'valid' | 'warning' | 'invalid';

export type IssueSeverity = 'error' | 'warning' | 'info';

export type EntityType = 'Company' | 'LLP' | 'Foreign Entity' | null;

export type ListingStatus = 'Listed' | 'Unlisted' | null;

export type SegmentKey =
  | 'listing'
  | 'industry'
  | 'state'
  | 'year'
  | 'companyType'
  | 'serial'
  | 'llpPrefix'
  | 'llpSeparator'
  | 'llpSerial'
  | 'raw';

export interface IdentifierSegment {
  key: SegmentKey;
  label: string;
  positionLabel: string;
  value: string;
  decoded: string;
  isValid: boolean;
  hasWarning?: boolean;
}

export interface ValidationIssue {
  severity: IssueSeverity;
  field: string;
  position?: string;
  code: string;
  message: string;
  suggestion?: string;
}

export interface ParsedIdentifier {
  id: string;
  lineNumber: number;
  rawInput: string;
  normalized: string;
  wasNormalized: boolean;
  normalizationNotes: string[];
  kind: IdentifierKind;
  status: ValidationStatus;
  entityType: EntityType;
  listingStatus: ListingStatus;
  industryCode: string | null;
  industryLabel: string | null;
  industryNote: string | null;
  stateCode: string | null;
  stateName: string | null;
  rocOffice: string | null;
  stateIsLegacy: boolean;
  incorporationYear: number | null;
  companyTypeCode: string | null;
  companyTypeLabel: string | null;
  companyTypeShort: string | null;
  companyTypeDescription: string | null;
  serialNumber: string | null;
  segments: IdentifierSegment[];
  issues: ValidationIssue[];
  suggestedFix: string | null;
  duplicateOfLine: number | null;
  duplicateCount: number;
}

export interface ParseSummary {
  totalLinesRead: number;
  blankLinesSkipped: number;
  totalChecked: number;
  validCount: number;
  warningCount: number;
  invalidCount: number;
  companyCount: number;
  llpCount: number;
  listedCount: number;
  unlistedCount: number;
  duplicateCount: number;
}

export interface ParseBatchResult {
  items: ParsedIdentifier[];
  summary: ParseSummary;
  durationMs: number;
  referenceYear: number;
  truncatedLines: number;
}

export type FilterKey =
  | 'all'
  | 'valid'
  | 'warning'
  | 'invalid'
  | 'company'
  | 'llp'
  | 'listed'
  | 'unlisted'
  | 'duplicate';
