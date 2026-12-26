import React, { useMemo, useState } from 'react';
import { View, Platform } from 'react-native';
import { T } from './ui';
import { colors } from '../theme';
import { buildPrintPage } from '../invoiceHtml';

const PAGE_PX = 760; // A4 invoice is 194mm wide, about 733px plus the preview margin

// Shows the invoice exactly as it will print. On the desktop build this is a framed page scaled to fit;
// on a phone the preview is skipped and the invoice is shown by the print sheet instead.
export default function InvoicePreview({ entry, types, co, gst, height = 760 }) {
  const [w, setW] = useState(0);
  const zoom = w ? Math.min(1, Math.max(0.3, w / PAGE_PX)) : 0.7;
  const html = useMemo(() => buildPrintPage([entry], types, co, gst, zoom), [entry, types, co, gst, zoom]);
  if (Platform.OS !== 'web') {
    return (
      <View style={{ padding: 18 }}>
        <T style={{ color: colors.muted }}>The invoice preview is shown on the desktop build. Use Generate and print to view it on this device.</T>
      </View>
    );
  }
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ width: '100%' }}>
      {React.createElement('iframe', {
        title: 'Invoice preview',
        srcDoc: html,
        style: { width: '100%', height, border: '1px solid #dbe3d8', borderRadius: 10, background: '#cfd6cc' },
      })}
    </View>
  );
}
