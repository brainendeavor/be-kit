import type { SVGTemplateResult, TemplateResult } from 'lit';
import type {
  ColumnFiltersState,
  PaginationState,
  SortingState,
} from '@tanstack/table-core';

export type BeCellValue =
  | string
  | number
  | boolean
  | Node
  | TemplateResult
  | SVGTemplateResult
  | null
  | undefined;

export type BeTableTone = 'neutral' | 'info' | 'success' | 'warn' | 'danger';
export type BeTableGridlines = 'both' | 'horizontal' | 'none';

export interface BeColumnStats {
  min: number;
  max: number;
  sum: number;
  count: number;
}

export interface BeCellContext<TData> {
  row: TData;
  rowId: string;
  rowIndex: number;
  columnId: string;
  value: unknown;
  /** Lazily computed numeric statistics for this column across current rows (useful for relative bars/timings). */
  columnStats?: BeColumnStats;
}

export interface BeHeaderContext<TData> {
  column: BeTableColumn<TData>;
  sorting: SortingState;
  sortDirection: 'asc' | 'desc' | false;
  isStale: boolean;
}

export interface BeTableColumn<TData = Record<string, unknown>> {
  /** Unique column identifier. */
  id: string;
  /** Column header display label. */
  header: string;
  /** Optional custom header cell renderer (supports icons, badges, or composite sort controls). */
  headerCell?: (ctx: BeHeaderContext<TData>) => BeCellValue;
  /** Property key on row object (optional if `accessorFn` is provided). */
  accessorKey?: keyof TData & string;
  /** Custom value extractor. */
  accessorFn?: (row: TData) => unknown;
  /** Custom cell renderer supporting strings, DOM/SVG nodes, Lit `html`/`svg` templates, or `<be-sparkline>`/`<be-data-bar>`. */
  cell?: (ctx: BeCellContext<TData>) => BeCellValue;
  /** Enable sorting on this column (defaults to `true`). */
  sortable?: boolean;
  /** Enable per-column filter input. */
  filterable?: boolean;
  /** Filter control type (`'text'` or `'select'`). */
  filterType?: 'text' | 'select';
  /** Select filter options when `filterType === 'select'`. */
  filterOptions?: string[];
  /** Initial column width in pixels (defaults to `160`). */
  width?: number;
  /**
   * Optional flex-grow weight so primary columns (e.g. SQL query, operation, path)
   * expand to fill remaining horizontal viewport width while respecting `minWidth`
   * and user drag-resizing.
   */
  grow?: number;
  /** Alias for `grow` (flex-grow weight for expanding columns). */
  flex?: number;
  /** Minimum resize width in pixels (defaults to `72`). */
  minWidth?: number;
  /** Maximum resize width in pixels (defaults to `640`). */
  maxWidth?: number;
  /** Allow drag-to-resize on this column (defaults to `true`). */
  resizable?: boolean;
  /** Sticky horizontal pin position (`'left' | 'right' | false`). */
  pin?: 'left' | 'right' | false;
  /** Text alignment (`'left' | 'center' | 'right'`). */
  align?: 'left' | 'center' | 'right';
  /** Applies `font-variant-numeric: tabular-nums` and defaults alignment to `'right'`. */
  numeric?: boolean;
  /** Applies `--be-font-mono` monospace font family. */
  mono?: boolean;
  /** Initially hidden in column visibility state. */
  hidden?: boolean;
  /** Optional semantic tone callback for data-conditional cell highlighting. */
  cellTone?: (ctx: BeCellContext<TData>) => BeTableTone | undefined;
}

export type BeExportScope = 'filtered' | 'page' | 'selected';

export interface BeTableStateChangeDetail {
  sorting: SortingState;
  columnFilters: ColumnFiltersState;
  globalFilter: string;
  pagination: PaginationState;
}

export interface BeRowClickDetail<TData = Record<string, unknown>> {
  row: TData;
  rowId: string;
  rowIndex: number;
}

export interface BeSelectionChangeDetail {
  selectedIds: string[];
}

export interface BeExpandChangeDetail {
  expandedIds: string[];
  rowId: string;
  expanded: boolean;
}

export interface BeSortStaleChangeDetail {
  count: number;
  rowIds: string[];
}

export interface BeSortAppliedDetail {
  sorting: SortingState;
  updatedCount: number;
}

export interface BeRowReorderDetail<TData = Record<string, unknown>> {
  fromIndex: number;
  toIndex: number;
  rowId: string;
  row: TData;
  orderedIds: string[];
}
