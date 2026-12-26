import React, { useState } from 'react';
import { View, Image } from 'react-native';
import { T, Card, PageHeader, Button, Field, Row, Confirm, Pill } from '../components/ui';
import { colors } from '../theme';
import { useApp } from '../store';
import { pickFile, readDataUrl, readText, saveTextFile } from '../files';
import { approxBytes, STORAGE_LIMIT_BYTES } from '../storage';

export default function Settings() {
  const { data, update, showToast, changePassword, replaceAll, resetEverything } = useApp();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPw2, setNewPw2] = useState('');
  const [pwMsg, setPwMsg] = useState(null);
  const [restore, setRestore] = useState(null);
  const [wipe, setWipe] = useState(false);
  const [word, setWord] = useState('');

  const co = (k) => (v) => update((d) => { d.co[k] = v; return d; });
  const num = (k) => (v) => update((d) => { d.num[k] = k === 'prefix' ? v : Math.max(0, parseInt(v, 10) || 0); return d; });
  const def = (k) => (v) => update((d) => { d.def[k] = v; return d; });

  const bytes = approxBytes(data);
  const pct = Math.min(100, Math.round((bytes / STORAGE_LIMIT_BYTES) * 100));

  const logo = async () => {
    try {
      const a = await pickFile(['image/*']);
      if (!a) return;
      const url = await readDataUrl(a);
      update((d) => { d.co.logo = url; return d; });
      showToast('Logo updated');
    } catch (e) { showToast('Could not read that image.', 'bad'); }
  };

  const backup = async () => {
    const stamp = new Date().toISOString().slice(0, 10);
    await saveTextFile(`KAI backup ${stamp}.json`, JSON.stringify({ app: 'kai-invoice-manager', version: 1, data }), 'application/json');
    showToast('Backup file saved. Keep it somewhere safe.');
  };
  const chooseRestore = async () => {
    try {
      const a = await pickFile(['application/json', '*/*']);
      if (!a) return;
      const j = JSON.parse(await readText(a));
      if (!j || j.app !== 'kai-invoice-manager' || !j.data || !j.data.co) return showToast('That is not a KAI backup file.', 'bad');
      setRestore(j.data);
    } catch (e) { showToast('Could not read that backup file.', 'bad'); }
  };

  const savePw = async () => {
    setPwMsg(null);
    if (newPw.length < 6) return setPwMsg({ bad: true, t: 'New password needs at least 6 characters.' });
    if (newPw !== newPw2) return setPwMsg({ bad: true, t: 'The new passwords do not match.' });
    const ok = await changePassword(oldPw, newPw);
    if (!ok) return setPwMsg({ bad: true, t: 'The current password is wrong.' });
    setOldPw(''); setNewPw(''); setNewPw2('');
    setPwMsg({ t: 'Password changed.' });
  };

  return (
    <View style={{ gap: 18 }}>
      <PageHeader title="Settings" subtitle="Changes save on this computer as you type." />

      <Card title="Company">
        <Row>
          <Field label="Company name" value={data.co.name} onChangeText={co('name')} style={{ flexBasis: '100%' }} />
          <Field label="Address line 1" value={data.co.a1} onChangeText={co('a1')} />
          <Field label="Address line 2" value={data.co.a2} onChangeText={co('a2')} />
          <Field label="Contact numbers" value={data.co.contact} onChangeText={co('contact')} />
          <Field label="Email" value={data.co.email} onChangeText={co('email')} />
          <Field label="GST number" value={data.co.gst} onChangeText={co('gst')} />
          <Field label='Signs as "For, ..."' value={data.co.signFor} onChangeText={co('signFor')} />
        </Row>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16 }}>
          {data.co.logo ? <Image source={{ uri: data.co.logo }} style={{ width: 56, height: 56, borderRadius: 6 }} resizeMode="contain" /> : null}
          <Button label="Change logo" kind="secondary" onPress={logo} />
        </View>
      </Card>

      <Card title="Bank details (printed on invoices)">
        <Row>
          <Field label="Account name" value={data.co.bankName} onChangeText={co('bankName')} style={{ flexBasis: '100%' }} />
          <Field label="Account number" value={data.co.acct} onChangeText={co('acct')} />
          <Field label="Bank and branch" value={data.co.bank} onChangeText={co('bank')} />
          <Field label="IFSC code" value={data.co.ifsc} onChangeText={co('ifsc')} style={{ flexBasis: '100%' }} />
        </Row>
      </Card>

      <Card title="Numbering and tax">
        <Row>
          <Field testID="set-prefix" label="Invoice prefix" value={data.num.prefix} onChangeText={num('prefix')} hint="Printed before the number, for example KAI -" />
          <Field testID="set-inv" label="Next invoice number" value={String(data.num.inv)} onChangeText={num('inv')} keyboardType="numeric" hint="Used for the next invoice, then counts up" />
          <Field label="Next delivery challan number" value={String(data.num.dc)} onChangeText={num('dc')} keyboardType="numeric" />
          <Field label="GST rate for CGST and SGST each (%)" value={String(data.gst)} onChangeText={(v) => update((d) => { d.gst = parseFloat(v) || 0; return d; })} keyboardType="numeric" />
        </Row>
      </Card>

      <Card title="Defaults for new invoices">
        <Row>
          <Field label="To (line 1)" value={data.def.to1} onChangeText={def('to1')} style={{ flexBasis: '100%' }} />
          <Field label="To (line 2)" value={data.def.to2} onChangeText={def('to2')} />
          <Field label="Destination (RSK)" value={data.def.rsk} onChangeText={def('rsk')} />
          <Field label="Destination place" value={data.def.dest} onChangeText={def('dest')} />
          <Field label="No of farmers" value={data.def.nf} onChangeText={def('nf')} />
          <Field label="Other ref" value={data.def.ref} onChangeText={def('ref')} />
        </Row>
      </Card>

      <Card title="Backup and storage" right={<Pill label="This computer only" />}>
        <T style={{ color: colors.muted, lineHeight: 20, marginBottom: 14 }}>
          Everything is saved on this computer and never uploaded. Save a backup file regularly and keep a copy on a pen drive. A backup contains your invoices, kits and settings. It does not contain the login password.
        </T>
        <Row>
          <Button label="Save backup file" onPress={backup} />
          <Button label="Restore from backup" kind="secondary" onPress={chooseRestore} />
        </Row>
        <View style={{ marginTop: 18 }}>
          <T style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>Storage used: {(bytes / 1024).toFixed(0)} KB of about {(STORAGE_LIMIT_BYTES / 1048576).toFixed(0)} MB ({pct}%)</T>
          <View style={{ height: 8, backgroundColor: colors.brandSoft, borderRadius: 4, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(1, pct)}%`, height: 8, backgroundColor: pct > 80 ? colors.bad : colors.brand }} />
          </View>
          {pct > 70 ? <T style={{ color: colors.warn, marginTop: 8 }}>Storage is getting full. Save a backup and use History to export the list.</T> : null}
        </View>
      </Card>

      <Card title="Change password">
        <Row>
          <Field label="Current password" value={oldPw} onChangeText={setOldPw} secure />
          <Field label="New password" value={newPw} onChangeText={setNewPw} secure />
          <Field label="Confirm new password" value={newPw2} onChangeText={setNewPw2} secure />
        </Row>
        {pwMsg ? <T style={{ marginTop: 10, color: pwMsg.bad ? colors.bad : colors.good, fontWeight: '600' }}>{pwMsg.t}</T> : null}
        <Button label="Change password" kind="secondary" onPress={savePw} style={{ marginTop: 14, alignSelf: 'flex-start' }} />
      </Card>

      <Card title="Erase everything">
        <T style={{ color: colors.muted, marginBottom: 12, lineHeight: 20 }}>Deletes the login, all invoices, kits and settings from this computer. Save a backup first.</T>
        <Button label="Erase all data" kind="danger" onPress={() => { setWord(''); setWipe(true); }} style={{ alignSelf: 'flex-start' }} />
      </Card>

      <Confirm
        visible={!!restore}
        danger
        title="Restore this backup?"
        body={restore ? `This replaces everything now on this computer with the backup: ${restore.hist ? restore.hist.length : 0} invoices, ${restore.kits ? restore.kits.length : 0} kits. Save a backup of the current data first if you may need it.` : ''}
        confirmLabel="Replace with backup"
        onCancel={() => setRestore(null)}
        onConfirm={async () => { await replaceAll(restore); setRestore(null); showToast('Backup restored'); }}
      />
      <Confirm
        visible={wipe}
        danger
        title="Erase all data?"
        body="This cannot be undone. You will return to the first-time setup."
        confirmLabel="Erase all data"
        onCancel={() => setWipe(false)}
        onConfirm={async () => { if (word.trim() === 'ERASE') { await resetEverything(); setWipe(false); } }}
      >
        <Field solo label="Type ERASE to confirm" value={word} onChangeText={setWord} />
      </Confirm>
    </View>
  );
}
