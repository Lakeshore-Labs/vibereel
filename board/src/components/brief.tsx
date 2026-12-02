import type { Board, BriefTable } from "../../../src/board"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ReviewText } from "@/components/review-text"

// The brief as a document: its sections, then its two tables, every text editable in place.
export function Brief({ board }: { board: Board }) {
  return (
    <div className="flex flex-col gap-14">
      <div className="flex max-w-[72ch] flex-col gap-10">
        {board.fields.map((f) => (
          <Paragraphs key={f.label} label={f.label} text={f.text} />
        ))}
      </div>
      {board.tables.map((t) => (
        <BriefTableView key={t.label} table={t} />
      ))}
    </div>
  )
}

// A section's text: one editable block, set as paragraphs.
function Paragraphs({ label, text }: { label: string; text: string }) {
  return (
    <ReviewText
      label={label}
      labelClassName="text-foreground type-heading"
      target={{ kind: "brief", label }}
      place={`Brief, ${label.toLowerCase()}`}
      name={label.toLowerCase()}
      value={text}
      as="div"
      className="whitespace-pre-line type-body"
    />
  )
}

function BriefTableView({ table }: { table: BriefTable }) {
  const cell = (row: string[], c: number) => {
    const column = table.header[c] ?? `Column ${c + 1}`
    const rowName = row[0] ?? ""
    return (
      <ReviewText
        target={{ kind: "cell", table: table.label, row: rowName, column }}
        place={`${table.label}, “${rowName.length > 40 ? `${rowName.slice(0, 40)}…` : rowName}”, ${column.toLowerCase()}`}
        name={column.toLowerCase()}
        value={row[c] ?? ""}
        className={c === 0 ? "font-medium type-small" : "type-small"}
      />
    )
  }

  return (
    <section aria-label={table.label} className="flex flex-col gap-4">
      <h3 className="type-heading">{table.label}</h3>

      {/* Wide screens: the table. */}
      <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {table.header.map((h, c) => (
                <TableHead key={h} className={c === 0 ? "w-[30%] px-4" : "px-4"}>
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.rows.map((row) => (
              <TableRow key={row[0]} className="hover:bg-transparent">
                {table.header.map((h, c) => (
                  <TableCell key={h} className="px-4 py-3 align-top whitespace-normal">
                    {cell(row, c)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Phones: each row as a block. */}
      <ol className="flex flex-col divide-y rounded-lg border bg-card md:hidden">
        {table.rows.map((row) => (
          <li key={row[0]} className="flex flex-col gap-3 p-4">
            {cell(row, 0)}
            {table.header.slice(1).map((h, c) => (
              <div key={h} className="flex flex-col gap-1">
                <span className="text-muted-foreground type-label">{h}</span>
                {cell(row, c + 1)}
              </div>
            ))}
          </li>
        ))}
      </ol>
    </section>
  )
}
