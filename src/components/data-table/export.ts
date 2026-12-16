export interface ExportColumn<TData> {
  id: string;
  header: string;
  getValue: (row: TData) => unknown;
}

/**
 * Escapes a single cell according to RFC 4180 CSV rules.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str: string;
  if (value instanceof Date) {
    str = value.toISOString();
  } else if (typeof value === 'object') {
    str = JSON.stringify(value);
  } else {
    str = String(value);
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds an RFC 4180 compliant CSV string (CRLF line endings) from columns and rows.
 */
export function buildCsvString<TData>(
  columns: readonly ExportColumn<TData>[],
  rows: readonly TData[],
): string {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(c.getValue(row))).join(','),
  );
  return [headerLine, ...dataLines].join('\r\n');
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  queueMicrotask(() => {
    link.remove();
    URL.revokeObjectURL(url);
  });
}

/**
 * Exports rows to a downloadable UTF-8 CSV file (0 KB extra dependency).
 */
export function downloadCsv<TData>(
  columns: readonly ExportColumn<TData>[],
  rows: readonly TData[],
  filename = 'export.csv',
): string {
  const csv = buildCsvString(columns, rows);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, filename);
  return csv;
}

type WriteXlsxCell = {
  value: string | number | boolean | Date | null;
  type?: StringConstructor | NumberConstructor | BooleanConstructor | DateConstructor;
  fontWeight?: 'bold';
};

function toExcelCell(value: unknown): WriteXlsxCell {
  if (value === null || value === undefined) {
    return { value: '', type: String };
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { value, type: Number };
  }
  if (typeof value === 'boolean') {
    return { value, type: Boolean };
  }
  if (value instanceof Date) {
    return { value, type: Date };
  }
  if (typeof value === 'object') {
    return { value: JSON.stringify(value), type: String };
  }
  return { value: String(value), type: String };
}

/**
 * Lazily imports `write-excel-file` only when invoked and downloads a real `.xlsx` workbook.
 */
export async function downloadExcel<TData>(
  columns: readonly ExportColumn<TData>[],
  rows: readonly TData[],
  filename = 'export.xlsx',
): Promise<void> {
  const mod = await import('write-excel-file/browser');
  const writeXlsxFile = mod.default;

  const headerRow: WriteXlsxCell[] = columns.map((c) => ({
    value: c.header,
    type: String,
    fontWeight: 'bold',
  }));

  const dataRows: WriteXlsxCell[][] = rows.map((row) =>
    columns.map((c) => toExcelCell(c.getValue(row))),
  );

  await writeXlsxFile([headerRow, ...dataRows] as never).toFile(filename);
}
