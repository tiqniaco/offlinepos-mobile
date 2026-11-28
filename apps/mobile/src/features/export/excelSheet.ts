/**
 * ReportDoc → a formatted Excel sheet (xlsx-js-style, the SheetJS build that writes cell styles): shop name and
 * title on top, summary figures, a brand-coloured header row with a filter, zebra rows with thin borders, money as
 * real numbers with thousands separators, sensible column widths, totals at the bottom, right-to-left view.
 * Pure: no React Native imports, so it is unit-tested in Node.
 */
import type { ReportDoc } from './report';

type Cell = { v: string | number; t: 's' | 'n'; s?: Record<string, unknown>; z?: string };

const BORDER = { style: 'thin', color: { rgb: 'E4E7EC' } };
const ALL_BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };
const RTL = { readingOrder: 2, vertical: 'center' } as const;

const hex = (c: string) => c.replace('#', '').toUpperCase().slice(0, 6);

export function buildReportSheet(XLSX: typeof import('xlsx-js-style'), d: ReportDoc, brandHex = '1A56DB') {
  const brand = hex(brandHex);
  const cols = d.columns;
  const width = Math.max(cols.length, 2);
  const rows: Cell[][] = [];
  const merges: { s: { r: number; c: number }; e: { r: number; c: number } }[] = [];
  const text = (v: string, s?: Record<string, unknown>): Cell => ({ v, t: 's', s: { alignment: { ...RTL, horizontal: 'right' }, ...s } });
  const full = (cell: Cell) => {
    merges.push({ s: { r: rows.length, c: 0 }, e: { r: rows.length, c: width - 1 } });
    rows.push([cell]);
  };

  full(text(d.businessName, { font: { bold: true, sz: 15, color: { rgb: brand } } }));
  full(text(d.title + (d.number ? ` ${d.number}` : ''), { font: { bold: true, sz: 13 } }));
  const meta = [d.partyLine, d.period].filter(Boolean).join('   ·   ');
  if (meta) full(text(meta, { font: { sz: 10, color: { rgb: '475467' } } }));
  rows.push([]);

  for (const s of d.summary) {
    rows.push([text(s.label, { font: { color: { rgb: '475467' } } }), text(s.value, { font: { bold: true, sz: 12 } })]);
  }
  if (d.summary.length) rows.push([]);

  // Header row.
  const headerRow = rows.length;
  rows.push(
    cols.map((c) =>
      text(c.label, {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { patternType: 'solid', fgColor: { rgb: brand } },
        alignment: { ...RTL, horizontal: 'center', wrapText: true },
        border: ALL_BORDERS,
      }),
    ),
  );

  // Data rows.
  d.rows.forEach((r, i) => {
    const fill = i % 2 === 1 ? { fill: { patternType: 'solid', fgColor: { rgb: 'F5F8FD' } } } : {};
    rows.push(
      cols.map((c, k) => {
        const raw = r.values?.[c.key] ?? r.cells[c.key] ?? '';
        const base = { border: ALL_BORDERS, ...fill, font: { bold: k === 0, color: { rgb: r.muted ? '98A2B3' : '101828' } } };
        if (typeof raw === 'number') {
          // Money keeps 2 decimals with separators; quantities / counts / % show as they are.
          return { v: raw, t: 'n', z: c.plain ? '#,##0.###' : '#,##0.00', s: { ...base, alignment: { ...RTL, horizontal: 'left' } } };
        }
        return { v: String(raw), t: 's', s: { ...base, alignment: { ...RTL, horizontal: c.num ? 'left' : 'right', wrapText: true } } };
      }),
    );
    for (const line of r.sub ?? []) {
      merges.push({ s: { r: rows.length, c: 1 }, e: { r: rows.length, c: width - 1 } });
      rows.push([text(''), text(line, { font: { sz: 9, italic: true, color: { rgb: '475467' } } })]);
    }
  });
  const lastDataRow = rows.length - 1;

  if (d.totals.length) {
    rows.push([]);
    for (const tt of d.totals) {
      const strong = tt.strong ? { fill: { patternType: 'solid', fgColor: { rgb: brand } }, font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 12 } } : { font: { bold: true } };
      rows.push([text(tt.label, { ...strong, border: ALL_BORDERS }), text(tt.value, { ...strong, border: ALL_BORDERS, alignment: { ...RTL, horizontal: 'left' } })]);
    }
  }
  if (d.note) {
    rows.push([]);
    full(text(d.note, { font: { color: { rgb: '475467' } }, alignment: { ...RTL, horizontal: 'right', wrapText: true } }));
  }

  const ws = XLSX.utils.aoa_to_sheet(rows.map((r) => r.map((c) => (c ? c.v : ''))));
  rows.forEach((r, ri) =>
    r.forEach((c, ci) => {
      if (!c) return;
      const ref = XLSX.utils.encode_cell({ r: ri, c: ci });
      ws[ref] = { ...c };
    }),
  );
  ws['!merges'] = merges;
  // Column widths from the longest text in each column (header and data), within sane bounds.
  ws['!cols'] = cols.map((c) => {
    let w = c.label.length;
    for (const r of d.rows) w = Math.max(w, String(r.cells[c.key] ?? '').length);
    return { wch: Math.min(45, Math.max(10, w + 3)) };
  });
  ws['!rows'] = rows.map((_, i) => (i === headerRow ? { hpt: 24 } : i === 0 ? { hpt: 22 } : {}));
  if (d.rows.length) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: headerRow, c: 0 }, e: { r: lastDataRow, c: cols.length - 1 } }) };
  return ws;
}

/**
 * Header-row styling for plain table sheets (products export / template, the full data export): brand fill with
 * white bold text on row 1, thin borders, a filter, and column widths from the content. Data stays untouched, so
 * the sheets still re-import exactly as before.
 */
export function styleTableSheet(XLSX: typeof import('xlsx-js-style'), ws: import('xlsx-js-style').WorkSheet, brandHex = '1A56DB') {
  const ref = ws['!ref'];
  if (!ref) return ws;
  const range = XLSX.utils.decode_range(ref);
  const brand = hex(brandHex);
  const widths: number[] = [];
  // Body borders / zebra only on sheets of a reasonable size (styles cost memory on very large exports).
  const lastStyled = range.e.r - range.s.r <= 3000 ? range.e.r : range.s.r;
  for (let c = range.s.c; c <= range.e.c; c++) {
    let w = 8;
    for (let r = range.s.r; r <= Math.max(lastStyled, Math.min(range.e.r, range.s.r + 300)); r++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      if (!cell) continue;
      w = Math.max(w, String(cell.v ?? '').length);
      if (r > lastStyled) continue;
      if (r === range.s.r) {
        cell.s = { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { patternType: 'solid', fgColor: { rgb: brand } }, alignment: { ...RTL, horizontal: 'center', wrapText: true }, border: ALL_BORDERS };
      } else {
        cell.s = { border: ALL_BORDERS, alignment: { ...RTL, horizontal: typeof cell.v === 'number' ? 'left' : 'right' }, ...(r % 2 === 0 ? { fill: { patternType: 'solid', fgColor: { rgb: 'F5F8FD' } } } : {}) };
      }
    }
    widths.push(Math.min(45, w + 3));
  }
  ws['!cols'] = widths.map((wch) => ({ wch }));
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: range.s.r, c: range.s.c }, e: { r: range.e.r, c: range.e.c } }) };
  return ws;
}
