import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchLiveCompany } from '../liveLookup';

describe('fetchLiveCompany', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects malformed CIN without making a network request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await fetchLiveCompany('INVALID');
    expect(result.state).toBe('error');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns unconfigured cleanly on static hosts serving HTML 404', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<!doctype html>', {
        status: 404,
        headers: { 'content-type': 'text/html' },
      }),
    );
    const result = await fetchLiveCompany('L17110MH1973PLC019786');
    expect(result.state).toBe('unconfigured');
  });

  it('returns unconfigured when proxy reports missing FILESURE_API_KEY', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ configured: false, message: 'No key set.' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    const result = await fetchLiveCompany('L17110MH1973PLC019786');
    expect(result).toEqual({ state: 'unconfigured', message: 'No key set.' });
  });

  it('normalizes a live company record cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          configured: true,
          found: true,
          record: {
            name: 'Reliance Industries Limited',
            status: 'Active',
            incorporationDate: '1973-05-08',
            registeredAddress: 'Mumbai, Maharashtra',
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    const result = await fetchLiveCompany('L17110MH1973PLC019786');
    expect(result.state).toBe('found');
    if (result.state === 'found') {
      expect(result.record.name).toBe('Reliance Industries Limited');
      expect(result.record.status).toBe('Active');
    }
  });
});
