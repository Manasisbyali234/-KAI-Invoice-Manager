import React, { useMemo } from 'react';
import { View } from 'react-native';
import { T, Card, PageHeader, Button, Row, Stat, Table, Pill } from '../components/ui';
import { colors } from '../theme';
import { useApp } from '../store';
import { fmt, calcInvoice, isoToDMY } from '../calc';

export default function Dashboard({ go }) {
  const { data, user, printEntries, showToast } = useApp();
  const stats = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    let net = 0, sub = 0, monthCount = 0, monthNet = 0;
    data.hist.forEach((e) => {
      const c = calcInvoice(e.rec, data.snaps[e.snap], e.gst);
      net += c.net;
      sub += c.sup;
      if ((e.rec.dA || '').slice(0, 7) === month) { monthCount++; monthNet += c.net; }
    });
    return { net, sub, monthCount, monthNet };
  }, [data.hist, data.snaps]);

  const recent = data.hist.slice(0, 8).map((e) => ({ ...e, farmerName: e.rec.farmer, date: isoToDMY(e.rec.dA) }));
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <View>
      <PageHeader
        title={`${greet}, ${user.name.split(' ')[0]}`}
        subtitle={data.co.name}
        right={[<Button key="n" label="New invoice" onPress={() => go('new')} />, <Button key="b" label="Bulk upload" kind="secondary" onPress={() => go('bulk')} />]}
      />
      <Row style={{ marginBottom: 18 }}>
        <Stat label="Invoices created" value={String(data.hist.length)} sub={`${stats.monthCount} this month`} />
        <Stat label="Billed this month" value={`₹ ${fmt(stats.monthNet)}`} sub="Net amount" />
        <Stat label="Subsidy claimed (all time)" value={`₹ ${fmt(stats.sub)}`} sub="GOI + GOK" />
        <Stat label="Next numbers" value={`${data.num.prefix}${data.num.inv}`} sub={`Delivery challan ${data.num.dc}`} tone={colors.brand} />
      </Row>
      <Card
        title="Recent invoices"
        pad={0}
        right={<Button label="View all" kind="ghost" small onPress={() => go('history')} />}
      >
        <Table
          mobileCard
          empty="No invoices yet. Create one with New invoice, or upload a farmer list."
          columns={[
            { key: 'inv', label: 'Invoice', flex: 1.1, render: (r) => <T style={{ fontWeight: '700' }}>{r.inv}</T> },
            { key: 'dc', label: 'DC', flex: 0.6, mobileHide: true },
            { key: 'date', label: 'Date', flex: 1 },
            { key: 'farmerName', label: 'Farmer', flex: 2 },
            { key: 'net', label: 'Net amount', flex: 1.2, align: 'right', render: (r) => <T style={{ textAlign: 'right', fontWeight: '600' }}>₹ {fmt(r.net)}</T> },
            {
              key: 'a', label: '', flex: 1.2,
              render: (r) => (
                <Button label="Reprint" small kind="secondary" onPress={() => printEntries([r], ['A', 'B', 'DC']).catch(() => showToast('Could not open print.', 'bad'))} />
              ),
            },
          ]}
          rows={recent}
        />
      </Card>
      <View style={{ marginTop: 18 }}>
        <Card title="Your data">
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Pill label="Stored on this computer only" />
            <T style={{ color: colors.muted, flex: 1, minWidth: 180 }}>Export a backup from Settings regularly. Clearing browser data would remove the invoice list.</T>
            <Button label="Go to backup" kind="secondary" small onPress={() => go('settings')} />
          </View>
        </Card>
      </View>
    </View>
  );
}
