import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, Modal, ScrollView, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { colors, font, radius, shadow, BP } from '../theme';

export const T = ({ style, children, ...p }) => (
  <Text {...p} style={[{ fontFamily: font, color: colors.ink, fontSize: 14 }, style]}>
    {children}
  </Text>
);

export function Card({ title, right, children, style, pad = 18 }) {
  return (
    <View style={[styles.card, style]}>
      {title ? (
        <View style={styles.cardHead}>
          <T style={styles.cardTitle}>{title}</T>
          {right}
        </View>
      ) : null}
      <View style={{ padding: pad }}>{children}</View>
    </View>
  );
}

export function PageHeader({ title, subtitle, right }) {
  const { width } = useWindowDimensions();
  const sm = width < BP.sm;
  return (
    <View style={[styles.pageHead, sm && { flexDirection: 'column', alignItems: 'flex-start' }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T style={[styles.h1, sm && { fontSize: 20 }]}>{title}</T>
        {subtitle ? <T style={{ color: colors.muted, marginTop: 4, fontSize: sm ? 12 : 14 }}>{subtitle}</T> : null}
      </View>
      {right ? <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: sm ? 10 : 0 }}>{right}</View> : null}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', small, disabled, style }) {
  const k = {
    primary: { bg: colors.brand, fg: '#fff', bd: colors.brand },
    secondary: { bg: colors.surface, fg: colors.ink, bd: colors.line },
    danger: { bg: colors.surface, fg: colors.bad, bd: colors.bad },
    ghost: { bg: 'transparent', fg: colors.brand, bd: 'transparent' },
  }[kind];
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed, hovered }) => [
        styles.btn,
        small && { paddingVertical: 6, paddingHorizontal: 10 },
        { backgroundColor: k.bg, borderColor: k.bd, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        hovered && !disabled && kind === 'primary' && { backgroundColor: colors.brandDark },
        hovered && !disabled && kind !== 'primary' && { borderColor: colors.brand },
        style,
      ]}
      accessibilityRole="button"
    >
      <T style={{ color: k.fg, fontWeight: '600', fontSize: small ? 12 : 14 }}>{label}</T>
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, placeholder, keyboardType, secure, multiline, style, hint, error, onSubmitEditing, autoFocus, editable = true, testID, solo }) {
  return (
    <View style={[solo ? { alignSelf: 'stretch' } : { flexGrow: 1, flexBasis: 180, minWidth: 0 }, style]}>
      {label ? <T style={styles.label}>{label}</T> : null}
      <TextInput
        testID={testID}
        nativeID={testID}
        value={value == null ? '' : String(value)}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9aa79d"
        keyboardType={keyboardType}
        secureTextEntry={secure}
        multiline={multiline}
        autoFocus={autoFocus}
        editable={editable}
        onSubmitEditing={onSubmitEditing}
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, error && { borderColor: colors.bad }, !editable && { backgroundColor: colors.bg }, Platform.OS === 'web' && { outlineStyle: 'none' }]}
      />
      {error ? <T style={{ color: colors.bad, fontSize: 12, marginTop: 3 }}>{error}</T> : hint ? <T style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{hint}</T> : null}
    </View>
  );
}

export function Row({ children, style, gap = 12 }) {
  return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap }, style]}>{children}</View>;
}

export function Check({ label, value, onChange }) {
  return (
    <Pressable onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }} accessibilityRole="checkbox">
      <View style={[styles.box, value && { backgroundColor: colors.brand, borderColor: colors.brand }]}>
        {value ? <T style={{ color: '#fff', fontSize: 12, fontWeight: '700', lineHeight: 14 }}>✓</T> : null}
      </View>
      <T>{label}</T>
    </Pressable>
  );
}

export function Pill({ label, kind = 'good' }) {
  const m = { good: [colors.brandSoft, colors.good], warn: [colors.warnSoft, colors.warn], bad: [colors.badSoft, colors.bad] }[kind];
  return (
    <View style={{ backgroundColor: m[0], borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <T style={{ color: m[1], fontSize: 11, fontWeight: '700' }}>{label}</T>
    </View>
  );
}

export function Dropdown({ label, value, options, onChange, style }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[{ flexGrow: 1, flexBasis: 180, minWidth: 0 }, style]}>
      {label ? <T style={styles.label}>{label}</T> : null}
      <Pressable onPress={() => setOpen(true)} style={[styles.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <T numberOfLines={1} style={{ flex: 1 }}>{value}</T>
        <T style={{ color: colors.muted }}>▾</T>
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={[styles.sheet, { maxHeight: 420 }]}>
            <ScrollView>
              {options.map((o) => (
                <Pressable key={o} onPress={() => { onChange(o); setOpen(false); }} style={({ hovered }) => [styles.opt, (hovered || o === value) && { backgroundColor: colors.brandSoft }]}>
                  <T style={{ fontWeight: o === value ? '700' : '400' }}>{o}</T>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

// A confirmation popup, because browsers do not show the built-in confirm dialog reliably.
export function Confirm({ visible, title, body, confirmLabel = 'Confirm', danger, onConfirm, onCancel, children, width = 440 }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { padding: 22, maxWidth: width }]}>
          <T style={{ fontSize: 17, fontWeight: '700', marginBottom: 8 }}>{title}</T>
          {body ? <T style={{ color: colors.muted, marginBottom: 14, lineHeight: 20 }}>{body}</T> : null}
          {children}
          <Row style={{ justifyContent: 'flex-end', marginTop: 16 }}>
            <Button label="Cancel" kind="secondary" onPress={onCancel} />
            <Button label={confirmLabel} kind={danger ? 'danger' : 'primary'} onPress={onConfirm} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}

// Date typed as DD-MM-YYYY, stored as YYYY-MM-DD.
import { isoToDMY, dmyToISO, todayISO } from '../calc';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

const YEAR_RANGE = Array.from({ length: 21 }, (_, i) => new Date().getFullYear() - 5 + i);

function CalendarPicker({ value, onSelect, onClose }) {
  const base = value ? new Date(value + 'T00:00:00') : new Date();
  const [year, setYear] = useState(base.getFullYear());
  const [month, setMonth] = useState(base.getMonth());
  const selISO = value || '';

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prev = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const next = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

  const pick = (d) => {
    const iso = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    onSelect(iso);
    onClose();
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { padding: 16, maxWidth: 320 }]} onPress={e => e.stopPropagation?.()}>
          {/* prev / next nav */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Pressable onPress={prev} style={{ padding: 6 }}><T style={{ fontSize: 18, color: colors.brand }}>‹</T></Pressable>
            <T style={{ fontWeight: '700', fontSize: 15 }}>{MONTHS[month]} {year}</T>
            <Pressable onPress={next} style={{ padding: 6 }}><T style={{ fontSize: 18, color: colors.brand }}>›</T></Pressable>
          </View>
          {/* month selector */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.line, paddingBottom: 10 }}>
            {MONTHS.map((m, i) => (
              <Pressable key={m} onPress={() => setMonth(i)}
                style={({ hovered }) => [{ paddingVertical: 4, paddingHorizontal: 6, borderRadius: 5,
                  backgroundColor: i === month ? colors.brand : hovered ? colors.brandSoft : 'transparent' }]}>
                <T style={{ fontSize: 11, fontWeight: i === month ? '700' : '400', color: i === month ? '#fff' : colors.ink }}>{m.slice(0,3)}</T>
              </Pressable>
            ))}
          </View>
          {/* year selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {YEAR_RANGE.map(y => (
                <Pressable key={y} onPress={() => setYear(y)}
                  style={({ hovered }) => [{ paddingVertical: 4, paddingHorizontal: 8, borderRadius: 5,
                    backgroundColor: y === year ? colors.brand : hovered ? colors.brandSoft : 'transparent' }]}>
                  <T style={{ fontSize: 12, fontWeight: y === year ? '700' : '400', color: y === year ? '#fff' : colors.ink }}>{y}</T>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          {/* day headers */}
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            {DAYS.map(d => <View key={d} style={{ flex: 1, alignItems: 'center' }}><T style={{ fontSize: 11, fontWeight: '700', color: colors.muted }}>{d}</T></View>)}
          </View>
          {/* day grid */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={{ width: `${100/7}%` }} />;
              const iso = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
              const sel = iso === selISO;
              return (
                <Pressable key={iso} onPress={() => pick(d)}
                  style={({ hovered }) => [{ width: `${100/7}%`, alignItems: 'center', paddingVertical: 7, borderRadius: 6,
                    backgroundColor: sel ? colors.brand : hovered ? colors.brandSoft : 'transparent' }]}>
                  <T style={{ fontSize: 13, fontWeight: sel ? '700' : '400', color: sel ? '#fff' : colors.ink }}>{d}</T>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={() => { onSelect(todayISO()); onClose(); }}
            style={{ marginTop: 12, alignItems: 'center', paddingVertical: 8, borderRadius: 6, backgroundColor: colors.brandSoft }}>
            <T style={{ color: colors.brand, fontWeight: '600', fontSize: 13 }}>Today</T>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function DateField({ label, value, onChange, style }) {
  const [txt, setTxt] = useState(isoToDMY(value));
  const [bad, setBad] = useState(false);
  const [showCal, setShowCal] = useState(false);
  useEffect(() => { setTxt(isoToDMY(value)); setBad(false); }, [value]);
  const commit = (t) => {
    const iso = dmyToISO(t);
    if (iso) { setBad(false); onChange(iso); setTxt(isoToDMY(iso)); } else setBad(true);
  };
  return (
    <View style={[{ flexGrow: 1, flexBasis: 180, minWidth: 0 }, style]}>
      {label ? <T style={styles.label}>{label}</T> : null}
      <View style={{ flexDirection: 'row', gap: 6, minWidth: 0 }}>
        <TextInput
          value={txt}
          onChangeText={(t) => { setTxt(t); if (dmyToISO(t)) { setBad(false); onChange(dmyToISO(t)); } }}
          onBlur={() => commit(txt)}
          placeholder="DD-MM-YYYY"
          placeholderTextColor="#9aa79d"
          style={[styles.input, { flex: 1, minWidth: 0 }, bad && { borderColor: colors.bad }, Platform.OS === 'web' && { outlineStyle: 'none' }]}
        />
        <Pressable onPress={() => setShowCal(true)} style={[styles.input, { width: 38, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 0, flexShrink: 0 }]}>
          <T style={{ fontSize: 16 }}>📅</T>
        </Pressable>
        <Pressable onPress={() => onChange(todayISO())} style={[styles.input, { width: 50, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 0, flexShrink: 0 }]}>
          <T style={{ fontSize: 12, color: colors.brand, fontWeight: '600' }}>Today</T>
        </Pressable>
      </View>
      {bad ? <T style={{ color: colors.bad, fontSize: 12, marginTop: 3 }}>Use DD-MM-YYYY</T> : null}
      {showCal && <CalendarPicker value={value} onSelect={onChange} onClose={() => setShowCal(false)} />}
    </View>
  );
}

export function Stat({ label, value, sub, tone }) {
  const { width } = useWindowDimensions();
  const sm = width < BP.sm;
  return (
    <View style={[styles.card, { flexGrow: 1, flexBasis: sm ? '45%' : 190, padding: sm ? 12 : 16 }]}>
      <T style={{ color: colors.muted, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 }}>{label}</T>
      <T style={{ fontSize: sm ? 20 : 26, fontWeight: '700', marginTop: 4, color: tone || colors.ink }}>{value}</T>
      {sub ? <T style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>{sub}</T> : null}
    </View>
  );
}

// Simple table: columns [{key,label,flex,align,render,mobileLabel,mobileHide}]
export function Table({ columns, rows, empty = 'Nothing here yet.', minWidth = 720, mobileCard }) {
  const { width } = useWindowDimensions();
  const useMobile = mobileCard && width < BP.md;

  if (useMobile) {
    const visibleCols = columns.filter((c) => !c.mobileHide);
    const [primary, ...rest] = visibleCols;
    const actionCol = rest.find((c) => c.key === 'a');
    const dataCols = rest.filter((c) => c.key !== 'a');
    return (
      <View>
        {rows.length === 0 ? (
          <T style={{ color: colors.muted, padding: 18 }}>{empty}</T>
        ) : (
          rows.map((r, i) => (
            <View key={r.id || i} style={[styles.mCard, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}>
              <View style={{ marginBottom: 8 }}>
                {primary.render ? primary.render(r, i) : <T style={{ fontWeight: '700', fontSize: 15 }}>{String(r[primary.key] ?? '')}</T>}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: actionCol ? 10 : 0 }}>
                {dataCols.map((c) => (
                  <View key={c.key} style={{ minWidth: 80 }}>
                    {c.mobileLabel !== false && <T style={{ fontSize: 10, color: colors.muted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 }}>{c.label}</T>}
                    {c.render ? c.render(r, i) : <T style={{ fontSize: 13 }} numberOfLines={1}>{String(r[c.key] ?? '')}</T>}
                  </View>
                ))}
              </View>
              {actionCol ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{actionCol.render(r, i)}</View> : null}
            </View>
          ))
        )}
      </View>
    );
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={Platform.OS === 'web'} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ minWidth, flexGrow: 1 }}>
        <View style={styles.tHead}>
          {columns.map((c) => (
            <T key={c.key} style={[styles.th, { flex: c.flex || 1, textAlign: c.align || 'left' }]}>{c.label}</T>
          ))}
        </View>
        {rows.length === 0 ? (
          <T style={{ color: colors.muted, padding: 18 }}>{empty}</T>
        ) : (
          rows.map((r, i) => (
            <View key={r.id || i} style={[styles.tRow, i % 2 === 1 && { backgroundColor: '#fafcf9' }]}>
              {columns.map((c) => (
                <View key={c.key} style={{ flex: c.flex || 1, paddingHorizontal: 8, justifyContent: 'center' }}>
                  {c.render ? c.render(r, i) : <T style={{ textAlign: c.align || 'left' }} numberOfLines={2}>{String(r[c.key] == null ? '' : r[c.key])}</T>}
                </View>
              ))}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  const bg = toast.kind === 'bad' ? colors.bad : colors.brandDark;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center', zIndex: 99 }}>
      <View style={{ backgroundColor: bg, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 10, maxWidth: '90%' }}>
        <T style={{ color: '#fff', fontWeight: '600' }}>{toast.msg}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, ...shadow },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.line },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  pageHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12, marginBottom: 18 },
  h1: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  label: { fontSize: 12, fontWeight: '600', color: colors.muted, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 11, paddingVertical: 9, fontSize: 14, color: colors.ink, backgroundColor: '#fbfdfb', fontFamily: font, minHeight: 40 },
  btn: { borderWidth: 1, borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  box: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: '#9aa79d', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,25,16,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: '#fff', borderRadius: radius.lg, width: '100%', maxWidth: 480, overflow: 'hidden', ...shadow },
  opt: { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  tHead: { flexDirection: 'row', backgroundColor: '#f1f5ef', paddingVertical: 10, paddingHorizontal: 0, borderBottomWidth: 1, borderBottomColor: colors.line },
  th: { fontSize: 11, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: 8 },
  tRow: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line, minHeight: 44 },
  mCard: { padding: 14, backgroundColor: colors.surface },
});
