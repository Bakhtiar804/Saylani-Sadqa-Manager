import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from './Icon';
import { colors, radii } from '../theme';

const tabs = [
  { key: 'Overview', label: 'Home', icon: 'home-outline', active: 'home' },
  { key: 'Tasks', label: 'Tasks', icon: 'clipboard-outline', active: 'clipboard' },
  { key: 'Collections', label: 'Cash', icon: 'wallet-outline', active: 'wallet' },
  { key: 'Profile', label: 'Profile', icon: 'person-outline', active: 'person' },
];

export default function BottomTabs({ selected, onSelect, openTaskCount = 0 }) {
  return (
    <View accessibilityRole="tablist" style={styles.bar}>
      {tabs.map((tab) => {
        const active = selected === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.key}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(tab.key)}
            style={styles.item}>
            <View style={[styles.iconWrap, active && styles.iconWrapActive]}><Icon name={active ? tab.active : tab.icon} size={20} color={active ? colors.brand : colors.muted} />{tab.key === 'Tasks' && openTaskCount > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{openTaskCount > 99 ? '99+' : openTaskCount}</Text></View> : null}</View>
            <Text style={[styles.label, active && styles.labelActive]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border, paddingHorizontal: 7, paddingTop: 7, paddingBottom: 8 },
  item: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  iconWrap: { width: 39, height: 29, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: colors.surfaceSoft },
  badge: { position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: '#D92D20', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.surface },
  badgeText: { color: '#FFFFFF', fontSize: 9, lineHeight: 12, fontWeight: '800' },
  label: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  labelActive: { color: colors.brand, fontWeight: '800' },
});
