import type { CellObject, Row } from "write-excel-file/node";

export type SheetEntry = {
  type: "Expense" | "Payment";
  /** YYYY-MM-DD */
  date: string;
  title: string | null;
  category: string | null;
  amount: number;
  paidBy: string;
  paidTo: string | null;
  note: string | null;
  /** By member id. */
  shares: Map<string, number>;
  /** Like "€40.00 (1 EUR = 10.85 MAD)", when paid in another currency. */
  original?: string;
};

const MAX_WIDTH = 45;
const HEADER = {
  fontWeight: "bold",
  textColor: "#FFFFFF",
  backgroundColor: "#1F3A0A",
  alignVertical: "center",
  height: 26,
} as const;
// So payments don't read as something the group spent
const PAYMENT_COLOR = "#EEF7DF";

/** Lays out the spreadsheet people download, with columns as wide as their text. */
export function buildGroupSheet(
  entries: SheetEntry[],
  members: { id: string; name: string }[],
  currency: string,
  decimals: number,
) {
  const moneyFormat = decimals === 0 ? "#,##0" : "#,##0.00";
  const text = (value: string | null): CellObject | null =>
    value
      ? {
          // Excel refuses files with control characters or longer cells
          value: value.replace(/[\u0000-\u001f\ufffe\uffff]+/g, " ").slice(0, 32000),
          type: String,
        }
      : null;
  const money = (value?: number): CellObject | null =>
    value === undefined
      ? null
      : { value, type: Number, format: moneyFormat };

  const columns: {
    header: string;
    isMoney?: boolean;
    cell: (entry: SheetEntry) => CellObject | null;
  }[] = [
    {
      header: "Date",
      cell: (e) => ({
        value: new Date(e.date),
        type: Date,
        format: "d mmm yyyy",
        align: "left",
      }),
    },
    { header: "Type", cell: (e) => text(e.type) },
    { header: "Title", cell: (e) => text(e.title) },
    { header: "Category", cell: (e) => text(e.category) },
    { header: "Paid by", cell: (e) => text(e.paidBy) },
    { header: "Paid to", cell: (e) => text(e.paidTo) },
    {
      header: `Amount (${currency})`,
      isMoney: true,
      cell: (e) => money(e.amount),
    },
    ...members.map((m) => ({
      header: `${m.name}'s share`,
      isMoney: true,
      cell: (e: SheetEntry) => money(e.shares.get(m.id)),
    })),
    ...(entries.some((e) => e.original)
      ? [
          {
            header: "Original amount",
            cell: (e: SheetEntry) => text(e.original ?? null),
          },
        ]
      : []),
    { header: "Note", cell: (e) => text(e.note) },
  ];

  const header = columns.map((c) => ({
    ...text(c.header),
    ...HEADER,
    align: c.isMoney ? ("right" as const) : ("left" as const),
  }));
  const body = entries.map((entry) =>
    columns.map((c) => {
      const cell = c.cell(entry);
      return entry.type === "Payment"
        ? { ...cell, backgroundColor: PAYMENT_COLOR }
        : cell;
    }),
  );

  const getLength = (cell: CellObject | null) =>
    typeof cell?.value === "number"
      ? cell.value.toLocaleString("en", { minimumFractionDigits: decimals })
          .length
      : typeof cell?.value === "string"
        ? cell.value.length
        : 11; // "31 Dec 2026"

  return {
    rows: [header, ...body] as Row[],
    columns: columns.map((_, i) => ({
      width: Math.min(
        // Not spread into Math.max, which fails on very long lists
        body.reduce(
          (max, row) => Math.max(max, row[i]?.value ? getLength(row[i]) : 0),
          getLength(header[i] as CellObject),
        ) + 3,
        MAX_WIDTH,
      ),
    })),
  };
}
