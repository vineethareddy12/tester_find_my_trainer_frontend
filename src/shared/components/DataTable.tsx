import React from 'react';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingSkeleton } from './LoadingSkeleton';
import { Pagination } from './Pagination';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  hideOnMobile?: boolean;
  align?: 'left' | 'right' | 'center';
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  rowActions?: (row: T) => React.ReactNode;
  pagination?: {
    page: number;
    totalPages: number;
    totalItems?: number;
    onPageChange: (page: number) => void;
  };
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  rowActions,
  pagination,
}: DataTableProps<T>) {
  if (loading) {
    return <LoadingSkeleton rows={5} variant="table" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="fmt-data-table space-y-4 w-full min-w-0">
      {/* Mobile & Small Tablet: Vertical Stacked Cards (ZERO Horizontal Scroll) */}
      <div className="md:hidden flex flex-col gap-3">
        {rows.map((row) => (
          <div
            key={rowKey(row)}
            className="rounded-card border border-brand-border bg-white p-4 space-y-2.5 min-w-0"
          >
            {columns
              .filter((c) => !c.hideOnMobile)
              .map((col) => (
                <div key={col.key} className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-brand-muted">
                    {col.header}
                  </span>
                  <div className="text-sm text-brand-text break-words min-w-0">
                    {col.render(row)}
                  </div>
                </div>
              ))}
            {rowActions && (
              <div className="pt-2.5 border-t border-brand-border flex flex-wrap gap-2">
                {rowActions(row)}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Tablet & Desktop Table */}
      <div className="fmt-data-table-surface hidden md:block rounded-card border border-brand-border bg-white overflow-hidden">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-brand-light border-b border-brand-border">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold uppercase tracking-wide text-brand-muted ${
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
              {rowActions && (
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-brand-muted text-right">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-brand-hover transition-colors">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 text-sm text-brand-text align-middle break-words ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
                {rowActions && (
                  <td className="px-4 py-3.5 text-right align-middle whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      {rowActions(row)}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          onPageChange={pagination.onPageChange}
        />
      )}
    </div>
  );
}
