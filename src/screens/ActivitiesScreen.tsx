import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Activity } from '../types';
import { EmptyState, IconBadge } from '../components/ui';
import { ActivityEditor } from '../components/ActivityEditor';
import { useNow } from '../hooks/useNow';
import { dayKey, formatMinutesOfDay } from '../utils/time';
import { deadlineStatus, DeadlineStatus } from '../utils/status';

export function ActivitiesScreen() {
  const { data, theme, addActivity, updateActivity, deleteActivity, moveActivity } =
    useApp();
  const [editing, setEditing] = useState<Activity | null>(null);
  const [creating, setCreating] = useState(false);
  const now = useNow(!!data.running, 30000);

  const active = useMemo(
    () =>
      data.activities
        .filter((a) => !a.archived)
        .sort((a, b) => a.order - b.order),
    [data.activities]
  );
  const archived = data.activities.filter((a) => a.archived);

  // Time tracked today, per activity (incl. live timer).
  const todayMs = useMemo(() => {
    const k = dayKey(Date.now());
    const map = new Map<string, number>();
    for (const e of data.entries) {
      if (dayKey(e.start) === k)
        map.set(e.activityId, (map.get(e.activityId) ?? 0) + (e.end - e.start));
    }
    if (data.running)
      map.set(
        data.running.activityId,
        (map.get(data.running.activityId) ?? 0) + (now - data.running.start)
      );
    return map;
  }, [data.entries, data.running, now]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ color: theme.text, fontSize: 28, fontWeight: '800', marginBottom: 4 }}>
          Activities
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 13, marginBottom: 16 }}>
          Ordered by priority · use arrows to reorder
        </Text>

        {active.length === 0 ? (
          <EmptyState
            theme={theme}
            icon="albums-outline"
            title="No activities"
            subtitle="Tap + to create a customizable activity to track."
          />
        ) : (
          active.map((a, i) => (
            <Row
              key={a.id}
              activity={a}
              status={deadlineStatus(a, todayMs.get(a.id) ?? 0, now)}
              onEdit={() => setEditing(a)}
              onUp={i > 0 ? () => moveActivity(a.id, -1) : undefined}
              onDown={
                i < active.length - 1 ? () => moveActivity(a.id, 1) : undefined
              }
            />
          ))
        )}

        {archived.length > 0 ? (
          <>
            <Text
              style={{
                color: theme.textMuted,
                fontSize: 12,
                fontWeight: '700',
                letterSpacing: 0.8,
                textTransform: 'uppercase',
                marginTop: 22,
                marginBottom: 12,
              }}
            >
              Archived
            </Text>
            {archived.map((a) => (
              <Row
                key={a.id}
                activity={a}
                status="none"
                dimmed
                onEdit={() => setEditing(a)}
              />
            ))}
          </>
        ) : null}
      </ScrollView>

      <Pressable
        onPress={() => setCreating(true)}
        style={[styles.fab, { backgroundColor: theme.accent }]}
      >
        <Ionicons name="add" size={28} color={theme.onAccent} />
      </Pressable>

      {/* Create */}
      <ActivityEditor
        theme={theme}
        visible={creating}
        onClose={() => setCreating(false)}
        onSave={(draft) => addActivity(draft)}
      />

      {/* Edit */}
      <ActivityEditor
        theme={theme}
        visible={!!editing}
        initial={editing}
        onClose={() => setEditing(null)}
        onSave={(draft) => editing && updateActivity(editing.id, draft)}
        onDelete={() => editing && deleteActivity(editing.id)}
        onToggleArchive={() =>
          editing && updateActivity(editing.id, { archived: !editing.archived })
        }
      />
    </View>
  );
}

function Row({
  activity,
  status,
  onEdit,
  onUp,
  onDown,
  dimmed,
}: {
  activity: Activity;
  status: DeadlineStatus;
  onEdit: () => void;
  onUp?: () => void;
  onDown?: () => void;
  dimmed?: boolean;
}) {
  const { theme } = useApp();
  const meta: string[] = [];
  if (activity.dailyGoalMinutes > 0) meta.push(`${activity.dailyGoalMinutes}m goal`);
  if (activity.deadlineMinutes !== null)
    meta.push(`by ${formatMinutesOfDay(activity.deadlineMinutes)}`);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: theme.surface,
        borderRadius: 14,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: theme.border,
        padding: 12,
        marginBottom: 10,
        opacity: dimmed ? 0.6 : 1,
      }}
    >
      <IconBadge color={activity.color} icon={activity.icon} />
      <Pressable style={{ flex: 1 }} onPress={onEdit}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: theme.text, fontWeight: '700', fontSize: 16 }}>
            {activity.name}
          </Text>
          <StatusPill theme={theme} status={status} />
        </View>
        <Text style={{ color: theme.textMuted, fontSize: 13, marginTop: 2 }}>
          {meta.length ? meta.join('  ·  ') : 'No goal'}
        </Text>
      </Pressable>

      {onUp || onDown ? (
        <View style={{ gap: 2 }}>
          <ReorderBtn theme={theme} icon="chevron-up" onPress={onUp} />
          <ReorderBtn theme={theme} icon="chevron-down" onPress={onDown} />
        </View>
      ) : null}
      <Pressable onPress={onEdit} hitSlop={8} style={{ padding: 6 }}>
        <Ionicons name="create-outline" size={20} color={theme.textMuted} />
      </Pressable>
    </View>
  );
}

function ReorderBtn({
  theme,
  icon,
  onPress,
}: {
  theme: any;
  icon: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={6}
      style={{
        width: 30,
        height: 26,
        borderRadius: 8,
        backgroundColor: theme.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: onPress ? 1 : 0.3,
      }}
    >
      <Ionicons name={icon} size={16} color={theme.text} />
    </Pressable>
  );
}

function StatusPill({ theme, status }: { theme: any; status: DeadlineStatus }) {
  if (status === 'none' || status === 'pending') return null;
  const done = status === 'done';
  const color = done ? '#22c55e' : theme.danger;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: color + '22',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 8,
      }}
    >
      <Ionicons
        name={done ? 'checkmark-circle' : 'alert-circle'}
        size={12}
        color={color}
      />
      <Text style={{ color, fontSize: 11, fontWeight: '700' }}>
        {done ? 'Done' : 'Overdue'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
