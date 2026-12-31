// Vercel Serverless Function proxy for FileSure's official Company Master Data API.
// Keeps FILESURE_API_KEY strictly server-side (never exposed to browser JS).
// Without FILESURE_API_KEY set, responds with `{ configured: false }` so the UI
// stays honest and falls back cleanly to offline format validation.

const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

interface MinimalReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface MinimalRes {
  status: (code: number) => MinimalRes;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
}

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

function readString(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return null;
}

function normalizeRecord(cin: string, payload: unknown): LiveCompanyRecord {
  const root =
    payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const data =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root.company && typeof root.company === 'object'
        ? (root.company as Record<string, unknown>)
        : root;

  return {
    cin,
    name: readString(data, ['company_name', 'companyName', 'name', 'legal_name']),
    status: readString(data, ['company_status', 'companyStatus', 'status']),
    incorporationDate: readString(data, [
      'date_of_incorporation',
      'dateOfIncorporation',
      'incorporation_date',
      'incorporationDate',
    ]),
    roc: readString(data, ['roc', 'roc_code', 'registrar_of_companies']),
    category: readString(data, ['company_category', 'category', 'company_class']),
    registeredAddress: readString(data, [
      'registered_address',
      'registeredAddress',
      'address',
    ]),
    authorizedCapital: readString(data, ['authorized_capital', 'authorizedCapital']),
    paidUpCapital: readString(data, ['paid_up_capital', 'paidUpCapital']),
  };
}

export default async function handler(req: MinimalReq, res: MinimalRes) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawCin = req.query?.cin;
  const cin = (Array.isArray(rawCin) ? rawCin[0] : rawCin ?? '').trim().toUpperCase();

  // Strict allowlist regex prevents path traversal / SSRF to upstream API.
  if (!CIN_REGEX.test(cin)) {
    return res.status(400).json({ error: 'Invalid 21-character CIN format.' });
  }

  const apiKey = process.env.FILESURE_API_KEY?.trim();
  if (!apiKey) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({
      configured: false,
      message: 'Live lookup is not configured on this deployment (set FILESURE_API_KEY on the server).',
    });
  }

  const baseUrl = (process.env.FILESURE_API_BASE_URL ?? 'https://api.filesure.in').replace(/\/+$/, '');
  const upstreamUrl = `${baseUrl}/v1/companies/${encodeURIComponent(cin)}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (upstream.status === 404) {
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
      return res.status(404).json({
        configured: true,
        found: false,
        message: 'No matching company record was found on FileSure for this CIN.',
      });
    }

    if (!upstream.ok) {
      return res.status(upstream.status === 429 ? 429 : 502).json({
        configured: true,
        error:
          upstream.status === 429
            ? 'Rate limit reached on upstream API. Try again shortly.'
            : `Upstream lookup failed (HTTP ${upstream.status}).`,
      });
    }

    const json: unknown = await upstream.json();
    const record = normalizeRecord(cin, json);

    // Edge-cache valid master data responses to avoid redundant upstream API spend.
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({
      configured: true,
      found: true,
      record,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    return res.status(isTimeout ? 504 : 502).json({
      configured: true,
      error: isTimeout
        ? 'Live lookup timed out after 8 seconds.'
        : 'Could not reach the FileSure API right now.',
    });
  }
}
