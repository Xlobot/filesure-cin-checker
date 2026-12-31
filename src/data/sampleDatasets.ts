export interface SamplePreset {
  id: string;
  label: string;
  description: string;
  lines: string[];
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'mixed',
    label: 'Mixed batch (10)',
    description: 'Listed, unlisted, Govt., OPC, Section 8, LLP & 2 errors',
    lines: [
      'L17110MH1973PLC019786',
      'L22210MH1995PLC084781',
      'L85110KA1981PLC013115',
      'L74899DL1993GOI054155',
      'U74999MH2020OPC123456',
      'U85300DL2018NPL045678',
      'U72900KA2019FTC234567',
      'AAB-1234',
      'U85110CG1994PTC008363',
      'AAA1234',
    ],
  },
  {
    id: 'tricky',
    label: 'Tricky edge cases',
    description: 'Legacy state codes, listed OPC, future year, PAN/GSTIN, duplicates',
    lines: [
      'L27106CT1999PLC013756',
      'U72200TG2015PTC098765',
      'U15100OR2005PLC008123',
      'U40101UR2006SGC031234',
      'L74999MH2012OPC123456',
      'L01631KA2010PTC096843',
      'u72900dl2024ptc412345',
      'L 17110 MH 1973 PLC 019786',
      'U74999DL2029NFP000000',
      '27AAACR5055K1Z5',
      'AAACR5055K',
      'F01234',
      'AAB-0000',
      'AAB-1234',
      'AAB-1234',
    ],
  },
  {
    id: 'listed',
    label: 'Major listed companies',
    description: 'Well-known Indian public & PSU CINs',
    lines: [
      'L17110MH1973PLC019786',
      'L22210MH1995PLC084781',
      'L85110KA1981PLC013115',
      'L65920MH1994PLC080618',
      'L74899DL1993GOI054155',
      'L40101DL1975GOI007966',
      'L27106CT1999PLC013756',
    ],
  },
];

/**
 * Generate a realistic stress-test dataset (e.g. 500 or 2,000 lines) to demonstrate bulk performance.
 */
export function generateBulkSample(count = 500): string {
  const states = ['MH', 'DL', 'KA', 'TN', 'GJ', 'TS', 'UP', 'WB', 'RJ', 'CT', 'OD', 'UT', 'KL', 'HR'];
  const types = ['PTC', 'PTC', 'PTC', 'PLC', 'OPC', 'NPL', 'FTC', 'GOI', 'SGC', 'FLC', 'GAP', 'ULL'];
  const nics = ['62011', '74999', '17110', '65920', '27106', '45200', '85300', '40101', '72900', '10101'];
  const out: string[] = [];

  for (let i = 1; i <= count; i += 1) {
    if (i % 17 === 0) {
      out.push(`U74999CG2020PTC${String(i).padStart(6, '0')}`); // intentional wrong state code
    } else if (i % 13 === 0) {
      out.push(`AAA${String((i % 9998) + 1).padStart(4, '0')}`); // intentional missing hyphen
    } else if (i % 5 === 0) {
      const letters = String.fromCharCode(65 + (i % 3)) + String.fromCharCode(65 + ((i >> 2) % 26)) + String.fromCharCode(65 + ((i * 7) % 26));
      out.push(`${letters}-${String((i % 9998) + 1).padStart(4, '0')}`);
    } else {
      const type = types[i % types.length];
      const listing = type === 'PLC' && i % 3 === 0 ? 'L' : 'U';
      const nic = nics[i % nics.length];
      const state = states[i % states.length];
      const year = type === 'OPC' ? 2015 + (i % 11) : 1985 + (i % 41);
      const serial = String(i).padStart(6, '0');
      out.push(`${listing}${nic}${state}${year}${type}${serial}`);
    }
  }
  return out.join('\n');
}
