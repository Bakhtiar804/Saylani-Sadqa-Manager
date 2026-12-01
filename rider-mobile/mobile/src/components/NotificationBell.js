import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from './Icon';
import { colors } from '../theme';

export default function NotificationBell({ count = 0, onPress }) {
  const badge = count > 99 ? '99+' : String(count);
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={count ? `Notifications, ${count} unread` : 'Notifications'}
      onPress={onPress}
      style={styles.button}
      hitSlop={6}>
      <Icon name="notifications-outline" size={21} color={colors.brand} />
      {count > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, position: 'relative' },
  badge: { minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, position: 'absolute', top: -4, right: -4, backgroundColor: colors.danger, borderWidth: 1.5, borderColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 9, lineHeight: 12, fontWeight: '900' },
});
