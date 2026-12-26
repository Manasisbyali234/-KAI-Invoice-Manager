// Money is handled in paise (integers) so totals never drift by a rupee.

export const toPaise = (v) =>
  Math.round((parseFloat(String(v == null ? '' : v).replace(/,/g, '')) || 0) * 100);

export const fmt = (p) =>
  (p / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function amountInWords(n) {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x) => (x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : ''));
  const three = (x) =>
    (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  n = Math.max(0, Math.round(n));
  if (!n) return 'Rupees Zero Only';
  const out = [];
  const cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1e3) % 100, rest = n % 1000;
  if (cr) out.push(three(cr) + ' Crore');
  if (lk) out.push(two(lk) + ' Lakh');
  if (th) out.push(two(th) + ' Thousand');
  if (rest) out.push(three(rest));
  return 'Rupees ' + out.join(' ') + ' Only';
}

// Same rules as the existing KAI invoices:
// grand total = sub total + CGST + SGST, net amount = grand total rounded to the nearest rupee.
export function calcInvoice(rec, kit, gstRate) {
  const rows = kit.items.map((i) => ({
    ...i,
    amt: Math.round(toPaise(i.rate) * (parseFloat(i.qty) || 0)),
  }));
  const sub = rows.reduce((s, x) => s + x.amt, 0);
  const tax = Math.round((sub * gstRate) / 100 + 1e-7);
  const grand = sub + Math.round((sub * 2 * gstRate) / 100 + 1e-7);
  const net = Math.round(grand / 100) * 100;
  const goi = toPaise(rec.goi);
  const gok = toPaise(rec.gok);
  return { rows, sub, tax, grand, round: net - grand, net, goi, gok, sup: goi + gok, farmer: net - goi - gok };
}

// ---- dates (stored as YYYY-MM-DD, shown as DD-MM-YYYY like the printed invoices)
export const todayISO = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
export const isoToDMY = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? m[3] + '-' + m[2] + '-' + m[1] : iso || '';
};
export const dmyToISO = (txt) => {
  const m = /^\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\s*$/.exec(txt || '');
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
};
