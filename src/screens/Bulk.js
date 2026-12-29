import React, { useMemo, useState } from 'react';
import { View, Pressable, Modal, ScrollView, useWindowDimensions } from 'react-native';
import { T, Card, PageHeader, Button, Row, Check, DateField, Table, Pill, Field, Dropdown } from '../components/ui';
import InvoicePreview from '../components/InvoicePreview';
import { colors } from '../theme';
import { useApp } from '../store';
import { calcInvoice, fmt, todayISO } from '../calc';
import { DOC_TYPES } from '../invoiceHtml';
import { pickFile, readRowsFromAsset, saveTextFile, toCSV, saveExcelFile } from '../files';

const COLS = [
  ['farmer', 'farmer name', 'farmer', 'name'], ['fid', 'fid'], ['sanction', 'sanction no', 'sanction', 'sanctionno'],
  ['village', 'village'], ['batch', 'batch no', 'batch', 'batchno'], ['kit', 'kit', 'kit name'],
  ['goi', 'goi subsidy', 'goi'], ['gok', 'gok subsidy', 'gok'], ['eway', 'eway bill number', 'eway bill', 'eway'],
  ['recipient', 'recipient id', 'recipient'], ['to1', 'to', 'to line 1'], ['to2', 'to line 2'],
  ['rsk', 'destination', 'rsk'], ['dest', 'destination place', 'place'], ['nf', 'no of farmers', 'farmers'], ['ref', 'other ref'],
  ['_inv', 'invoice no', 'invoice number', 'inv no'],
  ['dA', 'invoice a date', 'date a', 'da'], ['dB', 'invoice b date', 'date b', 'db'], ['dC', 'delivery challan date', 'challan date', 'dc date', 'dc'],
  ['_pA', 'print a', 'print invoice a'], ['_pB', 'print b', 'print invoice b'], ['_pDC', 'print dc', 'print challan'],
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
  const [viewIdx, setViewIdx] = useState(null);
  const [editIdx, setEditIdx] = useState(null);
  const [editRec, setEditRec] = useState(null);
  const [page, setPage] = useState(0);
  const PAGE = 25;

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
      setPage(0);
      if (!recs.length) showToast('No usable rows found. Check the column names.', 'bad');
    } catch (e) {
      showToast('Could not read that file. Use .csv or .xlsx.', 'bad');
    }
  };

  // Extract per-row overrides for dates, print types, invoice no; fall back to card-level defaults.
  const resolveRow = (r) => {
    const isFalsy = (v) => ['no', 'false', '0', ''].includes(String(v).toLowerCase().trim());
    const rowDates = {
      dA: r.dA || dates.dA,
      dB: r.dB || dates.dB,
      dC: r.dC || dates.dC,
    };
    const rowTypes = {
      A:  r._pA  !== undefined ? !isFalsy(r._pA)  : types.A,
      B:  r._pB  !== undefined ? !isFalsy(r._pB)  : types.B,
      DC: r._pDC !== undefined ? !isFalsy(r._pDC) : types.DC,
    };
    const manualInv = r._inv || '';
    const rec = { ...r };
    delete rec._inv; delete rec._pA; delete rec._pB; delete rec._pDC;
    return { rec: { ...rec, ...rowDates }, manualInv, rowTypes };
  };

  const closeView = () => setViewIdx(null);
  const openEdit = (i) => { setEditIdx(i); setEditRec({ ...rows[i] }); };
  const saveEdit = () => { setRows((prev) => prev.map((r, i) => i === editIdx ? { ...editRec } : r)); setEditIdx(null); };
  const setE = (k) => (v) => setEditRec((r) => ({ ...r, [k]: v }));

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

  const templateData = () => {
    const h = ['farmer', 'fid', 'sanction_no', 'village', 'batch_no', 'kit', 'goi_subsidy', 'gok_subsidy', 'eway_bill_number', 'recipient_id', 'to', 'to_line_2', 'destination', 'destination_place', 'no_of_farmers', 'other_ref', 'invoice_no', 'invoice_a_date', 'invoice_b_date', 'delivery_challan_date', 'print_a', 'print_b', 'print_dc'];
    const d = data.def;
    const today = dates.dA;
    const row = ['Yallavva Metri', 'FID1003000004113', 'FID1003MI266159', 'DODDAKOPPA', '2026\\1\\16', data.kits[0].name, 13307, 8468, '1123 3128 3419', '2907210542', d.to1, d.to2, d.rsk, d.dest, d.nf, d.ref, '', today, today, today, 'yes', 'yes', 'yes'];
    return [h, row];
  };
  const templateCSV = async () => { const [h, row] = templateData(); await saveTextFile('KAI bulk template.csv', toCSV([h, row]), 'text/csv'); };
  const templateXLSX = async () => { await saveExcelFile('KAI bulk template.xlsx', templateData()); };

  const run = async () => {
    const resolved = rows.map(resolveRow);
    const anyPrint = resolved.some((r) => Object.values(r.rowTypes).some(Boolean));
    if (!anyPrint && !picked.length) return showToast('Tick at least one document to print.', 'bad');
    setBusy(true);
    const made = createInvoices(resolved.map(({ rec, manualInv }) => ({ rec, manualInv })));
    const first = made[made.length - 1].inv, last = made[0].inv;
    setRows(null);
    setFileName('');
    showToast(`Created ${made.length} invoices, ${first} to ${last}`);
    try {
      // Group consecutive rows that share the same print-type set to minimise print windows.
      const groups = [];
      made.forEach((entry, i) => {
        const pt = Object.keys(DOC_TYPES).filter((t) => resolved[i].rowTypes[t]);
        if (!pt.length) return;
        const key = pt.join(',');
        if (groups.length && groups[groups.length - 1].key === key) groups[groups.length - 1].entries.push(entry);
        else groups.push({ key, pt, entries: [entry] });
      });
      for (const g of groups) await printEntries([...g.entries].reverse(), g.pt);
    } catch (e) { showToast('Saved. The print window could not open, reprint from History.', 'bad'); }
    setBusy(false);
  };

  // Build a preview entry for the view modal
  const viewEntry = viewIdx !== null && checked[viewIdx]
    ? (() => { const r = checked[viewIdx]; const kit = kitByName(r.kit); return { rec: r, kit, inv: r._inv || (data.num.prefix + (data.num.inv + viewIdx)), dc: data.num.dc + viewIdx, gst: data.gst }; })()
    : null;

  const n = rows ? rows.length : 0;
  return (
    <View>
      <PageHeader title="Bulk upload" subtitle={sm ? 'One row per farmer.' : 'One row per farmer. Every row gets its own invoice and delivery challan number.'} right={<View style={{ flexDirection: 'row', gap: 8 }}><Button label={sm ? 'CSV' : 'Template (CSV)'} kind="secondary" onPress={templateCSV} /><Button label={sm ? 'Excel' : 'Template (Excel)'} kind="secondary" onPress={templateXLSX} /></View>} />
      <Card title="1. Choose your file">
        <Pressable onPress={choose} style={({ hovered }) => ({ borderWidth: 2, borderStyle: 'dashed', borderColor: hovered ? colors.brand : colors.line, borderRadius: 12, padding: 28, alignItems: 'center', backgroundColor: hovered ? colors.brandSoft : '#fbfdfb' })}>
          <T style={{ fontWeight: '700', fontSize: 15 }}>{fileName ? `Loaded ${fileName}` : 'Click to choose a .csv or .xlsx file'}</T>
          <T style={{ color: colors.muted, marginTop: 4 }}>{n ? `${n} farmers found. Choose another file to replace it.` : 'Use the template so the column names match.'}</T>
        </Pressable>
        <T style={{ color: colors.muted, fontSize: 12, marginTop: 12, lineHeight: 18 }}>
          Needed columns: farmer, fid, sanction_no, village, batch_no, goi_subsidy, gok_subsidy, eway_bill_number, recipient_id. Optional: kit, to, to_line_2, destination, destination_place, no_of_farmers, other_ref, invoice_no, invoice_a_date, invoice_b_date, delivery_challan_date, print_a, print_b, print_dc. Blank optional cells use your defaults from Settings.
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
                { key: 'a', label: 'Actions', flex: 1.6, render: (r) => (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Button small label="View" kind="secondary" onPress={() => setViewIdx(r.id)} />
                    <Button small label="Edit" kind="secondary" onPress={() => openEdit(r.id)} />
                  </View>
                )},
              ]}
              rows={checked.slice(page * PAGE, page * PAGE + PAGE)}
            />
            {n > PAGE ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 12, alignItems: 'center' }}>
                <Pressable onPress={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                  style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: colors.line, opacity: page === 0 ? 0.35 : 1 }}>
                  <T>‹</T>
                </Pressable>
                {Array.from({ length: Math.ceil(n / PAGE) }, (_, i) => (
                  <Pressable key={i} onPress={() => setPage(i)}
                    style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1,
                      borderColor: i === page ? colors.brand : colors.line,
                      backgroundColor: i === page ? colors.brandSoft : 'transparent' }}>
                    <T style={{ fontWeight: i === page ? '700' : '400' }}>{i + 1}</T>
                  </Pressable>
                ))}
                <Pressable onPress={() => setPage((p) => Math.min(Math.ceil(n / PAGE) - 1, p + 1))} disabled={page >= Math.ceil(n / PAGE) - 1}
                  style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: colors.line, opacity: page >= Math.ceil(n / PAGE) - 1 ? 0.35 : 1 }}>
                  <T>›</T>
                </Pressable>
                <T style={{ color: colors.muted, marginLeft: 4 }}>Showing {page * PAGE + 1}–{Math.min(page * PAGE + PAGE, n)} of {n}</T>
              </View>
            ) : null}
          </Card>

          {/* ── View / Print modal ── */}
          <Modal transparent visible={viewIdx !== null} animationType="fade" onRequestClose={closeView}>
            <View style={{ flex: 1, backgroundColor: 'rgba(10,25,16,0.55)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
              <View style={{ backgroundColor: '#fff', borderRadius: 14, width: '100%', maxWidth: 860, maxHeight: '92%', overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#dbe3d8' }}>
                  <T style={{ fontWeight: '700', fontSize: 16 }}>{viewEntry ? checked[viewIdx]?.farmer : ''}</T>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button small label="Print" onPress={async () => { if (!viewEntry) return; const pt = Object.keys(DOC_TYPES).filter((t) => types[t]); if (!pt.length) return showToast('Tick at least one document type.', 'bad'); try { await printEntries([viewEntry], pt); } catch (e) {} }} />
                    <Button small label="Close" kind="secondary" onPress={closeView} />
                  </View>
                </View>
                <ScrollView style={{ padding: 12 }}>
                  {viewEntry ? <InvoicePreview entry={viewEntry} types={Object.keys(DOC_TYPES).filter((t) => types[t]).length ? Object.keys(DOC_TYPES).filter((t) => types[t]) : ['A']} co={data.co} gst={data.gst} height={700} /> : null}
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* ── Edit modal ── */}
          <Modal transparent visible={editIdx !== null} animationType="fade" onRequestClose={() => setEditIdx(null)}>
            <View style={{ flex: 1, backgroundColor: 'rgba(10,25,16,0.55)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
              <View style={{ backgroundColor: '#fff', borderRadius: 14, width: '100%', maxWidth: 600, maxHeight: '92%', overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: '#dbe3d8' }}>
                  <T style={{ fontWeight: '700', fontSize: 16 }}>Edit row {editIdx !== null ? editIdx + 1 : ''}</T>
                  <Button small label="Close" kind="secondary" onPress={() => setEditIdx(null)} />
                </View>
                {editRec ? (
                  <ScrollView style={{ padding: 16 }}>
                    <Row>
                      <Field label="Farmer name" value={editRec.farmer} onChangeText={setE('farmer')} style={{ flexBasis: '100%' }} />
                      <Field label="FID" value={editRec.fid} onChangeText={setE('fid')} />
                      <Field label="Sanction no" value={editRec.sanction} onChangeText={setE('sanction')} />
                      <Field label="Village" value={editRec.village} onChangeText={setE('village')} />
                      <Field label="Batch no" value={editRec.batch} onChangeText={setE('batch')} />
                      <Dropdown label="Kit" value={editRec.kit} options={data.kits.map((k) => k.name)} onChange={setE('kit')} style={{ flexBasis: '100%' }} />
                      <Field label="GOI subsidy" value={editRec.goi} onChangeText={setE('goi')} keyboardType="numeric" />
                      <Field label="GOK subsidy" value={editRec.gok} onChangeText={setE('gok')} keyboardType="numeric" />
                      <Field label="E-way bill" value={editRec.eway} onChangeText={setE('eway')} />
                      <Field label="Recipient ID" value={editRec.recipient} onChangeText={setE('recipient')} />
                      <Field label="To (line 1)" value={editRec.to1} onChangeText={setE('to1')} style={{ flexBasis: '100%' }} />
                      <Field label="To (line 2)" value={editRec.to2} onChangeText={setE('to2')} />
                      <Field label="No of farmers" value={editRec.nf} onChangeText={setE('nf')} />
                      <Field label="Destination (RSK)" value={editRec.rsk} onChangeText={setE('rsk')} />
                      <Field label="Destination place" value={editRec.dest} onChangeText={setE('dest')} />
                      <Field label="Other ref" value={editRec.ref} onChangeText={setE('ref')} />
                      <Field label="Invoice no (optional)" value={editRec._inv || ''} onChangeText={setE('_inv')} />
                      <DateField label="Invoice A date" value={editRec.dA} onChange={setE('dA')} />
                      <DateField label="Invoice B date" value={editRec.dB} onChange={setE('dB')} />
                      <DateField label="Delivery challan date" value={editRec.dC} onChange={setE('dC')} />
                    </Row>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                      <Button label="Save changes" onPress={saveEdit} />
                      <Button label="Cancel" kind="secondary" onPress={() => setEditIdx(null)} />
                    </View>
                  </ScrollView>
                ) : null}
              </View>
            </View>
          </Modal>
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
