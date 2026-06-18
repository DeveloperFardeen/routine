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
import { SleepSession, TimeEntry } from '../types';
import {
  dayKey,
  formatDuration,
  formatTimeOfDay,
  friendlyDate,
} from '../utils/time';
import { EmptyState, IconBadge, Sheet, Button } from '../components/ui';

type Item =
  | { type: 'entry'; time: number; entry: TimeEntry }
  | { type: 'sleep'; time: number; sleep: SleepSession };

export function HistoryScreen() {
  const { data, theme, deleteEntry, addManualEntry } = useApp();
  const [addOpen, setAddOpen] = useState(false);

  const groups = useMemo(() => {
    const items: Item[] = [
      ...data.entries.map((e): Item => ({ type: 'entry', time: e.start, entry: e })),
      // A sleep session belongs to the day you woke up.
      ...data.sleeps.map((s): Item => ({ type: 'sleep', time: s.end, sleep: s })),
    ];
    const map = new Map<string, Item[]>();
    for (const it of items.sort((a, b) => b.time - a.time)) {
      const k = dayKey(it.time);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(it);
    }
    return Array.from(map.entries());
  }, [data.entries, data.sleeps]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ color: theme.text, fontSize: 28, fontWeight: '800', marginBottom: 16 }}>
          History
        </Text>

        {groups.length === 0 ? (
          <EmptyState
            theme={theme}
            icon="time-outline"
            title="No entries yet"
            subtitle="Tracked sessions and sleep will appear here, grouped by day."
          />
        ) : (
          groups.map(([key, items]) => {
            const dayTotal = items
              .filter((i) => i.type === 'entry')
              .reduce((a, i) => a + (i.entry.end - i.entry.start), 0);
            return (
              <View key={key} style={{ marginBottom: 22 }}>
                <View style={styles.dayHeader}>
                  <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700' }}>
                    {friendlyDate(items[0].time)}
                  </Text>
                  <Text style={{ color: theme.textMuted, fontSize: 13, fontWeight: '600' }}>
                    {formatDuration(dayTotal)} tracked
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: theme.surface,
                    borderRadius: 16,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: theme.border,
                    overflow: 'hidden',
                  }}
                >
                  {items.map((it, i) =>
                    it.type === 'entry' ? (
                      <EntryRow
                        key={it.entry.id}
                        entry={it.entry}
                        isLast={i === items.length - 1}
                        onDelete={() => deleteEntry(it.entry.id)}
                      />
                    ) : (
                      <SleepRow
                        key={it.sleep.id}
                        sleep={it.sleep}
                        isLast={i === items.length - 1}
                      />
                    )
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Pressable
        onPress={() => setAddOpen(true)}
        style={[styles.fab, { backgroundColor: theme.accent }]}
      >
        <Ionicons name="add" size={28} color={theme.onAccent} />
      </Pressable>

      <ManualEntrySheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={addManualEntry}
      />
    </View>
  );
}

function EntryRow({
  entry,
  isLast,
  onDelete,
}: {
  entry: TimeEntry;
  isLast: boolean;
  onDelete: () => void;
}) {
  const { theme, activityById } = useApp();
  const activity = activityById(entry.activityId);
  const color = activity?.color ?? theme.textMuted;
  return (
    <View style={[styles.row, { borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
      <IconBadge color={color} icon={activity?.icon ?? 'time'} size={40} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>
          {activity?.name ?? 'Deleted activity'}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
          {formatTimeOfDay(entry.start)} – {formatTimeOfDay(entry.end)}
          {entry.note ? `  ·  ${entry.note}` : ''}
        </Text>
      </View>
      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 14 }}>
        {formatDuration(entry.end - entry.start)}
      </Text>
      <Pressable onPress={onDelete} hitSlop={8} style={{ paddingLeft: 4 }}>
        <Ionicons name="close-circle" size={20} color={theme.textMuted} />
      </Pressable>
    </View>
  );
}

function SleepRow({ sleep, isLast }: { sleep: SleepSession; isLast: boolean }) {
  const { theme } = useApp();
  const color = theme.dark ? '#64748b' : '#94a3b8';
  return (
    <View style={[styles.row, { borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
      <IconBadge color={color} icon="moon" size={40} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>Sleep</Text>
        <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 2 }}>
          {formatTimeOfDay(sleep.start)} – {formatTimeOfDay(sleep.end)}
        </Text>
      </View>
      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 14 }}>
        {formatDuration(sleep.end - sleep.start)}
      </Text>
    </View>
  );
}

function ManualEntrySheet({
  visible,
  onClose,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (e: Omit<TimeEntry, 'id'>) => void;
}) {
  const { data, theme } = useApp();
  const active = data.activities
    .filter((a) => !a.archived)
    .sort((a, b) => a.order - b.order);
  const [activityId, setActivityId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState('30');
  const [note, setNote] = useState('');

  React.useEffect(() => {
    if (visible) {
      setActivityId(active[0]?.id ?? null);
      setMinutes('30');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const save = () => {
    const mins = Math.max(1, parseInt(minutes, 10) || 0);
    if (!activityId) return;
    const end = Date.now();
    onAdd({ activityId, start: end - mins * 60000, end, note: note.trim() });
    onClose();
  };

  return (
    <Sheet theme={theme} visible={visible} onClose={onClose} title="Log time">
      <Text style={{ color: theme.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 8 }}>
        Activity
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
        style={{ marginBottom: 18 }}
      >
        {active.map((a) => {
          const sel = a.id === activityId;
          return (
            <Pressable
              key={a.id}
              onPress={() => setActivityId(a.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: sel ? a.color + '22' : theme.surfaceAlt,
                borderWidth: 2,
                borderColor: sel ? a.color : 'transparent',
              }}
            >
              <Ionicons name={a.icon as any} size={16} color={a.color} />
              <Text style={{ color: theme.text, fontWeight: '600' }}>{a.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={{ color: theme.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 8 }}>
        Duration (minutes)
      </Text>
      <TextInput
        value={minutes}
        onChangeText={setMinutes}
        keyboardType="number-pad"
        style={fieldStyle(theme)}
      />

      <Text style={{ color: theme.textMuted, fontSize: 13, fontWeight: '600', marginTop: 18, marginBottom: 8 }}>
        Note (optional)
      </Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="What did you do?"
        placeholderTextColor={theme.textMuted}
        style={fieldStyle(theme)}
      />

      <View style={{ height: 18 }} />
      <Button
        theme={theme}
        label={active.length ? 'Add entry' : 'Create an activity first'}
        icon="checkmark"
        onPress={active.length ? save : onClose}
      />
    </Sheet>
  );
}

function fieldStyle(theme: any) {
  return {
    backgroundColor: theme.surfaceAlt,
    color: theme.text,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  };
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 22,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
});
