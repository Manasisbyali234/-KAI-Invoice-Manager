import { Platform, Share } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Print from 'expo-print';
import * as XLSX from 'xlsx';

// ---------- printing ----------
// Web: print from a hidden frame so the page layout is exactly the A4 invoice.
// Phone: expo-print opens the system print / save-as-PDF sheet.
export async function printHtml(html) {
  if (Platform.OS === 'web') {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(frame);
    frame.srcdoc = html;
    await new Promise((res) => (frame.onload = res));
    // give images a moment to decode before the print dialog opens
    await new Promise((res) => setTimeout(res, 250));
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 60000);
  } else {
    await Print.printAsync({ html });
  }
}

// ---------- saving a text file (CSV / JSON backup) ----------
export async function saveTextFile(name, text, mime = 'text/plain') {
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    await Share.share({ message: text, title: name });
  }
}

// ---------- picking and reading files ----------
export async function pickFile(types) {
  const res = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets || !res.assets.length) return null;
  return res.assets[0];
}

async function asBlob(asset) {
  if (asset.file) return asset.file; // web gives the File object directly
  const r = await fetch(asset.uri);
  return r.blob();
}

export async function readText(asset) {
  const blob = await asBlob(asset);
  return blob.text ? blob.text() : new Response(blob).text();
}

export async function readDataUrl(asset) {
  const blob = await asBlob(asset);
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}

// ---------- spreadsheet / CSV rows ----------
export function parseCSV(t) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') {
        if (t[i + 1] === '"') { cur += '"'; i++; } else q = false;
      } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++;
      row.push(cur); cur = ''; rows.push(row); row = [];
    } else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  const clean = rows.filter((r) => r.some((c) => String(c).trim() !== ''));
  if (!clean.length) return [];
  const head = clean[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  return clean.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] == null ? '' : r[i]])));
}

export async function readRowsFromAsset(asset) {
  const name = (asset.name || '').toLowerCase();
  if (/\.xlsx?$/.test(name)) {
    const blob = await asBlob(asset);
    const buf = await new Response(blob).arrayBuffer();
    const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
  }
  return parseCSV(await readText(asset));
}

export function saveExcelFile(name, rows) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Invoices');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    Share.share({ url: URL.createObjectURL(new Blob([buf])), title: name });
  }
}

export const csvCell = (v) => {
  v = String(v == null ? '' : v);
  return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
};
export const toCSV = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
