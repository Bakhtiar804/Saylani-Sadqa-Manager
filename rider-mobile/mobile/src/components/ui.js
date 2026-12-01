import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Icon from './Icon';
import { colors, radii, shadow } from '../theme';

export function Surface({ children, style }) {
  return <View style={[styles.surface, style]}>{children}</View>;
}

export function AppButton({
  title,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}) {
  const tone = variant === 'primary' ? styles.buttonPrimary
    : variant === 'danger' ? styles.buttonDanger
      : variant === 'quiet' ? styles.buttonQuiet : styles.buttonOutline;
  const textTone = variant === 'primary' || variant === 'danger' ? styles.buttonTextLight : styles.buttonTextDark;
  const iconColor = variant === 'primary' || variant === 'danger' ? '#FFFFFF' : colors.brand;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      activeOpacity={0.78}
      disabled={disabled || loading}
      onPress={onPress}
      style={[styles.button, tone, (disabled || loading) && styles.buttonDisabled, style]}>
      {loading ? <ActivityIndicator size="small" color={iconColor} /> : icon ? <Icon name={icon} size={18} color={iconColor} /> : null}
      <Text style={[styles.buttonText, textTone]}>{loading ? 'Please wait…' : title}</Text>
    </TouchableOpacity>
  );
}

export function TextField({ label, icon, hint, error, secure = false, ...inputProps }) {
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const protectedValue = secure && !passwordVisible;
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputFrame, focused && styles.inputFocused, error && styles.inputError]}>
        {icon ? <Icon name={icon} size={19} color={focused ? colors.brand : colors.faint} /> : null}
        <TextInput
          {...inputProps}
          accessibilityLabel={inputProps.accessibilityLabel || label}
          autoCorrect={inputProps.autoCorrect ?? false}
          onBlur={(event) => { setFocused(false); inputProps.onBlur?.(event); }}
          onFocus={(event) => { setFocused(true); inputProps.onFocus?.(event); }}
          placeholderTextColor={colors.faint}
          secureTextEntry={secure ? protectedValue : inputProps.secureTextEntry}
          style={styles.input}
        />
        {secure ? (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'} onPress={() => setPasswordVisible((visible) => !visible)} hitSlop={10}>
            <Icon name={passwordVisible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.fieldError}>{error}</Text> : hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

export function StatusBadge({ label }) {
  const normalized = String(label || 'Assigned').toLowerCase();
  const tone = normalized.includes('complete') || normalized === 'submitted' ? [styles.badgeSuccess, styles.badgeTextSuccess]
    : normalized.includes('cancel') || normalized.includes('damage') ? [styles.badgeDanger, styles.badgeTextDanger]
      : normalized.includes('skip') || normalized.includes('progress') || normalized.includes('arriv') || normalized.includes('pending') ? [styles.badgeWarning, styles.badgeTextWarning]
        : [styles.badgeNeutral, styles.badgeTextNeutral];
  return <View style={[styles.badge, tone[0]]}><Text style={[styles.badgeText, tone[1]]}>{label || 'Assigned'}</Text></View>;
}

export function EmptyState({ icon = 'file-tray-outline', title, description, action }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Icon name={icon} size={27} color={colors.brand} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyDescription}>{description}</Text> : null}
      {action || null}
    </View>
  );
}

export function SectionTitle({ title, caption, action }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
      </View>
      {action || null}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: { backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, padding: 17, ...shadow },
  button: { minHeight: 48, paddingHorizontal: 16, borderRadius: radii.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  buttonPrimary: { backgroundColor: colors.brand },
  buttonDanger: { backgroundColor: colors.danger },
  buttonOutline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  buttonQuiet: { backgroundColor: colors.surfaceSoft },
  buttonDisabled: { opacity: 0.52 },
  buttonText: { fontSize: 15, fontWeight: '700', letterSpacing: 0.1 },
  buttonTextLight: { color: '#FFFFFF' },
  buttonTextDark: { color: colors.brandDeep },
  field: { marginTop: 15, gap: 7 },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  inputFrame: { minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radii.sm, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: 10 },
  inputFocused: { borderColor: colors.brand, backgroundColor: '#FCFEFB' },
  inputError: { borderColor: colors.danger },
  input: { flex: 1, minWidth: 0, paddingVertical: 12, color: colors.ink, fontSize: 16 },
  fieldHint: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  fieldError: { color: colors.danger, fontSize: 12, lineHeight: 17 },
  badge: { alignSelf: 'flex-start', borderRadius: radii.pill, paddingHorizontal: 11, paddingVertical: 6 },
  badgeSuccess: { backgroundColor: colors.successSoft },
  badgeDanger: { backgroundColor: colors.dangerSoft },
  badgeWarning: { backgroundColor: colors.warningSoft },
  badgeNeutral: { backgroundColor: colors.surfaceSoft },
  badgeText: { fontSize: 12, fontWeight: '700' },
  badgeTextSuccess: { color: colors.success },
  badgeTextDanger: { color: colors.danger },
  badgeTextWarning: { color: colors.warning },
  badgeTextNeutral: { color: colors.brandDeep },
  empty: { alignItems: 'center', paddingHorizontal: 22, paddingVertical: 36, backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, marginTop: 14 },
  emptyIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.surfaceSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  emptyDescription: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6, maxWidth: 300 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 25, marginBottom: 10 },
  sectionText: { flex: 1 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  sectionCaption: { color: colors.muted, fontSize: 13, marginTop: 3 },
});
