import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import { Activity, AppData, Settings, TimeEntry } from '../types';
import { clearData, defaultData, loadData, saveData } from '../storage/store';
import { makeTheme, Theme } from '../theme/palette';
import { uid } from '../utils/time';

export type ActivityDraft = Omit<
  Activity,
  'id' | 'createdAt' | 'archived' | 'order'
>;

interface AppContextValue {
  ready: boolean;
  data: AppData;
  theme: Theme;
  // activities
  addActivity: (a: ActivityDraft) => void;
  updateActivity: (id: string, patch: Partial<Activity>) => void;
  deleteActivity: (id: string) => void;
  moveActivity: (id: string, dir: -1 | 1) => void;
  // timer
  startTimer: (activityId: string) => void;
  stopTimer: (note?: string) => void;
  cancelTimer: () => void;
  // sleep
  signOff: () => void;
  signIn: () => void;
  // entries
  addManualEntry: (e: Omit<TimeEntry, 'id'>) => void;
  updateEntry: (id: string, patch: Partial<TimeEntry>) => void;
  deleteEntry: (id: string) => void;
  // settings
  updateSettings: (patch: Partial<Settings>) => void;
  resetAll: () => void;
  activityById: (id: string) => Activity | undefined;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => defaultData());
  const [ready, setReady] = useState(false);
  const system = useColorScheme();
  const firstSave = useRef(true);

  // Load persisted data once.
  useEffect(() => {
    let alive = true;
    loadData().then((loaded) => {
      if (!alive) return;
      setData(loaded);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Persist whenever data changes (after initial load).
  useEffect(() => {
    if (!ready) return;
    if (firstSave.current) {
      firstSave.current = false;
    }
    saveData(data);
  }, [data, ready]);

  const dark = useMemo(() => {
    if (data.settings.themeMode === 'system') return system === 'dark';
    return data.settings.themeMode === 'dark';
  }, [data.settings.themeMode, system]);

  const theme = useMemo(
    () => makeTheme(dark, data.settings.accent),
    [dark, data.settings.accent]
  );

  const addActivity = useCallback<AppContextValue['addActivity']>((a) => {
    setData((d) => {
      const maxOrder = d.activities.reduce(
        (m, x) => Math.max(m, x.order),
        -1
      );
      return {
        ...d,
        activities: [
          ...d.activities,
          {
            ...a,
            id: uid(),
            order: maxOrder + 1,
            archived: false,
            createdAt: Date.now(),
          },
        ],
      };
    });
  }, []);

  const updateActivity = useCallback<AppContextValue['updateActivity']>(
    (id, patch) => {
      setData((d) => ({
        ...d,
        activities: d.activities.map((a) =>
          a.id === id ? { ...a, ...patch } : a
        ),
      }));
    },
    []
  );

  const deleteActivity = useCallback<AppContextValue['deleteActivity']>((id) => {
    setData((d) => ({
      ...d,
      activities: d.activities.filter((a) => a.id !== id),
      entries: d.entries.filter((e) => e.activityId !== id),
      running: d.running?.activityId === id ? null : d.running,
    }));
  }, []);

  // Reorder by swapping order with the adjacent non-archived activity.
  const moveActivity = useCallback<AppContextValue['moveActivity']>(
    (id, dir) => {
      setData((d) => {
        const list = d.activities
          .filter((a) => !a.archived)
          .sort((a, b) => a.order - b.order);
        const idx = list.findIndex((a) => a.id === id);
        const swapIdx = idx + dir;
        if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return d;
        const a = list[idx];
        const b = list[swapIdx];
        return {
          ...d,
          activities: d.activities.map((x) =>
            x.id === a.id
              ? { ...x, order: b.order }
              : x.id === b.id
              ? { ...x, order: a.order }
              : x
          ),
        };
      });
    },
    []
  );

  const startTimer = useCallback<AppContextValue['startTimer']>((activityId) => {
    setData((d) => {
      // If a timer is already running, bank it first.
      let entries = d.entries;
      if (d.running) {
        entries = [
          {
            id: uid(),
            activityId: d.running.activityId,
            start: d.running.start,
            end: Date.now(),
            note: d.running.note,
          },
          ...entries,
        ];
      }
      return {
        ...d,
        entries,
        running: { activityId, start: Date.now(), note: '' },
      };
    });
  }, []);

  const stopTimer = useCallback<AppContextValue['stopTimer']>((note) => {
    setData((d) => {
      if (!d.running) return d;
      const end = Date.now();
      // Discard entries shorter than 1s to avoid accidental taps.
      if (end - d.running.start < 1000) {
        return { ...d, running: null };
      }
      return {
        ...d,
        entries: [
          {
            id: uid(),
            activityId: d.running.activityId,
            start: d.running.start,
            end,
            note: note ?? d.running.note,
          },
          ...d.entries,
        ],
        running: null,
      };
    });
  }, []);

  const cancelTimer = useCallback<AppContextValue['cancelTimer']>(() => {
    setData((d) => ({ ...d, running: null }));
  }, []);

  // Sign off for the day: bank any running timer and mark as asleep.
  const signOff = useCallback<AppContextValue['signOff']>(() => {
    setData((d) => {
      if (d.asleepSince) return d;
      const now = Date.now();
      let entries = d.entries;
      if (d.running && now - d.running.start >= 1000) {
        entries = [
          {
            id: uid(),
            activityId: d.running.activityId,
            start: d.running.start,
            end: now,
            note: d.running.note,
          },
          ...entries,
        ];
      }
      return { ...d, entries, running: null, asleepSince: now };
    });
  }, []);

  // Sign in (wake up): close out the sleep session.
  const signIn = useCallback<AppContextValue['signIn']>(() => {
    setData((d) => {
      if (!d.asleepSince) return d;
      const now = Date.now();
      const sleeps =
        now - d.asleepSince >= 1000
          ? [
              { id: uid(), start: d.asleepSince, end: now },
              ...d.sleeps,
            ]
          : d.sleeps;
      return { ...d, sleeps, asleepSince: null };
    });
  }, []);

  const addManualEntry = useCallback<AppContextValue['addManualEntry']>((e) => {
    setData((d) => ({
      ...d,
      entries: [{ ...e, id: uid() }, ...d.entries].sort(
        (a, b) => b.start - a.start
      ),
    }));
  }, []);

  const updateEntry = useCallback<AppContextValue['updateEntry']>(
    (id, patch) => {
      setData((d) => ({
        ...d,
        entries: d.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
    },
    []
  );

  const deleteEntry = useCallback<AppContextValue['deleteEntry']>((id) => {
    setData((d) => ({
      ...d,
      entries: d.entries.filter((e) => e.id !== id),
    }));
  }, []);

  const updateSettings = useCallback<AppContextValue['updateSettings']>(
    (patch) => {
      setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
    },
    []
  );

  const resetAll = useCallback<AppContextValue['resetAll']>(() => {
    clearData().then(() => setData(defaultData()));
  }, []);

  const activityById = useCallback(
    (id: string) => data.activities.find((a) => a.id === id),
    [data.activities]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      data,
      theme,
      addActivity,
      updateActivity,
      deleteActivity,
      moveActivity,
      startTimer,
      stopTimer,
      cancelTimer,
      signOff,
      signIn,
      addManualEntry,
      updateEntry,
      deleteEntry,
      updateSettings,
      resetAll,
      activityById,
    }),
    [
      ready,
      data,
      theme,
      addActivity,
      updateActivity,
      deleteActivity,
      moveActivity,
      startTimer,
      stopTimer,
      cancelTimer,
      signOff,
      signIn,
      addManualEntry,
      updateEntry,
      deleteEntry,
      updateSettings,
      resetAll,
      activityById,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
