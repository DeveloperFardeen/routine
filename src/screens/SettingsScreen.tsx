import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { ThemeMode } from '../types';
import { ACCENT_PRESETS } from '../theme/palette';
import { SectionTitle } from '../components/ui';

export function SettingsScreen() {
  const { data, theme, updateSettings, resetAll } = useApp();
  const s = data.settings;

  const confirmReset = () => {
    Alert.alert(
      'Reset everything?',
      'This permanently deletes all activities and tracked time, and restores the defaults.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetAll },
      ]
    );
  };

  const totalEntries = data.entries.length;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={{ color: theme.text, fontSize: 28, fontWeight: '800', marginBottom: 20 }}>
        Settings
      </Text>

      <SectionTitle theme={theme}>Appearance</SectionTitle>
      <Group theme={theme}>
        <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 10 }}>Theme</Text>
        <View style={[styles.segment, { backgroundColor: theme.surfaceAlt }]}>
          {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => {
            const active = s.themeMode === m;
            return (
              <Pressable
                key={m}
                onPress={() => updateSettings({ themeMode: m })}
                style={[styles.segItem, active && { backgroundColor: theme.surface }]}
              >
                <Ionicons
                  name={m === 'light' ? 'sunny' : m === 'dark' ? 'moon' : 'phone-portrait'}
                  size={16}
                  color={active ? theme.accent : theme.textMuted}
                />
                <Text
                  style={{
                    color: active ? theme.text : theme.textMuted,
                    fontWeight: '600',
                    textTransform: 'capitalize',
                    fontSize: 13,
                  }}
                >
                  {m}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 18, marginBottom: 12 }}>
          Accent color
        </Text>
        <View style={styles.swatchRow}>
          {ACCENT_PRESETS.map((c) => (
            <Pressable key={c} onPress={() => updateSettings({ accent: c })}>
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: c },
                  s.accent === c && { borderWidth: 3, borderColor: theme.text },
                ]}
              >
                {s.accent === c ? (
                  <Ionicons name="checkmark" size={18} color="#fff" />
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      </Group>

      <SectionTitle theme={theme} style={{ marginTop: 24 }}>
        Preferences
      </SectionTitle>
      <Group theme={theme}>
        <RowSwitch
          theme={theme}
          icon="calendar-outline"
          label="Week starts on Monday"
          value={s.weekStartsMonday}
          onValueChange={(v) => updateSettings({ weekStartsMonday: v })}
        />
        <Divider theme={theme} />
        <RowSwitch
          theme={theme}
          icon="phone-portrait-outline"
          label="Keep screen awake"
          sub="Prevent the screen from sleeping while a timer runs"
          value={s.keepAwake}
          onValueChange={(v) => updateSettings({ keepAwake: v })}
        />
      </Group>

      <SectionTitle theme={theme} style={{ marginTop: 24 }}>
        Data
      </SectionTitle>
      <Group theme={theme}>
        <View style={styles.infoRow}>
          <Text style={{ color: theme.text, fontSize: 15 }}>Activities</Text>
          <Text style={{ color: theme.textMuted, fontSize: 15 }}>
            {data.activities.length}
          </Text>
        </View>
        <Divider theme={theme} />
        <View style={styles.infoRow}>
          <Text style={{ color: theme.text, fontSize: 15 }}>Tracked entries</Text>
          <Text style={{ color: theme.textMuted, fontSize: 15 }}>{totalEntries}</Text>
        </View>
        <Divider theme={theme} />
        <Pressable onPress={confirmReset} style={styles.infoRow}>
          <Text style={{ color: theme.danger, fontSize: 15, fontWeight: '600' }}>
            Reset all data
          </Text>
          <Ionicons name="trash-outline" size={18} color={theme.danger} />
        </Pressable>
      </Group>

      <Text
        style={{
          color: theme.textMuted,
          textAlign: 'center',
          marginTop: 28,
          fontSize: 13,
        }}
      >
        Routine · v1.0.0
      </Text>
    </ScrollView>
  );
}

function Group({ theme, children }: { theme: any; children: React.ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: theme.surface,
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: theme.border,
        padding: 16,
      }}
    >
      {children}
    </View>
  );
}

function Divider({ theme }: { theme: any }) {
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: theme.border,
        marginVertical: 4,
      }}
    />
  );
}

function RowSwitch({
  theme,
  icon,
  label,
  sub,
  value,
  onValueChange,
}: {
  theme: any;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  sub?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={[styles.infoRow, { gap: 12 }]}>
      <Ionicons name={icon} size={20} color={theme.textMuted} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.text, fontSize: 15 }}>{label}</Text>
        {sub ? (
          <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>{sub}</Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: theme.accent }}
        thumbColor="#fff"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: 12, padding: 4 },
  segItem: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
});
