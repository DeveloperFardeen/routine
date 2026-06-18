import React, { useEffect, useState } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context/AppContext';
import { Theme } from './src/theme/palette';
import { TimerScreen } from './src/screens/TimerScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { ActivitiesScreen } from './src/screens/ActivitiesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type TabKey = 'timer' | 'stats' | 'history' | 'activities' | 'settings';

const TABS: {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'timer', label: 'Timer', icon: 'timer-outline' },
  { key: 'stats', label: 'Stats', icon: 'stats-chart-outline' },
  { key: 'history', label: 'History', icon: 'list-outline' },
  { key: 'activities', label: 'Activities', icon: 'albums-outline' },
  { key: 'settings', label: 'Settings', icon: 'settings-outline' },
];

function Shell() {
  const { theme, ready, data } = useApp();
  const [tab, setTab] = useState<TabKey>('timer');
  const topInset =
    Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 24 : 52;

  // Keep the screen on while a timer is running (if enabled).
  const keepAwake = !!data.running && data.settings.keepAwake;
  useEffect(() => {
    if (keepAwake) {
      activateKeepAwakeAsync('timer');
      return () => {
        deactivateKeepAwake('timer');
      };
    }
  }, [keepAwake]);

  if (!ready) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <View style={{ height: topInset }} />
      <View style={{ flex: 1 }}>
        {tab === 'timer' && <TimerScreen />}
        {tab === 'stats' && <StatsScreen />}
        {tab === 'history' && <HistoryScreen />}
        {tab === 'activities' && <ActivitiesScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </View>
      <TabBar theme={theme} active={tab} onChange={setTab} />
    </View>
  );
}

function TabBar({
  theme,
  active,
  onChange,
}: {
  theme: Theme;
  active: TabKey;
  onChange: (t: TabKey) => void;
}) {
  return (
    <View
      style={[
        styles.tabBar,
        {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
        },
      ]}
    >
      {TABS.map((t) => {
        const isActive = t.key === active;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={styles.tabItem}
            hitSlop={6}
          >
            <Ionicons
              name={t.icon}
              size={23}
              color={isActive ? theme.accent : theme.textMuted}
            />
            <Text
              style={{
                fontSize: 11,
                marginTop: 3,
                fontWeight: isActive ? '700' : '500',
                color: isActive ? theme.accent : theme.textMuted,
              }}
            >
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
