import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Table, Dropdown, Confirm } from '../components/ui';
import { colors } from '../theme';
import { useApp } from '../store';
import { fmt, isoToDMY, calcInvoice } from '../calc';

export default function CashReceipt() {
  const { data, blankRec, kitByName, createInvoices, printEntries, update, showToast } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [rec, setRec] = useState(() => blankRec());
  const [editEntry, setEditEntry] = useState(null);
  const [editRec, setEditRec] = useState(null);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const PAGE = 25;

  const set = (k) => (v) => setRec((r) => ({ ...r, [k]: v }));
  const setE = (k) => (v) => setEditRec((r) => ({ ...r, [k]: v }));

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.hist.filter(
      (e) => !s || [e.inv, String(e.dc), e.rec.farmer, e.rec.fid, e.rec.village, e.rec.sanction].some((x) => String(x || '').toLowerCase().includes(s))
    );
  }, [data.hist, q]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const rows = list.slice(cur * PAGE, cur * PAGE + PAGE).map((e) => ({ ...e, date: isoToDMY(e.rec.dA) }));

  const pr = (e) => printEntries([e], ['CR']).catch(() => showToast('Could not open the print window.', 'bad'));

  const generate = async () => {
    if (!rec.farmer.trim()) return showToast('Enter the farmer name first.', 'bad');
    const [e] = createInvoices([rec]);
    setRec(blankRec());
    setShowForm(false);
    showToast(`Created ${e.inv}`);
    try { await printEntries([e], ['CR']); } catch { showToast('Saved, but the print window could not open. Reprint below.', 'bad'); }
  };

  const openEdit = (e) => { setEditEntry(e); setEditRec({ ...e.rec }); };

  const saveEdit = () => {
    update((d) => {
      d.hist = d.hist.map((x) => x.id === editEntry.id ? { ...x, rec: editRec } : x);
      return d;
    });
    showToast('Record updated.');
    setEditEntry(null);
  };

  const c = useMemo(() => calcInvoice(rec, kitByName(rec.kit), data.gst), [rec, data.gst]);
  const ec = useMemo(() => editRec ? calcInvoice(editRec, kitByName(editRec.kit), editEntry?.gst ?? data.gst) : null, [editRec, editEntry, data.gst]);

  return (
    <View>
      <PageHeader
        title="Cash Receipts"
        subtitle={`${data.hist.length} invoices available. Print a cash receipt for any invoice.`}
        right={<Button label={showForm ? 'Cancel' : '+ Add'} kind={showForm ? 'secondary' : 'primary'} onPress={() => { setShowForm((v) => !v); setRec(blankRec()); }} />}
      />

      {showForm ? (
        <Card title="New Cash Receipt" style={{ marginBottom: 18 }}>
          <Row>
            <Field label="Farmer name" value={rec.farmer} onChangeText={set('farmer')} style={{ flexBasis: '100%' }} />
            <Field label="FID" value={rec.fid} onChangeText={set('fid')} />
            <Field label="Sanction no" value={rec.sanction} onChangeText={set('sanction')} />
            <Field label="Village" value={rec.village} onChangeText={set('village')} />
            <Field label="Batch no" value={rec.batch} onChangeText={set('batch')} />
            <Dropdown label="Kit" value={rec.kit} options={data.kits.map((k) => k.name)} onChange={set('kit')} style={{ flexBasis: '100%' }} />
            <Field label="Recipient ID" value={rec.recipient} onChangeText={set('recipient')} />
            <Field label="GOI subsidy" value={rec.goi} onChangeText={set('goi')} keyboardType="numeric" />
            <Field label="GOK subsidy" value={rec.gok} onChangeText={set('gok')} keyboardType="numeric" />
          </Row>
          <View style={{ marginTop: 12, backgroundColor: colors.brandSoft, borderRadius: 10, padding: 12, gap: 6 }}>
            {[['Net amount', c.net], ['Total subsidy', c.sup], ['Farmer share', c.farmer]].map(([a, b]) => (
              <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T style={{ color: colors.muted }}>{a}</T>
                <T style={{ fontWeight: '700' }}>₹ {fmt(b)}</T>
              </View>
            ))}
          </View>
          <Button label="Generate & Print Receipt" onPress={generate} style={{ marginTop: 14, paddingVertical: 13 }} />
        </Card>
      ) : null}

      <Card pad={14}>
        <Field solo value={q} onChangeText={(t) => { setQ(t); setPage(0); }} placeholder="Search by invoice number, farmer, FID, village or sanction no" />
      </Card>
      <View style={{ marginTop: 14 }}>
        <Card pad={0}>
          <Table
            mobileCard
            minWidth={900}
            empty={data.hist.length ? 'No invoice matches your search.' : 'Nothing yet. Add one above.'}
            columns={[
              { key: 'inv', label: 'Invoice', flex: 1, render: (r) => <T style={{ fontWeight: '700' }}>{r.inv}</T> },
              { key: 'dc', label: 'DC', flex: 0.5, mobileHide: true },
              { key: 'date', label: 'Date', flex: 0.9 },
              { key: 'farmer', label: 'Farmer', flex: 2, render: (r) => <T numberOfLines={1}>{r.rec.farmer}</T> },
              { key: 'village', label: 'Village', flex: 1.5, mobileHide: true, render: (r) => <T numberOfLines={1}>{r.rec.village}</T> },
              { key: 'net', label: 'Net', flex: 1, align: 'right', render: (r) => <T style={{ textAlign: 'right', fontWeight: '600' }}>{fmt(r.net)}</T> },
              {
                key: 'a', label: 'Action', flex: 1.6,
                render: (r) => (
                  <Row gap={6}>
                    <Button small label="Print Receipt" onPress={() => pr(r)} />
                    <Button small kind="secondary" label="Edit" onPress={() => openEdit(r)} />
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
        width={560}
        visible={!!editEntry}
        title={editEntry ? `Edit  ${editEntry.inv}  ·  ${editEntry.rec.farmer}` : ''}
        confirmLabel="Save changes"
        onCancel={() => setEditEntry(null)}
        onConfirm={saveEdit}
      >
        {editRec ? (
          <View style={{ gap: 0 }}>
            <Row>
              <Field label="Farmer name" value={editRec.farmer} onChangeText={setE('farmer')} style={{ flexBasis: '100%' }} />
              <Field label="FID" value={editRec.fid} onChangeText={setE('fid')} />
              <Field label="Sanction no" value={editRec.sanction} onChangeText={setE('sanction')} />
              <Field label="Village" value={editRec.village} onChangeText={setE('village')} />
              <Field label="Batch no" value={editRec.batch} onChangeText={setE('batch')} />
              <Dropdown label="Kit" value={editRec.kit} options={data.kits.map((k) => k.name)} onChange={setE('kit')} style={{ flexBasis: '100%' }} />
              <Field label="Recipient ID" value={editRec.recipient} onChangeText={setE('recipient')} />
              <Field label="GOI subsidy" value={editRec.goi} onChangeText={setE('goi')} keyboardType="numeric" />
              <Field label="GOK subsidy" value={editRec.gok} onChangeText={setE('gok')} keyboardType="numeric" />
            </Row>
            {ec ? (
              <View style={{ marginTop: 12, backgroundColor: colors.brandSoft, borderRadius: 10, padding: 12, gap: 6 }}>
                {[['Net amount', ec.net], ['Total subsidy', ec.sup], ['Farmer share', ec.farmer]].map(([a, b]) => (
                  <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T style={{ color: colors.muted }}>{a}</T>
                    <T style={{ fontWeight: '700' }}>₹ {fmt(b)}</T>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </Confirm>
    </View>
  );
}
