import React, { useMemo, useState } from 'react';
import { View, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Dropdown, DateField, Check, Pill } from '../components/ui';
import { colors, radius, BP } from '../theme';
import { useApp } from '../store';
import { calcInvoice, fmt } from '../calc';
import { DOC_TYPES } from '../invoiceHtml';

// ── Vertical divider between sections ──────────────────────────────────────
function VDivider() {
  return <View style={{ width: 1, backgroundColor: colors.line, alignSelf: 'stretch', marginHorizontal: 4 }} />;
}

// ── Section heading inside the unified card ─────────────────────────────────
function SectionTitle({ label }) {
  return (
    <T style={{ fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 14 }}>
      {label}
    </T>
  );
}

// ── Compact amount summary box ───────────────────────────────────────────────
function SummaryBox({ label, value, bold, tone }) {
  return (
    <View style={{ flex: 1, minWidth: 110, backgroundColor: colors.brandSoft, borderRadius: radius.md, padding: 12, alignItems: 'center' }}>
      <T style={{ fontSize: 11, fontWeight: '600', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4, textAlign: 'center' }}>{label}</T>
      <T style={{ fontSize: 15, fontWeight: bold ? '800' : '700', color: tone || colors.ink }}>₹ {fmt(value)}</T>
    </View>
  );
}

export default function BatchInvoice() {
  const { data, blankRec, kitByName, createInvoices, printEntries, showToast, saveFarmerRecord, deleteFarmerRecord } = useApp();
  const { width } = useWindowDimensions();
  const isDesktop = width >= BP.md;   // ≥ 768 → three columns side by side
  const isTablet  = width >= BP.sm;   // ≥ 480 → two columns

  const [rec, setRec] = useState(blankRec);
  const [manualInv, setManualInv] = useState('');
  const [types, setTypes] = useState({ A: true, B: true, DC: true, CR: false });
  const [formHidden, setFormHidden] = useState(false);
  const [queueHidden, setQueueHidden] = useState(false);

  const batch = data.savedFarmerRecords || [];
  const set = (k) => (v) => setRec((r) => ({ ...r, [k]: v }));
  const kit = kitByName(rec.kit);
  const c = useMemo(() => calcInvoice(rec, kit, data.gst), [rec, kit, data.gst]);
  const picked = Object.keys(DOC_TYPES).filter((t) => types[t]);

  const addToBatch = () => {
    if (!rec.farmer.trim()) return showToast('Enter the farmer name first.', 'bad');
    saveFarmerRecord({ ...rec }, types, manualInv.trim());
    setRec(blankRec());
    setManualInv('');
    showToast(`Added. ${batch.length + 1} in queue.`);
  };

  const removeFromBatch = (id) => deleteFarmerRecord(id);

  const clearAll = () => batch.forEach((item) => deleteFarmerRecord(item.id));

  const generateAll = async () => {
    const queued = batch.map((item) => ({ rec: item.rec, manualInv: item.manualInv || '' }));
    const all = [...queued, ...(rec.farmer.trim() ? [{ rec: { ...rec }, manualInv: manualInv.trim() }] : [])];
    if (!all.length) return showToast('Add at least one farmer.', 'bad');
    if (!picked.length) return showToast('Tick at least one document to print.', 'bad');
    const made = createInvoices(all);
    batch.forEach((item) => deleteFarmerRecord(item.id));
    if (rec.farmer.trim()) { setRec(blankRec()); setManualInv(''); }
    setFormHidden(true);
    setQueueHidden(true);
    showToast(`Created ${made.length} invoice${made.length > 1 ? 's' : ''}.`);
    try { await printEntries([...made].reverse(), picked); } catch { showToast('Saved, but print window could not open. Reprint from History.', 'bad'); }
  };

  // ── Section: Farmer Details ────────────────────────────────────────────────
  const farmerSection = (
    <View style={{ flex: isDesktop ? 5 : undefined, minWidth: 0 }}>
      <SectionTitle label="Farmer Details" />
      <Row gap={10}>
        <Field label="Farmer name" value={rec.farmer} onChangeText={set('farmer')} style={{ flexBasis: '100%' }} />
        <Field label="Invoice No (optional)" value={manualInv} onChangeText={setManualInv} placeholder={data.num.prefix + data.num.inv} />
        <Field label="FID" value={rec.fid} onChangeText={set('fid')} />
        <Field label="Sanction no" value={rec.sanction} onChangeText={set('sanction')} />
        <Field label="Village" value={rec.village} onChangeText={set('village')} />
        <Field label="Batch no" value={rec.batch} onChangeText={set('batch')} />
        <Dropdown label="Kit" value={rec.kit} options={data.kits.map((k) => k.name)} onChange={set('kit')} style={{ flexBasis: '100%' }} />
        <Field label="E-way bill number" value={rec.eway} onChangeText={set('eway')} />
        <Field label="Recipient ID" value={rec.recipient} onChangeText={set('recipient')} />
      </Row>
      {/* Subsidy fields inline */}
      <T style={{ fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.7, marginTop: 16, marginBottom: 10 }}>Subsidy (₹)</T>
      <Row gap={10}>
        <Field label="GOI subsidy" value={rec.goi} onChangeText={set('goi')} keyboardType="numeric" />
        <Field label="GOK subsidy" value={rec.gok} onChangeText={set('gok')} keyboardType="numeric" />
      </Row>
    </View>
  );

  // ── Section: Delivery and Addressee ───────────────────────────────────────
  const deliverySection = (
    <View style={{ flex: isDesktop ? 4 : undefined, minWidth: 0 }}>
      <SectionTitle label="Delivery and Addressee" />
      <Row gap={10}>
        <Field label="To (line 1)" value={rec.to1} onChangeText={set('to1')} style={{ flexBasis: '100%' }} />
        <Field label="To (line 2)" value={rec.to2} onChangeText={set('to2')} style={{ flexBasis: '100%' }} />
        <Field label="No of farmers" value={rec.nf} onChangeText={set('nf')} />
        <Field label="Destination (RSK)" value={rec.rsk} onChangeText={set('rsk')} />
        <Field label="Destination place" value={rec.dest} onChangeText={set('dest')} />
        <Field label="Other ref" value={rec.ref} onChangeText={set('ref')} />
      </Row>
    </View>
  );

  // ── Section: Dates and Documents ──────────────────────────────────────────
  const datesSection = (
    <View style={{ flex: isDesktop ? 3 : undefined, minWidth: 0 }}>
      <SectionTitle label="Dates and Documents" />
      <View style={{ gap: 10 }}>
        <DateField label="Invoice A – Today" value={rec.dA} onChange={set('dA')} />
        <DateField label="Invoice B – Today" value={rec.dB} onChange={set('dB')} />
        <DateField label="Delivery challan – Today" value={rec.dC} onChange={set('dC')} />
      </View>
      <View style={{ marginTop: 14, gap: 2 }}>
        {Object.keys(DOC_TYPES).map((t) => (
          <Check key={t} label={DOC_TYPES[t]} value={types[t] ?? false} onChange={(v) => setTypes((s) => ({ ...s, [t]: v }))} />
        ))}
      </View>
    </View>
  );

  // ── Amount summary row ─────────────────────────────────────────────────────
  const summaryRow = (
    <View style={{ marginTop: 20, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.line }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <SummaryBox label="Sub total" value={c.sub} />
        <SummaryBox label="GST (CGST + SGST)" value={c.grand - c.sub} />
        <SummaryBox label="Net amount" value={c.net} />
        <SummaryBox label="Total subsidy" value={c.sup} />
        <SummaryBox label="Farmer share" value={c.farmer} bold tone={c.farmer < 0 ? colors.bad : colors.ink} />
      </View>
      {c.farmer < 0 ? <Pill label="Subsidy is more than the net amount." kind="bad" style={{ marginTop: 8 }} /> : null}
    </View>
  );

  const totalCount = batch.length + (rec.farmer.trim() ? 1 : 0);

  return (
    <View>
      <PageHeader
        title="Batch invoices"
        subtitle={`${batch.length} farmer${batch.length !== 1 ? 's' : ''} queued. Fill details → Add to batch → Generate all.`}
      />

      {/* ── ONE unified card ─────────────────────────────────────────────── */}
      {!formHidden && <View style={unifiedCard}>
        {/* Card header: title + Add to Batch button */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line }}>
          <T style={{ fontSize: 15, fontWeight: '700' }}>Farmer Entry</T>
          <Button label="Add to Batch" kind="secondary" onPress={addToBatch} />
        </View>

        {/* Three sections */}
        <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
          <View style={isDesktop
            ? { flexDirection: 'row', alignItems: 'flex-start', gap: 16 }
            : isTablet
            ? { flexDirection: 'row', flexWrap: 'wrap', gap: 20 }
            : { flexDirection: 'column', gap: 24 }
          }>
            {farmerSection}
            {isDesktop && <VDivider />}
            {deliverySection}
            {isDesktop && <VDivider />}
            {datesSection}
          </View>

          {summaryRow}
        </View>
      </View>}

      {/* ── Queue card ───────────────────────────────────────────────────── */}
      {!queueHidden && <View style={{ marginTop: 18 }}>
        <Card
          title={`Queue (${batch.length})`}
          right={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {batch.length > 0 && <Button small label="Clear all" kind="secondary" onPress={clearAll} />}
              {formHidden && <Button small label="New entry" kind="secondary" onPress={() => { setFormHidden(false); setQueueHidden(false); }} />}
            </View>
          }
        >
          {batch.length === 0 ? (
            <T style={{ color: colors.muted }}>No farmers added yet. Fill the form and click Add to Batch.</T>
          ) : (
            <ScrollView horizontal={false} showsHorizontalScrollIndicator={Platform.OS === 'web'}>
              {/* Table header */}
              <View style={{ flexDirection: 'row', backgroundColor: '#f1f5ef', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, marginBottom: 4 }}>
                <T style={thStyle}>#</T>
                <T style={[thStyle, { flex: 3 }]}>Farmer</T>
                <T style={[thStyle, { flex: 2 }]}>Village</T>
                <T style={[thStyle, { flex: 2 }]}>FID</T>
                <T style={[thStyle, { flex: 2, textAlign: 'right' }]}>Action</T>
              </View>
              {batch.map((item, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, paddingHorizontal: 12, borderBottomWidth: i < batch.length - 1 ? 1 : 0, borderBottomColor: colors.line }}>
                  <T style={{ flex: 1, color: colors.muted }}>{i + 1}</T>
                  <T style={{ flex: 3, fontWeight: '600' }} numberOfLines={1}>{item.rec.farmer}</T>
                  <T style={{ flex: 2, color: colors.muted }} numberOfLines={1}>{item.rec.village || '—'}</T>
                  <T style={{ flex: 2, color: colors.muted }} numberOfLines={1}>{item.rec.fid || '—'}</T>
                  <View style={{ flex: 2, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
                    <Button small label="Edit" kind="secondary" onPress={() => { setRec(item.rec); setManualInv(item.manualInv || ''); removeFromBatch(item.id); setFormHidden(false); }} />
                    <Button small label="Print" onPress={async () => { const made = createInvoices([{ rec: item.rec, manualInv: item.manualInv || '' }]); removeFromBatch(item.id); try { await printEntries(made, picked); } catch { showToast('Print failed. Reprint from History.', 'bad'); } }} />
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </Card>
      </View>}

      {(formHidden || queueHidden) && (
        <View style={{ marginTop: 18 }}>
          <Button small label="New entry" kind="secondary" onPress={() => { setFormHidden(false); setQueueHidden(false); }} />
        </View>
      )}


    </View>
  );
}

const unifiedCard = {
  backgroundColor: '#ffffff',
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#e2e8f0',
  ...(Platform.OS === 'web'
    ? { boxShadow: '0 1px 3px rgba(15,23,42,0.08), 0 4px 16px rgba(15,23,42,0.06)' }
    : { elevation: 2 }),
};

const thStyle = {
  flex: 1,
  fontSize: 11,
  fontWeight: '700',
  color: '#64748b',
  textTransform: 'uppercase',
  letterSpacing: 0.6,
};
