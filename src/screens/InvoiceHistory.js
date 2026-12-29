import React, { useMemo, useState } from 'react';
import { View, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { T, PageHeader } from '../components/ui';
import { useApp } from '../store';
import { fmt } from '../calc';
import { colors, shadow, radius, BP } from '../theme';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function StatCard({ label, count, total, accent, icon, sm }) {
  return (
    <View style={{
      flex: 1, minWidth: sm ? '45%' : 160,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1, borderColor: colors.line,
      borderTopWidth: 3, borderTopColor: accent,
      padding: sm ? 12 : 18, ...shadow,
    }}>
      <T style={{ fontSize: sm ? 18 : 22, marginBottom: 4 }}>{icon}</T>
      <T style={{ color: colors.muted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 }}>{label}</T>
      <T style={{ color: colors.ink, fontSize: sm ? 22 : 30, fontWeight: '800', marginTop: 4, letterSpacing: -1 }}>{count}</T>
      <T style={{ color: colors.muted, fontSize: 11 }}>invoice{count !== 1 ? 's' : ''}</T>
      <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.line }}>
        <T style={{ color: accent, fontSize: sm ? 13 : 16, fontWeight: '700' }}>₹ {fmt(total)}</T>
      </View>
    </View>
  );
}

function BarChart({ data, maxVal, activeIdx, onHover, barH }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: barH, paddingHorizontal: 2 }}>
      {data.map((d, i) => {
        const pct = maxVal > 0 ? d.total / maxVal : 0;
        const h = Math.max(pct * (barH - 24), d.total > 0 ? 4 : 0);
        const isActive = activeIdx === i;
        return (
          <Pressable
            key={d.month}
            onHoverIn={() => onHover(i)}
            onHoverOut={() => onHover(null)}
            onPress={() => onHover(isActive ? null : i)}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: barH }}
          >
            {isActive && d.total > 0 ? (
              <View style={{
                position: 'absolute', bottom: barH - 4, left: '50%',
                transform: [{ translateX: -55 }],
                backgroundColor: colors.ink, borderRadius: 6,
                paddingHorizontal: 8, paddingVertical: 5,
                zIndex: 10, width: 110,
              }}>
                <T style={{ color: '#fff', fontSize: 10, fontWeight: '700', textAlign: 'center' }}>{d.month}</T>
                <T style={{ color: '#4ade80', fontSize: 11, fontWeight: '700', textAlign: 'center' }}>₹ {fmt(d.total)}</T>
                <T style={{ color: colors.sidebarInk, fontSize: 10, textAlign: 'center' }}>{d.count} invoice{d.count !== 1 ? 's' : ''}</T>
              </View>
            ) : null}
            <View style={{
              width: '80%', height: h, borderRadius: 4,
              backgroundColor: isActive ? colors.brand : d.total > 0 ? '#bbf7d0' : '#e2e8f0',
            }} />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function InvoiceHistory() {
  const { data } = useApp();
  const { width } = useWindowDimensions();
  const sm = width < BP.sm;
  const [activeBar, setActiveBar] = useState(null);
  const barH = sm ? 120 : 180;

  const stats = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 6);
    const sum = (arr) => ({ count: arr.length, total: arr.reduce((s, e) => s + (e.net || 0), 0) });
    const allArr = data.hist;
    const yearArr = allArr.filter((e) => new Date(e.rec?.dA || e.ts).getFullYear() === y);
    const monthArr = yearArr.filter((e) => new Date(e.rec?.dA || e.ts).getMonth() === m);
    const weekArr = monthArr.filter((e) => new Date(e.rec?.dA || e.ts) >= weekAgo);
    const byMonth = Array.from({ length: 12 }, (_, i) => {
      const arr = yearArr.filter((e) => new Date(e.rec?.dA || e.ts).getMonth() === i);
      return { month: MONTHS[i], ...sum(arr) };
    });
    const maxVal = Math.max(...byMonth.map((d) => d.total), 1);
    return { week: sum(weekArr), month: sum(monthArr), year: sum(yearArr), all: sum(allArr), byMonth, maxVal };
  }, [data.hist]);

  const now = new Date();
  const curMonth = now.getMonth();

  return (
    <View style={{ gap: 20 }}>
      <PageHeader
        title="Invoice History"
        subtitle={`${data.hist.length} total invoices · ${now.getFullYear()}`}
      />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <StatCard sm={sm} icon="📅" label="This Week"  count={stats.week.count}  total={stats.week.total}  accent="#f59e0b" />
        <StatCard sm={sm} icon="🗓️" label="This Month" count={stats.month.count} total={stats.month.total} accent="#38bdf8" />
        <StatCard sm={sm} icon="📆" label="This Year"  count={stats.year.count}  total={stats.year.total}  accent="#4ade80" />
        <StatCard sm={sm} icon="🗃️" label="All Time"   count={stats.all.count}   total={stats.all.total}   accent="#a78bfa" />
      </View>

      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: sm ? 14 : 20, ...shadow }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <View>
            <T style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>Monthly Invoices</T>
            <T style={{ fontSize: 12, color: colors.muted, marginTop: 2 }}>Invoice value by month · {now.getFullYear()}</T>
          </View>
          {!sm && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.brand }} />
              <T style={{ fontSize: 12, color: colors.muted }}>Selected</T>
              <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#bbf7d0', marginLeft: 8 }} />
              <T style={{ fontSize: 12, color: colors.muted }}>Amount</T>
            </View>
          )}
        </View>

        <BarChart data={stats.byMonth} maxVal={stats.maxVal} activeIdx={activeBar} onHover={setActiveBar} barH={barH} />

        <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: 2, marginTop: 6 }}>
          {stats.byMonth.map((d, i) => (
            <T key={d.month} style={{
              flex: 1, textAlign: 'center', fontSize: sm ? 9 : 11,
              color: i === curMonth ? colors.brand : colors.muted,
              fontWeight: i === curMonth ? '700' : '400',
            }}>{d.month}</T>
          ))}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line }}>
          <T style={{ fontSize: 12, color: colors.muted }}>{sm ? 'Tap a bar' : 'Hover a bar for details'}</T>
          <T style={{ fontSize: 12, color: colors.muted }}>Peak: ₹ {fmt(stats.maxVal)}</T>
        </View>
      </View>

      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadow }}>
        <View style={{ flexDirection: 'row', backgroundColor: '#f8fafc', paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line }}>
          <T style={{ flex: 1, fontSize: 11, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 }}>Month</T>
          <T style={{ width: sm ? 60 : 80, fontSize: 11, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, textAlign: 'center' }}>Inv</T>
          <T style={{ width: sm ? 100 : 140, fontSize: 11, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, textAlign: 'right' }}>Total</T>
        </View>
        {stats.byMonth.map((r, i) => {
          const isCurrentMonth = i === curMonth;
          const pct = stats.maxVal > 0 ? (r.total / stats.maxVal) * 100 : 0;
          return (
            <View key={r.month} style={{
              flexDirection: 'row', alignItems: 'center',
              paddingHorizontal: 16, paddingVertical: sm ? 9 : 12,
              borderBottomWidth: i < 11 ? 1 : 0, borderBottomColor: colors.line,
              backgroundColor: isCurrentMonth ? '#f0fdf4' : 'transparent',
            }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: sm ? 6 : 10 }}>
                <T style={{ width: 28, fontWeight: isCurrentMonth ? '700' : '500', color: isCurrentMonth ? colors.brand : colors.ink, fontSize: sm ? 12 : 14 }}>{r.month}</T>
                {isCurrentMonth && !sm ? <View style={{ backgroundColor: colors.brandSoft, borderRadius: 99, paddingHorizontal: 7, paddingVertical: 2 }}><T style={{ fontSize: 10, fontWeight: '700', color: colors.brand }}>NOW</T></View> : null}
                {!sm && <View style={{ flex: 1, height: 5, backgroundColor: colors.line, borderRadius: 3 }}>
                  {r.total > 0 ? <View style={{ width: `${pct}%`, height: 5, backgroundColor: isCurrentMonth ? colors.brand : '#86efac', borderRadius: 3 }} /> : null}
                </View>}
              </View>
              <T style={{ width: sm ? 60 : 80, textAlign: 'center', color: r.count > 0 ? colors.ink : colors.muted, fontWeight: r.count > 0 ? '600' : '400', fontSize: sm ? 12 : 14 }}>{r.count > 0 ? r.count : '—'}</T>
              <T style={{ width: sm ? 100 : 140, textAlign: 'right', fontWeight: r.total > 0 ? '700' : '400', color: r.total > 0 ? colors.ink : colors.muted, fontSize: sm ? 12 : 14 }}>
                {r.total > 0 ? `₹ ${fmt(r.total)}` : '—'}
              </T>
            </View>
          );
        })}
        <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 13, backgroundColor: '#f8fafc', borderTopWidth: 1, borderTopColor: colors.line }}>
          <T style={{ flex: 1, fontWeight: '700', color: colors.ink, fontSize: sm ? 13 : 14 }}>Year Total</T>
          <T style={{ width: sm ? 60 : 80, textAlign: 'center', fontWeight: '700', color: colors.ink, fontSize: sm ? 13 : 14 }}>{stats.year.count}</T>
          <T style={{ width: sm ? 100 : 140, textAlign: 'right', fontWeight: '800', color: colors.brand, fontSize: sm ? 13 : 14 }}>₹ {fmt(stats.year.total)}</T>
        </View>
      </View>
    </View>
  );
}
