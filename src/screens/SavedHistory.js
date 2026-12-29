import React, { useMemo, useState } from 'react';
import { View, Modal } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Table, Confirm } from '../components/ui';
import InvoicePreview from '../components/InvoicePreview';
import { colors } from '../theme';
import { useApp } from '../store';
import { fmt, calcInvoice, isoToDMY } from '../calc';
import { DOC_TYPES } from '../invoiceHtml';
import NewInvoice from './NewInvoice';

export default function SavedHistory() {
  const { data, deleteFarmerRecord, createInvoices, printEntries, kitByName, showToast } = useApp();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [del, setDel] = useState(null);
  const [view, setView] = useState(null);
  const [editing, setEditing] = useState(null);
  const PAGE = 25;

  const records = data.savedFarmerRecords || [];

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return records.filter((r) =>
      !s || [r.rec.farmer, r.rec.fid, r.rec.sanction].some((x) => String(x || '').toLowerCase().includes(s))
    );
  }, [records, q]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const rows = list.slice(cur * PAGE, cur * PAGE + PAGE);

  const printRecord = async (r, types) => {
    if (!r.rec.farmer.trim()) return showToast('No farmer name in this record.', 'bad');
    const [e] = createInvoices([r.rec]);
    showToast(`Created ${e.inv}`);
    try { await printEntries([e], types); } catch { showToast('Saved, but print window could not open. Reprint from History.', 'bad'); }
    setView(null);
  };

  if (editing) {
    return <NewInvoice savedDraft={editing} onSaved={() => setEditing(null)} />;
  }

  return (
    <View>
      <PageHeader
        title="Saved History"
        subtitle={`${records.length} saved farmer record${records.length !== 1 ? 's' : ''}. Generate and print when ready.`}
      />
      <Card pad={14}>
        <Field
          solo
          value={q}
          onChangeText={(t) => { setQ(t); setPage(0); }}
          placeholder="Search by farmer name, FID or sanction number"
        />
      </Card>
      <View style={{ marginTop: 14 }}>
        <Card pad={0}>
          <Table
            mobileCard
            minWidth={980}
            empty={records.length ? 'No record matches your search.' : 'Nothing saved yet. Fill a farmer form and click Save.'}
            columns={[
              { key: 'farmer', label: 'Farmer', flex: 1.8, render: (r) => <T style={{ fontWeight: '700' }} numberOfLines={1}>{r.rec.farmer}</T> },
              { key: 'fid', label: 'FID', flex: 1.6, mobileHide: true, render: (r) => <T numberOfLines={1}>{r.rec.fid}</T> },
              { key: 'sanction', label: 'Sanction No', flex: 1.6, mobileHide: true, render: (r) => <T numberOfLines={1}>{r.rec.sanction}</T> },
              { key: 'village', label: 'Village', flex: 1.2, render: (r) => <T numberOfLines={1}>{r.rec.village}</T> },
              { key: 'kit', label: 'Kit', flex: 1.4, mobileHide: true, render: (r) => <T numberOfLines={1}>{r.rec.kit}</T> },
              {
                key: 'net', label: 'Net Amt', flex: 0.9, align: 'right',
                render: (r) => {
                  const kit = data.snaps
                    ? Object.values(data.snaps).find((s) => s.name === r.rec.kit) || kitByName(r.rec.kit)
                    : kitByName(r.rec.kit);
                  const c = calcInvoice(r.rec, kit, data.gst);
                  return <T style={{ textAlign: 'right', fontWeight: '600' }}>₹ {fmt(c.net)}</T>;
                },
              },
              {
                key: 'savedAt', label: 'Saved', flex: 1, mobileHide: true,
                render: (r) => <T style={{ color: colors.muted, fontSize: 12 }}>{isoToDMY(r.savedAt?.slice(0, 10))}</T>,
              },
              {
                key: 'a', label: 'Actions', flex: 2.8,
                render: (r) => (
                  <Row gap={6}>
                    <Button small kind="secondary" label="View" onPress={() => setView(r)} />
                    <Button small kind="secondary" label="Edit" onPress={() => setEditing(r)} />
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

      {view ? (
        <Modal transparent visible animationType="fade" onRequestClose={() => setView(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(10,25,16,0.45)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 14, width: '100%', maxWidth: 860, overflow: 'hidden', maxHeight: '92%' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.line, flexWrap: 'wrap', gap: 8 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T style={{ fontSize: 16, fontWeight: '700' }} numberOfLines={1}>{view.rec.farmer}</T>
                  <T style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>FID: {view.rec.fid} · {view.rec.village}</T>
                </View>
                <Button small kind="secondary" label="Close" onPress={() => setView(null)} />
              </View>
              <View style={{ padding: 16 }}>
                <InvoicePreview
                  entry={{ rec: view.rec, kit: kitByName(view.rec.kit), inv: data.num.prefix + data.num.inv, dc: data.num.dc, gst: data.gst }}
                  types={['A']}
                  co={data.co}
                  gst={data.gst}
                  height={340}
                />
                <T style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>Preview shows Invoice A. Numbers are assigned when you print.</T>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16, paddingTop: 0, borderTopWidth: 1, borderTopColor: colors.line }}>
                <Button label="Print all (A + B + DC)" onPress={() => printRecord(view, ['A', 'B', 'DC'])} />
                {Object.keys(DOC_TYPES).map((t) => (
                  <Button key={t} kind="secondary" label={`Print ${t}`} onPress={() => printRecord(view, [t])} />
                ))}
                <Button kind="secondary" label="Edit" onPress={() => { setEditing(view); setView(null); }} />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}

      <Confirm
        visible={!!del}
        danger
        title={del ? `Delete record for ${del.rec.farmer}?` : ''}
        body="This removes the saved record permanently. This cannot be undone."
        confirmLabel="Delete record"
        onCancel={() => setDel(null)}
        onConfirm={() => { deleteFarmerRecord(del.id); showToast('Record deleted.'); setDel(null); }}
      />
    </View>
  );
}
