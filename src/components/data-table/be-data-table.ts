import { LitElement, css, html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import {
  constructTable,
  createExpandedRowModel,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  sortFns,
  stockFeatures,
  tableFeatures,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type ExpandedState,
  type PaginationState,
  type Row,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type Table,
} from '@tanstack/table-core';
import { storeReactivityBindings } from '@tanstack/table-core/store-reactivity-bindings';
import { emitCancelableEvent, emitEvent } from '../../internal/events.js';
import { getChromeIconSvgString } from '../../internal/icons-chrome.js';
import { announce } from '../../internal/live-announcer.js';
import { beBaseStyles } from '../../styles/reset.js';
import { downloadCsv, downloadExcel, type ExportColumn } from './export.js';
import type {
  BeCellValue,
  BeColumnStats,
  BeExpandChangeDetail,
  BeExportScope,
  BeRowClickDetail,
  BeRowReorderDetail,
  BeSelectionChangeDetail,
  BeSortAppliedDetail,
  BeSortStaleChangeDetail,
  BeTableColumn,
  BeTableGridlines,
  BeTableStateChangeDetail,
  BeTableTone,
} from './types.js';
import { VirtualizerController } from './virtual-controller.js';

const SELECT_COL_WIDTH = 42;
const EXPAND_COL_WIDTH = 36;
const REORDER_COL_WIDTH = 34;

const TABLE_FEATURES = tableFeatures({
  ...stockFeatures,
  filterFns,
  sortFns,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  expandedRowModel: createExpandedRowModel(),
  coreReactivityFeature: storeReactivityBindings(),
});
type BeTableFeatures = typeof TABLE_FEATURES;

/**
 * `<be-data-table>` is a high-performance, accessible ARIA `role="grid"` data
 * table powered by `@tanstack/table-core` + `@tanstack/virtual-core`.
 *
 * Supports 100k+ virtualized rows, sticky left/right column pinning, drag-to-resize
 * columns, column visibility menu, multi-column sorting, global + per-column
 * filtering with active filter chips, expandable sub-rows, live streaming stability,
 * client & server-side modes, row selection with bulk actions, and CSV / lazy `.xlsx` export.
 *
 * @slot toolbar-start - Custom controls appended to the left side of the toolbar.
 * @slot toolbar-end - Custom controls prepended to the right side of the toolbar.
 * @slot sort-stale - Custom control rendered when deferred sort updates are pending.
 * @slot bulk-actions - Contextual actions rendered when one or more rows are selected.
 * @slot loading - Custom loading state overlay.
 * @slot empty - Custom empty state when no rows match.
 * @slot error - Custom error state when `error` is set.
 *
 * @fires {CustomEvent<BeRowClickDetail<TData>>} be-row-click - Emitted when a row is clicked (`{ row, rowId, rowIndex }`).
 * @fires {CustomEvent<BeSelectionChangeDetail>} be-selection-change - Emitted when row selection changes (`{ selectedIds }`).
 * @fires {CustomEvent<BeExpandChangeDetail>} be-expand-change - Cancelable event emitted when a row expands/collapses.
 * @fires {CustomEvent<BeTableStateChangeDetail>} be-table-state-change - Emitted when sorting, filters, search, or pagination changes.
 * @fires {CustomEvent<BeSortStaleChangeDetail>} be-sort-stale-change - Emitted when deferred-sort pending rows change (`{ count, rowIds }`).
 * @fires {CustomEvent<BeSortAppliedDetail>} be-sort-applied - Emitted when deferred sort updates are committed via `applySort()`.
 * @fires {CustomEvent<BeRowReorderDetail<TData>>} be-row-reorder - Cancelable event emitted when a row is reordered via drag-and-drop or keyboard.
 *
 * @csspart toolbar - Top search, column visibility, and export toolbar.
 * @csspart viewport - Scrollable ARIA `role="grid"` viewport container.
 * @csspart header - Sticky table header group (`.thead`).
 * @csspart row - Virtualized body row element.
 * @csspart cell - Individual grid cell element.
 *
 * @cssprop --be-table-height - Scrollable viewport height of the virtualized table body when `fill` is not set (default `26rem`).
 */
export class BeDataTable<TData extends RowData = Record<string, unknown>> extends LitElement {
  static override styles = [
    beBaseStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        min-width: 0;
        max-width: 100%;
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-subtle);
        border-radius: var(--be-radius-subtle, 0.5rem);
        overflow: hidden;
        color: var(--be-text-primary);
        --_row-h: var(--be-table-row-height, 2.5rem);
      }

      :host([fill]) {
        flex: 1 1 auto;
        min-height: 0;
        height: 100%;
      }

      :host([compact]) {
        --_row-h: 2rem;
      }

      :host([gridlines='horizontal']) .th,
      :host([gridlines='horizontal']) .td,
      :host([gridlines='horizontal']) .filter-cell,
      :host([gridlines='none']) .th,
      :host([gridlines='none']) .td,
      :host([gridlines='none']) .filter-cell {
        border-right-color: transparent;
      }

      :host([gridlines='none']) .body-row {
        border-bottom-color: transparent;
      }

      .toolbar {
        flex-shrink: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-3, 0.75rem) var(--be-space-4, 1rem);
        border-bottom: 1px solid var(--be-border-subtle);
        background: var(--be-surface-raised);
      }

      .toolbar-left,
      .toolbar-right {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
      }

      .search-box {
        display: inline-flex;
        align-items: center;
        flex: 1 1 11rem;
        min-width: 0;
        max-width: 100%;
        gap: var(--be-space-2, 0.5rem);
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0 var(--be-space-2, 0.5rem);
        background: var(--be-surface-bg);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        color: var(--be-text-muted);
      }

      .search-box input {
        border: 0;
        background: transparent;
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        width: 100%;
        min-width: 0;
        outline: none;
      }

      .tb-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0 var(--be-space-2, 0.5rem);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 500;
        cursor: pointer;
      }

      .tb-btn:hover:not(:disabled) {
        background: var(--be-surface-hover);
      }

      .tb-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .col-menu-wrap {
        position: relative;
      }

      .col-menu {
        position: absolute;
        top: calc(100% + 0.25rem);
        right: 0;
        z-index: var(--be-z-dropdown, 100);
        min-width: 12rem;
        padding: var(--be-space-2, 0.5rem);
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        box-shadow: var(--be-shadow-md);
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
      }

      .col-menu label {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: var(--be-text-xs, 0.75rem);
        cursor: pointer;
      }

      .bulk-bar {
        flex-shrink: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-4, 1rem);
        background: var(--be-accent-subtle);
        color: var(--be-accent-text);
        border-bottom: 1px solid var(--be-border-subtle);
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
      }

      .chips-bar {
        flex-shrink: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-4, 1rem);
        border-bottom: 1px solid var(--be-border-subtle);
        background: var(--be-surface-sunken);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        padding: 0.125rem 0.5rem;
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-surface-raised);
        border: 1px solid var(--be-border-strong);
        color: var(--be-text-primary);
      }

      .chip button {
        border: 0;
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
        padding: 0;
        display: inline-flex;
      }

      .viewport {
        position: relative;
        overflow: auto;
        height: var(--be-table-height, 26rem);
        width: 100%;
        background: var(--be-surface-bg);
      }

      :host([fill]) .viewport {
        flex: 1 1 auto;
        min-height: 0;
        height: auto;
      }

      .grid-inner {
        position: relative;
        min-width: 100%;
      }

      .thead {
        position: sticky;
        top: 0;
        z-index: 4;
        background: var(--be-surface-sunken);
        border-bottom: 1px solid var(--be-border-strong);
      }

      .tr {
        display: flex;
        align-items: stretch;
        width: 100%;
      }

      .th,
      .td {
        position: relative;
        display: flex;
        align-items: center;
        padding: 0 var(--be-space-3, 0.75rem);
        font-size: var(--be-text-xs, 0.75rem);
        flex-shrink: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        border-right: 1px solid var(--be-border-subtle);
      }

      .th {
        min-height: 2.25rem;
        font-weight: 600;
        color: var(--be-text-secondary);
        background: var(--be-surface-sunken);
        user-select: none;
      }

      .th-content {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        flex: 1;
        min-width: 0;
      }

      .sort-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        max-width: 100%;
        border: 0;
        padding: 0.125rem 0;
        background: transparent;
        color: inherit;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }

      .sort-btn:hover {
        color: var(--be-text-primary);
      }

      .filter-row {
        display: flex;
        width: 100%;
        background: var(--be-surface-raised);
        border-top: 1px solid var(--be-border-subtle);
      }

      .filter-cell {
        display: flex;
        align-items: center;
        padding: 0.25rem var(--be-space-2, 0.5rem);
        flex-shrink: 0;
        border-right: 1px solid var(--be-border-subtle);
        background: var(--be-surface-raised);
      }

      .filter-cell input,
      .filter-cell select {
        width: 100%;
        min-height: 1.5rem;
        padding: 0 0.375rem;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
      }

      .resizer {
        position: absolute;
        top: 0;
        right: 0;
        width: 6px;
        height: 100%;
        cursor: col-resize;
        touch-action: none;
      }

      .resizer:hover,
      .resizer[data-resizing='true'] {
        background: var(--be-accent-primary);
      }

      .pinned-left {
        position: sticky;
        z-index: 3;
        box-shadow: 2px 0 4px -2px oklch(10% 0.01 255 / 0.16);
      }

      .pinned-right {
        position: sticky;
        z-index: 3;
        box-shadow: -2px 0 4px -2px oklch(10% 0.01 255 / 0.16);
      }

      .thead .pinned-left,
      .thead .pinned-right {
        z-index: 5;
      }

      .tbody {
        position: relative;
        width: 100%;
      }

      .vrow-wrap {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
      }

      .body-row {
        min-height: var(--_row-h);
        border-bottom: 1px solid var(--be-border-subtle);
        background: var(--be-surface-bg);
        cursor: pointer;
        transition: background-color 120ms ease, box-shadow 120ms ease;
      }

      .body-row:hover {
        background: var(--be-surface-hover);
      }

      .body-row:hover .td {
        background: var(--be-surface-hover);
      }

      :host([striped]) .body-row[data-odd='true']:not([data-active='true']):not([data-tone]),
      :host([striped]) .body-row[data-odd='true']:not([data-active='true']):not([data-tone]) .td:not([data-tone]) {
        background: var(--be-surface-sunken);
      }

      :host([striped]) .body-row[data-odd='true']:not([data-active='true']):hover,
      :host([striped]) .body-row[data-odd='true']:not([data-active='true']):hover .td:not([data-tone]) {
        background: var(--be-surface-hover);
      }

      .body-row[data-tone='info']:not([data-active='true']),
      .body-row[data-tone='info']:not([data-active='true']) .td:not([data-tone]) {
        background: var(--be-status-info-bg);
      }
      .body-row[data-tone='success']:not([data-active='true']),
      .body-row[data-tone='success']:not([data-active='true']) .td:not([data-tone]) {
        background: var(--be-status-success-bg);
      }
      .body-row[data-tone='warn']:not([data-active='true']),
      .body-row[data-tone='warn']:not([data-active='true']) .td:not([data-tone]) {
        background: var(--be-status-warn-bg);
      }
      .body-row[data-tone='danger']:not([data-active='true']),
      .body-row[data-tone='danger']:not([data-active='true']) .td:not([data-tone]) {
        background: var(--be-status-danger-bg);
      }
      .body-row[data-tone='neutral']:not([data-active='true']),
      .body-row[data-tone='neutral']:not([data-active='true']) .td:not([data-tone]) {
        background: var(--be-status-neutral-bg);
      }

      .body-row[data-active='true'] {
        background: var(--be-accent-subtle);
        box-shadow: inset 3px 0 0 var(--be-accent-primary);
      }

      .body-row[data-active='true'] .td {
        background: var(--be-accent-subtle);
      }

      .body-row[data-active='true'] > .td:first-child {
        box-shadow: inset 3px 0 0 var(--be-accent-primary);
      }

      .body-row[data-active='true'] > .td.pinned-left:first-child {
        box-shadow:
          inset 3px 0 0 var(--be-accent-primary),
          2px 0 4px -2px oklch(10% 0.01 255 / 0.16);
      }

      .td {
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        font-size: var(--be-text-sm, 0.875rem);
        gap: var(--be-space-2, 0.5rem);
        min-width: 0;
        transition: background-color 120ms ease;
      }

      .td > svg {
        flex-shrink: 0;
      }

      .sort-stale-dot {
        display: inline-block;
        width: 0.4375rem;
        height: 0.4375rem;
        border-radius: 9999px;
        background: var(--be-status-warn);
        flex-shrink: 0;
      }

      .sort-stale-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0 var(--be-space-2, 0.5rem);
        border: 1px solid var(--be-status-warn);
        border-radius: var(--be-radius-full, 9999px);
        background: var(--be-status-warn-bg);
        color: var(--be-status-warn);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
        font-weight: 600;
        cursor: pointer;
      }

      .sort-stale-btn:hover {
        filter: brightness(1.06);
      }

      .body-row[data-sort-stale='true'] > .td:first-child {
        box-shadow: inset 3px 0 0 var(--be-status-warn);
      }

      .body-row[data-dirty='true']:not([data-active='true']) {
        background: var(--be-status-warn-bg);
      }

      .body-row[data-dirty='true']:not([data-active='true']) .td:not([data-tone]) {
        background: var(--be-status-warn-bg);
      }

      .body-row[data-drag-over='true'] {
        box-shadow: inset 0 2px 0 var(--be-accent-primary);
      }

      .drag-handle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5rem;
        min-height: 1.5rem;
        border: 0;
        padding: 0;
        background: transparent;
        color: var(--be-text-muted);
        cursor: grab;
        border-radius: var(--be-radius-subtle, 0.25rem);
      }

      .drag-handle:hover {
        color: var(--be-text-primary);
        background: var(--be-surface-hover);
      }

      .drag-handle:active {
        cursor: grabbing;
      }

      .pager select,
      .pager input[type='number'] {
        min-height: var(--be-control-height-sm, 1.75rem);
        padding: 0 0.375rem;
        border: 1px solid var(--be-border-strong);
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: var(--be-surface-bg);
        color: var(--be-text-primary);
        font: inherit;
        font-size: var(--be-text-xs, 0.75rem);
      }

      .pager input[type='number'] {
        width: 3.25rem;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }

      .td[data-tone='info'] {
        background: var(--be-status-info-bg);
        color: var(--be-status-info);
        font-weight: 600;
      }
      .td[data-tone='success'] {
        background: var(--be-status-success-bg);
        color: var(--be-status-success);
        font-weight: 600;
      }
      .td[data-tone='warn'] {
        background: var(--be-status-warn-bg);
        color: var(--be-status-warn);
        font-weight: 600;
      }
      .td[data-tone='danger'] {
        background: var(--be-status-danger-bg);
        color: var(--be-status-danger);
        font-weight: 600;
      }
      .td[data-tone='neutral'] {
        background: var(--be-status-neutral-bg);
        color: var(--be-status-neutral);
        font-weight: 600;
      }

      .align-right {
        justify-content: flex-end;
        text-align: right;
      }

      .align-center {
        justify-content: center;
        text-align: center;
      }

      .sub-row {
        padding: var(--be-space-3, 0.75rem) var(--be-space-5, 1.25rem);
        background: var(--be-surface-sunken);
        border-bottom: 1px solid var(--be-border-subtle);
        font-size: var(--be-text-xs, 0.75rem);
      }

      .expand-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.5rem;
        min-height: 1.5rem;
        border: 0;
        padding: 0;
        border-radius: var(--be-radius-subtle, 0.25rem);
        background: transparent;
        color: var(--be-text-muted);
        cursor: pointer;
      }

      .expand-btn:hover {
        background: var(--be-surface-hover);
        color: var(--be-text-primary);
      }

      .state-overlay {
        position: sticky;
        left: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: var(--be-space-2, 0.5rem);
        padding: var(--be-space-8, 2rem);
        text-align: center;
        color: var(--be-text-muted);
        font-size: var(--be-text-sm, 0.875rem);
      }

      .loading-scrim {
        position: absolute;
        inset: 0;
        z-index: 6;
        display: flex;
        align-items: center;
        justify-content: center;
        background: color-mix(in oklch, var(--be-surface-bg) 70%, transparent);
        font-size: var(--be-text-sm, 0.875rem);
        font-weight: 500;
      }

      .footer {
        flex-shrink: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--be-space-3, 0.75rem);
        padding: var(--be-space-2, 0.5rem) var(--be-space-4, 1rem);
        border-top: 1px solid var(--be-border-subtle);
        background: var(--be-surface-raised);
        font-size: var(--be-text-xs, 0.75rem);
        color: var(--be-text-secondary);
      }

      .pager {
        display: inline-flex;
        align-items: center;
        gap: var(--be-space-2, 0.5rem);
      }
    `,
  ];

  @query('.viewport')
  private viewportEl?: HTMLElement;

  /** Row data array (supports 100k+ items or high-frequency streaming replacements). */
  @property({ attribute: false })
  data: TData[] = [];

  /** Column definitions. */
  @property({ attribute: false })
  columns: BeTableColumn<TData>[] = [];

  /** Stable row ID extractor (crucial for streaming scroll/selection preservation). */
  @property({ attribute: false })
  getRowId?: (row: TData, index: number) => string;

  /** Optional expandable sub-row detail renderer. */
  @property({ attribute: false })
  renderSubRow?: (row: TData) => BeCellValue;

  /** Accessible label for the `role="grid"`. */
  @property({ type: String })
  label = 'Data table';

  /** Highlighted active row ID for master-detail drawers or split panes. */
  @property({ type: String, attribute: 'active-row-id' })
  activeRowId = '';

  /** Enables row selection checkboxes + bulk action bar. */
  @property({ type: Boolean, reflect: true })
  selectable = false;

  /** Enables pagination controls (disable for continuous 100k-row virtual scroll). */
  @property({ type: Boolean, reflect: true })
  paginated = false;

  /** Page size when `paginated` is true. */
  @property({ type: Number, attribute: 'page-size' })
  pageSize = 25;

  /** Page size choices shown in the pagination footer when `paginated` is true. */
  @property({ attribute: false })
  pageSizeOptions: number[] = [25, 50, 100, 250];

  /** Controlled or initial sorting state (e.g. `[{ id: 'score', desc: true }]`). */
  @property({ attribute: false })
  sorting: SortingState = [];

  /**
   * Captures a sort-key snapshot when sorting is applied and suppresses automatic
   * row reordering when existing rows are mutated in place (e.g. in-cell edits or
   * inline votes) until `applySort()` or the Re-sort pill is triggered.
   */
  @property({ type: Boolean, attribute: 'defer-sort-on-update', reflect: true })
  deferSortOnUpdate = false;

  /** Automatically commits pending deferred sort updates when changing page or filters. */
  @property({ type: Boolean, attribute: 'auto-flush-sort-on-navigate' })
  autoFlushSortOnNavigate = true;

  /** Enables drag-and-drop and keyboard (`Alt+ArrowUp`/`Alt+ArrowDown`) row reordering. */
  @property({ type: Boolean, reflect: true })
  reorderable = false;

  /** Optional list of modified/dirty row IDs highlighted with `data-dirty="true"`. */
  @property({ attribute: false })
  dirtyRowIds: string[] = [];

  /** Total row count on server when `manual-pagination` is enabled. */
  @property({ type: Number, attribute: 'total-rows' })
  totalRows?: number;

  @property({ type: Boolean, attribute: 'manual-pagination' })
  manualPagination = false;

  @property({ type: Boolean, attribute: 'manual-sorting' })
  manualSorting = false;

  @property({ type: Boolean, attribute: 'manual-filtering' })
  manualFiltering = false;

  /** Displays a loading overlay (useful in server-side mode). */
  @property({ type: Boolean, reflect: true })
  loading = false;

  /** Displays an error banner/slot when non-empty. */
  @property({ type: String })
  error = '';

  /** Estimated row height in pixels for the virtualizer. */
  @property({ type: Number, attribute: 'row-height' })
  rowHeight = 40;

  /** Hides the built-in search/columns/export toolbar. */
  @property({ type: Boolean, attribute: 'hide-toolbar' })
  hideToolbar = false;

  /**
   * Expands the table to fill remaining flex/grid container height without
   * setting a fixed `--be-table-height`.
   */
  @property({ type: Boolean, reflect: true })
  fill = false;

  /** Enables virtualization-safe alternating zebra striping on rows. */
  @property({ type: Boolean, reflect: true })
  striped = false;

  /** Controls cell gridlines (`'both'`, `'horizontal'`, or `'none'`). */
  @property({ type: String, reflect: true })
  gridlines: BeTableGridlines = 'both';

  /** Enables compact 32px row density directly on this table instance. */
  @property({ type: Boolean, reflect: true })
  compact = false;

  /** Optional callback returning a semantic tone for data-conditional row styling. */
  @property({ attribute: false })
  getRowTone?: (row: TData) => BeTableTone | undefined;

  /** Default export file prefix. */
  @property({ type: String, attribute: 'export-filename' })
  exportFilename = 'be-table-export';

  @state() private columnFilters: ColumnFiltersState = [];
  @state() private globalFilter = '';
  @state() private pagination: PaginationState = { pageIndex: 0, pageSize: 25 };
  @state() private rowSelection: RowSelectionState = {};
  @state() private columnVisibility: ColumnVisibilityState = {};
  @state() private columnWidths: Record<string, number> = {};
  @state() private expanded: ExpandedState = {};
  @state() private colMenuOpen = false;
  @state() private resizingColId: string | null = null;
  @state() private focusedCell: { row: number; col: number } = { row: 0, col: 0 };
  @state() private draggingRowId: string | null = null;
  @state() private dragOverRowId: string | null = null;

  private tableInstance: Table<BeTableFeatures, TData> | null = null;
  private readonly virtualizer: VirtualizerController;
  private readonly manuallyResizedCols = new Set<string>();
  private lastSelectedRowIndex: number | null = null;
  private effectiveRowHeight = 40;
  private hasExplicitRowHeight = false;
  private densityObserver: MutationObserver | null = null;
  private sortKeySnapshots = new Map<string, Record<string, unknown>>();
  private pendingSortIds: string[] = [];

  constructor() {
    super();
    this.virtualizer = new VirtualizerController(this, {
      getCount: () => this.getRows().length,
      getScrollElement: () => this.viewportEl ?? null,
      estimateSize: (index) => {
        const row = this.getRows()[index];
        return row?.getIsExpanded() ? this.effectiveRowHeight + 84 : this.effectiveRowHeight;
      },
      overscan: 8,
      getItemKey: (index) => this.getRows()[index]?.id ?? index,
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasAttribute('row-height')) {
      this.hasExplicitRowHeight = true;
    }
    this.syncRowHeight();
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      this.densityObserver = new MutationObserver(() => this.syncRowHeight());
      this.densityObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-density', 'style', 'class'],
      });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.densityObserver?.disconnect();
    this.densityObserver = null;
  }

  override firstUpdated(): void {
    this.syncRowHeight();
  }

  private resolveComputedRowHeight(): number {
    if (this.hasExplicitRowHeight) return this.rowHeight;
    if (this.compact) return 32;
    if (typeof window !== 'undefined' && typeof getComputedStyle === 'function') {
      const raw = getComputedStyle(this).getPropertyValue('--be-table-row-height').trim();
      if (raw.endsWith('px')) {
        const parsed = Number.parseFloat(raw);
        if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed);
      } else if (raw.endsWith('rem')) {
        const parsed = Number.parseFloat(raw);
        const rootSize =
          Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed * rootSize);
      }
      if (this.closest('[data-density="compact"]')) {
        return 32;
      }
    }
    return this.rowHeight;
  }

  private syncRowHeight(): void {
    const next = this.resolveComputedRowHeight();
    if (next !== this.effectiveRowHeight) {
      this.effectiveRowHeight = next;
      this.virtualizer.measure();
      this.requestUpdate();
    }
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('rowHeight') || changed.has('compact')) {
      if (changed.has('rowHeight')) {
        const prev = changed.get('rowHeight');
        if (prev !== undefined || this.hasAttribute('row-height') || this.rowHeight !== 40) {
          this.hasExplicitRowHeight = true;
        }
      }
      this.effectiveRowHeight = this.resolveComputedRowHeight();
      this.virtualizer.measure();
    }
    if (changed.has('pageSize')) {
      this.pagination = { ...this.pagination, pageSize: this.pageSize };
    }
    if (changed.has('columns')) {
      const nextVis: ColumnVisibilityState = { ...this.columnVisibility };
      const nextWidths: Record<string, number> = { ...this.columnWidths };
      for (const col of this.columns) {
        if (col.hidden && !(col.id in nextVis)) {
          nextVis[col.id] = false;
        }
        if (!(col.id in nextWidths)) {
          nextWidths[col.id] = col.width ?? 160;
        }
      }
      this.columnVisibility = nextVis;
      this.columnWidths = nextWidths;
    }

    if (
      changed.has('sorting') ||
      changed.has('deferSortOnUpdate') ||
      (this.deferSortOnUpdate &&
        this.sorting.length > 0 &&
        this.sortKeySnapshots.size === 0 &&
        this.data.length > 0)
    ) {
      this.captureSortSnapshots();
    }

    this.recomputePendingSort();
    this.rebuildTable();
  }

  /** Number of rows whose live sort-column values have diverged from the frozen sort order. */
  get pendingSortCount(): number {
    return this.pendingSortIds.length;
  }

  /** Row IDs with pending deferred sort updates. */
  get pendingSortRowIds(): string[] {
    return [...this.pendingSortIds];
  }

  /**
   * Commits live sort-column values into the sort snapshot and re-sorts rows immediately.
   * Useful when `defer-sort-on-update` is enabled.
   */
  applySort(): void {
    const updatedCount = this.pendingSortIds.length;
    this.captureSortSnapshots();
    this.recomputePendingSort();
    this.rebuildTable();
    this.requestUpdate();
    emitEvent<BeSortAppliedDetail>(this, 'be-sort-applied', {
      sorting: this.sorting,
      updatedCount,
    });
    if (updatedCount > 0) {
      announce(`Re-sorted table with ${updatedCount} updated ${updatedCount === 1 ? 'row' : 'rows'}`);
    }
  }

  private getLiveColumnValue(col: BeTableColumn<TData>, row: TData): unknown {
    return col.accessorFn
      ? col.accessorFn(row)
      : col.accessorKey
        ? (row as Record<string, unknown>)[col.accessorKey]
        : undefined;
  }

  private captureSortSnapshots(): void {
    this.sortKeySnapshots.clear();
    if (!this.deferSortOnUpdate || this.sorting.length === 0 || this.manualSorting) {
      return;
    }
    const activeCols = this.sorting
      .map((s) => this.columns.find((c) => c.id === s.id))
      .filter((c): c is BeTableColumn<TData> => Boolean(c));
    if (activeCols.length === 0) return;

    for (let i = 0; i < this.data.length; i += 1) {
      const row = this.data[i]!;
      const rowId = this.getResolvedRowId(row, i);
      const snap: Record<string, unknown> = {};
      for (const col of activeCols) {
        snap[col.id] = this.getLiveColumnValue(col, row);
      }
      this.sortKeySnapshots.set(rowId, snap);
    }
  }

  private recomputePendingSort(): void {
    let nextIds: string[] = [];
    if (
      this.deferSortOnUpdate &&
      !this.manualSorting &&
      this.sorting.length > 0 &&
      this.sortKeySnapshots.size > 0
    ) {
      const activeCols = this.sorting
        .map((s) => this.columns.find((c) => c.id === s.id))
        .filter((c): c is BeTableColumn<TData> => Boolean(c));
      for (let i = 0; i < this.data.length; i += 1) {
        const row = this.data[i]!;
        const rowId = this.getResolvedRowId(row, i);
        const snap = this.sortKeySnapshots.get(rowId);
        if (!snap) continue;
        for (const col of activeCols) {
          if (col.id in snap) {
            const liveVal = this.getLiveColumnValue(col, row);
            if (!Object.is(snap[col.id], liveVal)) {
              nextIds.push(rowId);
              break;
            }
          }
        }
      }
    }

    const changed =
      nextIds.length !== this.pendingSortIds.length ||
      nextIds.some((id, idx) => id !== this.pendingSortIds[idx]);
    this.pendingSortIds = nextIds;

    if (changed) {
      emitEvent<BeSortStaleChangeDetail>(this, 'be-sort-stale-change', {
        count: nextIds.length,
        rowIds: [...nextIds],
      });
    }
  }

  private compareSortValues(a: unknown, b: unknown): number {
    if (Object.is(a, b)) return 0;
    if (a === null || a === undefined) return -1;
    if (b === null || b === undefined) return 1;
    if (typeof a === 'number' && typeof b === 'number') {
      return a - b;
    }
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }

  private computeColumnStats(col: BeTableColumn<TData>): BeColumnStats | undefined {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    let sum = 0;
    let count = 0;
    for (let i = 0; i < this.data.length; i += 1) {
      const val = this.getLiveColumnValue(col, this.data[i]!);
      if (typeof val === 'number' && Number.isFinite(val)) {
        if (val < min) min = val;
        if (val > max) max = val;
        sum += val;
        count += 1;
      }
    }
    return count > 0 ? { min, max, sum, count } : undefined;
  }

  private isInteractiveRowClickTarget(event: Event): boolean {
    const path = event.composedPath();
    for (const node of path) {
      if (!(node instanceof Element)) continue;
      if (node.classList.contains('body-row')) break;
      const tag = node.tagName;
      if (
        tag === 'BUTTON' ||
        tag === 'A' ||
        tag === 'INPUT' ||
        tag === 'SELECT' ||
        tag === 'TEXTAREA' ||
        tag === 'LABEL' ||
        node.hasAttribute('data-no-row-click')
      ) {
        return true;
      }
    }
    return false;
  }

  private performRowReorder(fromIndex: number, toIndex: number): void {
    const rows = this.getRows();
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= rows.length ||
      toIndex >= rows.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const movedRow = rows[fromIndex]!;
    const targetRow = rows[toIndex]!;
    const fromDataIdx = this.data.indexOf(movedRow.original);
    const toDataIdx = this.data.indexOf(targetRow.original);
    if (fromDataIdx === -1 || toDataIdx === -1) return;

    const nextData = [...this.data];
    const [removed] = nextData.splice(fromDataIdx, 1);
    nextData.splice(toDataIdx, 0, removed!);

    const orderedIds = nextData.map((r, i) => this.getResolvedRowId(r, i));
    const allowed = emitCancelableEvent<BeRowReorderDetail<TData>>(this, 'be-row-reorder', {
      fromIndex,
      toIndex,
      rowId: movedRow.id,
      row: movedRow.original,
      orderedIds,
    });
    if (allowed) {
      this.data = nextData;
      announce(`Moved row ${movedRow.id} to position ${toIndex + 1}`);
    }
  }

  private getResolvedRowId(row: TData, index: number): string {
    if (this.getRowId) return this.getRowId(row, index);
    const maybeId = (row as Record<string, unknown> | null)?.id;
    return maybeId !== undefined && maybeId !== null ? String(maybeId) : String(index);
  }

  private rebuildTable(): void {
    const useDeferredSort =
      this.deferSortOnUpdate && !this.manualSorting && this.sorting.length > 0;
    const activeSortIds = new Set(this.sorting.map((s) => s.id));

    const colDefs: ColumnDef<BeTableFeatures, TData, unknown>[] = this.columns.map((col) => ({
      id: col.id,
      header: col.header,
      accessorFn: (row: TData) => this.getLiveColumnValue(col, row),
      enableSorting: col.sortable ?? true,
      enableColumnFilter: col.filterable ?? false,
      ...(useDeferredSort && activeSortIds.has(col.id)
        ? {
            sortFn: (
              rowA: Row<BeTableFeatures, TData>,
              rowB: Row<BeTableFeatures, TData>,
              columnId: string,
            ) => {
              const snapA = this.sortKeySnapshots.get(rowA.id);
              const snapB = this.sortKeySnapshots.get(rowB.id);
              const valA =
                snapA && columnId in snapA ? snapA[columnId] : rowA.getValue(columnId);
              const valB =
                snapB && columnId in snapB ? snapB[columnId] : rowB.getValue(columnId);
              return this.compareSortValues(valA, valB);
            },
          }
        : {}),
    }));

    const pageCount =
      this.manualPagination && this.totalRows !== undefined
        ? Math.max(1, Math.ceil(this.totalRows / this.pagination.pageSize))
        : undefined;

    this.tableInstance = constructTable<BeTableFeatures, TData>({
      features: TABLE_FEATURES,
      data: this.data,
      columns: colDefs,
      getRowId: (row: TData, idx: number) => this.getResolvedRowId(row, idx),
      state: {
        sorting: this.sorting,
        columnFilters: this.columnFilters,
        globalFilter: this.globalFilter,
        pagination: this.pagination,
        rowSelection: this.rowSelection,
        columnVisibility: this.columnVisibility,
        expanded: this.expanded,
      },
      manualPagination: this.manualPagination || !this.paginated,
      manualSorting: this.manualSorting,
      manualFiltering: this.manualFiltering,
      pageCount,
      enableRowSelection: this.selectable,
      enableExpanding: Boolean(this.renderSubRow),
      getRowCanExpand: () => Boolean(this.renderSubRow),
    });
  }

  private getRows(): Row<BeTableFeatures, TData>[] {
    if (!this.tableInstance) return [];
    return this.tableInstance.getRowModel().rows;
  }

  private getVisibleColumns(): BeTableColumn<TData>[] {
    return this.columns.filter((c) => this.columnVisibility[c.id] !== false);
  }

  private getOrderedColumns(): BeTableColumn<TData>[] {
    const vis = this.getVisibleColumns();
    const left = vis.filter((c) => c.pin === 'left');
    const center = vis.filter((c) => !c.pin);
    const right = vis.filter((c) => c.pin === 'right');
    return [...left, ...center, ...right];
  }

  private getColumnWidth(col: BeTableColumn<TData>): number {
    return this.columnWidths[col.id] ?? col.width ?? 160;
  }

  private getColumnStyle(col: BeTableColumn<TData>, pinStyle: string): string {
    const w = this.getColumnWidth(col);
    const growWeight = col.grow ?? col.flex ?? 0;
    if (growWeight > 0 && !col.pin && !this.manuallyResizedCols.has(col.id)) {
      const minW = col.minWidth ?? 72;
      return `flex:${growWeight} 0 ${w}px;min-width:${minW}px;${pinStyle}`;
    }
    return `width:${w}px;${pinStyle}`;
  }

  private computePinOffsets(ordered: BeTableColumn<TData>[]): {
    left: Record<string, number>;
    right: Record<string, number>;
  } {
    const left: Record<string, number> = {};
    const right: Record<string, number> = {};

    let leftAcc =
      (this.selectable ? SELECT_COL_WIDTH : 0) +
      (this.renderSubRow ? EXPAND_COL_WIDTH : 0) +
      (this.reorderable ? REORDER_COL_WIDTH : 0);
    for (const col of ordered) {
      if (col.pin === 'left') {
        left[col.id] = leftAcc;
        leftAcc += this.getColumnWidth(col);
      }
    }

    let rightAcc = 0;
    for (let i = ordered.length - 1; i >= 0; i -= 1) {
      const col = ordered[i]!;
      if (col.pin === 'right') {
        right[col.id] = rightAcc;
        rightAcc += this.getColumnWidth(col);
      }
    }

    return { left, right };
  }

  private emitTableState(): void {
    emitEvent<BeTableStateChangeDetail>(this, 'be-table-state-change', {
      sorting: this.sorting,
      columnFilters: this.columnFilters,
      globalFilter: this.globalFilter,
      pagination: this.pagination,
    });
  }

  private toggleSort(col: BeTableColumn<TData>, multi: boolean): void {
    if (col.sortable === false) return;
    const existing = this.sorting.find((s) => s.id === col.id);
    let next: SortingState;

    if (!existing) {
      next = multi ? [...this.sorting, { id: col.id, desc: false }] : [{ id: col.id, desc: false }];
    } else if (!existing.desc) {
      next = this.sorting.map((s) => (s.id === col.id ? { ...s, desc: true } : s));
    } else {
      next = this.sorting.filter((s) => s.id !== col.id);
    }

    this.sorting = next;
    if (this.deferSortOnUpdate) {
      this.captureSortSnapshots();
      this.recomputePendingSort();
    }
    this.emitTableState();
    const dir = next.find((s) => s.id === col.id);
    announce(
      dir
        ? `Sorted by ${col.header} ${dir.desc ? 'descending' : 'ascending'}`
        : `Cleared sort on ${col.header}`,
    );
  }

  private setColumnFilter(colId: string, value: string): void {
    if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
      this.captureSortSnapshots();
      this.recomputePendingSort();
    }
    const rest = this.columnFilters.filter((f) => f.id !== colId);
    this.columnFilters = value ? [...rest, { id: colId, value }] : rest;
    this.pagination = { ...this.pagination, pageIndex: 0 };
    this.emitTableState();
  }

  private setGlobalSearch(value: string): void {
    if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
      this.captureSortSnapshots();
      this.recomputePendingSort();
    }
    this.globalFilter = value;
    this.pagination = { ...this.pagination, pageIndex: 0 };
    this.emitTableState();
  }

  private toggleRowSelection(rowId: string, rowIndex?: number, shiftKey = false): void {
    const next = { ...this.rowSelection };
    const rows = this.getRows();

    if (
      shiftKey &&
      rowIndex !== undefined &&
      this.lastSelectedRowIndex !== null &&
      rows.length > 0
    ) {
      const start = Math.min(this.lastSelectedRowIndex, rowIndex);
      const end = Math.max(this.lastSelectedRowIndex, rowIndex);
      const shouldSelect = !next[rowId];
      for (let i = start; i <= end; i += 1) {
        const r = rows[i];
        if (!r) continue;
        if (shouldSelect) {
          next[r.id] = true;
        } else {
          delete next[r.id];
        }
      }
    } else if (next[rowId]) {
      delete next[rowId];
    } else {
      next[rowId] = true;
    }

    if (rowIndex !== undefined) {
      this.lastSelectedRowIndex = rowIndex;
    }

    this.rowSelection = next;
    emitEvent<BeSelectionChangeDetail>(this, 'be-selection-change', {
      selectedIds: Object.keys(next).filter((k) => next[k]),
    });
  }

  private toggleAllRows(): void {
    const rows = this.getRows();
    const allSelected = rows.length > 0 && rows.every((r) => this.rowSelection[r.id]);
    const next: RowSelectionState = {};
    if (!allSelected) {
      for (const r of rows) next[r.id] = true;
    }
    this.rowSelection = next;
    emitEvent<BeSelectionChangeDetail>(this, 'be-selection-change', {
      selectedIds: Object.keys(next),
    });
  }

  private toggleRowExpanded(rowId: string): void {
    const currentMap =
      typeof this.expanded === 'object' && this.expanded !== null ? { ...this.expanded } : {};
    const nextExpanded = !currentMap[rowId];
    if (nextExpanded) {
      currentMap[rowId] = true;
    } else {
      delete currentMap[rowId];
    }
    const expandedIds = Object.keys(currentMap).filter((k) => currentMap[k]);
    const allowed = emitCancelableEvent<BeExpandChangeDetail>(this, 'be-expand-change', {
      expandedIds,
      rowId,
      expanded: nextExpanded,
    });
    if (allowed) {
      this.expanded = currentMap;
      void this.updateComplete.then(() => this.virtualizer.measure());
    }
  }

  private startResize(event: PointerEvent, col: BeTableColumn<TData>): void {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const thEl = (event.currentTarget as HTMLElement | null)?.parentElement;
    const measuredWidth = thEl ? Math.round(thEl.getBoundingClientRect().width) : 0;
    const startWidth = measuredWidth > 0 ? measuredWidth : this.getColumnWidth(col);
    const minW = col.minWidth ?? 72;
    const maxW = col.maxWidth ?? 640;
    this.manuallyResizedCols.add(col.id);
    this.resizingColId = col.id;

    const onMove = (e: PointerEvent) => {
      const nextWidth = Math.max(minW, Math.min(maxW, startWidth + (e.clientX - startX)));
      this.columnWidths = { ...this.columnWidths, [col.id]: Math.round(nextWidth) };
    };

    const onUp = () => {
      this.resizingColId = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  private resetColumnWidth(col: BeTableColumn<TData>): void {
    this.manuallyResizedCols.delete(col.id);
    this.columnWidths = { ...this.columnWidths, [col.id]: col.width ?? 160 };
  }

  private getExportData(scope: BeExportScope): {
    exportCols: ExportColumn<TData>[];
    rows: TData[];
  } {
    const ordered = this.getOrderedColumns();
    const exportCols: ExportColumn<TData>[] = ordered.map((col) => ({
      id: col.id,
      header: col.header,
      getValue: (row) =>
        col.accessorFn
          ? col.accessorFn(row)
          : col.accessorKey
            ? (row as Record<string, unknown>)[col.accessorKey]
            : '',
    }));

    let targetRows: Row<BeTableFeatures, TData>[];
    if (scope === 'selected') {
      const all = this.tableInstance?.getPrePaginatedRowModel().rows ?? [];
      targetRows = all.filter((r) => this.rowSelection[r.id]);
    } else if (scope === 'page') {
      targetRows = this.getRows();
    } else {
      targetRows = this.tableInstance?.getPrePaginatedRowModel().rows ?? [];
    }

    return { exportCols, rows: targetRows.map((r) => r.original) };
  }

  /** Imperatively exports rows as RFC 4180 CSV (zero external dependencies). */
  exportCsv(scope: BeExportScope = 'filtered', filename = `${this.exportFilename}.csv`): string {
    const { exportCols, rows } = this.getExportData(scope);
    const csv = downloadCsv(exportCols, rows, filename);
    announce(`Exported ${rows.length} rows to CSV`);
    return csv;
  }

  /** Imperatively exports rows as `.xlsx` (lazily imports `write-excel-file`). */
  async exportExcel(
    scope: BeExportScope = 'filtered',
    filename = `${this.exportFilename}.xlsx`,
  ): Promise<void> {
    const { exportCols, rows } = this.getExportData(scope);
    await downloadExcel(exportCols, rows, filename);
    announce(`Exported ${rows.length} rows to Excel`);
  }

  private handleGridKeyDown(event: KeyboardEvent): void {
    const rows = this.getRows();
    const cols = this.getOrderedColumns();
    if (rows.length === 0 || cols.length === 0) return;

    const target = event.target as HTMLElement | null;
    if (
      !target ||
      target.tagName === 'INPUT' ||
      target.tagName === 'SELECT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    ) {
      return;
    }

    let { row, col } = this.focusedCell;
    let moved = false;

    if (this.reorderable && event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      const targetIdx = event.key === 'ArrowUp' ? row - 1 : row + 1;
      if (targetIdx >= 0 && targetIdx < rows.length) {
        this.performRowReorder(row, targetIdx);
        this.focusedCell = { row: targetIdx, col };
      }
      return;
    }

    if (
      this.deferSortOnUpdate &&
      this.pendingSortIds.length > 0 &&
      event.key.toLowerCase() === 'r' &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault();
      this.applySort();
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        row = Math.min(rows.length - 1, row + 1);
        moved = true;
        break;
      case 'ArrowUp':
        row = Math.max(0, row - 1);
        moved = true;
        break;
      case 'ArrowRight':
        col = Math.min(cols.length - 1, col + 1);
        moved = true;
        break;
      case 'ArrowLeft':
        col = Math.max(0, col - 1);
        moved = true;
        break;
      case 'Home':
        col = 0;
        moved = true;
        break;
      case 'End':
        col = cols.length - 1;
        moved = true;
        break;
      case ' ':
        if (this.selectable && rows[row]) {
          event.preventDefault();
          this.toggleRowSelection(rows[row]!.id);
        }
        return;
      default:
        return;
    }

    if (moved) {
      event.preventDefault();
      this.focusedCell = { row, col };
      this.virtualizer.scrollToIndex(row, { align: 'auto' });
      void this.updateComplete.then(() => {
        const cellEl = this.renderRoot.querySelector<HTMLElement>(
          `[data-cell="${row}-${col}"]`,
        );
        cellEl?.focus();
      });
    }
  }

  override render() {
    const orderedCols = this.getOrderedColumns();
    const pinOffsets = this.computePinOffsets(orderedCols);
    const rows = this.getRows();
    const vItems = this.virtualizer.getVirtualItems();
    const totalHeight = this.virtualizer.getTotalSize();

    const extraWidth =
      (this.selectable ? SELECT_COL_WIDTH : 0) +
      (this.renderSubRow ? EXPAND_COL_WIDTH : 0) +
      (this.reorderable ? REORDER_COL_WIDTH : 0);
    const totalWidth =
      extraWidth + orderedCols.reduce((sum, c) => sum + this.getColumnWidth(c), 0);

    const selectedCount = Object.values(this.rowSelection).filter(Boolean).length;
    const allVisibleSelected = rows.length > 0 && rows.every((r) => this.rowSelection[r.id]);
    const someVisibleSelected = rows.some((r) => this.rowSelection[r.id]);
    const hasFilterRow = orderedCols.some((c) => c.filterable);
    const totalCount =
      this.manualPagination && this.totalRows !== undefined
        ? this.totalRows
        : (this.tableInstance?.getPrePaginatedRowModel().rows.length ?? rows.length);
    const pageCount = Math.max(1, Math.ceil(totalCount / this.pagination.pageSize));
    const pendingSortSet = new Set(this.pendingSortIds);
    const dirtyRowSet = new Set(this.dirtyRowIds);
    const columnStatsCache = new Map<string, BeColumnStats | undefined>();
    const getColStats = (col: BeTableColumn<TData>): BeColumnStats | undefined => {
      if (!columnStatsCache.has(col.id)) {
        columnStatsCache.set(col.id, this.computeColumnStats(col));
      }
      return columnStatsCache.get(col.id);
    };
    const expandColLeft = this.selectable ? SELECT_COL_WIDTH : 0;
    const reorderColLeft = expandColLeft + (this.renderSubRow ? EXPAND_COL_WIDTH : 0);

    return html`
      ${this.hideToolbar
        ? nothing
        : html`
            <div part="toolbar" class="toolbar">
              <div class="toolbar-left">
                <label class="search-box">
                  ${unsafeSVG(getChromeIconSvgString('search', 14))}
                  <input
                    type="search"
                    placeholder="Search table..."
                    aria-label="Search table"
                    .value=${this.globalFilter}
                    @input=${(e: Event) =>
                      this.setGlobalSearch((e.target as HTMLInputElement).value)}
                  />
                </label>
                <slot name="toolbar-start"></slot>
                ${this.pendingSortIds.length > 0
                  ? html`
                      <slot name="sort-stale">
                        <button
                          class="sort-stale-btn"
                          type="button"
                          title="Re-sort rows to reflect recent edits (Shortcut: R)"
                          @click=${() => this.applySort()}
                        >
                          ${unsafeSVG(getChromeIconSvgString('refresh-cw', 12))}
                          <span class="be-tabular">
                            Re-sort (${this.pendingSortIds.length} updated)
                          </span>
                        </button>
                      </slot>
                    `
                  : nothing}
              </div>
              <div class="toolbar-right">
                <slot name="toolbar-end"></slot>
                <div class="col-menu-wrap">
                  <button
                    class="tb-btn"
                    type="button"
                    aria-expanded=${this.colMenuOpen ? 'true' : 'false'}
                    @click=${() => (this.colMenuOpen = !this.colMenuOpen)}
                  >
                    Columns
                  </button>
                  ${this.colMenuOpen
                    ? html`
                        <div class="col-menu" role="group" aria-label="Toggle columns">
                          ${this.columns.map(
                            (col) => html`
                              <label>
                                <input
                                  type="checkbox"
                                  .checked=${this.columnVisibility[col.id] !== false}
                                  @change=${(e: Event) => {
                                    const checked = (e.target as HTMLInputElement).checked;
                                    this.columnVisibility = {
                                      ...this.columnVisibility,
                                      [col.id]: checked,
                                    };
                                  }}
                                />
                                <span>${col.header}</span>
                              </label>
                            `,
                          )}
                        </div>
                      `
                    : nothing}
                </div>
                <button
                  class="tb-btn"
                  type="button"
                  @click=${() => this.exportCsv(selectedCount > 0 ? 'selected' : 'filtered')}
                >
                  ${unsafeSVG(getChromeIconSvgString('download', 14))}
                  Export CSV
                </button>
                <button
                  class="tb-btn"
                  type="button"
                  @click=${() => void this.exportExcel(selectedCount > 0 ? 'selected' : 'filtered')}
                >
                  ${unsafeSVG(getChromeIconSvgString('download', 14))}
                  Export Excel
                </button>
              </div>
            </div>
          `}

      ${selectedCount > 0
        ? html`
            <div class="bulk-bar" role="region" aria-label="Bulk selection actions">
              <span class="be-tabular">${selectedCount} selected</span>
              <div style="display:flex;align-items:center;gap:0.5rem">
                <slot name="bulk-actions"></slot>
                <button
                  class="tb-btn"
                  type="button"
                  @click=${() => {
                    this.rowSelection = {};
                    emitEvent<BeSelectionChangeDetail>(this, 'be-selection-change', {
                      selectedIds: [],
                    });
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
          `
        : nothing}

      ${this.columnFilters.length > 0 || this.globalFilter
        ? html`
            <div class="chips-bar" aria-label="Active filters">
              ${this.globalFilter
                ? html`
                    <span class="chip">
                      Search: <strong>${this.globalFilter}</strong>
                      <button
                        type="button"
                        aria-label="Clear search"
                        @click=${() => this.setGlobalSearch('')}
                      >
                        ${unsafeSVG(getChromeIconSvgString('x', 12))}
                      </button>
                    </span>
                  `
                : nothing}
              ${this.columnFilters.map((f) => {
                const col = this.columns.find((c) => c.id === f.id);
                return html`
                  <span class="chip">
                    ${col?.header ?? f.id}: <strong>${String(f.value)}</strong>
                    <button
                      type="button"
                      aria-label="Clear filter ${col?.header ?? f.id}"
                      @click=${() => this.setColumnFilter(f.id, '')}
                    >
                      ${unsafeSVG(getChromeIconSvgString('x', 12))}
                    </button>
                  </span>
                `;
              })}
            </div>
          `
        : nothing}

      <div
        part="viewport"
        class="viewport"
        role="grid"
        aria-label=${this.label}
        aria-rowcount=${totalCount}
        aria-colcount=${orderedCols.length}
        aria-busy=${this.loading ? 'true' : 'false'}
        @keydown=${this.handleGridKeyDown}
      >
        ${this.loading
          ? html`<div class="loading-scrim"><slot name="loading">Loading data...</slot></div>`
          : nothing}

        <div class="grid-inner" style="width:${totalWidth}px">
          <div part="header" class="thead" role="rowgroup">
            <div class="tr" role="row">
              ${this.selectable
                ? html`
                    <div
                      class="th pinned-left align-center"
                      role="columnheader"
                      style="width:${SELECT_COL_WIDTH}px;left:0px"
                    >
                      <input
                        type="checkbox"
                        aria-label="Select all visible rows"
                        .checked=${allVisibleSelected}
                        .indeterminate=${someVisibleSelected && !allVisibleSelected}
                        @change=${this.toggleAllRows}
                      />
                    </div>
                  `
                : nothing}
              ${this.renderSubRow
                ? html`
                    <div
                      class="th pinned-left"
                      role="columnheader"
                      aria-label="Expand row"
                      style="width:${EXPAND_COL_WIDTH}px;left:${expandColLeft}px"
                    ></div>
                  `
                : nothing}
              ${this.reorderable
                ? html`
                    <div
                      class="th pinned-left align-center"
                      role="columnheader"
                      aria-label="Reorder row"
                      style="width:${REORDER_COL_WIDTH}px;left:${reorderColLeft}px"
                    ></div>
                  `
                : nothing}
              ${orderedCols.map((col) => {
                const sortEntry = this.sorting.find((s) => s.id === col.id);
                const sortDirection: 'asc' | 'desc' | false = sortEntry
                  ? sortEntry.desc
                    ? 'desc'
                    : 'asc'
                  : false;
                const isColStale = Boolean(sortEntry) && this.pendingSortIds.length > 0;
                const ariaSort = sortEntry
                  ? sortEntry.desc
                    ? 'descending'
                    : 'ascending'
                  : 'none';
                const pinClass =
                  col.pin === 'left'
                    ? 'pinned-left'
                    : col.pin === 'right'
                      ? 'pinned-right'
                      : '';
                const pinStyle =
                  col.pin === 'left'
                    ? `left:${pinOffsets.left[col.id]}px;`
                    : col.pin === 'right'
                      ? `right:${pinOffsets.right[col.id]}px;`
                      : '';
                const colStyle = this.getColumnStyle(col, pinStyle);
                const align = col.align ?? (col.numeric ? 'right' : 'left');

                return html`
                  <div
                    class="th ${pinClass} ${align === 'right' ? 'align-right' : align === 'center' ? 'align-center' : ''}"
                    role="columnheader"
                    aria-sort=${ariaSort}
                    style=${colStyle}
                  >
                    <div class="th-content ${align === 'right' ? 'align-right' : ''}">
                      ${col.headerCell
                        ? col.headerCell({
                            column: col,
                            sorting: this.sorting,
                            sortDirection,
                            isStale: isColStale,
                          })
                        : col.sortable === false
                          ? html`<span>${col.header}</span>`
                          : html`
                              <button
                                class="sort-btn"
                                type="button"
                                @click=${(e: MouseEvent) => this.toggleSort(col, e.shiftKey)}
                              >
                                <span>${col.header}</span>
                                ${unsafeSVG(
                                  getChromeIconSvgString(
                                    sortEntry
                                      ? sortEntry.desc
                                        ? 'arrow-down'
                                        : 'arrow-up'
                                      : 'arrow-up-down',
                                    13,
                                  ),
                                )}
                                ${isColStale
                                  ? html`<span
                                      class="sort-stale-dot"
                                      title="Sort order has pending updates"
                                    ></span>`
                                  : nothing}
                              </button>
                            `}
                    </div>
                    ${col.resizable === false
                      ? nothing
                      : html`
                          <div
                            class="resizer"
                            title="Drag to resize, double-click to reset"
                            data-resizing=${this.resizingColId === col.id ? 'true' : 'false'}
                            @pointerdown=${(e: PointerEvent) => this.startResize(e, col)}
                            @dblclick=${(e: MouseEvent) => {
                              e.stopPropagation();
                              this.resetColumnWidth(col);
                            }}
                          ></div>
                        `}
                  </div>
                `;
              })}
            </div>

            ${hasFilterRow
              ? html`
                  <div class="filter-row" role="row">
                    ${this.selectable
                      ? html`<div class="filter-cell pinned-left" role="gridcell" style="width:${SELECT_COL_WIDTH}px;left:0px"></div>`
                      : nothing}
                    ${this.renderSubRow
                      ? html`<div class="filter-cell pinned-left" role="gridcell" style="width:${EXPAND_COL_WIDTH}px;left:${expandColLeft}px"></div>`
                      : nothing}
                    ${this.reorderable
                      ? html`<div class="filter-cell pinned-left" role="gridcell" style="width:${REORDER_COL_WIDTH}px;left:${reorderColLeft}px"></div>`
                      : nothing}
                    ${orderedCols.map((col) => {
                      const curVal = String(
                        this.columnFilters.find((f) => f.id === col.id)?.value ?? '',
                      );
                      const pinClass =
                        col.pin === 'left'
                          ? 'pinned-left'
                          : col.pin === 'right'
                            ? 'pinned-right'
                            : '';
                      const pinStyle =
                        col.pin === 'left'
                          ? `left:${pinOffsets.left[col.id]}px;`
                          : col.pin === 'right'
                            ? `right:${pinOffsets.right[col.id]}px;`
                            : '';
                      const colStyle = this.getColumnStyle(col, pinStyle);

                      return html`
                        <div class="filter-cell ${pinClass}" role="gridcell" style=${colStyle}>
                          ${col.filterable
                            ? col.filterType === 'select' && col.filterOptions
                              ? html`
                                  <select
                                    aria-label="Filter ${col.header}"
                                    .value=${curVal}
                                    @change=${(e: Event) =>
                                      this.setColumnFilter(
                                        col.id,
                                        (e.target as HTMLSelectElement).value,
                                      )}
                                  >
                                    <option value="">All</option>
                                    ${col.filterOptions.map(
                                      (opt) => html`<option value=${opt}>${opt}</option>`,
                                    )}
                                  </select>
                                `
                              : html`
                                  <input
                                    type="search"
                                    placeholder="Filter..."
                                    aria-label="Filter ${col.header}"
                                    .value=${curVal}
                                    @input=${(e: Event) =>
                                      this.setColumnFilter(
                                        col.id,
                                        (e.target as HTMLInputElement).value,
                                      )}
                                  />
                                `
                            : nothing}
                        </div>
                      `;
                    })}
                  </div>
                `
              : nothing}
          </div>

          ${this.error
            ? html`
                <div class="state-overlay" role="alert">
                  <slot name="error">${this.error}</slot>
                </div>
              `
            : rows.length === 0
              ? html`
                  <div class="state-overlay">
                    <slot name="empty">No matching rows found.</slot>
                  </div>
                `
              : html`
                  <div class="tbody" role="rowgroup" style="height:${totalHeight}px">
                    ${vItems.map((vItem) => {
                      const row = rows[vItem.index];
                      if (!row) return nothing;
                      const isExpanded = row.getIsExpanded();
                      const isSelected = Boolean(this.rowSelection[row.id]);
                      const isActive = this.activeRowId !== '' && this.activeRowId === row.id;
                      const isStale = pendingSortSet.has(row.id);
                      const isDirty = dirtyRowSet.has(row.id);
                      const isDragOver = this.dragOverRowId === row.id && this.draggingRowId !== row.id;
                      const rowTone = this.getRowTone?.(row.original);

                      return html`
                        <div
                          class="vrow-wrap"
                          data-index=${vItem.index}
                          style="transform:translateY(${vItem.start}px)"
                        >
                          <div
                            part="row"
                            class="tr body-row"
                            role="row"
                            aria-rowindex=${vItem.index + 1}
                            aria-selected=${isSelected ? 'true' : 'false'}
                            aria-current=${isActive ? 'true' : nothing}
                            data-active=${isActive ? 'true' : 'false'}
                            data-selected=${isSelected ? 'true' : 'false'}
                            data-odd=${vItem.index % 2 === 1 ? 'true' : 'false'}
                            data-tone=${rowTone ?? nothing}
                            data-sort-stale=${isStale ? 'true' : nothing}
                            data-dirty=${isDirty ? 'true' : nothing}
                            data-drag-over=${isDragOver ? 'true' : nothing}
                            draggable=${this.reorderable ? 'true' : 'false'}
                            @dragstart=${(e: DragEvent) => {
                              if (!this.reorderable) return;
                              this.draggingRowId = row.id;
                              e.dataTransfer?.setData('text/plain', String(vItem.index));
                              if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
                            }}
                            @dragover=${(e: DragEvent) => {
                              if (!this.reorderable || !this.draggingRowId) return;
                              e.preventDefault();
                              if (this.dragOverRowId !== row.id) {
                                this.dragOverRowId = row.id;
                              }
                            }}
                            @dragleave=${() => {
                              if (this.dragOverRowId === row.id) {
                                this.dragOverRowId = null;
                              }
                            }}
                            @drop=${(e: DragEvent) => {
                              if (!this.reorderable || !this.draggingRowId) return;
                              e.preventDefault();
                              const fromIdx = rows.findIndex((r) => r.id === this.draggingRowId);
                              this.draggingRowId = null;
                              this.dragOverRowId = null;
                              if (fromIdx !== -1 && fromIdx !== vItem.index) {
                                this.performRowReorder(fromIdx, vItem.index);
                              }
                            }}
                            @dragend=${() => {
                              this.draggingRowId = null;
                              this.dragOverRowId = null;
                            }}
                            @click=${(e: MouseEvent) => {
                              if (this.isInteractiveRowClickTarget(e)) return;
                              emitEvent<BeRowClickDetail<TData>>(this, 'be-row-click', {
                                row: row.original,
                                rowId: row.id,
                                rowIndex: vItem.index,
                              });
                            }}
                          >
                            ${this.selectable
                              ? html`
                                  <div
                                    class="td pinned-left align-center"
                                    role="gridcell"
                                    style="width:${SELECT_COL_WIDTH}px;left:0px"
                                    @click=${(e: Event) => e.stopPropagation()}
                                  >
                                    <input
                                      type="checkbox"
                                      aria-label="Select row ${row.id}"
                                      .checked=${isSelected}
                                      @click=${(e: MouseEvent) => {
                                        e.stopPropagation();
                                        this.toggleRowSelection(row.id, vItem.index, e.shiftKey);
                                      }}
                                    />
                                  </div>
                                `
                              : nothing}

                            ${this.renderSubRow
                              ? html`
                                  <div
                                    class="td pinned-left align-center"
                                    role="gridcell"
                                    style="width:${EXPAND_COL_WIDTH}px;left:${expandColLeft}px"
                                    @click=${(e: Event) => e.stopPropagation()}
                                  >
                                    <button
                                      class="expand-btn"
                                      type="button"
                                      aria-expanded=${isExpanded ? 'true' : 'false'}
                                      aria-label=${isExpanded
                                        ? `Collapse row ${row.id}`
                                        : `Expand row ${row.id}`}
                                      @click=${() => this.toggleRowExpanded(row.id)}
                                    >
                                      ${unsafeSVG(
                                        getChromeIconSvgString(
                                          isExpanded ? 'chevron-down' : 'chevron-right',
                                          14,
                                        ),
                                      )}
                                    </button>
                                  </div>
                                `
                              : nothing}

                            ${this.reorderable
                              ? html`
                                  <div
                                    class="td pinned-left align-center"
                                    role="gridcell"
                                    style="width:${REORDER_COL_WIDTH}px;left:${reorderColLeft}px"
                                    @click=${(e: Event) => e.stopPropagation()}
                                  >
                                    <button
                                      class="drag-handle"
                                      type="button"
                                      aria-label="Reorder row ${row.id} (drag or Alt+Up/Down)"
                                      title="Drag to reorder or press Alt+Up/Down"
                                    >
                                      ${unsafeSVG(getChromeIconSvgString('grip-vertical', 14))}
                                    </button>
                                  </div>
                                `
                              : nothing}

                            ${orderedCols.map((col, colIdx) => {
                              const rawVal = row.getValue(col.id);
                              const cellCtx = {
                                row: row.original,
                                rowId: row.id,
                                rowIndex: vItem.index,
                                columnId: col.id,
                                value: rawVal,
                                columnStats: col.cell ? getColStats(col) : undefined,
                              };
                              const rendered = col.cell ? col.cell(cellCtx) : (rawVal ?? '');
                              const cellTone = col.cellTone?.(cellCtx);
                              const pinClass =
                                col.pin === 'left'
                                  ? 'pinned-left'
                                  : col.pin === 'right'
                                    ? 'pinned-right'
                                    : '';
                              const pinStyle =
                                col.pin === 'left'
                                  ? `left:${pinOffsets.left[col.id]}px;`
                                  : col.pin === 'right'
                                    ? `right:${pinOffsets.right[col.id]}px;`
                                    : '';
                              const colStyle = this.getColumnStyle(col, pinStyle);
                              const align = col.align ?? (col.numeric ? 'right' : 'left');
                              const isFocused =
                                this.focusedCell.row === vItem.index &&
                                this.focusedCell.col === colIdx;

                              return html`
                                <div
                                  part="cell"
                                  class="td ${pinClass} ${align === 'right' ? 'align-right' : align === 'center' ? 'align-center' : ''} ${col.numeric ? 'be-tabular' : ''} ${col.mono ? 'be-mono' : ''}"
                                  role="gridcell"
                                  data-cell="${vItem.index}-${colIdx}"
                                  data-tone=${cellTone ?? nothing}
                                  tabindex=${isFocused ? 0 : -1}
                                  style=${colStyle}
                                  @focus=${() => {
                                    this.focusedCell = { row: vItem.index, col: colIdx };
                                  }}
                                >
                                  ${rendered}
                                </div>
                              `;
                            })}
                          </div>

                          ${isExpanded && this.renderSubRow
                            ? html`<div class="sub-row">${this.renderSubRow(row.original)}</div>`
                            : nothing}
                        </div>
                      `;
                    })}
                  </div>
                `}
        </div>
      </div>

      <div class="footer">
        <span class="be-tabular">
          Showing ${rows.length.toLocaleString()} of ${totalCount.toLocaleString()} rows
        </span>
        ${this.paginated
          ? html`
              <div class="pager">
                ${this.pageSizeOptions.length > 1
                  ? html`
                      <label style="display:inline-flex;align-items:center;gap:0.375rem">
                        <span>Rows</span>
                        <select
                          aria-label="Rows per page"
                          .value=${String(this.pagination.pageSize)}
                          @change=${(e: Event) => {
                            const nextSize = Number((e.target as HTMLSelectElement).value);
                            if (Number.isFinite(nextSize) && nextSize > 0) {
                              if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
                                this.captureSortSnapshots();
                                this.recomputePendingSort();
                              }
                              this.pagination = { pageIndex: 0, pageSize: nextSize };
                              this.emitTableState();
                            }
                          }}
                        >
                          ${Array.from(
                            new Set([...this.pageSizeOptions, this.pagination.pageSize]),
                          )
                            .sort((a, b) => a - b)
                            .map((sz) => html`<option value=${String(sz)}>${sz}</option>`)}
                        </select>
                      </label>
                    `
                  : nothing}
                <button
                  class="tb-btn"
                  type="button"
                  aria-label="First page"
                  ?disabled=${this.pagination.pageIndex <= 0}
                  @click=${() => {
                    if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
                      this.captureSortSnapshots();
                      this.recomputePendingSort();
                    }
                    this.pagination = { ...this.pagination, pageIndex: 0 };
                    this.emitTableState();
                  }}
                >
                  ${unsafeSVG(getChromeIconSvgString('chevrons-left', 13))}
                </button>
                <button
                  class="tb-btn"
                  type="button"
                  ?disabled=${this.pagination.pageIndex <= 0}
                  @click=${() => {
                    if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
                      this.captureSortSnapshots();
                      this.recomputePendingSort();
                    }
                    this.pagination = {
                      ...this.pagination,
                      pageIndex: Math.max(0, this.pagination.pageIndex - 1),
                    };
                    this.emitTableState();
                  }}
                >
                  Previous
                </button>
                <span class="be-tabular" style="display:inline-flex;align-items:center;gap:0.375rem">
                  <span>Page ${this.pagination.pageIndex + 1} of ${pageCount}</span>
                  <input
                    type="number"
                    aria-label="Jump to page"
                    title="Jump to page"
                    min="1"
                    max=${String(pageCount)}
                    .value=${String(this.pagination.pageIndex + 1)}
                    @change=${(e: Event) => {
                      const raw = Number((e.target as HTMLInputElement).value);
                      if (Number.isFinite(raw)) {
                        const target = Math.max(0, Math.min(pageCount - 1, Math.floor(raw) - 1));
                        if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
                          this.captureSortSnapshots();
                          this.recomputePendingSort();
                        }
                        this.pagination = { ...this.pagination, pageIndex: target };
                        this.emitTableState();
                      }
                    }}
                  />
                </span>
                <button
                  class="tb-btn"
                  type="button"
                  ?disabled=${this.pagination.pageIndex + 1 >= pageCount}
                  @click=${() => {
                    if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
                      this.captureSortSnapshots();
                      this.recomputePendingSort();
                    }
                    this.pagination = {
                      ...this.pagination,
                      pageIndex: Math.min(pageCount - 1, this.pagination.pageIndex + 1),
                    };
                    this.emitTableState();
                  }}
                >
                  Next
                </button>
                <button
                  class="tb-btn"
                  type="button"
                  aria-label="Last page"
                  ?disabled=${this.pagination.pageIndex + 1 >= pageCount}
                  @click=${() => {
                    if (this.autoFlushSortOnNavigate && this.pendingSortIds.length > 0) {
                      this.captureSortSnapshots();
                      this.recomputePendingSort();
                    }
                    this.pagination = { ...this.pagination, pageIndex: pageCount - 1 };
                    this.emitTableState();
                  }}
                >
                  ${unsafeSVG(getChromeIconSvgString('chevrons-right', 13))}
                </button>
              </div>
            `
          : nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'be-data-table': BeDataTable;
  }
}
