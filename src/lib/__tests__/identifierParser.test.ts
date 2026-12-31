import { describe, expect, it } from 'vitest';
import { parseIdentifiers } from '../identifierParser';
import { buildCsv, buildTsvSummary } from '../exportUtils';

const REF_YEAR = 2026;

describe('parseIdentifiers', () => {
  it('handles empty and whitespace-only input cleanly', () => {
    const empty = parseIdentifiers('', { referenceYear: REF_YEAR });
    expect(empty.summary.totalChecked).toBe(0);
    expect(empty.summary.totalLinesRead).toBe(0);
    expect(empty.items).toHaveLength(0);

    const blanks = parseIdentifiers('   \n\t\n\r\n  ', { referenceYear: REF_YEAR });
    expect(blanks.summary.totalChecked).toBe(0);
    expect(blanks.summary.blankLinesSkipped).toBe(4);
  });

  it('decodes valid listed and unlisted CINs accurately', () => {
    const res = parseIdentifiers(
      [
        'L17110MH1973PLC019786',
        'L22210MH1995PLC084781',
        'L85110KA1981PLC013115',
        'L74899DL1993GOI054155',
        'U74999MH2020OPC123456',
        'U85300DL2018NPL045678',
        'U72900KA2019FTC234567',
        'U45200KA2015SGC098765',
        'U65910MH2016FLC345678',
        'U91990TN2015GAP088990',
        'U93090MH2021GAT144556',
        'U15200WB2014ULL011223',
        'U36999GJ2017ULT055443',
      ].join('\n'),
      { referenceYear: REF_YEAR },
    );

    expect(res.summary.totalChecked).toBe(13);
    expect(res.summary.validCount).toBe(13);
    expect(res.summary.invalidCount).toBe(0);
    expect(res.summary.companyCount).toBe(13);
    expect(res.summary.listedCount).toBe(4);
    expect(res.summary.unlistedCount).toBe(9);

    const reliance = res.items[0];
    expect(reliance.stateName).toBe('Maharashtra');
    expect(reliance.incorporationYear).toBe(1973);
    expect(reliance.companyTypeCode).toBe('PLC');
    expect(reliance.industryLabel).toBe('Manufacture of textiles'); // NIC-2004, NOT NIC-2008 paper!

    const ongc = res.items[3];
    expect(ongc.companyTypeCode).toBe('GOI');
    expect(ongc.companyTypeLabel).toBe('Government of India Company');

    const opc = res.items[4];
    expect(opc.companyTypeCode).toBe('OPC');
    expect(opc.status).toBe('valid');
  });

  it('handles legacy state codes without falsely rejecting valid CINs', () => {
    const res = parseIdentifiers(
      [
        'U15100OR2005PLC008123',
        'U72200TG2015PTC098765',
        'U40101UR2006SGC031234',
        'L27106CT1999PLC013756', // real pre-2000 Chhattisgarh company
      ].join('\n'),
      { referenceYear: REF_YEAR },
    );

    expect(res.summary.invalidCount).toBe(0);
    expect(res.items[0].stateName).toBe('Odisha');
    expect(res.items[0].stateIsLegacy).toBe(true);
    expect(res.items[1].stateName).toBe('Telangana');
    expect(res.items[1].stateIsLegacy).toBe(true);
    expect(res.items[2].stateName).toBe('Uttarakhand');
    expect(res.items[2].stateIsLegacy).toBe(true);
    expect(res.items[3].stateName).toBe('Chhattisgarh');
    expect(res.items[3].status).toBe('valid');
    expect(res.items[3].issues.some((i) => i.code === 'STATE_FORMED_LATER')).toBe(true);
  });

  it('catches common wrong state code CG and suggests CT', () => {
    const res = parseIdentifiers('U85110CG1994PTC008363', { referenceYear: REF_YEAR });
    const item = res.items[0];
    expect(item.status).toBe('invalid');
    expect(item.issues.some((i) => i.code === 'COMMON_WRONG_STATE_CODE')).toBe(true);
    expect(item.suggestedFix).toBe('U85110CT1994PTC008363');
  });

  it('flags OPC edge cases (listed OPC and pre-2014 OPC) as warnings for review', () => {
    const res = parseIdentifiers('L74999MH2012OPC123456', { referenceYear: REF_YEAR });
    const item = res.items[0];
    expect(item.status).toBe('warning');
    expect(item.issues.some((i) => i.code === 'LISTED_OPC_ANOMALY')).toBe(true);
    expect(item.issues.some((i) => i.code === 'TYPE_PREDATES_LAW')).toBe(true);
  });

  it('accepts valid LLPINs including post-AA series prefixes', () => {
    const res = parseIdentifiers(['AAA-0001', 'AAB-1234', 'ACD-9876', 'zzz-4321'].join('\n'), {
      referenceYear: REF_YEAR,
    });
    expect(res.summary.validCount).toBe(4);
    expect(res.summary.llpCount).toBe(4);
    expect(res.items[3].normalized).toBe('ZZZ-4321');
    expect(res.items[3].wasNormalized).toBe(true);
    expect(res.items[0].stateName).toBeNull();
    expect(res.items[0].incorporationYear).toBeNull();
  });

  it('diagnoses missing hyphen, wrong separator, and 0000 LLPIN serials', () => {
    const res = parseIdentifiers(['AAA1234', 'AAB_5678', 'AAC 1234', 'AAB-0000'].join('\n'), {
      referenceYear: REF_YEAR,
    });
    expect(res.summary.invalidCount).toBe(4);
    expect(res.items[0].suggestedFix).toBe('AAA-1234');
    expect(res.items[1].suggestedFix).toBe('AAB-5678');
    expect(res.items[2].suggestedFix).toBe('AAC-1234');
    expect(res.items[3].issues.some((i) => i.code === 'ZERO_LLPIN_SERIAL')).toBe(true);
  });

  it('recognizes exact CIN field errors across multiple positions at once', () => {
    const res = parseIdentifiers('X12A45ZZ2099NFP000000', { referenceYear: REF_YEAR });
    const item = res.items[0];
    expect(item.status).toBe('invalid');
    const codes = item.issues.map((i) => i.code);
    expect(codes).toContain('INVALID_LISTING_CODE');
    expect(codes).toContain('NON_NUMERIC_INDUSTRY');
    expect(codes).toContain('UNKNOWN_STATE_CODE');
    expect(codes).toContain('FUTURE_YEAR');
    expect(codes).toContain('COMMON_WRONG_COMPANY_TYPE');
    expect(codes).toContain('ZERO_SERIAL');
  });

  it('rejects years before 1850 and detects CIN with spaces/hyphens', () => {
    const res = parseIdentifiers(
      ['L17110MH1840PLC019786', 'L 17110 MH 1973 PLC 019786'].join('\n'),
      { referenceYear: REF_YEAR },
    );
    expect(res.items[0].issues.some((i) => i.code === 'YEAR_TOO_EARLY')).toBe(true);
    expect(res.items[1].issues.some((i) => i.code === 'CIN_HAS_SEPARATORS')).toBe(true);
    expect(res.items[1].suggestedFix).toBe('L17110MH1973PLC019786');
  });

  it('identifies FCRN/FLLPIN, GSTIN, PAN, and normalizes quotes/BOM/invisible chars', () => {
    const res = parseIdentifiers(
      ['F01234', '27AAACR5055K1Z5', 'AAACR5055K', '\uFEFF"u72900dl2024ptc412345",'].join('\n'),
      { referenceYear: REF_YEAR },
    );
    expect(res.items[0].kind).toBe('FOREIGN_ID');
    expect(res.items[0].status).toBe('warning');
    expect(res.items[1].issues[0].message).toContain('GSTIN');
    expect(res.items[2].issues[0].message).toContain('PAN');
    expect(res.items[3].status).toBe('valid');
    expect(res.items[3].normalized).toBe('U72900DL2024PTC412345');
    expect(res.items[3].wasNormalized).toBe(true);
  });

  it('tracks duplicates by normalized value while preserving original line numbers', () => {
    const res = parseIdentifiers('aab-1234\n\nAAB-1234\nL17110MH1973PLC019786', {
      referenceYear: REF_YEAR,
    });
    expect(res.summary.totalChecked).toBe(3);
    expect(res.summary.blankLinesSkipped).toBe(1);
    expect(res.summary.duplicateCount).toBe(1);
    expect(res.items[0].duplicateCount).toBe(2);
    expect(res.items[1].lineNumber).toBe(3);
    expect(res.items[1].duplicateOfLine).toBe(1);
  });

  it('sanitizes CSV export against formula injection and includes legacy state notes', () => {
    const res = parseIdentifiers('=SUM(A1:A2)\n  =CMD|calc\nU15100OR2005PLC008123', {
      referenceYear: REF_YEAR,
    });
    const csv = buildCsv(res.items);
    expect(csv).toContain('"\'=SUM(A1:A2)"');
    expect(csv).toContain('"\'  =CMD|calc"');
    expect(csv).toContain('Legacy code for Orissa');
  });

  it('skips quoted blank and delimiter-only lines cleanly', () => {
    const res = parseIdentifiers('"   "\n,\n;\n,,,\nL17110MH1973PLC019786', {
      referenceYear: REF_YEAR,
    });
    expect(res.summary.totalChecked).toBe(1);
    expect(res.summary.blankLinesSkipped).toBe(4);
    expect(res.summary.validCount).toBe(1);
  });

  it('catches length-21 CINs with internal spaces instead of misaligning fields', () => {
    const res = parseIdentifiers('L17110 MH1973PLC01978', { referenceYear: REF_YEAR });
    const item = res.items[0];
    expect(item.status).toBe('invalid');
    expect(item.issues.map((i) => i.code)).toEqual(['CIN_HAS_SEPARATORS']);
    expect(item.industryLabel).toBeNull();
  });

  it('reports both wrong separator and zero serial on malformed LLPINs', () => {
    const res = parseIdentifiers('AAA_0000', { referenceYear: REF_YEAR });
    const codes = res.items[0].issues.map((i) => i.code);
    expect(codes).toContain('LLPIN_WRONG_SEPARATOR');
    expect(codes).toContain('ZERO_LLPIN_SERIAL');
    expect(res.items[0].suggestedFix).toBeNull();
  });

  it('flags non-ASCII homoglyphs and avoids guessing ambiguous DH state code', () => {
    const res = parseIdentifiers('\u0410AA-1234\nU74999DH2020PTC123456', {
      referenceYear: REF_YEAR,
    });
    expect(res.items[0].issues.some((i) => i.code === 'NON_ASCII_CHARS')).toBe(true);
    expect(res.items[1].issues.some((i) => i.code === 'COMMON_WRONG_STATE_CODE')).toBe(true);
    expect(res.items[1].suggestedFix).toBeNull();
  });

  it('handles incorporation year boundaries and NIC-2004 vs NIC-2008 shifts accurately', () => {
    const res = parseIdentifiers(
      [
        'U74999MH1849PTC123456',
        'U74999MH1850PTC123456',
        'U74999MH2027PTC123456',
        'U74999MH2028PTC123456',
        'U70101MH2005PTC123456',
        'U70101MH2020PTC123456',
      ].join('\n'),
      { referenceYear: 2027 },
    );
    expect(res.items[0].status).toBe('invalid');
    expect(res.items[1].status).toBe('valid');
    expect(res.items[2].status).toBe('valid');
    expect(res.items[3].status).toBe('invalid');
    expect(res.items[4].industryLabel).toBe('Real estate activities');
    expect(res.items[5].industryLabel).toBe('Head offices & management consultancy');
  });

  it('detects comma- or semicolon-separated IDs pasted on one line', () => {
    const res = parseIdentifiers('L17110MH1973PLC019786, U74999MH2020OPC123456, AAB-1234', {
      referenceYear: REF_YEAR,
    });
    expect(res.items[0].status).toBe('invalid');
    expect(res.items[0].issues[0].code).toBe('MULTI_ID_SINGLE_LINE');
    expect(res.items[0].issues[0].message).toContain('3 identifiers');
  });

  it('maps remaining NIC-2008 (97–99) and legacy NIC-2004 (75, 95, 99) divisions', () => {
    const res = parseIdentifiers(
      [
        'U97000MH2020PTC123456',
        'U98100MH2020PTC123456',
        'U99000MH2020PTC123456',
        'U75110MH2005PTC123456',
        'U95000MH2005PTC123456',
      ].join('\n'),
      { referenceYear: REF_YEAR },
    );
    expect(res.items[0].industryLabel).toBe('Households as employers of domestic personnel');
    expect(res.items[1].industryLabel).toBe('Undifferentiated household goods & services');
    expect(res.items[2].industryLabel).toBe('Extraterritorial organisations & bodies');
    expect(res.items[3].industryLabel).toBe('Public administration & defence (legacy code)');
    expect(res.items[4].industryLabel).toBe('Activities of private households (legacy code)');
  });

  it('keeps TSV export column-safe and escapes formulas', () => {
    const res = parseIdentifiers(
      ['L\t17110\tMH\t1973\tPLC\t019786', '=HYPERLINK("https://evil.test","click")'].join('\n'),
      { referenceYear: REF_YEAR },
    );
    const lines = buildTsvSummary(res.items).split('\n');
    expect(lines).toHaveLength(3);
    for (const line of lines) {
      expect(line.split('\t')).toHaveLength(8);
    }
    expect(lines[2].startsWith("'=HYPERLINK")).toBe(true);
  });

  it('handles quoted/spaced multi-IDs, CR line endings, and ASCII tabs accurately', () => {
    const res = parseIdentifiers(
      [
        '"L17110MH1973PLC019786","AAB-1234"',
        'L17110MH1973PLC019786 AAB-1234',
        'ABC\tDEF',
      ].join('\n'),
      { referenceYear: REF_YEAR },
    );
    expect(res.items[0].issues[0].code).toBe('MULTI_ID_SINGLE_LINE');
    expect(res.items[1].issues[0].code).toBe('MULTI_ID_SINGLE_LINE');
    expect(res.items[2].issues.some((i) => i.code === 'NON_ASCII_CHARS')).toBe(false);

    const cr = parseIdentifiers('L17110MH1973PLC019786\rAAB-1234', { referenceYear: REF_YEAR });
    expect(cr.summary.totalChecked).toBe(2);
    expect(cr.summary.validCount).toBe(2);
  });

  it('skips empty quote pairs and distinguishes control characters from non-ASCII homoglyphs', () => {
    const res = parseIdentifiers('""\n\'\'\nU74999MH2020OPC123456\u0000\n\u0007\n\u0410AA-1234', {
      referenceYear: REF_YEAR,
    });
    expect(res.summary.blankLinesSkipped).toBe(2);
    expect(res.summary.totalChecked).toBe(3);
    expect(res.items[0].issues.some((i) => i.code === 'CONTROL_CHARS')).toBe(true);
    expect(res.items[0].issues.some((i) => i.code === 'NON_ASCII_CHARS')).toBe(false);
    expect(res.items[1].issues.some((i) => i.code === 'CONTROL_CHARS')).toBe(true);
    expect(res.items[2].issues.some((i) => i.code === 'NON_ASCII_CHARS')).toBe(true);
  });

  it('caps oversized batches safely at MAX_PARSE_LINES without crashing', () => {
    const oversized = Array.from({ length: 25005 }, () => 'AAB-1234').join('\n');
    const res = parseIdentifiers(oversized, { referenceYear: REF_YEAR });
    expect(res.summary.totalChecked).toBe(25000);
    expect(res.truncatedLines).toBe(5);
  });

  it('parses 5,000 lines swiftly', () => {
    const lines = Array.from({ length: 5000 }, (_, idx) =>
      `U72900KA${1990 + (idx % 35)}PTC${String(idx + 1).padStart(6, '0')}`,
    ).join('\n');
    const res = parseIdentifiers(lines, { referenceYear: REF_YEAR });
    expect(res.summary.totalChecked).toBe(5000);
    expect(res.summary.validCount).toBe(5000);
    expect(res.durationMs).toBeLessThan(1000);
  });
});
