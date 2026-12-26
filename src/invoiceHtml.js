import { calcInvoice, fmt, amountInWords, isoToDMY } from './calc';

const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const DOC_TYPES = {
  A: 'Invoice A (GOI copy)',
  B: 'Tax invoice B (GOK copy)',
  DC: 'Delivery challan',
};

const CSS = `
*{box-sizing:border-box}
html,body{margin:0;background:#fff}
body{font-family:Arial,Helvetica,sans-serif;color:#000;font-size:10px}
.doc{width:194mm;margin:0 auto;border:1px solid #000;page-break-after:always;break-after:page;background:#fff}
.doc:last-child{page-break-after:auto;break-after:auto}
table{border-collapse:collapse;width:100%;table-layout:fixed}
td,th{border:1px solid #777;padding:3px 6px;font-weight:700;vertical-align:middle;overflow-wrap:anywhere}
.nb{border:none}
.cohead{display:flex;gap:12px;align-items:center;padding:6px 4px}
.cohead img{width:22mm;height:auto;flex:none}
.cohead div.t{line-height:2.1}
.ctr{text-align:center}.r{text-align:right}
.h{font-size:10.5px}
.lab{font-weight:700}
@page{size:A4;margin:8mm}
@media screen{body{background:#cfd6cc;padding:12px}.doc{margin:0 auto 14px}}
@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;

export function docHTML(r, kit, type, nums, co, gst) {
  const c = calcInvoice(r, kit, gst);
  const isDC = type === 'DC';
  const date = isoToDMY(type === 'A' ? r.dA : type === 'B' ? r.dB : r.dC);
  const title = type === 'B' ? 'TAX INVOICE' : isDC ? 'DELIVERY CHALLAN' : '';
  const wordsFor = type === 'A' ? c.goi : type === 'B' ? c.gok : c.net;
  const rows = c.rows
    .map(
      (i) =>
        `<tr><td class="ctr">${esc(i.sn)}</td><td>${esc(i.desc)}</td><td class="ctr">${esc(kit.hsn)}</td><td class="ctr">${esc(i.qty)}</td><td class="ctr">${fmt(Math.round((parseFloat(i.rate) || 0) * 100))}</td><td class="ctr">NOS</td><td class="r">${fmt(i.amt)}</td></tr>`
    )
    .join('');
  const dcLeft = isDC ? 'Dispatch Doc No' : 'DC &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;' + esc(nums.dc);
  const bank = `BENEFICARY ACCOUNT DETAILS<br>BENIFICARY NAME: ${esc(co.bankName)}<br>BENIFICARY ACCOUNT NUMBER : ${esc(co.acct)}<br>BANK &amp; BRANCH : ${esc(co.bank)}<br>IFSC CODE : ${esc(co.ifsc)}`;
  const signBox = (h, gap) =>
    `For, ${esc(co.signFor)}<div style="margin-top:${gap}mm">Authorised Signatory</div>`;

  const header = `<table><colgroup><col style="width:56%"><col style="width:44%"></colgroup><tr>
<td class="nb" style="border:none;border-bottom:1px solid #777;border-right:1px solid #777">
  <div class="cohead">${co.logo ? `<img src="${co.logo}" alt="">` : ''}<div class="t"><div style="font-size:11px">${esc(co.name)}</div><div>${esc(co.a1)}</div><div>${esc(co.a2)}</div><div>Contact No-${esc(co.contact)}</div><div>Email:${esc(co.email)}</div></div></div>
  <div style="padding:4px 14px 8px">GST NUMBER ${esc(co.gst)}</div></td>
<td style="padding:0"><table style="border:none">
 <tr><td style="width:50%;border-top:none;border-left:none">Dated</td><td colspan="2" style="border-top:none;border-right:none">${isDC ? 'DELIVERY CHALLAN NO' : 'Invoice No'}</td></tr>
 <tr><td style="border-left:none">${esc(date)}</td>${
   isDC
     ? `<td colspan="2" style="border-right:none">DC &nbsp;&nbsp;&nbsp; ${esc(nums.dc)}</td>`
     : `<td style="border-right:none">${esc(nums.inv)}</td><td class="ctr" style="width:9mm;border-right:none">${type}</td>`
 }</tr>
 <tr><td style="border-left:none">Delivery Note</td><td colspan="2" class="ctr" style="border-right:none">EWAY BILL NUMBER</td></tr>
 <tr><td style="border-left:none">SIZE &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ${esc(kit.size)}</td><td colspan="2" class="ctr" style="border-right:none">${esc(r.eway)}</td></tr>
 <tr><td style="border-left:none">${dcLeft}</td><td colspan="2" style="border-right:none">Other Ref: ${esc(r.ref)}</td></tr>
 <tr><td colspan="3" style="border-left:none;border-right:none;border-bottom:none">Recipient ID:${esc(r.recipient)}</td></tr>
</table></td></tr></table>
<table><tr><td class="ctr nb" style="border:none;border-top:1px solid #777;padding:1px;font-size:9px">${title}</td></tr></table>`;

  const to = `<table style="margin-top:-1px"><colgroup><col style="width:56%"><col style="width:20%"><col style="width:24%"></colgroup><tr>
 <td style="height:20mm;vertical-align:top">TO,<br><div style="margin-top:6px">${esc(r.to1)}</div><div style="margin-top:6px">${esc(r.to2)}</div></td>
 <td class="ctr" style="vertical-align:top">No of Farmers<br><div style="margin-top:8px">${esc(r.nf)}</div></td>
 <td class="ctr" style="vertical-align:top">Destination<br><div style="margin-top:6px">${esc(r.rsk)}</div><div style="margin-top:8px">${esc(r.dest)}</div></td></tr></table>`;

  const farmer = `<table style="margin-top:2mm"><colgroup><col style="width:6%"><col style="width:23%"><col style="width:22%"><col style="width:20%"><col style="width:14%"><col style="width:15%"></colgroup>
 <tr><td class="ctr h">SN.</td><td class="ctr h">Farmer Name</td><td class="ctr h">FID</td><td class="ctr h">Sanction No</td><td class="h">Village</td><td class="h">BATCH NO</td></tr>
 <tr><td class="ctr">1</td><td>${esc(r.farmer)}</td><td class="ctr">${esc(r.fid)}</td><td class="ctr">${esc(r.sanction)}</td><td>${esc(r.village)}</td><td class="ctr">${esc(r.batch)}</td></tr>
 <tr><td colspan="6" class="ctr" style="font-size:9px;padding:1px">${esc(kit.name)}</td></tr></table>`;

  const items = `<table><colgroup><col style="width:6%"><col style="width:42%"><col style="width:11%"><col style="width:10%"><col style="width:9%"><col style="width:8%"><col style="width:14%"></colgroup>
 <tr><td class="ctr">SN.</td><td class="ctr">Description of Goods and Services</td><td class="ctr">HSN</td><td class="ctr">Quantity</td><td class="ctr">Rate</td><td class="ctr">Per</td><td class="ctr">Amount</td></tr>
 ${rows}
 <tr><td colspan="6" class="r">SUB TOTAL</td><td class="r">${fmt(c.sub)}</td></tr>
 <tr><td colspan="4" class="r">CGST</td><td class="ctr">${gst}%</td><td></td><td class="r">${fmt(c.tax)}</td></tr>
 <tr><td colspan="4" class="r">SGST</td><td class="ctr">${gst}%</td><td></td><td class="r">${fmt(c.tax)}</td></tr>
 <tr><td colspan="6" class="r">GRAND TOTAL</td><td class="r">${fmt(c.grand)}</td></tr></table>`;

  const words = `<div style="border:1px solid #777;border-left:none;border-right:none;padding:3px 6px;font-size:11px;font-weight:700">Rupees in words: &nbsp;${amountInWords(wordsFor / 100)}</div>`;

  let footer;
  if (isDC) {
    footer = `<table style="margin-top:1mm"><colgroup><col style="width:56%"><col style="width:30%"><col style="width:14%"></colgroup>
<tr><td class="nb" style="border:none"></td><td class="lab">Round Off</td><td class="r">${fmt(c.round)}</td></tr>
<tr><td class="nb" style="border:none"></td><td class="lab">Net Amount</td><td class="r">${fmt(c.net)}</td></tr></table>
${words.replace('border:1px solid #777', 'margin-top:3mm;border:1px solid #777')}
<table><colgroup><col style="width:56%"><col style="width:44%"></colgroup><tr>
<td class="nb" style="border:none;border-right:1px solid #777;vertical-align:top;line-height:2">${bank}</td>
<td class="nb" style="border:none;height:38mm;text-align:center;vertical-align:top">${signBox(0, 28)}</td></tr></table>`;
  } else {
    const list = [['Round Off', c.round], ['Net Amount', c.net], ['Farmer share', c.farmer], ['Total Subsidy', c.sup]].concat(
      type === 'B' ? [['GOI Subsidy', c.goi], ['GOK Subsidy', c.gok]] : [['GOK Subsidy', c.gok], ['GOI Subsidy', c.goi]]
    );
    const bottom = list
      .map(
        (x, i) =>
          `<tr>${i ? '' : `<td rowspan="${list.length}" style="vertical-align:top;line-height:2.4;border-left:1px solid #777">${bank}</td>`}<td class="lab">${x[0]}</td><td class="r">${fmt(x[1])}</td></tr>`
      )
      .join('');
    footer = `<table><colgroup><col style="width:56%"><col style="width:30%"><col style="width:14%"></colgroup>${bottom}</table>
${words}
<table><colgroup><col style="width:56%"><col style="width:44%"></colgroup><tr><td class="nb" style="border:none;height:42mm"></td><td class="nb" style="border:none;border-left:1px solid #777;text-align:center;vertical-align:top;height:42mm">${signBox(0, 30)}</td></tr></table>`;
  }
  return `<section class="doc">${header}${to}${farmer}${items}${footer}</section>`;
}

// A complete printable page for one or more invoice entries.
// entries: [{ rec, kit, inv, dc }]  types: ['A','B','DC']
export function buildPrintPage(entries, types, co, gst, zoom) {
  const body = entries
    .map((e) => types.map((t) => docHTML(e.rec, e.kit, t, { inv: e.inv, dc: e.dc }, co, e.gst != null ? e.gst : gst)).join(''))
    .join('');
  // zoom is only used for the on-screen preview so the A4 page fits its panel; printing never uses it
  const fit = zoom ? `@media screen{body{zoom:${zoom}}}` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><title>KAI invoices</title><style>${CSS}${fit}</style></head><body>${body}</body></html>`;
}
