import { writeFileSync } from 'node:fs';
import i18n from 'i18next';
import * as XLSX from 'xlsx-js-style';
import ar from '../../i18n/ar.json';
import { buildReportSheet } from './excelSheet';
import { buildReportHtml } from './reportHtml';
import { productsListDoc } from './lists';

jest.mock('../printing/pdf', () => ({ esc: (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), embeddedFontCss: async () => '' }));

beforeAll(async () => {
  await i18n.init({ resources: { ar: { translation: ar } }, lng: 'ar', fallbackLng: 'ar', interpolation: { escapeValue: false } });
});

const doc = () => {
  const names = ['أرز 1 كيلو', 'جبنة بيضاء 500 جم', 'دقيق 1 كيلو', 'زبادي', 'زبدة 200 جم', 'زيت 800 مل', 'سكر 1 كيلو', 'شاي 250 جم', 'صابون سائل', 'عدس 500 جم'];
  const rows = names.map((name, i) => ({ name, variantLabel: null, category: ['بقالة', 'ألبان', 'مشروبات'][i % 3]!, unitName: 'قطعة', barcode: `62200020000${i}`, costMinor: 2000 + i * 650, retailPriceMinor: 2500 + i * 800, qtyMilli: (18 + i) * 1000, trackStock: true }));
  return productsListDoc(rows, { businessName: 'مخزن الستر والصحة', address: 'الدقي، الجيزة', phones: ['01017686542'], vatNumber: null, currency: 'EGP' }, { includeCost: true });
};

describe('formatted exports', () => {
  it('Excel: title, a brand-coloured header row with a filter, money as numbers with separators', () => {
    const d = doc();
    const ws = buildReportSheet(XLSX, d, '#1A56DB');
    expect(ws.A1.v).toBe('مخزن الستر والصحة');
    const headerRow = Object.keys(ws).find((k) => ws[k]?.v === d.columns[0]!.label)!;
    expect(ws[headerRow].s.fill.fgColor.rgb).toBe('1A56DB');
    expect(ws[headerRow].s.font.bold).toBe(true);
    expect(ws['!autofilter']).toBeTruthy();
    const money = Object.values(ws).find((c: any) => c?.t === 'n' && c.z === '#,##0.00') as any;
    expect(typeof money.v).toBe('number');
    if (process.env.OUT) {
      const wb = XLSX.utils.book_new();
      wb.Workbook = { Views: [{ RTL: true }] } as never;
      XLSX.utils.book_append_sheet(wb, ws, 'Products');
      writeFileSync(`${process.env.OUT}/rep.xlsx`, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
    }
  });

  it('PDF HTML: keeps backgrounds when printing, Latin digits, numbered rows', () => {
    const html = buildReportHtml(doc(), { brand: '#1A56DB', fontCss: '' });
    expect(html).toContain('print-color-adjust:exact');
    expect(html).toContain('<td class="idx">10</td>');
    if (process.env.OUT) writeFileSync(`${process.env.OUT}/rep.html`, html);
  });

  it('PDF HTML in black & white: no fills, black ink, page margins', () => {
    const html = buildReportHtml(doc(), { brand: '#1A56DB', fontCss: '', ink: 'bw' });
    expect(html).toContain('background:transparent!important');
    expect(html).not.toContain('#1A56DB');
    expect(html).toContain('@page{size:A4;margin:15mm 15mm 17mm 15mm');
    if (process.env.OUT) writeFileSync(`${process.env.OUT}/rep-bw.html`, html);
  });
});
