/**
 * ReportDoc → A4 HTML (expo-print → PDF): lists, statements, reports. Same house style as the invoice PDF: brand
 * strip, shop / document header, summary cards, a table with a tinted header and zebra rows, a totals box.
 * `print-color-adjust: exact` keeps the backgrounds on iOS (WebKit drops them when printing otherwise).
 */
import colors from '../../ui/colors';
import { embeddedFontCss, esc } from '../printing/pdf';
import { A4_FONT, bwOverrideCss } from '../printing/a4';
import { PAGE_MARGIN_CSS } from '../printing/pageMargins';
import type { ReportDoc } from './report';

/** «29/11/2026 · 00:13» with Latin digits (the Arabic locale would print ٢٠٢٦/١١/٢٩). */
function dateLabel(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function buildReportHtml(d: ReportDoc, o: { brand: string; fontCss: string; ink?: 'color' | 'bw' }): string {
  const bw = o.ink === 'bw';
  const brand = bw ? '#101828' : o.brand;
  const ff = `'${A4_FONT}','Segoe UI',Tahoma,sans-serif`;
  const n = (s: string) => `<bdi dir="ltr">${esc(s)}</bdi>`;
  const cols = d.columns;
  const head = `<th class="idx">#</th>${cols.map((c) => `<th class="${c.num ? 'n' : ''}">${esc(c.label)}</th>`).join('')}`;
  let i = 0;
  const body = d.rows
    .map((r) => {
      i++;
      const zebra = i % 2 === 0 ? ' z' : '';
      const cells = cols.map((c, k) => {
        const v = r.cells[c.key] ?? '';
        const cls = [c.num ? 'n' : '', k === 0 ? 'first' : ''].filter(Boolean).join(' ');
        return `<td class="${cls}">${c.num || c.plain ? n(v) : esc(v)}</td>`;
      });
      const main = `<tr class="row${zebra}${r.muted ? ' muted' : ''}"><td class="idx">${i}</td>${cells.join('')}</tr>`;
      const sub = r.sub?.length ? `<tr class="sub${zebra}"><td></td><td colspan="${cols.length}">${r.sub.map(esc).join('<br/>')}</td></tr>` : '';
      return main + sub;
    })
    .join('');
  const totals = d.totals
    .map((x) => `<div class="tr${x.strong ? ' strong' : ''}"><span>${esc(x.label)}</span>${n(x.value)}</div>`)
    .join('');
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/>
<style>${o.fontCss}
@page{size:A4;margin:${PAGE_MARGIN_CSS};@bottom-center{content:"صفحة " counter(page) " من " counter(pages);font-family:${ff};font-size:8pt;color:#667085}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;padding:0;background:#fff}
body{font-family:${ff};color:#101828;font-size:10pt;line-height:1.65;font-feature-settings:"tnum" 1,"lnum" 1}
bdi{unicode-bidi:isolate}
.strip{height:5px;background:${brand};border-radius:3px;margin-bottom:20px}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding-bottom:16px;border-bottom:1px solid #EAECF0}
.biz h1{margin:0;font-size:17pt;line-height:1.3;color:#101828}.biz div{color:#475467;font-size:9.5pt}
.doc{text-align:left;min-width:38%}.doc h2{margin:0;font-size:15pt;color:${brand};line-height:1.3}.doc div{color:#475467;font-size:9.5pt}
.info{display:flex;flex-wrap:wrap;gap:6px 24px;margin:18px 0 0;padding:12px 16px;background:#F8F9FC;border:1px solid #EAECF0;border-radius:10px;font-size:9.5pt;color:#475467}.info b{color:#101828}
.sum{display:flex;gap:12px;margin:18px 0 6px}
.card{flex:1;padding:12px 16px;border:1px solid #DCE6FB;background:#F2F6FE;border-radius:10px}
.card span{display:block;color:#475467;font-size:8.8pt}.card b{display:block;font-size:13.5pt;line-height:1.4;color:#101828}
.card.strong{background:${brand};border-color:${brand}}.card.strong span,.card.strong b{color:#fff}
table{width:100%;border-collapse:separate;border-spacing:0;margin-top:18px;border:1px solid #EAECF0;border-radius:10px;overflow:hidden}
thead{display:table-header-group}
th{background:#EEF3FF;color:#101828;font-weight:700;font-size:9pt;padding:10px 10px;text-align:right;border-bottom:2px solid ${brand};white-space:nowrap}
td{padding:9px 10px;border-bottom:1px solid #EEF0F3;vertical-align:top}
tr{page-break-inside:avoid;break-inside:avoid}
tr.z td{background:#F8FAFD}
tr:last-child td{border-bottom:0}
.n{text-align:left;white-space:nowrap}
td.n{font-weight:600}
td.first{font-weight:600}
.idx{width:32px;text-align:center;color:#98A2B3;font-size:8.5pt}
tr.sub td{color:#475467;font-size:9pt;padding-top:0}
tr.muted td{color:#98A2B3;text-decoration:line-through}
.tot{margin:20px 0 0 0;margin-right:auto;width:48%;border:1px solid #EAECF0;border-radius:10px;overflow:hidden;page-break-inside:avoid}
.tr{display:flex;justify-content:space-between;padding:9px 16px;border-bottom:1px solid #EEF0F3}
.tr:last-child{border-bottom:0}
.tr.strong{background:${brand};color:#fff;font-weight:700;font-size:12pt}
.void{color:#B42318;font-size:16pt;font-weight:700;border:2px solid #B42318;display:inline-block;padding:2px 14px;border-radius:6px;transform:rotate(-4deg);margin:10px 0 0}
.note{margin-top:18px;padding:12px 16px;background:#F8F9FC;border-radius:10px;color:#344054;white-space:pre-wrap}
.foot{margin-top:28px;text-align:center;color:#98A2B3;font-size:8pt}
${
  bw
    ? `${bwOverrideCss()}
.strip{height:0;border-top:2px solid #000;border-radius:0}
.doc h2{color:#000}
.info,.card,.note{border:1px solid #666}
.card.strong{border:2px solid #000}.card.strong span,.card.strong b{color:#000}
table{border:1px solid #666}
th{border-bottom:1.5px solid #000}
td{border-bottom:1px solid #999}
.tot{border:1px solid #666}
.tr.strong{color:#000;border-top:2px solid #000}
.void{color:#000;border-color:#000}`
    : ''
}
</style></head><body>
<div class="strip"></div>
<div class="head">
  <div class="biz"><h1>${esc(d.businessName)}</h1>${d.address ? `<div>${esc(d.address)}</div>` : ''}${d.phones?.length ? `<div>${d.phones.map((p) => n(p)).join(' · ')}</div>` : ''}${d.vatNumber ? `<div>الرقم الضريبي: ${n(d.vatNumber)}</div>` : ''}</div>
  <div class="doc"><h2>${esc(d.title)}</h2>${d.number ? `<div>${n(d.number)}</div>` : ''}${d.date ? `<div>${n(dateLabel(d.date))}</div>` : ''}</div>
</div>
${d.voided ? '<div class="void">ملغي</div>' : ''}
${d.partyLine || d.period ? `<div class="info">${d.partyLine ? `<b>${esc(d.partyLine)}</b>` : ''}${d.period ? `<span>${esc(d.period)}</span>` : ''}</div>` : ''}
${d.summary.length ? `<div class="sum">${d.summary.map((s) => `<div class="card${s.strong ? ' strong' : ''}"><span>${esc(s.label)}</span><b>${n(s.value)}</b></div>`).join('')}</div>` : ''}
${d.rows.length ? `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>` : ''}
${d.totals.length ? `<div class="tot">${totals}</div>` : ''}
${d.note ? `<div class="note">${esc(d.note)}</div>` : ''}
<div class="foot">${esc(d.footer ?? 'كاشيرو · Kashiro')}</div>
</body></html>`;
}

export async function reportHtml(d: ReportDoc, ink: 'color' | 'bw' = 'color'): Promise<string> {
  return buildReportHtml(d, { brand: colors.primary['600'], fontCss: await embeddedFontCss(), ink });
}
