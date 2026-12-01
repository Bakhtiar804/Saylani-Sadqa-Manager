import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from '../components/Icon';
import NotificationBell from '../components/NotificationBell';
import { EmptyState, SectionTitle, StatusBadge, Surface } from '../components/ui';
import { formatPkrAmount } from '../utils/collection-history';
import { colors, page, radii } from '../theme';

const money = formatPkrAmount;

function CollectionCard({ item, visit = false }) {
  return (
    <Surface style={styles.itemCard}>
      <View style={styles.itemIcon}><Icon name={visit ? 'walk-outline' : 'receipt-outline'} size={19} color={visit ? colors.info : colors.brand} /></View>
      <View style={styles.itemDetails}>
        <Text style={styles.itemTitle}>{visit ? `Field visit · ${item.box}` : `Box ${item.box}`}</Text>
        <Text style={styles.itemMeta}>{item.date || 'Date unavailable'}{item.area ? ` · ${item.area}` : ''}</Text>
      </View>
      <View style={styles.itemAmount}>
        <Text style={styles.amount}>{money(item.amt)}</Text>
        {!visit && item.status ? <StatusBadge label={item.status} /> : null}
      </View>
    </Surface>
  );
}

export default function CollectionsScreen({ collections, logs, summary, refreshing, onRefresh, onOpenNotifications, unreadCount }) {
  const total = summary?.collectionTotal ?? collections.reduce((sum, item) => sum + Number(item.amt || 0), 0);
  const recordCount = summary?.collectionCount ?? collections.length;
  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />}>
      <View style={styles.page}>
        <View style={styles.heading}>
          <View style={styles.headingIcon}><Icon name="wallet-outline" size={22} color={colors.brand} /></View>
          <View style={styles.headingCopy}><Text style={styles.title}>Collections</Text><Text style={styles.subtitle}>Your submitted cash records and field visits.</Text></View>
          <NotificationBell count={unreadCount} onPress={onOpenNotifications} />
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryIcon}><Icon name="cash" size={20} color="#FFFFFF" /></View>
          <View style={styles.summaryCopy}><Text style={styles.summaryLabel}>TOTAL RECORDED</Text><Text style={styles.summaryAmount}>{money(total)}</Text></View>
          <View style={styles.summaryCount}><Text style={styles.countNumber}>{recordCount}</Text><Text style={styles.countLabel}>records</Text></View>
        </View>

        <SectionTitle title="Cash receipts" caption={`${collections.length} recorded collection${collections.length === 1 ? '' : 's'}`} />
        {collections.length ? collections.map((item) => <CollectionCard key={item.id} item={item} />) : <EmptyState icon="receipt-outline" title="No collections recorded" description="Submitted cash counts will appear here with their review status." />}

        <SectionTitle title="Field visit history" caption={`${logs.length} visit${logs.length === 1 ? '' : 's'}`} />
        {logs.length ? logs.map((item) => <CollectionCard key={`visit-${item.id}`} item={item} visit />) : <EmptyState icon="walk-outline" title="No field visits yet" description="Completed visit records will appear here." />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 28 },
  page: { width: '100%', maxWidth: page.maxWidth, alignSelf: 'center', paddingHorizontal: page.paddingHorizontal, paddingTop: 21 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headingIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  headingCopy: { flex: 1 },
  title: { color: colors.ink, fontSize: 24, fontWeight: '900', letterSpacing: -0.3 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 3 },
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.brandDeep, borderRadius: radii.lg, padding: 17, marginTop: 20, gap: 12 },
  summaryIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  summaryCopy: { flex: 1 },
  summaryLabel: { color: '#CDE1CF', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  summaryAmount: { color: '#FFFFFF', fontSize: 21, fontWeight: '900', marginTop: 4 },
  summaryCount: { alignItems: 'flex-end' },
  countNumber: { color: '#FFFFFF', fontWeight: '800', fontSize: 17 },
  countLabel: { color: '#CDE1CF', fontSize: 11, marginTop: 1 },
  itemCard: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 9, padding: 13, borderRadius: radii.md },
  itemIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center' },
  itemDetails: { flex: 1, minWidth: 0 },
  itemTitle: { color: colors.ink, fontWeight: '800', fontSize: 13 },
  itemMeta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  itemAmount: { alignItems: 'flex-end', gap: 6, maxWidth: '45%' },
  amount: { color: colors.brandDeep, fontWeight: '800', fontSize: 13 },
});
