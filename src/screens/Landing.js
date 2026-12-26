import React from 'react';
import { View, Image, ScrollView, useWindowDimensions } from 'react-native';
import { T, Button } from '../components/ui';
import { colors, shadow } from '../theme';
import { useApp } from '../store';

const FEATURES = [
  {
    icon: '🧾',
    t: 'Your invoice format, exactly',
    d: 'Invoice A, Tax Invoice B and Delivery Challan print in the same layout your office already uses — logo, bank details and subsidy split included.',
  },
  {
    icon: '🔢',
    t: 'Numbers handled for you',
    d: 'Invoice and challan numbers are issued automatically and in order. Nothing repeats or gets skipped.',
  },
  {
    icon: '📤',
    t: 'Bulk upload',
    d: 'Load a CSV or Excel list of farmers and print every invoice, challan and copy in one go.',
  },
  {
    icon: '🔒',
    t: 'Private on this computer',
    d: 'All records and settings stay on this computer. Nothing is sent to the internet or to any server.',
  },
];

const ROWS = [
  { label: 'Sub total',            value: '23,447.00',  bold: false },
  { label: 'CGST 2.5% + SGST 2.5%', value: '1,172.35', bold: false },
  { label: 'Grand total',          value: '24,619.35',  bold: false },
  { label: 'Round off',            value: '−0.35',      bold: false },
  { label: 'Net amount',           value: '24,619.00',  bold: true  },
  { label: 'Subsidy (GOI + GOK)',  value: '21,775.00',  bold: false },
  { label: 'Farmer share',         value: '2,844.00',   bold: true  },
];

export default function Landing({ onSignIn }) {
  const { data } = useApp();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const co = data ? data.co : { name: 'KARIBASAVESHWAR AGRI INDIA PVT LTD', logo: null };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ flexGrow: 1 }}>

      {/* ── NAV ── */}
      <View style={{ backgroundColor: colors.sidebar, borderBottomWidth: 1, borderBottomColor: '#1e293b' }}>
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 28 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              {co.logo
                ? <Image source={{ uri: co.logo }} style={{ width: 40, height: 40, borderRadius: 8 }} resizeMode="contain" />
                : (
                  <View style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' }}>
                    <T style={{ color: '#4ade80', fontSize: 18, fontWeight: '800' }}>K</T>
                  </View>
                )}
              <View style={{ flex: 1 }}>
                <T style={{ color: '#fff', fontWeight: '700', fontSize: 14, letterSpacing: 0.2 }} numberOfLines={1}>KAI Invoice Manager</T>
                <T style={{ color: '#64748b', fontSize: 11, letterSpacing: 0.1 }} numberOfLines={1}>{co.name}</T>
              </View>
            </View>
            <Button label="Sign in" onPress={onSignIn} kind="secondary" small />
          </View>
        </View>
      </View>

      {/* ── HERO ── */}
      <View style={{ backgroundColor: colors.sidebar }}>
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 28, paddingTop: wide ? 80 : 44, paddingBottom: wide ? 96 : 56 }}>
          <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', gap: wide ? 56 : 40 }}>

            {/* left */}
            <View style={{ flex: wide ? 1.1 : undefined }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                <View style={{ width: 3, height: 16, backgroundColor: '#4ade80', borderRadius: 2 }} />
                <T style={{ color: '#94a3b8', fontSize: 11, fontWeight: '700', letterSpacing: 1.6, textTransform: 'uppercase' }}>
                  Subsidy sprinkler kit billing
                </T>
              </View>
              <T style={{ color: '#fff', fontSize: wide ? 46 : 30, fontWeight: '800', lineHeight: wide ? 56 : 38, letterSpacing: -1 }}>
                Invoices and delivery challans,{'\n'}ready to print in seconds.
              </T>
              <T style={{ color: '#94a3b8', fontSize: 15, lineHeight: 26, marginTop: 18, maxWidth: 520 }}>
                Enter a farmer's details or upload a list. The app prepares Invoice A, Tax Invoice B and the Delivery Challan with correct totals, round off and amount in words.
              </T>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 32, flexWrap: 'wrap', alignItems: 'center' }}>
                <Button
                  label="Sign in to continue"
                  onPress={onSignIn}
                  kind="secondary"
                  style={{ paddingHorizontal: 28, paddingVertical: 13 }}
                />
                <T style={{ color: '#475569', fontSize: 13 }}>Free · No account needed</T>
              </View>
            </View>

            {/* right — totals card */}
            <View style={{ flex: wide ? 0.9 : undefined, width: wide ? undefined : '100%' }}>
              <View style={{
                backgroundColor: '#0f172a',
                borderRadius: 18,
                borderWidth: 1,
                borderColor: '#1e293b',
                overflow: 'hidden',
                ...shadow,
              }}>
                {/* card header */}
                <View style={{ backgroundColor: '#1e293b', paddingHorizontal: 22, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#334155', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ade80' }} />
                  <T style={{ color: '#94a3b8', fontSize: 11, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' }}>Sample totals</T>
                </View>
                {/* rows */}
                <View style={{ paddingHorizontal: 22, paddingVertical: 8 }}>
                  {ROWS.map(({ label, value, bold }, i) => (
                    <View
                      key={label}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingVertical: 11,
                        borderTopWidth: i ? 1 : 0,
                        borderTopColor: '#1e293b',
                        ...(bold ? { marginTop: 2 } : {}),
                      }}
                    >
                      <T style={{ color: bold ? '#e2e8f0' : '#64748b', fontWeight: bold ? '600' : '400', fontSize: 13 }}>{label}</T>
                      <T style={{
                        color: bold ? '#fff' : '#94a3b8',
                        fontWeight: bold ? '700' : '500',
                        fontSize: bold ? 15 : 13,
                        fontVariant: ['tabular-nums'],
                      }}>
                        ₹ {value}
                      </T>
                    </View>
                  ))}
                </View>
              </View>
            </View>

          </View>
        </View>
      </View>

      {/* ── FEATURES ── */}
      <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 28, paddingTop: 52, paddingBottom: 56 }}>
        <T style={{ color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 24, borderLeftWidth: 3, borderLeftColor: colors.brand, paddingLeft: 10 }}>
          What it does
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          {FEATURES.map((f) => (
            <View
              key={f.t}
              style={{
                flexGrow: 1,
                flexBasis: 220,
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.line,
                padding: 22,
                ...shadow,
              }}
            >
              <T style={{ fontSize: 26, marginBottom: 12 }}>{f.icon}</T>
              <T style={{ fontSize: 14, fontWeight: '700', color: colors.ink, marginBottom: 8 }}>{f.t}</T>
              <T style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>{f.d}</T>
            </View>
          ))}
        </View>
      </View>

      {/* ── FOOTER ── */}
      <View style={{ marginTop: 'auto', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line }}>
        <View style={{ width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 28, paddingVertical: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <T style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>{co.name}</T>
          {data?.co?.gst ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.line }} />
              <T style={{ color: colors.muted, fontSize: 12 }}>GST {data.co.gst}</T>
            </View>
          ) : null}
        </View>
      </View>

    </ScrollView>
  );
}
