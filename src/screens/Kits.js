import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Dropdown, Confirm } from '../components/ui';
import { colors, BP } from '../theme';
import { useApp } from '../store';
import { fmt, calcInvoice } from '../calc';

export default function Kits() {
  const { data, update, showToast } = useApp();
  const { width } = useWindowDimensions();
  const sm = width < BP.md;
  const [idx, setIdx] = useState(0);
  const [del, setDel] = useState(false);
  const i = Math.min(idx, data.kits.length - 1);
  const kit = data.kits[i];
  const total = calcInvoice({ goi: 0, gok: 0 }, kit, data.gst);

  const setKit = (k) => (v) => update((d) => { d.kits[i][k] = v; return d; });
  const setItem = (n, k) => (v) => update((d) => { d.kits[i].items[n][k] = v; return d; });
  const addItem = () => update((d) => { d.kits[i].items.push({ sn: String(d.kits[i].items.length + 1), desc: '', qty: '1', rate: '0' }); return d; });
  const rmItem = (n) => update((d) => { d.kits[i].items.splice(n, 1); return d; });
  const newKit = () => {
    update((d) => { d.kits.push({ id: 'kit-' + Date.now(), name: 'New kit ' + (d.kits.length + 1), hsn: d.kits[0].hsn, size: '', items: [{ sn: '1', desc: '', qty: '1', rate: '0' }] }); return d; });
    setIdx(data.kits.length);
  };

  return (
    <View>
      <PageHeader title="Kits and items" subtitle="Each kit is a set of goods printed on the invoice." right={<Button label="New kit" onPress={newKit} />} />
      <Card title="Kit">
        <Row style={{ alignItems: 'flex-end' }}>
          <Field label="Kit name (printed on invoice)" value={kit.name} onChangeText={setKit('name')} style={{ flexBasis: 360 }} />
          <Field label="HSN code" value={kit.hsn} onChangeText={setKit('hsn')} />
          <Field label="Size shown in header" value={kit.size} onChangeText={setKit('size')} />
        </Row>
        <Row style={{ alignItems: 'flex-end', marginTop: 14 }}>
          <Dropdown label="Choose kit" value={kit.name} options={data.kits.map((k) => k.name)} onChange={(n) => setIdx(data.kits.findIndex((k) => k.name === n))} style={{ flexBasis: 320 }} />
          <Button label="Delete this kit" kind="danger" onPress={() => (data.kits.length > 1 ? setDel(true) : showToast('Keep at least one kit.', 'bad'))} />
        </Row>
      </Card>
      <View style={{ marginTop: 18 }}>
        <Card title={`Items  ·  sub total ₹ ${fmt(total.sub)}`} right={<Button small label="Add item" onPress={addItem} />}>
          <View style={{ gap: 10 }}>
            {kit.items.map((it, n) => (
              sm ? (
                <View key={n} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 8, padding: 12, gap: 8 }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Field label="SN" value={it.sn} onChangeText={setItem(n, 'sn')} style={{ flexBasis: 60, flexGrow: 0 }} />
                    <Field label="Qty" value={it.qty} onChangeText={setItem(n, 'qty')} keyboardType="numeric" style={{ flexBasis: 80, flexGrow: 0 }} />
                    <Field label="Rate ₹" value={it.rate} onChangeText={setItem(n, 'rate')} keyboardType="numeric" style={{ flexBasis: 110, flexGrow: 0 }} />
                    <View style={{ justifyContent: 'flex-end', paddingBottom: 2 }}>
                      <T style={{ fontWeight: '600', fontSize: 13 }}>{fmt(total.rows[n] ? total.rows[n].amt : 0)}</T>
                    </View>
                  </View>
                  <Field label="Description" value={it.desc} onChangeText={setItem(n, 'desc')} style={{ flexBasis: '100%' }} />
                  <Button small kind="danger" label="Remove item" onPress={() => rmItem(n)} />
                </View>
              ) : (
                <Row key={n} gap={10} style={{ alignItems: 'flex-end' }}>
                  <Field label={n === 0 ? 'SN' : ''} value={it.sn} onChangeText={setItem(n, 'sn')} style={{ flexBasis: 60, flexGrow: 0 }} />
                  <Field label={n === 0 ? 'Description' : ''} value={it.desc} onChangeText={setItem(n, 'desc')} style={{ flexBasis: 320, flexGrow: 3 }} />
                  <Field label={n === 0 ? 'Qty' : ''} value={it.qty} onChangeText={setItem(n, 'qty')} keyboardType="numeric" style={{ flexBasis: 80, flexGrow: 0 }} />
                  <Field label={n === 0 ? 'Rate ₹' : ''} value={it.rate} onChangeText={setItem(n, 'rate')} keyboardType="numeric" style={{ flexBasis: 110, flexGrow: 0 }} />
                  <View style={{ width: 110, height: 40, justifyContent: 'center' }}>
                    <T style={{ textAlign: 'right', fontWeight: '600' }}>{fmt(total.rows[n] ? total.rows[n].amt : 0)}</T>
                  </View>
                  <Button small kind="danger" label="Remove" onPress={() => rmItem(n)} style={{ height: 40 }} />
                </Row>
              )
            ))}
          </View>
          <T style={{ color: colors.muted, fontSize: 12, marginTop: 14 }}>
            Changes apply to new invoices only. Invoices already created keep the items and rates they were printed with.
          </T>
        </Card>
      </View>
      <Confirm
        visible={del}
        danger
        title={`Delete "${kit.name}"?`}
        body="Old invoices that used this kit can still be reprinted. New invoices can no longer pick it."
        confirmLabel="Delete kit"
        onCancel={() => setDel(false)}
        onConfirm={() => { update((d) => { d.kits.splice(i, 1); return d; }); setIdx(0); setDel(false); }}
      />
    </View>
  );
}
