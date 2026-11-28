/**
 * Excel on the phone (SheetJS): template download, reading picked files, export. All offline.
 */
import { styleTableSheet } from '../export/excelSheet';
import colors from '../../ui/colors';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { IMPORT_TEMPLATE_AR } from '@daftarak/shared';
import { getDb } from '../../db/client';
import { exportProductRows } from '../../domain/inventory/import';
import { approveDataExport } from '../approval/exportGate';
import type { Approval } from '../../domain/auth/approval';
import { withLockHold } from '../../state/lockHold';

/** SheetJS is ~1 MB: required on first use only, so it never slows the app start. */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const xlsx = (): typeof import('xlsx-js-style') => require('xlsx-js-style');
/** Reading keeps the newer SheetJS build (widest file support); the styled build is only for writing. */
const xlsxRead = (): typeof import('xlsx') => require('xlsx');

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Share rows as an RTL .xlsx (templates, exports). */
export async function shareWorkbook(rows: (string | number)[][], fileName: string, sheetName: string) {
  const ws = xlsx().utils.aoa_to_sheet(rows);
  styleTableSheet(xlsx(), ws, colors.primary['600']);
  // Right-to-left sheet for Arabic users.
  const wb = xlsx().utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  xlsx().utils.book_append_sheet(wb, ws, sheetName);
  const b64 = xlsx().write(wb, { type: 'base64', bookType: 'xlsx' }) as string;
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(b64, { encoding: 'base64' });
  await withLockHold(() => Sharing.shareAsync(file.uri, { mimeType: XLSX_MIME, dialogTitle: fileName, UTI: 'org.openxmlformats.spreadsheetml.sheet' }));
}

export async function shareImportTemplate() {
  await shareWorkbook([IMPORT_TEMPLATE_AR.headers, IMPORT_TEMPLATE_AR.example], 'daftarak-products-template.xlsx', 'المنتجات');
}

export async function exportProductsToExcel(includeCost: boolean, approvedBy?: Approval | null) {
  await approveDataExport('export', 'products_excel', approvedBy);
  const rows = await exportProductRows(getDb(), includeCost);
  const stamp = new Date().toISOString().slice(0, 10);
  await shareWorkbook(rows, `daftarak-products-${stamp}.xlsx`, 'المنتجات');
}

export interface PickedSheet {
  fileName: string;
  sheetNames: string[];
  /** rows of the chosen sheet, first row = headers */
  rows: unknown[][];
}

/** Pick an .xlsx/.xls/.csv file and read its first sheet. Returns null if cancelled. */
export async function pickSpreadsheet(): Promise<PickedSheet | null> {
  const r = await withLockHold(() => DocumentPicker.getDocumentAsync({
    type: [XLSX_MIME, 'application/vnd.ms-excel', 'text/csv', 'text/comma-separated-values', 'application/octet-stream'],
    copyToCacheDirectory: true,
  }));
  if (r.canceled || !r.assets?.[0]) return null;
  const asset = r.assets[0];
  // Let the caller's spinner render before SheetJS blocks the JS thread.
  await new Promise((res) => setTimeout(res, 0));
  const b64 = await new File(asset.uri).base64();
  const wb = xlsxRead().read(b64, { type: 'base64', cellDates: false, codepage: 65001 });
  const first = wb.SheetNames[0]!;
  const rows = xlsxRead().utils.sheet_to_json<unknown[]>(wb.Sheets[first]!, { header: 1, raw: true, blankrows: false, defval: null });
  return { fileName: asset.name, sheetNames: wb.SheetNames, rows };
}
