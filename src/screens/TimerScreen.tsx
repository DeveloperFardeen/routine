import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { useNow } from '../hooks/useNow';
import { EmptyState, IconBadge } from '../components/ui';
import { ActivityEditor } from '../components/ActivityEditor';
import {
  dayKey,
  formatClock,
  formatDuration,
  formatMinutesOfDay,
  formatTimeOfDay,
} from '../utils/time';
import { deadlineStatus, isDoneToday } from '../utils/status';

export function TimerScreen() {
  const {
    data,
    theme,
    startTimer,
    stopTimer,
    cancelTimer,
    signOff,
    signIn,
    activityById,
    addActivity,
  } = useApp();
  const running = data.running;
  const asleep = data.asleepSince !== null;
  const now = useNow(!!running || asleep);
  const [note, setNote] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);

  const activeActivities = useMemo(
    () =>
      data.activities
        .filter((a) => !a.archived)
        .sort((a, b) => a.order - b.order),
    [data.activities]
  );

  const todayKey = dayKey(Date.now());

  // Per-activity time tracked today (incl. live timer).
  const todayMs = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of data.entries) {
      if (dayKey(e.start) === todayKey)
        map.set(e.activityId, (map.get(e.activityId) ?? 0) + (e.end - e.start));
    }
    if (running)
      map.set(running.activityId, (map.get(running.activityId) ?? 0) + (now - running.start));
    return map;
  }, [data.entries, running, now, todayKey]);

  const todayTotal = useMemo(
    () => Array.from(todayMs.values()).reduce((a, b) => a + b, 0),
    [todayMs]
  );

  // Most recent sleep that ended today -> "awake since".
  const wokeToday = useMemo(() => {
    const s = data.sleeps
      .filter((x) => dayKey(x.end) === todayKey)
      .sort((a, b) => b.end - a.end)[0];
    return s ?? null;
  }, [data.sleeps, todayKey]);

  // ---- Asleep state ----
  if (asleep) {
    const since = data.asleepSince!;
    return (
      <View style={{ flex: 1, padding: 16, justifyContent: 'center' }}>
        <View style={[styles.sleepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.moon}>
            <Ionicons name="moon" size={40} color={theme.accent} />
          </View>
          <Text style={{ color: theme.text, fontSize: 24, fontWeight: '800', marginTop: 18 }}>
            Good night
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 14, marginTop: 4 }}>
            Signed off at {formatTimeOfDay(since)}
          </Text>
          <Text
            style={{
              color: theme.accent,
              fontSize: 44,
              fontWeight: '800',
              marginTop: 20,
              fontVariant: ['tabular-nums'],
            }}
          >
            {formatClock(now - since)}
          </Text>
          <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 4 }}>asleep</Text>

          <Pressable
            onPress={signIn}
            style={[styles.wakeBtn, { backgroundColor: theme.accent }]}
          >
            <Ionicons name="sunny" size={22} color={theme.onAccent} />
            <Text style={{ color: theme.onAccent, fontWeight: '800', fontSize: 16 }}>
              Sign in · Wake up
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ---- Awake state ----
  const runningActivity = running ? activityById(running.activityId) : undefined;
  const elapsed = running ? now - running.start : 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={{ color: theme.textMuted, fontSize: 14 }}>Tracked today</Text>
            <Text style={{ color: theme.text, fontSize: 30, fontWeight: '800' }}>
              {formatDuration(todayTotal)}
            </Text>
            {wokeToday ? (
              <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
                Awake since {formatTimeOfDay(wokeToday.end)} · slept{' '}
                {formatDuration(wokeToday.end - wokeToday.start)}
              </Text>
            ) : null}
          </View>
          <View
            style={[styles.dot, { backgroundColor: running ? '#22c55e' : theme.border }]}
          />
        </View>

        {running && runningActivity ? (
          <View style={[styles.runCard, { backgroundColor: runningActivity.color }]}>
            <View style={styles.runHeader}>
              <View style={styles.runHeaderLeft}>
                <Ionicons name={runningActivity.icon as any} size={22} color="#fff" />
                <Text style={styles.runName}>{runningActivity.name}</Text>
              </View>
              <Ionicons name="ellipse" size={12} color="#fff" />
            </View>

            <Text style={styles.clock}>{formatClock(elapsed)}</Text>

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Add a note…"
              placeholderTextColor="rgba(255,255,255,0.7)"
              style={styles.noteInput}
            />

            <View style={styles.runActions}>
              <Pressable
                onPress={() => {
                  cancelTimer();
                  setNote('');
                }}
                style={styles.cancelBtn}
              >
                <Ionicons name="trash-outline" size={20} color="#fff" />
              </Pressable>
              <Pressable
                onPress={() => {
                  stopTimer(note.trim());
                  setNote('');
                }}
                style={styles.stopBtn}
              >
                <Ionicons name="stop" size={20} color={runningActivity.color} />
                <Text
                  style={{
                    color: runningActivity.color,
                    fontWeight: '800',
                    fontSize: 16,
                  }}
                >
                  Stop & save
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <Text
          style={{
            color: theme.textMuted,
            fontSize: 12,
            fontWeight: '700',
            letterSpacing: 0.8,
            textTransform: 'uppercase',
            marginTop: 24,
            marginBottom: 12,
          }}
        >
          {running ? 'Switch to' : 'Start tracking'}
        </Text>

        {activeActivities.length === 0 ? (
          <EmptyState
            theme={theme}
            icon="add-circle-outline"
            title="No activities yet"
            subtitle="Create your first activity to start tracking time."
          />
        ) : (
          <View style={styles.grid}>
            {activeActivities.map((a) => {
              const isRunning = running?.activityId === a.id;
              const ms = todayMs.get(a.id) ?? 0;
              const status = deadlineStatus(a, ms, now);
              const done = isDoneToday(a, ms) && (a.dailyGoalMinutes > 0 || a.deadlineMinutes !== null);

              let sub = a.dailyGoalMinutes > 0 ? `Goal ${a.dailyGoalMinutes}m` : 'No goal';
              let subColor = theme.textMuted;
              if (a.deadlineMinutes !== null)
                sub = `by ${formatMinutesOfDay(a.deadlineMinutes)}`;
              if (status === 'overdue') {
                sub = `Overdue · by ${formatMinutesOfDay(a.deadlineMinutes!)}`;
                subColor = theme.danger;
              } else if (done) {
                sub = 'Done for today';
                subColor = '#22c55e';
              }

              return (
                <Pressable
                  key={a.id}
                  onPress={() => startTimer(a.id)}
                  style={({ pressed }) => [
                    styles.tile,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isRunning
                        ? a.color
                        : status === 'overdue'
                        ? theme.danger
                        : theme.border,
                      borderWidth: isRunning || status === 'overdue' ? 2 : StyleSheet.hairlineWidth,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <View style={styles.tileTop}>
                    <IconBadge color={a.color} icon={a.icon} />
                    {done ? (
                      <Ionicons name="checkmark-circle" size={20} color="#22c55e" />
                    ) : status === 'overdue' ? (
                      <Ionicons name="alert-circle" size={20} color={theme.danger} />
                    ) : null}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: theme.text,
                      fontWeight: '700',
                      fontSize: 15,
                      marginTop: 10,
                    }}
                  >
                    {a.name}
                  </Text>
                  <Text numberOfLines={1} style={{ color: subColor, fontSize: 12, marginTop: 2 }}>
                    {sub}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => setEditorOpen(true)}
              style={({ pressed }) => [
                styles.tile,
                styles.addTile,
                { borderColor: theme.border, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Ionicons name="add" size={28} color={theme.textMuted} />
              <Text style={{ color: theme.textMuted, fontWeight: '600', marginTop: 6 }}>New</Text>
            </Pressable>
          </View>
        )}

        <Pressable
          onPress={signOff}
          style={[styles.signOff, { borderColor: theme.border }]}
        >
          <Ionicons name="moon-outline" size={18} color={theme.textMuted} />
          <Text style={{ color: theme.textMuted, fontWeight: '700', fontSize: 14 }}>
            Sign off · Going to sleep
          </Text>
        </Pressable>
      </ScrollView>

      <ActivityEditor
        theme={theme}
        visible={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSave={(draft) => addActivity(draft)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dot: { width: 14, height: 14, borderRadius: 7, marginTop: 6 },
  runCard: { borderRadius: 24, padding: 22, marginTop: 16 },
  runHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  runHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  runName: { color: '#fff', fontSize: 17, fontWeight: '700' },
  clock: {
    color: '#fff',
    fontSize: 56,
    fontWeight: '800',
    marginTop: 14,
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  noteInput: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    color: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 16,
    fontSize: 15,
  },
  runActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cancelBtn: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', borderRadius: 18, padding: 16 },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addTile: {
    borderStyle: 'dashed',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 118,
  },
  signOff: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 26,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sleepCard: {
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 28,
    alignItems: 'center',
  },
  moon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(127,127,127,0.12)',
  },
  wakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    paddingVertical: 15,
    paddingHorizontal: 28,
    borderRadius: 16,
    alignSelf: 'stretch',
  },
});
