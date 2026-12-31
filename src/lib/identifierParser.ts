import {
  COMMON_WRONG_COMPANY_TYPES,
  COMMON_WRONG_STATE_CODES,
  FIRST_COMPANIES_ACT_YEAR,
  MCA_COMPANY_TYPES,
  MCA_STATE_CODES,
  NIC_2004_DIVISIONS,
  NIC_2008_DIVISIONS,
} from '../data/mcaCodes';
import type {
  IdentifierSegment,
  ParseBatchResult,
  ParseSummary,
  ParsedIdentifier,
  ValidationIssue,
  ValidationStatus,
} from './types';

const ASCII_DIGIT = /^[0-9]+$/;
const ASCII_ALPHA = /^[A-Z]+$/;
const CIN_EXACT_LEN = 21;
const LLPIN_STRICT_REGEX = /^([A-Z]{3})-([0-9]{4})$/;
const LLPIN_MISSING_SEP_REGEX = /^([A-Z]{3})([0-9]{4})$/;
const LLPIN_WRONG_SEP_REGEX = /^([A-Z]{3})[\s_./–—-]+([0-9]{4})$/;
const FOREIGN_ID_REGEX = /^F([0-9]{5})$/;

export const MAX_PARSE_LINES = 25000;
export const MAX_PARSE_CHARS = 2_000_000;

/**
 * Own-property dictionary lookup preventing accidental prototype-chain hits.
 */
function lookupOwn<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
}

export interface ParseOptions {
  /** Override current year for deterministic unit tests. */
  referenceYear?: number;
}

/**
 * Strip invisible zero-width characters, BOM, outer Excel/CSV quotes and trailing commas/semicolons
 * while recording normalization notes so users can see what was cleaned up.
 */
function normalizeRawLine(raw: string): {
  normalized: string;
  wasNormalized: boolean;
  notes: string[];
} {
  const notes: string[] = [];
  let value = raw;

  // Strip BOM and invisible zero-width chars often introduced when copying from PDFs/WhatsApp/Excel.
  const invisibleRemoved = value.replace(/[\uFEFF\u200B-\u200D\u2060]/g, '');
  if (invisibleRemoved !== value) {
    notes.push('Removed invisible zero-width/BOM characters');
    value = invisibleRemoved;
  }

  // Replace non-breaking spaces with regular spaces first.
  if (/\u00A0/.test(value)) {
    notes.push('Replaced non-breaking space');
    value = value.replace(/\u00A0/g, ' ');
  }

  // Trim whitespace.
  const trimmed = value.trim();
  if (trimmed !== value) {
    notes.push('Trimmed surrounding whitespace');
    value = trimmed;
  }

  // Strip trailing CSV comma/semicolon and surrounding quotes from single-column Excel exports.
  // Do not strip outer quotes when the line contains quoted multi-column delimiters like `","` or `";"`.
  const noTrailingDelim = value.replace(/[,;]+$/, '').trim();
  const hasMultiQuotedDelim = /["']\s*[,;]\s*["']/.test(noTrailingDelim);
  const unquoted = hasMultiQuotedDelim
    ? noTrailingDelim
    : noTrailingDelim
        .replace(/^["']+$/, '')
        .replace(/^["']+(.+?)["']+$/, '$1')
        .replace(/[,;]+$/, '')
        .trim();
  if (unquoted !== value) {
    notes.push('Stripped surrounding quotes/delimiter');
    value = unquoted;
  }

  // Normalize Unicode en/em/minus dashes to ASCII hyphen so LLPINs pasted from Word are diagnosed cleanly.
  if (/[–—−]/.test(value)) {
    notes.push('Replaced Unicode dash with ASCII hyphen (-)');
    value = value.replace(/[–—−]/g, '-');
  }

  // Uppercase normalization.
  const upper = value.toUpperCase();
  if (upper !== value) {
    notes.push('Converted lowercase letters to uppercase');
    value = upper;
  }

  return {
    normalized: value,
    wasNormalized: notes.length > 0,
    notes,
  };
}

/**
 * Find 1-based positions of characters in `slice` that fail `allowed`.
 */
function describeBadChars(
  slice: string,
  startPos1Based: number,
  allowed: 'digit' | 'letter',
): string {
  const matcher = allowed === 'digit' ? /[0-9]/ : /[A-Z]/;
  const bad: string[] = [];
  for (let i = 0; i < slice.length; i += 1) {
    const ch = slice[i];
    if (!matcher.test(ch)) {
      bad.push(`'${ch}' at pos ${startPos1Based + i}`);
    }
  }
  return bad.join(', ');
}

/**
 * Lookup 2-digit NIC division label with era awareness so pre-2009 companies
 * aren't misleadingly labeled using NIC-2008 (e.g., 17 = Textiles vs Paper).
 */
function lookupIndustry(
  nic5: string,
  year: number | null,
): { label: string | null; note: string | null } {
  if (!ASCII_DIGIT.test(nic5)) {
    return { label: null, note: null };
  }
  if (nic5 === '00000') {
    return { label: 'Unspecified / zero code', note: 'All-zero NIC code (00000) is unusual — verify on MCA master data.' };
  }

  const div2 = nic5.slice(0, 2);

  if (year !== null && year <= 2008) {
    const legacy = lookupOwn(NIC_2004_DIVISIONS, div2);
    const modern = lookupOwn(NIC_2008_DIVISIONS, div2);
    if (legacy) {
      const differsNote =
        modern && modern !== legacy
          ? `NIC-2004 division ${div2} used for pre-2009 incorporations (under NIC-2008, ${div2} means "${modern}").`
          : `NIC-2004 division ${div2} (pre-2009 incorporation).`;
      return { label: legacy, note: differsNote };
    }
  }

  const modern = lookupOwn(NIC_2008_DIVISIONS, div2);
  if (modern) {
    const legacy = lookupOwn(NIC_2004_DIVISIONS, div2);
    const note =
      year !== null && year >= 2009 && year <= 2011 && legacy && legacy !== modern
        ? `Transition-era filing: under NIC-2008, ${div2} is "${modern}" (under NIC-2004 it was "${legacy}").`
        : year === null
          ? `Mapped using NIC-2008 division ${div2}; exact vintage depends on incorporation year.`
          : `NIC-2008 division ${div2} (broad sector inferred from first 2 digits).`;
    return { label: modern, note };
  }

  return {
    label: `Division ${div2} (unmapped)`,
    note: 'Numeric syntax is valid, though this 2-digit division is not in the quick-lookup table.',
  };
}

function computeStatus(issues: ValidationIssue[]): ValidationStatus {
  if (issues.some((i) => i.severity === 'error')) return 'invalid';
  if (issues.some((i) => i.severity === 'warning')) return 'warning';
  return 'valid';
}

function makeBaseResult(
  id: string,
  lineNumber: number,
  rawInput: string,
  norm: ReturnType<typeof normalizeRawLine>,
): ParsedIdentifier {
  return {
    id,
    lineNumber,
    rawInput,
    normalized: norm.normalized,
    wasNormalized: norm.wasNormalized,
    normalizationNotes: norm.notes,
    kind: 'UNKNOWN',
    status: 'invalid',
    entityType: null,
    listingStatus: null,
    industryCode: null,
    industryLabel: null,
    industryNote: null,
    stateCode: null,
    stateName: null,
    rocOffice: null,
    stateIsLegacy: false,
    incorporationYear: null,
    companyTypeCode: null,
    companyTypeLabel: null,
    companyTypeShort: null,
    companyTypeDescription: null,
    serialNumber: null,
    segments: [],
    issues: [],
    suggestedFix: null,
    duplicateOfLine: null,
    duplicateCount: 1,
  };
}

function parseCin(
  result: ParsedIdentifier,
  value: string,
  referenceYear: number,
): ParsedIdentifier {
  result.kind = 'CIN';
  result.entityType = 'Company';

  const listingChar = value.slice(0, 1);
  const industryPart = value.slice(1, 6);
  const statePart = value.slice(6, 8);
  const yearPart = value.slice(8, 12);
  const typePart = value.slice(12, 15);
  const serialPart = value.slice(15, 21);

  const issues: ValidationIssue[] = [];
  const suggestedChars = value.split('');
  let hasDeterministicFix = false;

  // 1. Listing status (pos 1)
  let listingValid = true;
  let listingDecoded = 'Invalid';
  if (listingChar === 'L') {
    result.listingStatus = 'Listed';
    listingDecoded = 'Listed';
  } else if (listingChar === 'U') {
    result.listingStatus = 'Unlisted';
    listingDecoded = 'Unlisted';
  } else {
    listingValid = false;
    issues.push({
      severity: 'error',
      field: 'Listing Status',
      position: '1',
      code: 'INVALID_LISTING_CODE',
      message: `Character 1 ('${listingChar}') must be 'L' (Listed) or 'U' (Unlisted).`,
    });
  }

  // 2. Industry / NIC code (pos 2–6)
  let industryValid = true;
  let industryWarning = false;
  if (ASCII_DIGIT.test(industryPart)) {
    result.industryCode = industryPart;
    if (industryPart === '00000') {
      industryWarning = true;
      issues.push({
        severity: 'warning',
        field: 'Industry Code',
        position: '2–6',
        code: 'ZERO_INDUSTRY_CODE',
        message: "Industry code '00000' is all zeros. Confirm this legacy/placeholder code on MCA.",
      });
    }
  } else {
    industryValid = false;
    issues.push({
      severity: 'error',
      field: 'Industry Code',
      position: '2–6',
      code: 'NON_NUMERIC_INDUSTRY',
      message: `Characters 2–6 ('${industryPart}') must be 5 digits (NIC code). Found ${describeBadChars(industryPart, 2, 'digit')}.`,
    });
  }

  // 3. State / ROC code (pos 7–8)
  let stateValid = true;
  let stateWarning = false;
  const stateInfo = lookupOwn(MCA_STATE_CODES, statePart);
  if (stateInfo) {
    result.stateCode = stateInfo.code;
    result.stateName = stateInfo.name;
    result.rocOffice = stateInfo.rocOffice;
    result.stateIsLegacy = Boolean(stateInfo.legacy);
    if (stateInfo.legacy && stateInfo.note) {
      issues.push({
        severity: 'info',
        field: 'State Code',
        position: '7–8',
        code: 'LEGACY_STATE_CODE',
        message: `${stateInfo.code} (${stateInfo.name}) — ${stateInfo.note}`,
      });
    }
  } else {
    stateValid = false;
    const commonWrong = lookupOwn(COMMON_WRONG_STATE_CODES, statePart);
    if (commonWrong) {
      issues.push({
        severity: 'error',
        field: 'State Code',
        position: '7–8',
        code: 'COMMON_WRONG_STATE_CODE',
        message: `State code '${statePart}' at positions 7–8 is not valid. ${commonWrong.reason}`,
        suggestion: commonWrong.expected ? `Replace '${statePart}' with '${commonWrong.expected}'.` : undefined,
      });
      if (commonWrong.expected) {
        suggestedChars[6] = commonWrong.expected[0];
        suggestedChars[7] = commonWrong.expected[1];
        hasDeterministicFix = true;
      }
    } else if (!ASCII_ALPHA.test(statePart)) {
      issues.push({
        severity: 'error',
        field: 'State Code',
        position: '7–8',
        code: 'NON_ALPHA_STATE_CODE',
        message: `Characters 7–8 ('${statePart}') must be a 2-letter MCA state/ROC code. Found ${describeBadChars(statePart, 7, 'letter')}.`,
      });
    } else {
      issues.push({
        severity: 'error',
        field: 'State Code',
        position: '7–8',
        code: 'UNKNOWN_STATE_CODE',
        message: `State code '${statePart}' at positions 7–8 is not a recognized MCA ROC code.`,
      });
    }
  }

  // 4. Year of incorporation (pos 9–12)
  let yearValid = true;
  let yearWarning = false;
  let parsedYear: number | null = null;
  if (!ASCII_DIGIT.test(yearPart)) {
    yearValid = false;
    issues.push({
      severity: 'error',
      field: 'Year',
      position: '9–12',
      code: 'NON_NUMERIC_YEAR',
      message: `Characters 9–12 ('${yearPart}') must be a 4-digit year. Found ${describeBadChars(yearPart, 9, 'digit')}.`,
    });
  } else {
    parsedYear = Number(yearPart);
    if (parsedYear > referenceYear) {
      yearValid = false;
      issues.push({
        severity: 'error',
        field: 'Year',
        position: '9–12',
        code: 'FUTURE_YEAR',
        message: `Incorporation year ${parsedYear} is in the future (current year is ${referenceYear}).`,
      });
    } else if (parsedYear < FIRST_COMPANIES_ACT_YEAR) {
      yearValid = false;
      issues.push({
        severity: 'error',
        field: 'Year',
        position: '9–12',
        code: 'YEAR_TOO_EARLY',
        message: `Incorporation year ${parsedYear} predates India's first Joint Stock Companies Act (${FIRST_COMPANIES_ACT_YEAR}).`,
      });
    } else {
      result.incorporationYear = parsedYear;
    }
  }

  // Fill industry label now that incorporation year is known.
  if (ASCII_DIGIT.test(industryPart)) {
    const ind = lookupIndustry(industryPart, result.incorporationYear);
    result.industryLabel = ind.label;
    result.industryNote = ind.note;
  }

  // 5. Company type / ownership code (pos 13–15)
  let typeValid = true;
  let typeWarning = false;
  const typeInfo = lookupOwn(MCA_COMPANY_TYPES, typePart);
  if (typeInfo) {
    result.companyTypeCode = typeInfo.code;
    result.companyTypeLabel = typeInfo.label;
    result.companyTypeShort = typeInfo.shortLabel;
    result.companyTypeDescription = typeInfo.description;
  } else {
    typeValid = false;
    const wrongType = lookupOwn(COMMON_WRONG_COMPANY_TYPES, typePart);
    if (wrongType) {
      issues.push({
        severity: 'error',
        field: 'Company Type',
        position: '13–15',
        code: 'COMMON_WRONG_COMPANY_TYPE',
        message: `Company type '${typePart}' at positions 13–15 is invalid. ${wrongType.reason}`,
        suggestion: wrongType.expected.length === 3 ? `Replace '${typePart}' with '${wrongType.expected}'.` : undefined,
      });
      if (wrongType.expected.length === 3) {
        suggestedChars[12] = wrongType.expected[0];
        suggestedChars[13] = wrongType.expected[1];
        suggestedChars[14] = wrongType.expected[2];
        hasDeterministicFix = true;
      }
    } else if (!ASCII_ALPHA.test(typePart)) {
      issues.push({
        severity: 'error',
        field: 'Company Type',
        position: '13–15',
        code: 'NON_ALPHA_COMPANY_TYPE',
        message: `Characters 13–15 ('${typePart}') must be a 3-letter MCA company class code. Found ${describeBadChars(typePart, 13, 'letter')}.`,
      });
    } else {
      issues.push({
        severity: 'error',
        field: 'Company Type',
        position: '13–15',
        code: 'UNKNOWN_COMPANY_TYPE',
        message: `Company type '${typePart}' at positions 13–15 is not a recognized MCA code. Valid codes: ${Object.keys(MCA_COMPANY_TYPES).join(', ')}.`,
      });
    }
  }

  // 6. Serial / ROC registration number (pos 16–21)
  let serialValid = true;
  if (!ASCII_DIGIT.test(serialPart)) {
    serialValid = false;
    issues.push({
      severity: 'error',
      field: 'Serial Number',
      position: '16–21',
      code: 'NON_NUMERIC_SERIAL',
      message: `Characters 16–21 ('${serialPart}') must be 6 digits. Found ${describeBadChars(serialPart, 16, 'digit')}.`,
    });
  } else if (serialPart === '000000') {
    serialValid = false;
    issues.push({
      severity: 'error',
      field: 'Serial Number',
      position: '16–21',
      code: 'ZERO_SERIAL',
      message: "Serial number '000000' is invalid — ROC registration numbers start from 000001.",
    });
  } else {
    result.serialNumber = serialPart;
  }

  // Cross-field consistency checks (warnings/notes so we don't falsely reject rare MCA edge cases)
  if (listingChar === 'L' && typeInfo?.listedNote) {
    issues.push({
      severity: 'warning',
      field: 'Listing vs. Type',
      position: '1 & 13–15',
      code: typeInfo.listedIsAnomaly ? 'LISTED_OPC_ANOMALY' : 'UNUSUAL_LISTED_TYPE',
      message: typeInfo.listedNote,
    });
    typeWarning = true;
    listingValid = true;
  }

  if (
    typeInfo?.introducedYear &&
    result.incorporationYear !== null &&
    result.incorporationYear < typeInfo.introducedYear
  ) {
    issues.push({
      severity: 'warning',
      field: 'Type vs. Year',
      position: '9–15',
      code: 'TYPE_PREDATES_LAW',
      message: `${typeInfo.code} (${typeInfo.label}) was introduced under the Companies Act, 2013 (effective April ${typeInfo.introducedYear}). An incorporation year of ${result.incorporationYear} is anomalous — verify on MCA.`,
    });
    yearWarning = true;
    typeWarning = true;
  }

  if (
    stateInfo?.formedYear &&
    result.incorporationYear !== null &&
    result.incorporationYear < stateInfo.formedYear
  ) {
    issues.push({
      severity: 'info',
      field: 'State vs. Year',
      position: '7–12',
      code: 'STATE_FORMED_LATER',
      message: `${stateInfo.name} was formed in ${stateInfo.formedYear}. An earlier incorporation year (${result.incorporationYear}) typically indicates a company that later shifted its registered office here.`,
    });
  }

  // Check if any ASCII letters appear where digits belong & vice versa (already handled above).
  // Record whether non-ASCII characters exist anywhere in the string.
  // Distinguish ASCII control chars (0x00–0x1F except tab) from non-ASCII / homoglyph chars.
  if (/[\x00-\x08\x0B-\x1F\x7F]/.test(value)) {
    issues.push({
      severity: 'error',
      field: 'Characters',
      code: 'CONTROL_CHARS',
      message: 'Contains hidden control characters from copy-paste. Remove special characters and use standard A–Z and 0–9.',
    });
  } else if (/[^\t\x20-\x7E]/.test(value)) {
    issues.push({
      severity: 'error',
      field: 'Characters',
      code: 'NON_ASCII_CHARS',
      message: 'Contains non-ASCII characters (possibly Cyrillic/homoglyph or copy-paste artifact). Only standard A–Z and 0–9 are valid.',
    });
  }

  // Build segments for visual anatomy strip.
  const segments: IdentifierSegment[] = [
    {
      key: 'listing',
      label: 'Listing',
      positionLabel: '1',
      value: listingChar,
      decoded: listingDecoded,
      isValid: listingValid,
      hasWarning: listingChar === 'L' && Boolean(typeInfo?.listedNote),
    },
    {
      key: 'industry',
      label: 'NIC Code',
      positionLabel: '2–6',
      value: industryPart,
      decoded: result.industryLabel ?? (industryValid ? industryPart : 'Must be 5 digits'),
      isValid: industryValid,
      hasWarning: industryWarning,
    },
    {
      key: 'state',
      label: 'State / ROC',
      positionLabel: '7–8',
      value: statePart,
      decoded: stateInfo?.name ?? 'Unknown code',
      isValid: stateValid,
      hasWarning: stateWarning,
    },
    {
      key: 'year',
      label: 'Year',
      positionLabel: '9–12',
      value: yearPart,
      decoded: result.incorporationYear !== null ? String(result.incorporationYear) : 'Invalid year',
      isValid: yearValid,
      hasWarning: yearWarning,
    },
    {
      key: 'companyType',
      label: 'Type',
      positionLabel: '13–15',
      value: typePart,
      decoded: typeInfo?.shortLabel ?? 'Unknown type',
      isValid: typeValid,
      hasWarning: typeWarning,
    },
    {
      key: 'serial',
      label: 'Serial No.',
      positionLabel: '16–21',
      value: serialPart,
      decoded: serialValid ? `Reg. #${serialPart}` : 'Invalid serial',
      isValid: serialValid,
    },
  ];

  result.segments = segments;
  result.issues = issues;
  result.status = computeStatus(issues);

  // Only surface a deterministic suggested fix if applying it actually produces a structurally error-free CIN.
  if (hasDeterministicFix) {
    const candidate = suggestedChars.join('');
    if (candidate !== value) {
      const check = parseCin(
        makeBaseResult('check', 0, candidate, { normalized: candidate, wasNormalized: false, notes: [] }),
        candidate,
        referenceYear,
      );
      if (check.status !== 'invalid') {
        result.suggestedFix = candidate;
      }
    }
  }

  return result;
}

function parseLlpin(result: ParsedIdentifier, prefix: string, serial: string): ParsedIdentifier {
  result.kind = 'LLPIN';
  result.entityType = 'LLP';
  result.serialNumber = serial;

  const issues: ValidationIssue[] = [];
  let serialValid = true;

  if (serial === '0000') {
    serialValid = false;
    issues.push({
      severity: 'error',
      field: 'Serial Number',
      position: '5–8',
      code: 'ZERO_LLPIN_SERIAL',
      message: "Serial number '0000' is not issued — MCA LLPIN sequences start from 0001 (e.g., AAA-0001).",
    });
  } else {
    issues.push({
      severity: 'info',
      field: 'LLPIN Scope',
      code: 'LLPIN_NO_EMBEDDED_FIELDS',
      message:
        'By MCA design, an LLPIN is a sequential ID — it does not encode state, listing status, industry, or incorporation year.',
    });
  }

  result.segments = [
    {
      key: 'llpPrefix',
      label: 'Series',
      positionLabel: '1–3',
      value: prefix,
      decoded: 'Alpha series',
      isValid: true,
    },
    {
      key: 'llpSeparator',
      label: 'Dash',
      positionLabel: '4',
      value: '-',
      decoded: 'Separator',
      isValid: true,
    },
    {
      key: 'llpSerial',
      label: 'Serial No.',
      positionLabel: '5–8',
      value: serial,
      decoded: serialValid ? `Seq. #${serial}` : 'Invalid (0000)',
      isValid: serialValid,
    },
  ];

  result.issues = issues;
  result.status = computeStatus(issues);
  return result;
}

function parseSingle(
  rawInput: string,
  lineNumber: number,
  referenceYear: number,
): ParsedIdentifier {
  const norm = normalizeRawLine(rawInput);
  const result = makeBaseResult(`row-${lineNumber}`, lineNumber, rawInput, norm);
  const value = norm.normalized;

  // 1. Exact LLPIN format: AAA-1234 (7 alphanumeric + hyphen = 8 chars)
  const llpinMatch = value.match(LLPIN_STRICT_REGEX);
  if (llpinMatch) {
    return parseLlpin(result, llpinMatch[1], llpinMatch[2]);
  }

  // 2. Near-miss LLPIN: missing hyphen (AAA1234)
  const llpinNoDash = value.match(LLPIN_MISSING_SEP_REGEX);
  if (llpinNoDash) {
    const fixed = `${llpinNoDash[1]}-${llpinNoDash[2]}`;
    result.kind = 'LLPIN';
    result.entityType = 'LLP';
    result.suggestedFix = llpinNoDash[2] === '0000' ? null : fixed;
    result.segments = [
      { key: 'llpPrefix', label: 'Series', positionLabel: '1–3', value: llpinNoDash[1], decoded: 'Alpha series', isValid: true },
      { key: 'llpSeparator', label: 'Dash', positionLabel: 'missing', value: '∅', decoded: 'Insert "-" here', isValid: false },
      {
        key: 'llpSerial',
        label: 'Serial No.',
        positionLabel: '4–7',
        value: llpinNoDash[2],
        decoded: `Seq. #${llpinNoDash[2]}`,
        isValid: llpinNoDash[2] !== '0000',
      },
    ];
    result.issues.push({
      severity: 'error',
      field: 'Format',
      position: '4',
      code: 'LLPIN_MISSING_HYPHEN',
      message: `Missing hyphen in LLPIN. Expected 8 characters in the form 'AAA-1234' (3 letters, hyphen, 4 digits).`,
      suggestion: result.suggestedFix ? `Use '${result.suggestedFix}'.` : undefined,
    });
    if (llpinNoDash[2] === '0000') {
      result.issues.push({
        severity: 'error',
        field: 'Serial Number',
        code: 'ZERO_LLPIN_SERIAL',
        message: "Serial number '0000' is not issued — LLPINs start from 0001.",
      });
    }
    return result;
  }

  // 3. Near-miss LLPIN: wrong separator or extra spaces around hyphen (AAA_1234, AAA 1234, AAA - 1234)
  const llpinWrongSep = value.match(LLPIN_WRONG_SEP_REGEX);
  if (llpinWrongSep) {
    const fixed = `${llpinWrongSep[1]}-${llpinWrongSep[2]}`;
    const sep = value.slice(3, value.length - 4);
    result.kind = 'LLPIN';
    result.entityType = 'LLP';
    result.suggestedFix = llpinWrongSep[2] === '0000' ? null : fixed;
    result.segments = [
      { key: 'llpPrefix', label: 'Series', positionLabel: '1–3', value: llpinWrongSep[1], decoded: 'Alpha series', isValid: true },
      { key: 'llpSeparator', label: 'Dash', positionLabel: '4', value: sep, decoded: 'Use single "-"', isValid: false },
      {
        key: 'llpSerial',
        label: 'Serial No.',
        positionLabel: `${value.length - 3}–${value.length}`,
        value: llpinWrongSep[2],
        decoded: llpinWrongSep[2] === '0000' ? 'Invalid (0000)' : `Seq. #${llpinWrongSep[2]}`,
        isValid: llpinWrongSep[2] !== '0000',
      },
    ];
    result.issues.push({
      severity: 'error',
      field: 'Separator',
      position: '4',
      code: 'LLPIN_WRONG_SEPARATOR',
      message: `Unexpected separator '${sep}' in LLPIN. Expected a single hyphen ('-') with no spaces (e.g., ${fixed}).`,
      suggestion: result.suggestedFix ? `Use '${result.suggestedFix}'.` : undefined,
    });
    if (llpinWrongSep[2] === '0000') {
      result.issues.push({
        severity: 'error',
        field: 'Serial Number',
        code: 'ZERO_LLPIN_SERIAL',
        message: "Serial number '0000' is not issued — LLPINs start from 0001.",
      });
    }
    return result;
  }

  // 4. Exact 21-character continuous CIN candidate (reject strings with internal spaces/hyphens first)
  if (value.length === CIN_EXACT_LEN && !/[\s-]/.test(value)) {
    return parseCin(result, value, referenceYear);
  }

  // 4b. Length-21 (or other) string containing internal spaces/hyphens that looks like a broken CIN
  if (value.length === CIN_EXACT_LEN && /[\s-]/.test(value)) {
    const compactLen = value.replace(/[\s-]+/g, '').length;
    result.kind = 'CIN';
    result.entityType = 'Company';
    result.segments = [
      { key: 'raw', label: 'Input', positionLabel: `1–${value.length}`, value, decoded: 'Contains spaces/hyphens', isValid: false },
    ];
    result.issues.push({
      severity: 'error',
      field: 'Spacing / Separators',
      code: 'CIN_HAS_SEPARATORS',
      message: `A CIN must be 21 continuous characters with no spaces or hyphens (${compactLen} characters without separators — expected 21).`,
    });
    return result;
  }

  // 5. Foreign Company / Foreign LLP Registration Number (FCRN / FLLPIN: F + 5 digits)
  const foreignMatch = value.match(FOREIGN_ID_REGEX);
  if (foreignMatch) {
    result.kind = 'FOREIGN_ID';
    result.entityType = 'Foreign Entity';
    result.serialNumber = foreignMatch[1];
    result.segments = [
      { key: 'raw', label: 'Prefix', positionLabel: '1', value: 'F', decoded: 'Foreign ID', isValid: true },
      { key: 'serial', label: 'Reg. No.', positionLabel: '2–6', value: foreignMatch[1], decoded: 'FCRN / FLLPIN', isValid: true },
    ];
    result.issues.push({
      severity: 'warning',
      field: 'Identifier Type',
      code: 'FOREIGN_ENTITY_ID',
      message:
        'This matches a Foreign Company / Foreign LLP Registration Number (FCRN / FLLPIN: F + 5 digits), not a domestic 21-character CIN or AAA-1234 LLPIN.',
    });
    result.status = 'warning';
    return result;
  }

  // 6. CIN pasted with spaces or hyphens inside (e.g., "L 17110 MH 1973 PLC 019786" or "L-17110-MH-1973-PLC-019786")
  const compact = value.replace(/[\s-]+/g, '');
  if (compact.length === CIN_EXACT_LEN && compact !== value) {
    const compactCheck = parseCin(
      makeBaseResult('check', 0, compact, { normalized: compact, wasNormalized: false, notes: [] }),
      compact,
      referenceYear,
    );
    result.kind = 'CIN';
    result.entityType = 'Company';
    result.suggestedFix = compact;
    result.segments = [
      { key: 'raw', label: 'Input', positionLabel: `1–${value.length}`, value, decoded: 'Contains spaces/hyphens', isValid: false },
    ];
    result.issues.push({
      severity: 'error',
      field: 'Spacing / Separators',
      code: 'CIN_HAS_SEPARATORS',
      message: `A CIN must be 21 continuous characters with no spaces or hyphens (got ${value.length} characters; ${compact.length} without separators).`,
      suggestion: `Remove separators to get '${compact}'.`,
    });
    if (compactCheck.status === 'invalid') {
      compactCheck.issues
        .filter((i) => i.severity === 'error')
        .forEach((i) => {
          result.issues.push({
            ...i,
            message: `After removing separators: ${i.message}`,
          });
        });
      result.suggestedFix = compactCheck.suggestedFix;
    }
    return result;
  }

  // 7. Wrong-length CIN vs generic unknown string
  const looksLikeCin = /^[A-Z0-9]{15,28}$/.test(value) && (value.startsWith('L') || value.startsWith('U') || value.length >= 18);
  if (looksLikeCin) {
    result.kind = 'CIN';
    result.entityType = 'Company';
    const diff = value.length - CIN_EXACT_LEN;
    const diffMsg = diff > 0 ? `${diff} extra character${diff === 1 ? '' : 's'}` : `${Math.abs(diff)} character${Math.abs(diff) === 1 ? '' : 's'} short`;
    result.segments = [
      { key: 'raw', label: 'Input', positionLabel: `1–${value.length}`, value, decoded: `${value.length} chars (expected 21)`, isValid: false },
    ];
    result.issues.push({
      severity: 'error',
      field: 'Length',
      code: diff > 0 ? 'CIN_TOO_LONG' : 'CIN_TOO_SHORT',
      message: `Expected exactly 21 characters for a CIN, but got ${value.length} (${diffMsg}). Format: L/U + 5 digits + 2-letter state + 4-digit year + 3-letter type + 6 digits.`,
    });
    return result;
  }

  // 8. Generic malformed / unrecognized LLPIN-like string (e.g., AA-1234, AAA-123, AAA-12345, 123-4567)
  if (/^[A-Z0-9]{2,4}[-_\s]?[A-Z0-9]{3,5}$/.test(value) && value.includes('-')) {
    result.kind = 'LLPIN';
    result.entityType = 'LLP';
    const parts = value.split('-');
    const detail =
      parts.length !== 2
        ? `Expected exactly one hyphen separating 3 letters and 4 digits.`
        : !/^[A-Z]{3}$/.test(parts[0])
          ? `Prefix '${parts[0]}' must be exactly 3 letters (A–Z).`
          : `Number '${parts[1]}' must be exactly 4 digits (0–9).`;
    result.segments = [
      { key: 'raw', label: 'Input', positionLabel: `1–${value.length}`, value, decoded: 'Invalid LLPIN format', isValid: false },
    ];
    result.issues.push({
      severity: 'error',
      field: 'Format',
      code: 'MALFORMED_LLPIN',
      message: `Invalid LLPIN format '${value}'. ${detail} Expected format: AAA-1234.`,
    });
    return result;
  }

  // 9. Catch-all unrecognized format
  result.kind = 'UNKNOWN';
  result.segments = [
    { key: 'raw', label: 'Input', positionLabel: `1–${value.length}`, value, decoded: `${value.length} chars`, isValid: false },
  ];
  result.issues.push({
    severity: 'error',
    field: 'Format',
    code: 'UNRECOGNIZED_FORMAT',
    message: `Unrecognized format (${value.length} character${value.length === 1 ? '' : 's'}). Enter a 21-character CIN (e.g., L17110MH1973PLC019786) or an LLPIN (e.g., AAA-1234).`,
  });

  // Hint if multiple comma-, semicolon-, or space-separated IDs were pasted on a single line.
  const delimParts = value
    .split(/[,;]+/)
    .map((p) => p.trim().replace(/^["']+|["']+$/g, ''))
    .filter(Boolean);
  const spaceParts = value
    .split(/\s+/)
    .map((p) => p.trim().replace(/^["']+|["']+$/g, ''))
    .filter(Boolean);
  const looksLikeIdToken = (t: string) =>
    t.length === CIN_EXACT_LEN || LLPIN_STRICT_REGEX.test(t) || LLPIN_MISSING_SEP_REGEX.test(t);

  if (
    delimParts.length >= 2 &&
    delimParts.every((p) => p.length >= 6 && p.length <= 28 && /^[A-Z0-9-]+$/.test(p))
  ) {
    result.issues[0].code = 'MULTI_ID_SINGLE_LINE';
    result.issues[0].message = `Looks like ${delimParts.length} identifiers separated on one line. Paste each CIN or LLPIN on its own line.`;
  } else if (spaceParts.length >= 2 && spaceParts.every(looksLikeIdToken)) {
    result.issues[0].code = 'MULTI_ID_SINGLE_LINE';
    result.issues[0].message = `Looks like ${spaceParts.length} identifiers separated by spaces on one line. Paste each CIN or LLPIN on its own line.`;
  } else if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value)) {
    result.issues[0].message =
      'This looks like a 15-character GSTIN, not a CIN or LLPIN. CINs are 21 characters and LLPINs use the AAA-1234 format.';
  } else if (/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value)) {
    result.issues[0].message =
      'This looks like a 10-character PAN, not a CIN or LLPIN. CINs are 21 characters and LLPINs use the AAA-1234 format.';
  }

  // Distinguish hidden ASCII control chars from non-ASCII homoglyphs (e.g., Cyrillic А in АAA-1234).
  if (/[\x00-\x08\x0B-\x1F\x7F]/.test(value)) {
    result.issues.push({
      severity: 'error',
      field: 'Characters',
      code: 'CONTROL_CHARS',
      message: 'Contains hidden control characters from copy-paste. Remove special characters and use standard A–Z and 0–9.',
    });
  } else if (/[^\t\x20-\x7E]/.test(value)) {
    result.issues.push({
      severity: 'error',
      field: 'Characters',
      code: 'NON_ASCII_CHARS',
      message: 'Contains non-ASCII characters (possibly a lookalike Cyrillic/Unicode letter or copy-paste artifact). Only standard A–Z and 0–9 are valid.',
    });
  }

  return result;
}

/**
 * Parse and validate a newline-separated list of Indian CINs and LLPINs.
 * Pure, synchronous, zero-DOM function suitable for web workers, tests, or bulk UI batches.
 */
export function parseIdentifiers(rawText: string, options: ParseOptions = {}): ParseBatchResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const referenceYear = options.referenceYear ?? new Date().getFullYear();

  // Guard against browser-freezing pastes (e.g. accidental multi-megabyte blob or >25k lines).
  const safeText = rawText.length > MAX_PARSE_CHARS ? rawText.slice(0, MAX_PARSE_CHARS) : rawText;
  const allLines = safeText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const truncatedLines = Math.max(0, allLines.length - MAX_PARSE_LINES);
  const lines = truncatedLines > 0 ? allLines.slice(0, MAX_PARSE_LINES) : allLines;
  const items: ParsedIdentifier[] = [];
  const firstSeenLine = new Map<string, number>();
  const occurrenceCounts = new Map<string, number>();

  let blankLinesSkipped = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    if (rawLine.replace(/[\uFEFF\u200B-\u200D\u2060\u00A0]/g, '').trim() === '') {
      blankLinesSkipped += 1;
      continue;
    }

    const parsed = parseSingle(rawLine, i + 1, referenceYear);
    // Skip lines that become empty after stripping BOM/quotes/delimiters (e.g. `"   "` or `,`)
    if (parsed.normalized === '') {
      blankLinesSkipped += 1;
      continue;
    }
    const dedupeKey = parsed.normalized;

    const existingFirstLine = firstSeenLine.get(dedupeKey);
    if (existingFirstLine !== undefined) {
      parsed.duplicateOfLine = existingFirstLine;
      occurrenceCounts.set(dedupeKey, (occurrenceCounts.get(dedupeKey) ?? 1) + 1);
    } else {
      firstSeenLine.set(dedupeKey, parsed.lineNumber);
      occurrenceCounts.set(dedupeKey, 1);
    }

    items.push(parsed);
  }

  // Annotate total duplicate counts back onto each matching item.
  for (const item of items) {
    item.duplicateCount = occurrenceCounts.get(item.normalized) ?? 1;
  }

  const summary: ParseSummary = {
    totalLinesRead: lines.length === 1 && lines[0] === '' ? 0 : lines.length,
    blankLinesSkipped,
    totalChecked: items.length,
    validCount: 0,
    warningCount: 0,
    invalidCount: 0,
    companyCount: 0,
    llpCount: 0,
    listedCount: 0,
    unlistedCount: 0,
    duplicateCount: 0,
  };

  for (const item of items) {
    if (item.status === 'valid') summary.validCount += 1;
    else if (item.status === 'warning') summary.warningCount += 1;
    else summary.invalidCount += 1;

    if (item.entityType === 'Company') summary.companyCount += 1;
    else if (item.entityType === 'LLP') summary.llpCount += 1;

    if (item.listingStatus === 'Listed') summary.listedCount += 1;
    else if (item.listingStatus === 'Unlisted') summary.unlistedCount += 1;

    if (item.duplicateOfLine !== null) summary.duplicateCount += 1;
  }

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    items,
    summary,
    durationMs: Math.max(0, end - start),
    referenceYear,
    truncatedLines,
  };
}
