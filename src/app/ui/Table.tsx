import type { ReactNode } from 'react';
import { cx } from './cx';

export interface TableColumn<Row> {
  key: string;
  header: string;
  /** Right-aligned, tabular figures. */
  numeric?: boolean;
  /** Hashes, ids and code: the monospace face. */
  mono?: boolean;
  render: (row: Row) => ReactNode;
}

interface TableProps<Row> {
  /** The accessible name of the table. Required. */
  caption: string;
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** Shown in one row when there are no rows. */
  emptyMessage: string;
  className?: string;
}

/** A data table with a sticky header, tabular numbers, row hover and an empty row. */
export function Table<Row>({
  caption,
  columns,
  rows,
  rowKey,
  emptyMessage,
  className,
}: TableProps<Row>) {
  return (
    <div className={cx('overflow-auto rounded-panel border border-border', className)}>
      <table className="w-full border-collapse text-left text-body tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cx(
                  'sticky top-0 border-b border-border bg-bg-subtle px-4 py-2 text-small font-semibold text-fg-muted',
                  column.numeric && 'text-right',
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-6 text-center text-fg-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-border transition-colors duration-fast last:border-b-0 hover:bg-accent-soft"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cx(
                      'px-4 py-2 text-fg',
                      column.numeric && 'text-right',
                      column.mono && 'font-mono text-small',
                    )}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
