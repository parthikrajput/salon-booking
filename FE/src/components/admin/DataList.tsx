import type { ReactNode } from "react";

type Column<T> = { header: string; cell: (row: T) => ReactNode };

// Cards on a phone, a table in a white card on a computer. The first column names the row.
export function DataList<T>({ rows, rowKey, columns, action }: {
  rows: T[];
  rowKey: (row: T) => string;
  columns: Column<T>[];
  action: (row: T) => ReactNode;
}) {
  if (rows.length === 0) return null;
  const [first, ...rest] = columns;
  return (
    <>
      <ul className="space-y-3 lg:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{first!.cell(row)}</p>
              {rest.map((column) => (
                <p key={column.header} className="text-sm text-ink-soft">
                  <span className="sr-only">{column.header}: </span>
                  {column.cell(row)}
                </p>
              ))}
            </div>
            {action(row)}
          </li>
        ))}
      </ul>
      <div className="card hidden overflow-x-auto p-0 lg:block">
        <table className="w-full text-left text-sm">
          <thead className="text-ink-soft">
            <tr>
              {columns.map((column) => <th key={column.header} scope="col" className="p-3 font-medium">{column.header}</th>)}
              <th scope="col" className="p-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-t border-line">
                {columns.map((column, i) => <td key={column.header} className={`p-3 ${i === 0 ? "font-medium" : ""}`}>{column.cell(row)}</td>)}
                <td className="p-3">{action(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
