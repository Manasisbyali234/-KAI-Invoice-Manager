import React, { useState } from 'react';
import { View, Image, ScrollView, useWindowDimensions } from 'react-native';
import { T, Button, Field, Confirm } from '../components/ui';
import { colors } from '../theme';
import { useApp } from '../store';

export default function Login({ onBack }) {
  const { data, auth, createAccount, login, resetEverything } = useApp();
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const first = !auth; // no account on this computer yet
  const [name, setName] = useState('');
  const [user, setUser] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [reset, setReset] = useState(false);
  const [word, setWord] = useState('');

  const submit = async () => {
    setErr('');
    if (first) {
      if (!name.trim()) return setErr('Enter your name.');
      if (user.trim().length < 3) return setErr('Username needs at least 3 characters.');
      if (pw.length < 6) return setErr('Password needs at least 6 characters.');
      if (pw !== pw2) return setErr('The two passwords do not match.');
      await createAccount(name.trim(), user, pw);
    } else if (!login(user, pw)) {
      setErr('Wrong username or password.');
    }
  };

  return (
    <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: colors.bg }}>
      {wide ? (
        <View style={{ flex: 1, backgroundColor: colors.sidebar, padding: 48, justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {data && data.co.logo ? <Image source={{ uri: data.co.logo }} style={{ width: 48, height: 48, borderRadius: 6 }} resizeMode="contain" /> : null}
            <T style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>KAI Invoice Manager</T>
          </View>
          <View>
            <T style={{ color: '#fff', fontSize: 34, fontWeight: '800', lineHeight: 42, letterSpacing: -0.6 }}>Every invoice, numbered and printed right.</T>
            <T style={{ color: colors.sidebarInk, fontSize: 15, lineHeight: 24, marginTop: 14, maxWidth: 460 }}>
              Your data stays on this computer. Sign in to create invoices, upload farmer lists and reprint from history.
            </T>
          </View>
          <T style={{ color: '#7fa98d', fontSize: 12 }}>{data ? data.co.name : ''}</T>
        </View>
      ) : null}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <T style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.4 }}>{first ? 'Create your login' : 'Welcome back'}</T>
          <T style={{ color: colors.muted, marginTop: 6, marginBottom: 22, lineHeight: 20 }}>
            {first ? 'First time on this computer. Set the username and password staff will use to sign in.' : 'Sign in to open KAI Invoice Manager.'}
          </T>
          <View style={{ gap: 14 }}>
            {first ? <Field solo testID="f-name" label="Your name" value={name} onChangeText={setName} placeholder="For example, Accounts Manager" autoFocus /> : null}
            <Field solo testID="f-user" label="Username" value={user} onChangeText={setUser} autoFocus={!first} onSubmitEditing={submit} />
            <Field solo testID="f-pw" label="Password" value={pw} onChangeText={setPw} secure onSubmitEditing={submit} />
            {first ? <Field solo testID="f-pw2" label="Confirm password" value={pw2} onChangeText={setPw2} secure onSubmitEditing={submit} /> : null}
            {err ? (
              <View style={{ backgroundColor: colors.badSoft, padding: 10, borderRadius: 8 }}>
                <T testID="login-error" style={{ color: colors.bad, fontWeight: '600' }}>{err}</T>
              </View>
            ) : null}
            <Button label={first ? 'Create login and continue' : 'Sign in'} onPress={submit} style={{ paddingVertical: 13 }} />
          </View>
          {first ? (
            <T style={{ color: colors.muted, fontSize: 12, marginTop: 14, lineHeight: 18 }}>
              The password is stored on this computer in scrambled form. It cannot be recovered if forgotten, so write it down and keep a backup of your data (Settings, Backup).
            </T>
          ) : (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
              <Button label="Back to front page" kind="ghost" small onPress={onBack} />
              <Button label="Forgot password?" kind="ghost" small onPress={() => { setWord(''); setReset(true); }} />
            </View>
          )}
          {first ? <View style={{ marginTop: 10 }}><Button label="Back to front page" kind="ghost" small onPress={onBack} /></View> : null}
        </View>
      </ScrollView>

      <Confirm
        visible={reset}
        danger
        title="Reset this app?"
        body="A forgotten password cannot be recovered. Resetting deletes the login and ALL invoices, kits and settings stored on this computer, then you create a new login. If you have a backup file you can restore it afterwards in Settings."
        confirmLabel="Delete everything"
        onCancel={() => setReset(false)}
        onConfirm={async () => { if (word.trim() === 'RESET') { await resetEverything(); setReset(false); setUser(''); setPw(''); } }}
      >
        <Field solo testID="f-reset" label="Type RESET to confirm" value={word} onChangeText={setWord} />
      </Confirm>
    </View>
  );
}
