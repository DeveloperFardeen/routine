import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../theme/palette';

export function Card({
  theme,
  style,
  children,
}: {
  theme: Theme;
  style?: ViewStyle | ViewStyle[];
  children: React.ReactNode;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: 16,
          padding: 16,
        },
        style as ViewStyle,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  theme,
  label,
  icon,
  onPress,
  variant = 'primary',
  style,
}: {
  theme: Theme;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary'
      ? theme.accent
      : variant === 'danger'
      ? theme.danger
      : 'transparent';
  const fg =
    variant === 'ghost' ? theme.text : variant === 'danger' ? '#fff' : theme.onAccent;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingVertical: 13,
          paddingHorizontal: 18,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: variant === 'ghost' ? StyleSheet.hairlineWidth : 0,
          borderColor: theme.border,
          opacity: pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function SectionTitle({
  theme,
  children,
  style,
}: {
  theme: Theme;
  children: React.ReactNode;
  style?: TextStyle;
}) {
  return (
    <Text
      style={[
        {
          color: theme.textMuted,
          fontSize: 12,
          fontWeight: '700',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
          marginBottom: 10,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function IconBadge({
  color,
  icon,
  size = 44,
}: {
  color: string;
  icon: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 4,
        backgroundColor: color + '22',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon as any} size={size * 0.5} color={color} />
    </View>
  );
}

export function EmptyState({
  theme,
  icon,
  title,
  subtitle,
}: {
  theme: Theme;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, gap: 10 }}>
      <Ionicons name={icon} size={48} color={theme.textMuted} />
      <Text style={{ color: theme.text, fontSize: 17, fontWeight: '700' }}>
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={{
            color: theme.textMuted,
            fontSize: 14,
            textAlign: 'center',
            paddingHorizontal: 32,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/** A bottom-sheet style modal. */
export function Sheet({
  theme,
  visible,
  onClose,
  title,
  children,
}: {
  theme: Theme;
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }}
        onPress={onClose}
      />
      <View
        style={{
          backgroundColor: theme.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 28,
          maxHeight: '88%',
        }}
      >
        <View
          style={{
            alignSelf: 'center',
            width: 40,
            height: 5,
            borderRadius: 3,
            backgroundColor: theme.border,
            marginBottom: 14,
          }}
        />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>
            {title}
          </Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={24} color={theme.textMuted} />
          </Pressable>
        </View>
        {children}
      </View>
    </Modal>
  );
}
