/**
 * RFC 4180 CSV, the way Letterboxd writes it: comma-separated, `"`-quoted
 * fields that may contain commas, doubled quotes and line breaks, CRLF or LF
 * row endings, and a UTF-8 byte-order mark on some exports.
 *
 * Pure and dependency-free (runs in the browser and in Vitest).
 */

export function parseCsv(input: string): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let i = 0;

  const endField = () => {
    row.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  while (i < text.length) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"' && field === "") {
      quoted = true;
      i++;
    } else if (c === ",") {
      endField();
      i++;
    } else if (c === "\r") {
      endRow();
      i += text[i + 1] === "\n" ? 2 : 1;
    } else if (c === "\n") {
      endRow();
      i++;
    } else {
      field += c;
      i++;
    }
  }
  if (field !== "" || row.length) endRow();
  // Drop blank lines (a trailing newline, or empty rows in hand-edited files).
  return rows.filter((r) => !(r.length === 1 && r[0]!.trim() === ""));
}

/** Rows as objects keyed by the (trimmed) header row. Missing cells read as "". */
export function parseCsvRecords(input: string): Record<string, string>[] {
  const [header, ...rows] = parseCsv(input);
  if (!header) return [];
  const keys = header.map((h) => h.trim());
  return rows.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const needsQuotes = /[",\r\n]|^\s|\s$/;

/** Serialise rows as RFC 4180 CSV (used by the demo export and tests). */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows
    .map((r) =>
      r
        .map((v) => {
          const s = v === null || v === undefined ? "" : String(v);
          return needsQuotes.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\r\n")
    .concat("\r\n");
}
