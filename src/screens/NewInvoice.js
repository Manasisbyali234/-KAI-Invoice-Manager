import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Dropdown, DateField, Check, Pill } from '../components/ui';
import InvoicePreview from '../components/InvoicePreview';
import { colors } from '../theme';
import { useApp } from '../store';
import { calcInvoice, fmt } from '../calc';
import { DOC_TYPES } from '../invoiceHtml';

export default function NewInvoice() {
  const { data, blankRec, kitByName, createInvoices, printEntries, showToast } = useApp();
  const { width } = useWindowDimensions();
  const wide = width >= 1180;
  const [rec, setRec] = useState(blankRec);
  const [types, setTypes] = useState({ A: true, B: true, DC: true });
  const set = (k) => (v) => setRec((r) => ({ ...r, [k]: v }));
  const kit = kitByName(rec.kit);
  const picked = Object.keys(DOC_TYPES).filter((t) => types[t]);
  const c = useMemo(() => calcInvoice(rec, kit, data.gst), [rec, kit, data.gst]);
  const entry = useMemo(() => ({ rec, kit, inv: data.num.prefix + data.num.inv, dc: data.num.dc, gst: data.gst }), [rec, kit, data.num, data.gst]);

  const example = () =>
    setRec((r) => ({
      ...r, farmer: 'Yallavva Metri', fid: 'FID1003000004113', sanction: 'FID1003MI266159', village: 'DODDAKOPPA',
      batch: '2026\\1\\16', eway: '1123 3128 3419', recipient: '2907210542', goi: '13307', gok: '8468',
    }));

  const generate = async () => {
    if (!rec.farmer.trim()) return showToast('Enter the farmer name first.', 'bad');
    if (!picked.length) return showToast('Tick at least one document to print.', 'bad');
    const [e] = createInvoices([rec]);
    setRec(blankRec());
    showToast(`Created ${e.inv}`);
    try { await printEntries([e], picked); } catch (err) { showToast('Saved, but the print window could not open. Reprint from History.', 'bad'); }
  };

  return (
    <View>
      <PageHeader
        title="New invoice"
        subtitle={`This will be ${entry.inv}, delivery challan ${entry.dc}. Numbers are issued automatically when you print.`}
        right={[<Button key="e" label="Fill example" kind="secondary" onPress={example} />, <Button key="c" label="Clear" kind="secondary" onPress={() => setRec(blankRec())} />]}
      />
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
        <View style={{ width: wide ? 480 : '100%', gap: 18 }}>
          <Card title="Farmer details">
            <Row>
              <Field testID="in-farmer" label="Farmer name" value={rec.farmer} onChangeText={set('farmer')} style={{ flexBasis: '100%' }} />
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
            <Row>
              <DateField label="Invoice A" value={rec.dA} onChange={set('dA')} />
              <DateField label="Invoice B" value={rec.dB} onChange={set('dB')} />
              <DateField label="Delivery challan" value={rec.dC} onChange={set('dC')} />
            </Row>
            <View style={{ marginTop: 12 }}>
              {Object.keys(DOC_TYPES).map((t) => (
                <Check key={t} label={DOC_TYPES[t]} value={types[t]} onChange={(v) => setTypes((s) => ({ ...s, [t]: v }))} />
              ))}
            </View>
            <Button label="Generate and print" onPress={generate} style={{ marginTop: 16, paddingVertical: 13 }} />
          </Card>
        </View>
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0 }}>
          <Card title="Preview" pad={12}>
            <InvoicePreview entry={entry} types={picked.length ? picked : ['A']} co={data.co} gst={data.gst} height={wide ? 1000 : 760} />
          </Card>
        </View>
      </View>
    </View>
  );
}
