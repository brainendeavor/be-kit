import { describe, expect, it } from 'vitest';
import { evaluateJqLite } from '../../src/components/json-viewer/jq-lite.js';

const SAMPLE = {
  traceId: 'tr_01',
  service: 'spectra-pg',
  healthy: true,
  tags: ['prod', 'us-east', 'prod'],
  spans: [
    { id: 'sp-1', name: 'http.request', ms: 42, status: 'ok' },
    { id: 'sp-2', name: 'auth.verify', ms: 6, status: 'ok' },
    { id: 'sp-3', name: 'pg.query', ms: 128, status: 'error' },
  ],
  'kebab-key': 99,
};

describe('evaluateJqLite()', () => {
  it('supports identity, field navigation, bracket keys, and optional operator', () => {
    expect(evaluateJqLite(SAMPLE, '.')).toEqual({ ok: true, results: [SAMPLE] });
    expect(evaluateJqLite(SAMPLE, '.service')).toEqual({ ok: true, results: ['spectra-pg'] });
    expect(evaluateJqLite(SAMPLE, '.["kebab-key"]')).toEqual({ ok: true, results: [99] });
    expect(evaluateJqLite(SAMPLE, '.missing')).toEqual({ ok: true, results: [null] });
    expect(evaluateJqLite(42, '.foo?')).toEqual({ ok: true, results: [] });
  });

  it('supports array indexing, negative indexing, slicing, and iteration', () => {
    expect(evaluateJqLite(SAMPLE, '.spans[0].id')).toEqual({ ok: true, results: ['sp-1'] });
    expect(evaluateJqLite(SAMPLE, '.spans[-1].id')).toEqual({ ok: true, results: ['sp-3'] });
    expect(evaluateJqLite(SAMPLE, '.spans[0:2] | length')).toEqual({ ok: true, results: [2] });
    expect(evaluateJqLite(SAMPLE, '.spans[] | .id')).toEqual({
      ok: true,
      results: ['sp-1', 'sp-2', 'sp-3'],
    });
  });

  it('supports select() with comparisons, boolean ops, contains, startswith, and test', () => {
    expect(evaluateJqLite(SAMPLE, '.spans[] | select(.ms > 30) | .id')).toEqual({
      ok: true,
      results: ['sp-1', 'sp-3'],
    });
    expect(
      evaluateJqLite(SAMPLE, '.spans[] | select(.status == "ok" and .ms < 10) | .name'),
    ).toEqual({
      ok: true,
      results: ['auth.verify'],
    });
    expect(evaluateJqLite(SAMPLE, '.spans[] | select(.name | startswith("pg.")) | .id')).toEqual({
      ok: true,
      results: ['sp-3'],
    });
    expect(evaluateJqLite(SAMPLE, '.spans[] | select(.name | test("query$")) | .id')).toEqual({
      ok: true,
      results: ['sp-3'],
    });
  });

  it('supports builtins (keys, length, type, map, sort_by, unique, add) and construction', () => {
    expect(evaluateJqLite(SAMPLE, '.tags | unique')).toEqual({
      ok: true,
      results: [['prod', 'us-east']],
    });
    expect(evaluateJqLite(SAMPLE, '.spans | map(.ms) | add')).toEqual({
      ok: true,
      results: [176],
    });
    expect(evaluateJqLite(SAMPLE, '.spans | sort_by(.ms) | first | .id')).toEqual({
      ok: true,
      results: ['sp-2'],
    });
    expect(evaluateJqLite(SAMPLE, '[ .spans[] | { id: .id, slow: (.ms > 50) } ]')).toEqual({
      ok: true,
      results: [
        [
          { id: 'sp-1', slow: false },
          { id: 'sp-2', slow: false },
          { id: 'sp-3', slow: true },
        ],
      ],
    });
    expect(evaluateJqLite(SAMPLE, '. | has("traceId")')).toEqual({ ok: true, results: [true] });
    expect(evaluateJqLite(SAMPLE, '.spans | type')).toEqual({ ok: true, results: ['array'] });
  });

  it('returns structured errors for invalid syntax or unknown functions', () => {
    const syntaxErr = evaluateJqLite(SAMPLE, '.spans[');
    expect(syntaxErr.ok).toBe(false);
    const fnErr = evaluateJqLite(SAMPLE, 'bogus_fn');
    expect(fnErr.ok).toBe(false);
  });
});
