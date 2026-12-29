import React, { useState } from 'react';
import { View, Image, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { T } from './ui';
import { colors } from '../theme';
import { useApp } from '../store';

export const SECTIONS = [
  { group: 'Work', items: [
    { key: 'dashboard', label: 'Dashboard', icon: '▦' },
    { key: 'new', label: 'New invoice', icon: '＋' },
    { key: 'bulk', label: 'Excel upload', icon: '⇪' },
    { key: 'batch', label: 'Batch invoices', icon: '⊞' },
    { key: 'history', label: 'History', icon: '☰' },
    { key: 'cash-receipt', label: 'Cash Receipts', icon: '🧾' },
    { key: 'saved-history', label: 'Saved History', icon: '🗂' },
    { key: 'invoice-history', label: 'Invoice History', icon: '📊' },
  ] },
  { group: 'Manage', items: [
    { key: 'kits', label: 'Kits and items', icon: '❖' },
    { key: 'settings', label: 'Settings', icon: '⚙' },
  ] },
];

function Item({ it, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ hovered }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 8,
        backgroundColor: active ? colors.sidebarActive : hovered ? '#1e293b' : 'transparent',
      })}
    >
      <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: active ? '#4ade80' : 'transparent' }} />
      <T style={{ color: active ? '#fff' : colors.sidebarInk, fontSize: 15, width: 20, textAlign: 'center' }}>{it.icon}</T>
      <T style={{ color: active ? '#fff' : colors.sidebarInk, fontWeight: active ? '700' : '500' }}>{it.label}</T>
    </Pressable>
  );
}

function Sidebar({ section, go, onClose }) {
  const { data, user, logout } = useApp();
  return (
    <View style={{ width: 252, backgroundColor: colors.sidebar, height: '100%', paddingTop: 20, paddingBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, marginBottom: 24 }}>
        {data.co.logo ? <Image source={{ uri: data.co.logo }} style={{ width: 38, height: 38, borderRadius: 5 }} resizeMode="contain" /> : null}
        <View style={{ flex: 1 }}>
          <T style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>KAI Invoice</T>
          <T style={{ color: colors.sidebarInk, fontSize: 11 }} numberOfLines={1}>Manager</T>
        </View>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 8 }}
        showsVerticalScrollIndicator
        indicatorStyle="white"
        overScrollMode="never"
      >
        {SECTIONS.map((g) => (
          <View key={g.group} style={{ marginBottom: 18 }}>
            <T style={{ color: '#475569', fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', paddingHorizontal: 14, marginBottom: 6 }}>{g.group}</T>
            {g.items.map((it) => (
              <Item key={it.key} it={it} active={section === it.key} onPress={() => { go(it.key); onClose && onClose(); }} />
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderTopColor: '#1e293b', paddingTop: 12, paddingHorizontal: 18 }}>
        <T style={{ color: '#fff', fontWeight: '600' }} numberOfLines={1}>{user.name}</T>
        <T style={{ color: colors.sidebarInk, fontSize: 12, marginBottom: 8 }} numberOfLines={1}>Next: {data.num.prefix}{data.num.inv}  ·  DC {data.num.dc}</T>
        <Pressable onPress={logout} accessibilityRole="button" style={({ hovered }) => ({ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: hovered ? '#4ade80' : '#334155', alignSelf: 'flex-start' })}>
          <T style={{ color: colors.sidebarInk, fontWeight: '600', fontSize: 13 }}>Sign out</T>
        </Pressable>
      </View>
    </View>
  );
}

export default function Shell({ section, go, children }) {
  const { width } = useWindowDimensions();
  const wide = width >= 920;
  const sm = width < 480;
  const [open, setOpen] = useState(false);
  const label = SECTIONS.flatMap((g) => g.items).find((i) => i.key === section)?.label;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
      {wide ? <Sidebar section={section} go={go} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        {!wide ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.sidebar, paddingHorizontal: 14, paddingVertical: 10 }}>
            <Pressable onPress={() => setOpen(true)} accessibilityLabel="Open menu" style={{ padding: 8, marginRight: 2 }}>
              <T style={{ color: '#fff', fontSize: 20, lineHeight: 20 }}>☰</T>
            </Pressable>
            <T style={{ color: '#fff', fontWeight: '700', fontSize: 15, flex: 1 }} numberOfLines={1}>{label}</T>
          </View>
        ) : null}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: wide ? 32 : sm ? 12 : 16, paddingBottom: 60, maxWidth: 1280, width: '100%', alignSelf: 'center' }}>
          {children}
        </ScrollView>
      </View>
      {!wide && open ? (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', zIndex: 50 }}>
          <Sidebar section={section} go={go} onClose={() => setOpen(false)} />
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} onPress={() => setOpen(false)} />
        </View>
      ) : null}
    </View>
  );
}
