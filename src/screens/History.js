import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Table, Confirm, Pill } from '../components/ui';
import InvoicePreview from '../components/InvoicePreview';
import { colors, BP } from '../theme';
import { useApp } from '../store';
import { fmt, calcInvoice, isoToDMY } from '../calc';
import { saveTextFile, toCSV, saveExcelFile } from '../files';

export default function History() {
  const { data, update, printEntries, entryToPrintable, showToast } = useApp();
  const { width } = useWindowDimensions();
  const sm = width < BP.sm;
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [del, setDel] = useState(null);
  const [view, setView] = useState(null);
  const PAGE = 25;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.hist.filter(
      (e) => !s || [e.inv, String(e.dc), e.rec.farmer, e.rec.fid, e.rec.village, e.rec.sanction].some((x) => String(x || '').toLowerCase().includes(s))
    );
  }, [data.hist, q]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const rows = list.slice(cur * PAGE, cur * PAGE + PAGE).map((e) => ({ ...e, date: isoToDMY(e.rec.dA), farmerName: e.rec.farmer }));

  const pr = (e, t) => printEntries([e], t).catch(() => showToast('Could not open the print window.', 'bad'));

  const H = ['invoice', 'dc', 'date_a', 'date_b', 'date_dc', 'farmer', 'fid', 'sanction_no', 'village', 'batch_no', 'kit', 'goi', 'gok', 'net', 'farmer_share'];
  const buildRows = () => [H, ...data.hist.map((e) => {
    const c = calcInvoice(e.rec, data.snaps[e.snap], e.gst);
    return [e.inv, e.dc, e.rec.dA, e.rec.dB, e.rec.dC, e.rec.farmer, e.rec.fid, e.rec.sanction, e.rec.village, e.rec.batch, e.rec.kit, c.goi / 100, c.gok / 100, c.net / 100, c.farmer / 100];
  })];

  const exportCsv = async () => {
    const rows = buildRows();
    await saveTextFile('KAI invoices.csv', toCSV(rows), 'text/csv');
  };

  const exportXlsx = () => saveExcelFile('KAI invoices.xlsx', buildRows());

  return (
    <View>
      <PageHeader
        title="History"
        subtitle={`${data.hist.length} invoices created.`}
        right={
          <Row gap={8}>
            {!sm && <Button label="Export CSV" kind="secondary" onPress={exportCsv} />}
            {!sm && <Button label="Export Excel" kind="secondary" onPress={exportXlsx} />}
            {sm && <Button label="CSV" kind="secondary" small onPress={exportCsv} />}
            {sm && <Button label="Excel" kind="secondary" small onPress={exportXlsx} />}
          </Row>
        }
      />
      <Card pad={14}>
        <Field solo testID="hist-search" value={q} onChangeText={(t) => { setQ(t); setPage(0); }} placeholder="Search by invoice number, farmer, FID, village or sanction no" />
      </Card>
      <View style={{ marginTop: 14 }}>
        <Card pad={0}>
          <Table
            mobileCard
            minWidth={980}
            empty={data.hist.length ? 'No invoice matches your search.' : 'Nothing yet. Invoices appear here after you generate them.'}
            columns={[
              { key: 'inv', label: 'Invoice', flex: 1, render: (r) => <T style={{ fontWeight: '700' }}>{r.inv}</T> },
              { key: 'dc', label: 'DC', flex: 0.5, mobileHide: true },
              { key: 'date', label: 'Date', flex: 0.9 },
              { key: 'farmerName', label: 'Farmer', flex: 1.8 },
              { key: 'fid', label: 'FID', flex: 1.6, mobileHide: true, render: (r) => <T numberOfLines={1}>{r.rec.fid}</T> },
              { key: 'net', label: 'Net', flex: 1, align: 'right', render: (r) => <T style={{ textAlign: 'right', fontWeight: '600' }}>{fmt(r.net)}</T> },
              {
                key: 'a', label: 'Actions', flex: 3.4,
                render: (r) => (
                  <Row gap={6}>
                    <Button small kind="secondary" label="View" onPress={() => setView(r)} />
                    <Button small label="Print all" onPress={() => pr(r, ['A', 'B', 'DC'])} />
                    <Button small kind="secondary" label="A" onPress={() => pr(r, ['A'])} />
                    <Button small kind="secondary" label="B" onPress={() => pr(r, ['B'])} />
                    <Button small kind="secondary" label="DC" onPress={() => pr(r, ['DC'])} />
                    <Button small kind="secondary" label="Receipt" onPress={() => pr(r, ['CR'])} />
                    <Button small kind="danger" label="Delete" onPress={() => setDel(r)} />
                  </Row>
                ),
              },
            ]}
            rows={rows}
          />
          {pages > 1 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, flexWrap: 'wrap', gap: 8 }}>
              <T style={{ color: colors.muted }}>Page {cur + 1} of {pages} · {list.length} results</T>
              <Row gap={8}>
                <Button small kind="secondary" label="Previous" disabled={cur === 0} onPress={() => setPage(cur - 1)} />
                <Button small kind="secondary" label="Next" disabled={cur >= pages - 1} onPress={() => setPage(cur + 1)} />
              </Row>
            </View>
          ) : null}
        </Card>
      </View>

      <Confirm
        visible={!!del}
        danger
        title={del ? `Delete ${del.inv}?` : ''}
        body="This removes the invoice from the list. The number is not reused, so there will be a gap in the sequence. This cannot be undone."
        confirmLabel="Delete invoice"
        onCancel={() => setDel(null)}
        onConfirm={() => { update((d) => { d.hist = d.hist.filter((x) => x.id !== del.id); return d; }); showToast(`Deleted ${del.inv}`); setDel(null); }}
      />
      <Confirm width={880} visible={!!view} title={view ? `${view.inv}  ·  ${view.rec.farmer}` : ''} confirmLabel="Print all" onCancel={() => setView(null)} onConfirm={() => { const v = view; setView(null); pr(v, ['A', 'B', 'DC']); }}>
        {view ? (
          <View style={{ width: '100%' }}>
            <InvoicePreview entry={entryToPrintable(view)} types={['A']} co={data.co} gst={view.gst} height={420} />
            <T style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Showing Invoice A. Print all gives A, B and the delivery challan.</T>
          </View>
        ) : null}
      </Confirm>
    </View>
  );
}
