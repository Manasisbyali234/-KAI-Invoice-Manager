import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Dropdown, DateField, Check, Pill } from '../components/ui';
import InvoicePreview from '../components/InvoicePreview';
import { colors } from '../theme';
import { useApp } from '../store';
import { calcInvoice, fmt } from '../calc';
import { DOC_TYPES } from '../invoiceHtml';

export default function NewInvoice({ savedDraft, onSaved }) {
  const { data, blankRec, kitByName, createInvoices, printEntries, showToast, saveFarmerRecord, updateFarmerRecord } = useApp();
  const { width } = useWindowDimensions();
  const wide = width >= 1180;
  const sm = width < 480;
  const [rec, setRec] = useState(() => savedDraft ? { ...savedDraft.rec } : blankRec());
  const [types, setTypes] = useState(savedDraft ? { ...savedDraft.types } : { A: true, B: true, DC: true });
  const [draftId] = useState(savedDraft ? savedDraft.id : null);
  const [manualInv, setManualInv] = useState('');
  const [batch, setBatch] = useState([]);
  const set = (k) => (v) => setRec((r) => ({ ...r, [k]: v }));
  const kit = kitByName(rec.kit);
  const picked = Object.keys(DOC_TYPES).filter((t) => types[t]);
  const c = useMemo(() => calcInvoice(rec, kit, data.gst), [rec, kit, data.gst]);
  const autoInv = data.num.prefix + data.num.inv;
  const resolvedInv = manualInv.trim() || autoInv;
  const entry = useMemo(() => ({ rec, kit, inv: resolvedInv, dc: data.num.dc, gst: data.gst }), [rec, kit, resolvedInv, data.num.dc, data.gst]);

  const example = () =>
    setRec((r) => ({
      ...r, farmer: 'Yallavva Metri', fid: 'FID1003000004113', sanction: 'FID1003MI266159', village: 'DODDAKOPPA',
      batch: '2026\\1\\16', eway: '1123 3128 3419', recipient: '2907210542', goi: '13307', gok: '8468',
    }));

  const save = () => {
    if (!rec.farmer.trim()) return showToast('Enter the farmer name first.', 'bad');
    if (draftId) {
      updateFarmerRecord(draftId, rec, types);
      showToast('Record updated.');
    } else {
      saveFarmerRecord(rec, types);
      showToast('Saved to Saved History.');
    }
    onSaved && onSaved();
  };

  const addToBatch = () => {
    if (!rec.farmer.trim()) return showToast('Enter the farmer name first.', 'bad');
    setBatch((b) => [...b, { rec: { ...rec }, manualInv: manualInv.trim() }]);
    setRec(blankRec());
    setManualInv('');
    showToast('Added to batch.');
  };

  const removeFromBatch = (i) => setBatch((b) => b.filter((_, idx) => idx !== i));

  const generateAll = async () => {
    const all = batch.length ? batch : [{ rec, manualInv: manualInv.trim() }];
    if (!all[0].rec.farmer.trim()) return showToast('Enter the farmer name first.', 'bad');
    if (!picked.length) return showToast('Tick at least one document to print.', 'bad');
    const made = createInvoices(all);
    setBatch([]);
    setRec(blankRec());
    setManualInv('');
    showToast(made.length > 1 ? `Created ${made.length} invoices` : `Created ${made[0].inv}`);
    try { await printEntries([...made].reverse(), picked); } catch (err) { showToast('Saved, but the print window could not open. Reprint from History.', 'bad'); }
  };

  return (
    <View>
      <PageHeader
        title="New invoice"
        subtitle={sm ? `Next: ${resolvedInv}` : `This will be ${resolvedInv}, delivery challan ${entry.dc}. Numbers are issued automatically when you print.`}
        right={[<Button key="e" label={sm ? 'Example' : 'Fill example'} kind="secondary" onPress={example} />, <Button key="c" label="Clear" kind="secondary" onPress={() => setRec(blankRec())} />]}
      />
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
        <View style={{ width: wide ? 480 : '100%', gap: 18 }}>
          <Card title="Farmer details">
            <Row>
              <Field testID="in-farmer" label="Farmer name" value={rec.farmer} onChangeText={set('farmer')} style={{ flexBasis: '100%' }} />
              <Field label="Invoice No (optional)" value={manualInv} onChangeText={setManualInv} placeholder={autoInv} />
              <Field testID="in-fid" label="FID" value={rec.fid} onChangeText={set('fid')} />
              <Field label="Sanction no" value={rec.sanction} onChangeText={set('sanction')} />
              <Field label="Village" value={rec.village} onChangeText={set('village')} />
              <Field label="Batch no" value={rec.batch} onChangeText={set('batch')} />
              <Dropdown label="Kit" value={rec.kit} options={data.kits.map((k) => k.name)} onChange={set('kit')} style={{ flexBasis: '100%' }} />
              <Field label="E-way bill number" value={rec.eway} onChangeText={set('eway')} />
              <Field label="Recipient ID" value={rec.recipient} onChangeText={set('recipient')} />
            </Row>
          </Card>
          <Card title="Subsidy (₹)">
            <Row>
              <Field testID="in-goi" label="GOI subsidy" value={rec.goi} onChangeText={set('goi')} keyboardType="numeric" />
              <Field testID="in-gok" label="GOK subsidy" value={rec.gok} onChangeText={set('gok')} keyboardType="numeric" />
            </Row>
            <View style={{ marginTop: 14, backgroundColor: colors.brandSoft, borderRadius: 10, padding: 12, gap: 6 }}>
              {[['Sub total', c.sub], ['GST (CGST + SGST)', c.grand - c.sub], ['Net amount', c.net], ['Total subsidy', c.sup]].map(([a, b]) => (
                <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <T style={{ color: colors.muted }}>{a}</T>
                  <T style={{ fontWeight: '600' }}>₹ {fmt(b)}</T>
                </View>
              ))}
              {c.gok > 0 && parseInt(rec.nf) > 0 ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <T style={{ color: colors.muted }}>GOK per farmer ({rec.nf})</T>
                  <T style={{ fontWeight: '600' }}>₹ {fmt(Math.round(c.gok / parseInt(rec.nf)))}</T>
                </View>
              ) : null}
              {c.goi > 0 && parseInt(rec.nf) > 0 ? (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <T style={{ color: colors.muted }}>GOI per farmer ({rec.nf})</T>
                  <T style={{ fontWeight: '600' }}>₹ {fmt(Math.round(c.goi / parseInt(rec.nf)))}</T>
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6 }}>
                <T style={{ fontWeight: '700' }}>Farmer share</T>
                <T style={{ fontWeight: '800', color: c.farmer < 0 ? colors.bad : colors.ink }}>₹ {fmt(c.farmer)}</T>
              </View>
              {c.farmer < 0 ? <Pill label="Subsidy is more than the net amount. Check the figures." kind="bad" /> : null}
            </View>
          </Card>
          <Card title="Delivery and addressee">
            <Row>
              <Field label="To (line 1)" value={rec.to1} onChangeText={set('to1')} style={{ flexBasis: '100%' }} />
              <Field label="To (line 2)" value={rec.to2} onChangeText={set('to2')} />
              <Field label="No of farmers" value={rec.nf} onChangeText={set('nf')} />
              <Field label="Destination (RSK)" value={rec.rsk} onChangeText={set('rsk')} />
              <Field label="Destination place" value={rec.dest} onChangeText={set('dest')} />
              <Field label="Other ref" value={rec.ref} onChangeText={set('ref')} />
            </Row>
          </Card>
          <Card title="Dates and documents">
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', gap: 12, overflow: 'hidden' }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <DateField label="Invoice A" value={rec.dA} onChange={set('dA')} style={{ flexGrow: 0, flexBasis: 'auto', minWidth: 0 }} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <DateField label="Invoice B" value={rec.dB} onChange={set('dB')} style={{ flexGrow: 0, flexBasis: 'auto', minWidth: 0 }} />
                </View>
              </View>
              <DateField label="Delivery challan" value={rec.dC} onChange={set('dC')} style={{ flexBasis: 'auto', minWidth: 0 }} />
            </View>
            <View style={{ marginTop: 12 }}>
              {Object.keys(DOC_TYPES).map((t) => (
                <Check key={t} label={DOC_TYPES[t]} value={types[t]} onChange={(v) => setTypes((s) => ({ ...s, [t]: v }))} />
              ))}
            </View>
            <Button label="Save" kind="secondary" onPress={save} style={{ marginTop: 16, paddingVertical: 13 }} />
            <Button label="Add to batch" kind="secondary" onPress={addToBatch} style={{ marginTop: 8, paddingVertical: 13 }} />
            <Button label={batch.length ? `Generate all ${batch.length + 1} & print` : 'Generate and print'} onPress={generateAll} style={{ marginTop: 8, paddingVertical: 13 }} />
          </Card>
        </View>
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 18 }}>
          {batch.length > 0 && (
            <Card title={`Batch queue (${batch.length})`} right={<Button small label="Clear all" kind="secondary" onPress={() => setBatch([])} />}>
              {batch.map((item, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: i < batch.length - 1 ? 1 : 0, borderBottomColor: colors.line }}>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '600' }}>{item.rec.farmer}</T>
                    <T style={{ color: colors.muted, fontSize: 12 }}>{item.rec.village}{item.rec.fid ? ` · ${item.rec.fid}` : ''}</T>
                  </View>
                  <Button small label="Remove" kind="secondary" onPress={() => removeFromBatch(i)} />
                </View>
              ))}
            </Card>
          )}
          <Card title="Preview" pad={12}>
            <InvoicePreview entry={entry} types={picked.length ? picked : ['A']} co={data.co} gst={data.gst} height={wide ? 1000 : sm ? 480 : 760} />
          </Card>
        </View>
      </View>
    </View>
  );
}

