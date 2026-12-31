export interface StateCodeInfo {
  code: string;
  name: string;
  rocOffice: string;
  legacy?: boolean;
  currentCode?: string;
  note?: string;
  /** Year this state/UT was carved out (used for soft historical notes only). */
  formedYear?: number;
}

export interface CompanyTypeInfo {
  code: string;
  label: string;
  shortLabel: string;
  description: string;
  category: 'shares' | 'government' | 'nonprofit' | 'foreign' | 'guarantee' | 'unlimited' | 'leasing';
  /** Year the legal entity type was introduced in Indian corporate law. */
  introducedYear?: number;
  /** Whether listing on a recognized equity exchange is legally prohibited / rare. */
  listedNote?: string;
  listedIsAnomaly?: boolean;
}

/**
 * Official MCA ROC state & union territory codes found at positions 7–8 of a CIN.
 * Includes legacy codes still present on permanent CINs issued before code transitions.
 */
export const MCA_STATE_CODES: Record<string, StateCodeInfo> = {
  AN: { code: 'AN', name: 'Andaman & Nicobar Islands', rocOffice: 'ROC Andaman & Nicobar (Port Blair)' },
  AP: { code: 'AP', name: 'Andhra Pradesh', rocOffice: 'ROC Vijayawada' },
  AR: { code: 'AR', name: 'Arunachal Pradesh', rocOffice: 'ROC Guwahati' },
  AS: { code: 'AS', name: 'Assam', rocOffice: 'ROC Guwahati' },
  BR: { code: 'BR', name: 'Bihar', rocOffice: 'ROC Patna' },
  CH: { code: 'CH', name: 'Chandigarh', rocOffice: 'ROC Chandigarh' },
  CT: { code: 'CT', name: 'Chhattisgarh', rocOffice: 'ROC Bilaspur', formedYear: 2000 },
  DD: {
    code: 'DD',
    name: 'Daman & Diu',
    rocOffice: 'ROC Ahmedabad',
    legacy: true,
    note: 'Merged with Dadra & Nagar Haveli into a single UT in January 2020; legacy CINs retain DD.',
  },
  DL: { code: 'DL', name: 'Delhi', rocOffice: 'ROC Delhi' },
  DN: {
    code: 'DN',
    name: 'Dadra & Nagar Haveli',
    rocOffice: 'ROC Ahmedabad',
    legacy: true,
    note: 'Merged with Daman & Diu into a single UT in January 2020; legacy CINs retain DN.',
  },
  GA: { code: 'GA', name: 'Goa', rocOffice: 'ROC Goa' },
  GJ: { code: 'GJ', name: 'Gujarat', rocOffice: 'ROC Ahmedabad' },
  HP: { code: 'HP', name: 'Himachal Pradesh', rocOffice: 'ROC Chandigarh' },
  HR: { code: 'HR', name: 'Haryana', rocOffice: 'ROC Delhi' },
  JH: { code: 'JH', name: 'Jharkhand', rocOffice: 'ROC Ranchi', formedYear: 2000 },
  JK: { code: 'JK', name: 'Jammu & Kashmir', rocOffice: 'ROC Jammu' },
  KA: { code: 'KA', name: 'Karnataka', rocOffice: 'ROC Bengaluru' },
  KL: { code: 'KL', name: 'Kerala', rocOffice: 'ROC Ernakulam' },
  LA: { code: 'LA', name: 'Ladakh', rocOffice: 'ROC Jammu', formedYear: 2019 },
  LD: { code: 'LD', name: 'Lakshadweep', rocOffice: 'ROC Ernakulam' },
  MH: { code: 'MH', name: 'Maharashtra', rocOffice: 'ROC Mumbai / Pune' },
  ML: { code: 'ML', name: 'Meghalaya', rocOffice: 'ROC Guwahati' },
  MN: { code: 'MN', name: 'Manipur', rocOffice: 'ROC Guwahati' },
  MP: { code: 'MP', name: 'Madhya Pradesh', rocOffice: 'ROC Gwalior' },
  MZ: { code: 'MZ', name: 'Mizoram', rocOffice: 'ROC Guwahati' },
  NL: { code: 'NL', name: 'Nagaland', rocOffice: 'ROC Guwahati' },
  OD: { code: 'OD', name: 'Odisha', rocOffice: 'ROC Cuttack' },
  OR: {
    code: 'OR',
    name: 'Odisha',
    rocOffice: 'ROC Cuttack',
    legacy: true,
    currentCode: 'OD',
    note: 'Legacy code for Orissa; newer incorporations use OD.',
  },
  PB: { code: 'PB', name: 'Punjab', rocOffice: 'ROC Chandigarh' },
  PY: { code: 'PY', name: 'Puducherry', rocOffice: 'ROC Puducherry' },
  RJ: { code: 'RJ', name: 'Rajasthan', rocOffice: 'ROC Jaipur' },
  SK: { code: 'SK', name: 'Sikkim', rocOffice: 'ROC Kolkata' },
  TG: {
    code: 'TG',
    name: 'Telangana',
    rocOffice: 'ROC Hyderabad',
    legacy: true,
    currentCode: 'TS',
    formedYear: 2014,
    note: 'Legacy Telangana code; newer incorporations use TS.',
  },
  TN: { code: 'TN', name: 'Tamil Nadu', rocOffice: 'ROC Chennai / Coimbatore' },
  TR: { code: 'TR', name: 'Tripura', rocOffice: 'ROC Guwahati' },
  TS: { code: 'TS', name: 'Telangana', rocOffice: 'ROC Hyderabad', formedYear: 2014 },
  UP: { code: 'UP', name: 'Uttar Pradesh', rocOffice: 'ROC Kanpur' },
  UR: {
    code: 'UR',
    name: 'Uttarakhand',
    rocOffice: 'ROC Dehradun',
    legacy: true,
    currentCode: 'UT',
    formedYear: 2000,
    note: 'Legacy Uttarakhand code; newer incorporations use UT.',
  },
  UT: { code: 'UT', name: 'Uttarakhand', rocOffice: 'ROC Dehradun', formedYear: 2000 },
  WB: { code: 'WB', name: 'West Bengal', rocOffice: 'ROC Kolkata' },
};

/**
 * Common non-MCA state code mistakes users paste from vehicle plates, postal addresses, or ISO lists.
 */
export const COMMON_WRONG_STATE_CODES: Record<string, { expected?: string; reason: string }> = {
  CG: {
    expected: 'CT',
    reason: 'Chhattisgarh uses CT in MCA CINs (CG is commonly used on vehicle plates and addresses, not in CINs).',
  },
  UK: {
    expected: 'UT',
    reason: 'Uttarakhand uses UT (or legacy UR) in MCA CINs, not UK.',
  },
  UA: {
    expected: 'UT',
    reason: 'Uttaranchal was renamed Uttarakhand; MCA CINs use UT (or legacy UR), not UA.',
  },
  ND: {
    expected: 'DL',
    reason: 'New Delhi / NCT of Delhi uses DL in MCA CINs, not ND.',
  },
  BH: {
    expected: 'BR',
    reason: 'Bihar uses BR in MCA CINs, not BH.',
  },
  KR: {
    expected: 'KA',
    reason: 'Karnataka uses KA in MCA CINs (Kerala is KL).',
  },
  PO: {
    expected: 'PY',
    reason: 'Puducherry (formerly Pondicherry) uses PY in MCA CINs.',
  },
  DH: {
    reason: 'MCA CINs retain DN (Dadra & Nagar Haveli) or DD (Daman & Diu) rather than DH — check which former UT applies.',
  },
};

/**
 * Official MCA company type / ownership codes found at positions 13–15 of a CIN.
 */
export const MCA_COMPANY_TYPES: Record<string, CompanyTypeInfo> = {
  PTC: {
    code: 'PTC',
    label: 'Private Limited Company',
    shortLabel: 'Private',
    description: 'Private company limited by shares; restricts share transfers and cannot invite the public to subscribe.',
    category: 'shares',
    listedNote:
      'Listed private companies are uncommon — this usually means the entity has listed debt securities (NCDs/bonds) rather than public equity.',
  },
  PLC: {
    code: 'PLC',
    label: 'Public Limited Company',
    shortLabel: 'Public',
    description: 'Public company limited by shares; eligible to raise capital from the public and list on stock exchanges.',
    category: 'shares',
  },
  OPC: {
    code: 'OPC',
    label: 'One Person Company',
    shortLabel: 'OPC',
    description: 'Private company with a single member/shareholder, introduced by the Companies Act, 2013.',
    category: 'shares',
    introducedYear: 2014,
    listedIsAnomaly: true,
    listedNote:
      'An OPC cannot be publicly listed on a stock exchange under the Companies Act, 2013. Please verify this CIN on MCA.',
  },
  GOI: {
    code: 'GOI',
    label: 'Government of India Company',
    shortLabel: 'Govt. (Central)',
    description: 'Central Public Sector Enterprise (CPSE) owned or majority-controlled by the Government of India.',
    category: 'government',
  },
  SGC: {
    code: 'SGC',
    label: 'State Government Company',
    shortLabel: 'Govt. (State)',
    description: 'Company owned or majority-controlled by a State Government in India.',
    category: 'government',
  },
  NPL: {
    code: 'NPL',
    label: 'Not-for-Profit Company (Section 8)',
    shortLabel: 'Section 8 / NPO',
    description: 'Licensed non-profit entity formed for charitable, educational, scientific, or social objects without distributing dividends.',
    category: 'nonprofit',
    listedNote: 'Section 8 companies rarely carry an L (Listed) prefix — double-check on MCA master data.',
  },
  FTC: {
    code: 'FTC',
    label: 'Subsidiary of a Foreign Company',
    shortLabel: 'Foreign Subsidiary',
    description: 'Indian private company incorporated as a subsidiary of a company registered outside India.',
    category: 'foreign',
    listedNote: 'A listed foreign subsidiary (L + FTC) is unusual — confirm whether it has listed debt securities.',
  },
  FLC: {
    code: 'FLC',
    label: 'Financial Lease Company (Public)',
    shortLabel: 'Financial Lease',
    description: 'Public limited company specifically classified for financial leasing operations.',
    category: 'leasing',
  },
  GAP: {
    code: 'GAP',
    label: 'General Association — Public',
    shortLabel: 'Guarantee (Public)',
    description: 'Public company limited by guarantee rather than share capital (often associations, clubs, or trade bodies).',
    category: 'guarantee',
  },
  GAT: {
    code: 'GAT',
    label: 'General Association — Private',
    shortLabel: 'Guarantee (Private)',
    description: 'Private company limited by guarantee rather than share capital.',
    category: 'guarantee',
    listedNote: 'Listed private guarantee companies (L + GAT) are very uncommon — verify on MCA.',
  },
  ULL: {
    code: 'ULL',
    label: 'Public Company — Unlimited Liability',
    shortLabel: 'Unlimited (Public)',
    description: 'Public company where members do not have a statutory limit on personal liability for company debts.',
    category: 'unlimited',
  },
  ULT: {
    code: 'ULT',
    label: 'Private Company — Unlimited Liability',
    shortLabel: 'Unlimited (Private)',
    description: 'Private company where members do not have a statutory limit on personal liability for company debts.',
    category: 'unlimited',
    listedNote: 'Listed private unlimited-liability companies (L + ULT) are uncommon — verify on MCA.',
  },
};

export const COMMON_WRONG_COMPANY_TYPES: Record<string, { expected: string; reason: string }> = {
  NFP: {
    expected: 'NPL',
    reason: 'MCA uses NPL (not NFP) for Section 8 / Not-for-Profit companies.',
  },
  NPO: {
    expected: 'NPL',
    reason: 'MCA uses NPL (not NPO) for Section 8 / Not-for-Profit companies.',
  },
  PVT: {
    expected: 'PTC',
    reason: 'MCA uses PTC (not PVT) for Private Limited Companies.',
  },
  PUB: {
    expected: 'PLC',
    reason: 'MCA uses PLC (not PUB) for Public Limited Companies.',
  },
  LLP: {
    expected: 'LLPIN format (AAA-1234)',
    reason: 'LLPs are not issued a 21-character CIN. They receive an LLPIN like AAA-1234.',
  },
  LLC: {
    expected: 'PTC',
    reason: 'India does not use LLC in CINs. Private limited companies use PTC.',
  },
  GOV: {
    expected: 'GOI',
    reason: 'MCA uses GOI for Central Government companies and SGC for State Government companies.',
  },
  SEC: {
    expected: 'NPL',
    reason: 'Section 8 companies use NPL in MCA CINs.',
  },
};

/**
 * High-confidence 2-digit NIC-2008 division labels (positions 2–3 of a CIN).
 * For pre-2009 incorporations, legacy NIC-2004 codes differ in several divisions
 * (notably 17 = Textiles vs Paper, 70 = Real estate vs Head offices, 85 = Health vs Education, 22 = Publishing vs Rubber).
 */
export const NIC_2008_DIVISIONS: Record<string, string> = {
  '01': 'Crop & animal production',
  '02': 'Forestry & logging',
  '03': 'Fishing & aquaculture',
  '05': 'Mining of coal & lignite',
  '06': 'Crude petroleum & natural gas extraction',
  '07': 'Mining of metal ores',
  '08': 'Other mining & quarrying',
  '09': 'Mining support services',
  '10': 'Food products manufacturing',
  '11': 'Beverages manufacturing',
  '12': 'Tobacco products manufacturing',
  '13': 'Textiles manufacturing',
  '14': 'Wearing apparel manufacturing',
  '15': 'Leather & related products',
  '16': 'Wood & cork products',
  '17': 'Paper & paper products',
  '18': 'Printing & reproduction of recorded media',
  '19': 'Coke & refined petroleum products',
  '20': 'Chemicals & chemical products',
  '21': 'Pharmaceuticals & botanical products',
  '22': 'Rubber & plastics products',
  '23': 'Other non-metallic mineral products',
  '24': 'Basic metals manufacturing',
  '25': 'Fabricated metal products',
  '26': 'Computer, electronic & optical products',
  '27': 'Electrical equipment manufacturing',
  '28': 'Machinery & equipment manufacturing',
  '29': 'Motor vehicles & trailers',
  '30': 'Other transport equipment',
  '31': 'Furniture manufacturing',
  '32': 'Other manufacturing',
  '33': 'Repair & installation of machinery',
  '35': 'Electricity, gas & steam supply',
  '36': 'Water collection, treatment & supply',
  '37': 'Sewerage',
  '38': 'Waste collection & recycling',
  '41': 'Construction of buildings',
  '42': 'Civil engineering',
  '43': 'Specialised construction activities',
  '45': 'Motor vehicle wholesale & retail trade',
  '46': 'Wholesale trade',
  '47': 'Retail trade',
  '49': 'Land transport & pipelines',
  '50': 'Water transport',
  '51': 'Air transport',
  '52': 'Warehousing & transport support',
  '53': 'Postal & courier activities',
  '55': 'Accommodation',
  '56': 'Food & beverage service activities',
  '58': 'Publishing activities',
  '59': 'Film, video & sound production',
  '60': 'Programming & broadcasting',
  '61': 'Telecommunications',
  '62': 'Computer programming & IT consultancy',
  '63': 'Information service activities',
  '64': 'Financial service activities',
  '65': 'Insurance & pension funding',
  '66': 'Auxiliary financial services',
  '68': 'Real estate activities',
  '69': 'Legal & accounting activities',
  '70': 'Head offices & management consultancy',
  '71': 'Architecture & engineering activities',
  '72': 'Scientific research & development',
  '73': 'Advertising & market research',
  '74': 'Other professional & technical activities',
  '75': 'Veterinary activities',
  '77': 'Rental & leasing activities',
  '78': 'Employment activities',
  '79': 'Travel agency & tour operators',
  '80': 'Security & investigation activities',
  '81': 'Services to buildings & landscape',
  '82': 'Office admin & business support',
  '84': 'Public administration & defence',
  '85': 'Education',
  '86': 'Human health activities',
  '87': 'Residential care activities',
  '88': 'Social work activities',
  '90': 'Creative, arts & entertainment',
  '91': 'Libraries, archives & museums',
  '92': 'Gambling & betting activities',
  '93': 'Sports, amusement & recreation',
  '94': 'Activities of membership organisations',
  '95': 'Repair of computers & household goods',
  '96': 'Other personal service activities',
  '97': 'Households as employers of domestic personnel',
  '98': 'Undifferentiated household goods & services',
  '99': 'Extraterritorial organisations & bodies',
};

/**
 * Notable NIC-2004 (legacy) 2-digit divisions commonly seen in pre-2009 Indian CINs,
 * preventing misleading NIC-2008 labels on iconic historical companies.
 */
export const NIC_2004_DIVISIONS: Record<string, string> = {
  '01': 'Agriculture & hunting',
  '02': 'Forestry & logging',
  '05': 'Fishing & hatcheries',
  '10': 'Mining of coal & lignite',
  '11': 'Extraction of crude petroleum & gas',
  '13': 'Mining of metal ores',
  '14': 'Other mining & quarrying',
  '15': 'Food products & beverages',
  '16': 'Tobacco products',
  '17': 'Manufacture of textiles',
  '18': 'Wearing apparel & fur',
  '19': 'Tanning & leather products',
  '20': 'Wood & cork products',
  '21': 'Paper & paper products',
  '22': 'Publishing, printing & media',
  '23': 'Coke, refined petroleum & nuclear fuel',
  '24': 'Chemicals & chemical products',
  '25': 'Rubber & plastics products',
  '26': 'Other non-metallic mineral products',
  '27': 'Basic metals manufacturing',
  '28': 'Fabricated metal products',
  '29': 'Machinery & equipment',
  '30': 'Office, accounting & computing machinery',
  '31': 'Electrical machinery & apparatus',
  '32': 'Radio, TV & communication equipment',
  '33': 'Medical, precision & optical instruments',
  '34': 'Motor vehicles & trailers',
  '35': 'Other transport equipment',
  '36': 'Furniture & manufacturing n.e.c.',
  '40': 'Electricity, gas & hot water supply',
  '41': 'Collection, purification & distribution of water',
  '45': 'Construction',
  '50': 'Sale & maintenance of motor vehicles',
  '51': 'Wholesale trade & commission trade',
  '52': 'Retail trade & repair of household goods',
  '55': 'Hotels & restaurants',
  '60': 'Land transport & pipelines',
  '61': 'Water transport',
  '62': 'Air transport',
  '63': 'Supporting & auxiliary transport activities',
  '64': 'Post & telecommunications',
  '65': 'Financial intermediation',
  '66': 'Insurance & pension funding',
  '67': 'Activities auxiliary to financial intermediation',
  '70': 'Real estate activities',
  '71': 'Renting of machinery & equipment',
  '72': 'Computer & related activities',
  '73': 'Research & development',
  '74': 'Other business activities',
  '75': 'Public administration & defence (legacy code)',
  '80': 'Education',
  '85': 'Health & social work (legacy code)',
  '90': 'Sewage & refuse disposal',
  '91': 'Activities of membership organisations',
  '92': 'Recreational, cultural & sporting activities',
  '93': 'Other service activities',
  '95': 'Activities of private households (legacy code)',
  '99': 'Extraterritorial organisations & bodies',
};

export const CIN_SEGMENT_META = [
  { key: 'listing', label: 'Listing', positions: '1', example: 'L', rule: 'L (Listed) or U (Unlisted)' },
  { key: 'industry', label: 'NIC Code', positions: '2–6', example: '17110', rule: '5-digit industry code' },
  { key: 'state', label: 'State / ROC', positions: '7–8', example: 'MH', rule: '2-letter MCA state code' },
  { key: 'year', label: 'Year', positions: '9–12', example: '1973', rule: '4-digit incorporation year' },
  { key: 'companyType', label: 'Type', positions: '13–15', example: 'PLC', rule: '3-letter company class' },
  { key: 'serial', label: 'Serial No.', positions: '16–21', example: '019786', rule: '6-digit ROC serial' },
] as const;

export const FIRST_COMPANIES_ACT_YEAR = 1850;
