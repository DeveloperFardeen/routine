import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useNow } from '../hooks/useNow';
import {
  DAY_MS,
  formatDuration,
  overlapMs,
  shortWeekday,
  startOfDay,
  startOfWeek,
} from '../utils/time';

type Period = 'today' | 'week';

interface Segment {
  key: string;
  label: string;
  color: string;
  ms: number;
}

export function StatsScreen() {
  const { data, theme } = useApp();
  const [period, setPeriod] = useState<Period>('today');
  const live = data.running !== null || data.asleepSince !== null;
  const now = useNow(live);

  const sleepColor = theme.dark ? '#64748b' : '#94a3b8';
  const unaccountedColor = theme.dark ? '#2c313c' : '#e3e6ec';

  const { rangeStart, rangeEnd, budgetMs } = useMemo(() => {
    if (period === 'today') {
      const s = startOfDay(Date.now());
      return { rangeStart: s, rangeEnd: s + DAY_MS, budgetMs: DAY_MS };
    }
    const s = startOfWeek(Date.now(), data.settings.weekStartsMonday);
    return { rangeStart: s, rangeEnd: s + 7 * DAY_MS, budgetMs: 7 * DAY_MS };
  }, [period, data.settings.weekStartsMonday]);

  // Build the 1440-minute (or weekly) accounting.
  const { segments, sleepMs, trackedMs, unaccountedMs } = useMemo(() => {
    // Sleep within range.
    let sleep = data.sleeps.reduce(
      (a, s) => a + overlapMs(s.start, s.end, rangeStart, rangeEnd),
      0
    );
    if (data.asleepSince !== null)
      sleep += overlapMs(data.asleepSince, now, rangeStart, rangeEnd);

    // Per-activity within range.
    const byActivity = new Map<string, number>();
    for (const e of data.entries) {
      const o = overlapMs(e.start, e.end, rangeStart, rangeEnd);
      if (o > 0) byActivity.set(e.activityId, (byActivity.get(e.activityId) ?? 0) + o);
    }
    if (data.running) {
      const o = overlapMs(data.running.start, now, rangeStart, rangeEnd);
      if (o > 0)
        byActivity.set(
          data.running.activityId,
          (byActivity.get(data.running.activityId) ?? 0) + o
        );
    }

    const activitySegs: Segment[] = data.activities
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((a) => ({
        key: a.id,
        label: a.name,
        color: a.color,
        ms: byActivity.get(a.id) ?? 0,
      }))
      .filter((s) => s.ms > 0);

    const tracked = activitySegs.reduce((a, s) => a + s.ms, 0);
    const unaccounted = Math.max(0, budgetMs - sleep - tracked);

    const segs: Segment[] = [];
    if (sleep > 0)
      segs.push({ key: 'sleep', label: 'Sleep', color: sleepColor, ms: sleep });
    segs.push(...activitySegs);
    segs.push({
      key: 'unaccounted',
      label: 'Unaccounted',
      color: unaccountedColor,
      ms: unaccounted,
    });

    return { segments: segs, sleepMs: sleep, trackedMs: tracked, unaccountedMs: unaccounted };
  }, [data, rangeStart, rangeEnd, budgetMs, now, sleepColor, unaccountedColor]);

  // 7-day tracked totals (chart).
  const week = useMemo(() => {
    const days: { label: string; ms: number; isToday: boolean }[] = [];
    const todayStart = startOfDay(Date.now());
    for (let i = 6; i >= 0; i--) {
      const dStart = todayStart - i * DAY_MS;
      const dEnd = dStart + DAY_MS;
      let ms = data.entries.reduce(
        (a, e) => a + overlapMs(e.start, e.end, dStart, dEnd),
        0
      );
      if (data.running) ms += overlapMs(data.running.start, now, dStart, dEnd);
      days.push({ label: shortWeekday(dStart), ms, isToday: i === 0 });
    }
    return days;
  }, [data.entries, data.running, now]);
  const weekMax = Math.max(1, ...week.map((d) => d.ms));

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={{ color: theme.text, fontSize: 28, fontWeight: '800', marginBottom: 16 }}>
        Stats
      </Text>

      <View style={[styles.toggle, { backgroundColor: theme.surfaceAlt }]}>
        {(['today', 'week'] as Period[]).map((p) => {
          const active = p === period;
          return (
            <Pressable
              key={p}
              onPress={() => setPeriod(p)}
              style={[styles.toggleItem, active && { backgroundColor: theme.surface }]}
            >
              <Text
                style={{
                  color: active ? theme.text : theme.textMuted,
                  fontWeight: '700',
                }}
              >
                {p === 'today' ? 'Today' : 'This week'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 1440-minute accounting */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800' }}>
            {period === 'today' ? 'Your 1440 minutes' : 'Your week'}
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>
            {period === 'today' ? '24 hours' : '7 days'}
          </Text>
        </View>

        <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 6 }}>
          {Math.round((trackedMs / budgetMs) * 100)}% tracked ·{' '}
          {Math.round((sleepMs / budgetMs) * 100)}% sleep ·{' '}
          {Math.round((unaccountedMs / budgetMs) * 100)}% free
        </Text>

        {/* stacked bar */}
        <View style={styles.barTrack}>
          {segments.map((s) => (
            <View
              key={s.key}
              style={{
                width: `${(s.ms / budgetMs) * 100}%`,
                backgroundColor: s.color,
                height: '100%',
              }}
            />
          ))}
        </View>

        {/* legend */}
        <View style={{ marginTop: 16, gap: 12 }}>
          {segments.map((s) => (
            <View key={s.key} style={styles.legendRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={[styles.legendDot, { backgroundColor: s.color }]} />
                <Text style={{ color: theme.text, fontSize: 15, fontWeight: '600' }}>
                  {s.label}
                </Text>
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 13, marginRight: 10 }}>
                {Math.round((s.ms / budgetMs) * 100)}%
              </Text>
              <Text
                style={{
                  color: theme.text,
                  fontSize: 14,
                  fontWeight: '700',
                  minWidth: 64,
                  textAlign: 'right',
                }}
              >
                {formatDuration(s.ms)}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 7-day chart */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800', marginBottom: 4 }}>
          Tracked time
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>Last 7 days</Text>
        <View style={styles.chart}>
          {week.map((d, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <View style={{ flex: 1, justifyContent: 'flex-end', width: '100%' }}>
                <View
                  style={{
                    height: `${Math.max(3, (d.ms / weekMax) * 100)}%`,
                    backgroundColor: d.isToday ? theme.accent : theme.accent + '44',
                    borderRadius: 6,
                    width: '100%',
                  }}
                />
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 11 }}>{d.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', borderRadius: 12, padding: 4 },
  toggleItem: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    marginTop: 16,
  },
  barTrack: {
    flexDirection: 'row',
    height: 22,
    borderRadius: 11,
    overflow: 'hidden',
    marginTop: 16,
  },
  legendRow: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  chart: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 110,
  },
});
