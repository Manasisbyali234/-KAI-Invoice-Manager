import React, { useMemo, useState } from 'react';
import { View, Pressable, useWindowDimensions } from 'react-native';
import { T, Card, PageHeader, Button, Row, Check, DateField, Table, Pill } from '../components/ui';
import { colors } from '../theme';
import { useApp } from '../store';
import { calcInvoice, fmt, todayISO } from '../calc';
import { DOC_TYPES } from '../invoiceHtml';
import { pickFile, readRowsFromAsset, saveTextFile, toCSV } from '../files';

const COLS = [
  ['farmer', 'farmer name', 'farmer', 'name'], ['fid', 'fid'], ['sanction', 'sanction no', 'sanction', 'sanctionno'],
  ['village', 'village'], ['batch', 'batch no', 'batch', 'batchno'], ['kit', 'kit', 'kit name'],
  ['goi', 'goi subsidy', 'goi'], ['gok', 'gok subsidy', 'gok'], ['eway', 'eway bill number', 'eway bill', 'eway'],
  ['recipient', 'recipient id', 'recipient'], ['to1', 'to', 'to line 1'], ['to2', 'to line 2'],
  ['rsk', 'destination', 'rsk'], ['dest', 'destination place', 'place'], ['nf', 'no of farmers', 'farmers'], ['ref', 'other ref'],
];
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIAS = {};
COLS.forEach((c) => c.slice(1).forEach((a) => (ALIAS[norm(a)] = c[0])));

export default function Bulk() {
  const { data, blankRec, kitByName, createInvoices, printEntries, showToast } = useApp();
  const { width } = useWindowDimensions();
  const sm = width < 480;
  const [rows, setRows] = useState(null);
  const [fileName, setFileName] = useState('');
  const [dates, setDates] = useState({ dA: todayISO(), dB: todayISO(), dC: todayISO() });
  const [types, setTypes] = useState({ A: true, B: true, DC: true });
  const [busy, setBusy] = useState(false);

  const choose = async () => {
    try {
      const a = await pickFile(['text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '*/*']);
      if (!a) return;
      const objs = await readRowsFromAsset(a);
      const base = blankRec();
      const recs = objs
        .map((o) => {
          const r = { ...base };
          Object.keys(o).forEach((k) => {
            const f = ALIAS[norm(k)];
            if (f && String(o[k]).trim() !== '') r[f] = String(o[k]).trim();
          });
          return r;
        })
        .filter((r) => r.farmer || r.fid);
      setRows(recs);
      setFileName(a.name || '');
      if (!recs.length) showToast('No usable rows found. Check the column names.', 'bad');
    } catch (e) {
      showToast('Could not read that file. Use .csv or .xlsx.', 'bad');
    }
  };

  const checked = useMemo(
    () =>
      (rows || []).map((r, i) => {
        const kitFound = data.kits.some((k) => k.name.toLowerCase() === String(r.kit).toLowerCase());
        const kit = kitByName(r.kit);
        const c = calcInvoice(r, kit, data.gst);
        const issues = [];
        if (!r.farmer) issues.push('no name');
        if (!r.fid) issues.push('no FID');
        if (!kitFound) issues.push('kit not found, using ' + data.kits[0].name);
        if (!c.goi && !c.gok) issues.push('no subsidy');
        if (c.farmer < 0) issues.push('subsidy above net');
        return { id: i, n: i + 1, ...r, kitName: kit.name, net: c.net, goiP: c.goi, gokP: c.gok, share: c.farmer, issues };
      }),
    [rows, data.kits, data.gst]
  );
  const picked = Object.keys(DOC_TYPES).filter((t) => types[t]);
  const bad = checked.filter((r) => r.issues.length).length;

  const template = async () => {
    const h = ['farmer', 'fid', 'sanction_no', 'village', 'batch_no', 'kit', 'goi_subsidy', 'gok_subsidy', 'eway_bill_number', 'recipient_id', 'to', 'to_line_2', 'destination', 'destination_place', 'no_of_farmers', 'other_ref'];
    const d = data.def;
    const row = ['Yallavva Metri', 'FID1003000004113', 'FID1003MI266159', 'DODDAKOPPA', '2026\\1\\16', data.kits[0].name, 13307, 8468, '1123 3128 3419', '2907210542', d.to1, d.to2, d.rsk, d.dest, d.nf, d.ref];
    await saveTextFile('KAI bulk template.csv', toCSV([h, row]), 'text/csv');
  };

  const run = async () => {
    if (!picked.length) return showToast('Tick at least one document to print.', 'bad');
    setBusy(true);
    const made = createInvoices(rows.map((r) => ({ ...r, ...dates })));
    const first = made[made.length - 1].inv, last = made[0].inv;
    setRows(null);
    setFileName('');
    showToast(`Created ${made.length} invoices, ${first} to ${last}`);
    try { await printEntries([...made].reverse(), picked); } catch (e) { showToast('Saved. The print window could not open, reprint from History.', 'bad'); }
    setBusy(false);
  };

  const n = rows ? rows.length : 0;
  return (
    <View>
      <PageHeader title="Bulk upload" subtitle={sm ? 'One row per farmer.' : 'One row per farmer. Every row gets its own invoice and delivery challan number.'} right={<Button label={sm ? 'Template' : 'Download template (CSV)'} kind="secondary" onPress={template} />} />
      <Card title="1. Choose your file">
        <Pressable onPress={choose} style={({ hovered }) => ({ borderWidth: 2, borderStyle: 'dashed', borderColor: hovered ? colors.brand : colors.line, borderRadius: 12, padding: 28, alignItems: 'center', backgroundColor: hovered ? colors.brandSoft : '#fbfdfb' })}>
          <T style={{ fontWeight: '700', fontSize: 15 }}>{fileName ? `Loaded ${fileName}` : 'Click to choose a .csv or .xlsx file'}</T>
          <T style={{ color: colors.muted, marginTop: 4 }}>{n ? `${n} farmers found. Choose another file to replace it.` : 'Use the template so the column names match.'}</T>
        </Pressable>
        <T style={{ color: colors.muted, fontSize: 12, marginTop: 12, lineHeight: 18 }}>
          Needed columns: farmer, fid, sanction_no, village, batch_no, goi_subsidy, gok_subsidy, eway_bill_number, recipient_id. Optional: kit, to, to_line_2, destination, destination_place, no_of_farmers, other_ref. Blank optional cells use your defaults from Settings.
        </T>
      </Card>
      {rows ? (
        <View style={{ gap: 18, marginTop: 18 }}>
          <Card title={`2. Check the rows (${n})`} pad={0} right={bad ? <Pill label={`${bad} need a look`} kind="warn" /> : <Pill label="All rows OK" />}>
            <Table
              mobileCard
              minWidth={900}
              columns={[
                { key: 'n', label: '#', flex: 0.4 },
                { key: 'farmer', label: 'Farmer', flex: 1.8 },
                { key: 'fid', label: 'FID', flex: 1.7 },
                { key: 'village', label: 'Village', flex: 1.2 },
                { key: 'goiP', label: 'GOI', flex: 1, align: 'right', render: (r) => <T style={{ textAlign: 'right' }}>{fmt(r.goiP)}</T> },
                { key: 'gokP', label: 'GOK', flex: 1, align: 'right', render: (r) => <T style={{ textAlign: 'right' }}>{fmt(r.gokP)}</T> },
                { key: 'net', label: 'Net', flex: 1.1, align: 'right', render: (r) => <T style={{ textAlign: 'right', fontWeight: '600' }}>{fmt(r.net)}</T> },
                { key: 'share', label: 'Farmer share', flex: 1.1, align: 'right', render: (r) => <T style={{ textAlign: 'right' }}>{fmt(r.share)}</T> },
                { key: 'issues', label: 'Check', flex: 2, render: (r) => (r.issues.length ? <Pill label={r.issues.join(', ')} kind="warn" /> : <Pill label="OK" />) },
              ]}
              rows={checked.slice(0, 200)}
            />
            {n > 200 ? <T style={{ color: colors.muted, padding: 12 }}>Showing the first 200 of {n} rows. All rows will be created.</T> : null}
          </Card>
          <Card title="3. Dates, documents and print">
            <Row>
              <DateField label="Invoice A date" value={dates.dA} onChange={(v) => setDates((d) => ({ ...d, dA: v }))} />
              <DateField label="Invoice B date" value={dates.dB} onChange={(v) => setDates((d) => ({ ...d, dB: v }))} />
              <DateField label="Delivery challan date" value={dates.dC} onChange={(v) => setDates((d) => ({ ...d, dC: v }))} />
            </Row>
            <View style={{ marginTop: 12 }}>
              {Object.keys(DOC_TYPES).map((t) => (
                <Check key={t} label={DOC_TYPES[t]} value={types[t]} onChange={(v) => setTypes((s) => ({ ...s, [t]: v }))} />
              ))}
            </View>
            <T style={{ color: colors.muted, marginTop: 12 }}>
              This will create invoices {data.num.prefix}{data.num.inv} to {data.num.prefix}{data.num.inv + n - 1} and delivery challans {data.num.dc} to {data.num.dc + n - 1}, {n * picked.length} pages in total.
            </T>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              <Button label={`Generate all ${n} and print`} onPress={run} disabled={busy || !n} style={{ paddingVertical: 13, paddingHorizontal: 22 }} />
              <Button label="Cancel" kind="secondary" onPress={() => { setRows(null); setFileName(''); }} />
            </View>
          </Card>
        </View>
      ) : null}
    </View>
  );
}
