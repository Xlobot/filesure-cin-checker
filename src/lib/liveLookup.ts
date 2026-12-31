export interface LiveCompanyRecord {
  cin: string;
  name: string | null;
  status: string | null;
  incorporationDate: string | null;
  roc: string | null;
  category: string | null;
  registeredAddress: string | null;
  authorizedCapital: string | null;
  paidUpCapital: string | null;
}

export type LiveLookupResult =
  | { state: 'found'; record: LiveCompanyRecord }
  | { state: 'not_found'; message: string }
  | { state: 'unconfigured'; message: string }
  | { state: 'error'; message: string };

const CIN_STRICT_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

function cleanRecord(cin: string, raw: unknown): LiveCompanyRecord {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const str = (key: string): string | null =>
    typeof obj[key] === 'string' && obj[key].trim().length > 0 ? obj[key].trim() : null;
  return {
    cin,
    name: str('name'),
    status: str('status'),
    incorporationDate: str('incorporationDate'),
    roc: str('roc'),
    category: str('category'),
    registeredAddress: str('registeredAddress'),
    authorizedCapital: str('authorizedCapital'),
    paidUpCapital: str('paidUpCapital'),
  };
}

/**
 * Fetch live company master data through our same-origin `/api/company` proxy.
 * Never calls third-party APIs or exposes API keys in the browser.
 * Gracefully handles static hosts (e.g., GitHub Pages) where `/api/company` is absent.
 */
export async function fetchLiveCompany(cin: string): Promise<LiveLookupResult> {
  const normalized = cin.trim().toUpperCase();
  if (!CIN_STRICT_REGEX.test(normalized)) {
    return { state: 'error', message: 'Live lookup requires a valid 21-character CIN.' };
  }

  try {
    const res = await fetch(`/api/company?cin=${encodeURIComponent(normalized)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(9000),
    });

    // Static hosts without serverless functions (e.g. GitHub Pages / vite preview) return HTML or 404.
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return {
        state: 'unconfigured',
        message: 'Live lookup is unavailable on this static preview. Deploy on Vercel with FILESURE_API_KEY, or verify directly below.',
      };
    }

    const body = (await res.json()) as Record<string, unknown>;

    if (body.configured === false) {
      return {
        state: 'unconfigured',
        message:
          typeof body.message === 'string'
            ? body.message
            : 'Live API key is not set on this deployment.',
      };
    }

    if (res.status === 404 || body.found === false) {
      return {
        state: 'not_found',
        message:
          typeof body.message === 'string'
            ? body.message
            : 'No company record found for this CIN.',
      };
    }

    if (!res.ok || !body.record) {
      return {
        state: 'error',
        message:
          typeof body.error === 'string' ? body.error : `Lookup failed (HTTP ${res.status}).`,
      };
    }

    return { state: 'found', record: cleanRecord(normalized, body.record) };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return {
      state: 'error',
      message: isTimeout
        ? 'Live lookup timed out. Please try again.'
        : 'Live lookup proxy is unreachable on this host.',
    };
  }
}

export function getExternalVerifyLinks() {
  return {
    filesure: 'https://filesure.in',
    mca: 'https://www.mca.gov.in/',
  };
}
