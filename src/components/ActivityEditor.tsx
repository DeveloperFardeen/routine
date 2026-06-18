import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Activity } from '../types';
import { ActivityDraft } from '../context/AppContext';
import { Theme, ACTIVITY_COLORS, ACTIVITY_ICONS } from '../theme/palette';
import { formatMinutesOfDay } from '../utils/time';
import { Button, Sheet } from './ui';

export function ActivityEditor({
  theme,
  visible,
  initial,
  onClose,
  onSave,
  onDelete,
  onToggleArchive,
}: {
  theme: Theme;
  visible: boolean;
  initial?: Activity | null;
  onClose: () => void;
  onSave: (draft: ActivityDraft) => void;
  onDelete?: () => void;
  onToggleArchive?: () => void;
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(ACTIVITY_COLORS[0]);
  const [icon, setIcon] = useState(ACTIVITY_ICONS[0]);
  const [goal, setGoal] = useState('0');
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState(7 * 60); // minutes from midnight

  useEffect(() => {
    if (visible) {
      setName(initial?.name ?? '');
      setColor(initial?.color ?? ACTIVITY_COLORS[0]);
      setIcon(initial?.icon ?? ACTIVITY_ICONS[0]);
      setGoal(initial ? String(initial.dailyGoalMinutes) : '0');
      const dl = initial?.deadlineMinutes ?? null;
      setHasDeadline(dl !== null);
      setDeadline(dl ?? 7 * 60);
    }
  }, [visible, initial]);

  const canSave = name.trim().length > 0;

  const adjustDeadline = (deltaMin: number) => {
    setDeadline((m) => ((m + deltaMin) % 1440 + 1440) % 1440);
  };

  const save = () => {
    if (!canSave) return;
    onSave({
      name: name.trim(),
      color,
      icon,
      dailyGoalMinutes: Math.max(0, parseInt(goal, 10) || 0),
      deadlineMinutes: hasDeadline ? deadline : null,
    });
    onClose();
  };

  return (
    <Sheet
      theme={theme}
      visible={visible}
      onClose={onClose}
      title={initial ? 'Edit activity' : 'New activity'}
    >
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Field theme={theme} label="Name">
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Deep Work"
            placeholderTextColor={theme.textMuted}
            style={inputStyle(theme)}
          />
        </Field>

        <Field theme={theme} label="Color">
          <View style={styles.swatchRow}>
            {ACTIVITY_COLORS.map((c) => (
              <Pressable key={c} onPress={() => setColor(c)}>
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: c },
                    color === c && {
                      borderWidth: 3,
                      borderColor: theme.text,
                    },
                  ]}
                />
              </Pressable>
            ))}
          </View>
        </Field>

        <Field theme={theme} label="Icon">
          <View style={styles.iconGrid}>
            {ACTIVITY_ICONS.map((ic) => {
              const active = ic === icon;
              return (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  style={[
                    styles.iconCell,
                    {
                      backgroundColor: active ? color + '22' : theme.surfaceAlt,
                      borderColor: active ? color : 'transparent',
                    },
                  ]}
                >
                  <Ionicons
                    name={ic as any}
                    size={22}
                    color={active ? color : theme.textMuted}
                  />
                </Pressable>
              );
            })}
          </View>
        </Field>

        <Field theme={theme} label="Daily goal (minutes, 0 = none)">
          <TextInput
            value={goal}
            onChangeText={setGoal}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            style={inputStyle(theme)}
          />
        </Field>

        <Field theme={theme} label="Deadline (do it by a time of day)">
          <View style={styles.deadlineRow}>
            <Text style={{ color: theme.text, fontSize: 15 }}>
              {hasDeadline ? 'Enabled' : 'No deadline'}
            </Text>
            <Switch
              value={hasDeadline}
              onValueChange={setHasDeadline}
              trackColor={{ true: theme.accent }}
              thumbColor="#fff"
            />
          </View>
          {hasDeadline ? (
            <View style={[styles.stepper, { backgroundColor: theme.surfaceAlt }]}>
              <Stepper theme={theme} icon="remove" onPress={() => adjustDeadline(-60)} />
              <Stepper
                theme={theme}
                icon="chevron-down"
                small
                onPress={() => adjustDeadline(-5)}
              />
              <Text
                style={{
                  color: theme.text,
                  fontSize: 22,
                  fontWeight: '800',
                  minWidth: 110,
                  textAlign: 'center',
                }}
              >
                {formatMinutesOfDay(deadline)}
              </Text>
              <Stepper
                theme={theme}
                icon="chevron-up"
                small
                onPress={() => adjustDeadline(5)}
              />
              <Stepper theme={theme} icon="add" onPress={() => adjustDeadline(60)} />
            </View>
          ) : null}
        </Field>

        <View style={{ height: 8 }} />
        <Button theme={theme} label="Save" icon="checkmark" onPress={save} />

        {initial ? (
          <View style={styles.actionsRow}>
            {onToggleArchive ? (
              <Pressable
                onPress={() => {
                  onToggleArchive();
                  onClose();
                }}
                style={styles.minorAction}
              >
                <Ionicons
                  name={initial.archived ? 'arrow-undo' : 'archive-outline'}
                  size={18}
                  color={theme.textMuted}
                />
                <Text style={{ color: theme.textMuted, fontWeight: '700' }}>
                  {initial.archived ? 'Unarchive' : 'Archive'}
                </Text>
              </Pressable>
            ) : null}
            {onDelete ? (
              <Pressable
                onPress={() => {
                  onDelete();
                  onClose();
                }}
                style={styles.minorAction}
              >
                <Ionicons name="trash-outline" size={18} color={theme.danger} />
                <Text style={{ color: theme.danger, fontWeight: '700' }}>Delete</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}

function Stepper({
  theme,
  icon,
  onPress,
  small,
}: {
  theme: Theme;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  small?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: small ? 38 : 44,
        height: 44,
        borderRadius: 11,
        backgroundColor: theme.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={small ? 18 : 22} color={theme.accent} />
    </Pressable>
  );
}

function Field({
  theme,
  label,
  children,
}: {
  theme: Theme;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text
        style={{
          color: theme.textMuted,
          fontSize: 13,
          fontWeight: '600',
          marginBottom: 8,
        }}
      >
        {label}
      </Text>
      {children}
    </View>
  );
}

function inputStyle(theme: Theme) {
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
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 34, height: 34, borderRadius: 17 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconCell: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    padding: 6,
    marginTop: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    paddingVertical: 18,
  },
  minorAction: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
