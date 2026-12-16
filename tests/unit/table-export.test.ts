import { describe, expect, it } from 'vitest';
import { buildCsvString, escapeCsvCell } from '../../src/components/data-table/export.js';

describe('RFC 4180 CSV export engine', () => {
  it('escapes quotes, commas, newlines, nulls, and objects per RFC 4180', () => {
    expect(escapeCsvCell('plain')).toBe('plain');
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
    expect(escapeCsvCell({ ok: true })).toBe('"{""ok"":true}"');
  });

  it('builds a valid CRLF CSV document with headers and rows', () => {
    interface Row {
      id: string;
      name: string;
      latency: number;
    }
    const cols = [
      { id: 'id', header: 'ID', getValue: (r: Row) => r.id },
      { id: 'name', header: 'Service, Name', getValue: (r: Row) => r.name },
      { id: 'latency', header: 'Latency (ms)', getValue: (r: Row) => r.latency },
    ];
    const rows: Row[] = [
      { id: 'svc-1', name: 'api "core"', latency: 12.4 },
      { id: 'svc-2', name: 'ingest,east', latency: 48.1 },
    ];

    const csv = buildCsvString(cols, rows);
    expect(csv).toBe(
      'ID,"Service, Name",Latency (ms)\r\nsvc-1,"api ""core""",12.4\r\nsvc-2,"ingest,east",48.1',
    );
  });
});
