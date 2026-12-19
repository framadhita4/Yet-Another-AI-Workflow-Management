import type { ColumnDef, Row, RowData, Table as TanStackTable } from '@tanstack/react-table'
import { flexRender, tableFeatures, useTable } from '@tanstack/react-table'
import {
  header_getSize,
  row_getIsSelected,
  row_getVisibleCells,
  table_getVisibleFlatColumns,
} from '@tanstack/react-table/static-functions'

import { cn } from '#/lib/utils'

import { EmptyState } from './status-state/empty-state'
import { ErrorState } from './status-state/error-state'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table'

const defaultfeatures = tableFeatures({})
export type TableFeatureType = typeof defaultfeatures

export type DataTableProps<TData extends RowData> = {
  columns: Array<ColumnDef<TableFeatureType, TData, any>>
  data: Array<TData>
  className?: string
  tableClassName?: string
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
  loadingRowCount?: number
  emptyMessage?: string
  renderEmpty?: () => React.ReactNode
  renderError?: (message: string) => React.ReactNode
  getRowId?: (row: TData, index: number) => string
  onRowClick?: (row: Row<TableFeatureType, TData>) => void
  getRowClassName?: (row: Row<TableFeatureType, TData>) => string | undefined
}

function TableSkeletonBody({ columnCount, rowCount }: { columnCount: number; rowCount: number }) {
  return (
    <TableBody>
      {Array.from({ length: rowCount }).map((_, rowIndex) => (
        <TableRow key={`skeleton-row-${rowIndex}`} className="pointer-events-none">
          {Array.from({ length: columnCount }).map((__, colIndex) => (
            <TableCell key={`skeleton-cell-${rowIndex}-${colIndex}`}>
              <div
                className="bg-muted h-4 w-full max-w-48 animate-pulse rounded-none"
                aria-hidden
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  )
}

function DefaultEmptyState({ message }: { message: string }) {
  return <EmptyState size="compact" align="start" title={message} />
}

function DefaultErrorState({ message }: { message: string }) {
  return <ErrorState size="compact" align="start" title={message} />
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  className,
  tableClassName,
  isLoading = false,
  isError = false,
  errorMessage = 'Failed to load data.',
  loadingRowCount = 5,
  emptyMessage = 'No results.',
  renderEmpty,
  renderError,
  getRowId,
  onRowClick,
  getRowClassName,
}: DataTableProps<TData>) {
  const table = useTable({
    features: defaultfeatures,
    columns,
    data,
    getRowId,
  })

  const columnCount = Math.max(table_getVisibleFlatColumns(table).length, 1)

  if (isError) {
    return (
      <div className={cn('w-full', className)}>
        {renderError ? renderError(errorMessage) : <DefaultErrorState message={errorMessage} />}
      </div>
    )
  }

  if (!isLoading && data.length === 0) {
    return (
      <div className={cn('w-full', className)}>
        {renderEmpty ? renderEmpty() : <DefaultEmptyState message={emptyMessage} />}
      </div>
    )
  }

  return (
    <div className={cn('w-full', className)}>
      <Table className={tableClassName}>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  style={{
                    width: header_getSize(header) !== 150 ? header_getSize(header) : undefined,
                  }}
                  className={cn(header.column.columnDef.meta?.className)}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>

        {isLoading ? (
          <TableSkeletonBody columnCount={columnCount} rowCount={loadingRowCount} />
        ) : (
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row_getIsSelected(row) ? 'selected' : undefined}
                className={cn(
                  onRowClick &&
                    'focus-visible:ring-primary cursor-pointer focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
                  getRowClassName?.(row),
                )}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          onRowClick(row)
                        }
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                role={onRowClick ? 'button' : undefined}
              >
                {row_getVisibleCells(row).map((cell) => (
                  <TableCell key={cell.id} className={cn(cell.column.columnDef.meta?.className)}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
    </div>
  )
}

export type { TanStackTable }
